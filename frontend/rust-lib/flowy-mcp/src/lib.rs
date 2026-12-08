//! Built-in MCP server for AppFlowy (phase 2).
//!
//! Streamable-HTTP style JSON-RPC over a hand-rolled HTTP/1.1 listener bound to
//! 127.0.0.1 only. Every request needs `Authorization: Bearer <token>`.
//! Read tools: list_pages, get_page_text, list_databases, get_database.
//! Write tools (write token only, two-step propose/apply, audited): propose_update_cell, apply_change, discard_change.

use std::sync::Arc;

use collab_database::rows::RowId;
use collab_document::importer::md_importer::MDImporter;
use flowy_database2::entities::CreateRowPayloadPB;
use flowy_document::entities::DocumentDataPB;
use flowy_folder::entities::CreateViewParams;
use flowy_folder::view_operation::ViewData;
use lib_dispatch::prelude::ToBytes;
use flowy_database2::services::cell::{insert_text_cell, stringify_cell};
use flowy_database2::DatabaseManager;
use flowy_document::manager::DocumentManager;
use flowy_folder::entities::{ViewLayoutPB, ViewPB};
use flowy_folder::manager::FolderManager;
use serde_json::{json, Value};
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpListener, TcpStream};
use uuid::Uuid;

const MAX_BODY: usize = 1 << 20;

#[derive(Clone)]
pub struct McpHandles {
  pub folder: Arc<FolderManager>,
  pub document: Arc<DocumentManager>,
  pub database: Arc<DatabaseManager>,
}

#[derive(Clone)]
pub struct McpConfig {
  pub port: u16,
}

impl McpConfig {
  /// The listener always starts; whether it accepts requests is decided per request from
  /// `config.json` (written by Settings -> MCP) and, for backward compatibility, the env tokens
  /// APPFLOWY_MCP_TOKEN (read) / APPFLOWY_MCP_WRITE_TOKEN (read+write).
  /// Port: APPFLOWY_MCP_PORT, else config.json "port", else 18765.
  pub fn from_env() -> Option<Self> {
    let port = std::env::var("APPFLOWY_MCP_PORT")
      .ok()
      .and_then(|p| p.parse().ok())
      .or_else(|| {
        load_file_config()
          .and_then(|c| c["port"].as_u64())
          .map(|p| p as u16)
      })
      .unwrap_or(18765);
    Some(Self { port })
  }
}

/// Directory holding config.json, pending.json, decisions/ and audit.jsonl.
fn mcp_dir() -> std::path::PathBuf {
  if let Ok(d) = std::env::var("APPFLOWY_MCP_DIR") {
    return d.into();
  }
  let home = std::env::var("USERPROFILE")
    .or_else(|_| std::env::var("HOME"))
    .unwrap_or_else(|_| ".".into());
  std::path::Path::new(&home).join(".appflowy-mcp")
}

fn load_file_config() -> Option<Value> {
  let text = std::fs::read_to_string(mcp_dir().join("config.json")).ok()?;
  // Tolerate a UTF-8 byte-order mark (PowerShell's Set-Content -Encoding utf8 writes one).
  serde_json::from_str(text.trim_start_matches('\u{feff}')).ok()
}

struct Effective {
  enabled: bool,
  require_approval: bool,
  /// (name, token, can_write)
  tokens: Vec<(String, String, bool)>,
}

fn effective() -> Effective {
  let file = load_file_config();
  let mut tokens = vec![];
  if let Some(arr) = file.as_ref().and_then(|c| c["tokens"].as_array()) {
    for t in arr {
      let (name, tok) = (t["name"].as_str().unwrap_or("token"), t["token"].as_str().unwrap_or(""));
      if tok.len() >= 16 {
        tokens.push((name.to_string(), tok.to_string(), t["scope"].as_str() == Some("write")));
      }
    }
  }
  let env_read = std::env::var("APPFLOWY_MCP_TOKEN").ok().filter(|t| t.len() >= 16);
  let env_write = std::env::var("APPFLOWY_MCP_WRITE_TOKEN").ok().filter(|t| t.len() >= 16);
  if let Some(t) = env_read {
    tokens.push(("env-read".into(), t, false));
  }
  if let Some(t) = env_write {
    tokens.push(("env-write".into(), t, true));
  }
  let enabled = match file.as_ref().and_then(|c| c["enabled"].as_bool()) {
    Some(e) => e,
    None => !tokens.is_empty(),
  };
  let require_approval = file
    .as_ref()
    .and_then(|c| c["require_approval"].as_bool())
    .unwrap_or(false);
  Effective {
    enabled,
    require_approval,
    tokens,
  }
}

/// Pending (proposed, not yet applied) change.
enum Action {
  UpdateCell {
    view_id: String,
    row_id: String,
    field_id: String,
    new_text: String,
  },
  CreateRow {
    view_id: String,
    cells: Vec<(String, String)>,
  },
  CreatePage {
    parent_view_id: String,
    name: String,
    text: String,
  },
}

struct Pending {
  action: Action,
  /// Shown in Settings -> MCP: "<who> wants to <title>".
  title: String,
  old_text: String,
  new_text: String,
  who: String,
  created: std::time::Instant,
  created_ts: u64,
}

fn now_ts() -> u64 {
  std::time::SystemTime::now()
    .duration_since(std::time::UNIX_EPOCH)
    .map(|d| d.as_secs())
    .unwrap_or(0)
}

/// Mirror the pending map to pending.json so Settings -> MCP can show it.
fn sync_pending() {
  let list: Vec<Value> = {
    let mut map = pending().lock().unwrap();
    map.retain(|_, p| p.created.elapsed().as_secs() < CHANGE_TTL_SECS);
    map
      .iter()
      .map(|(id, p)| {
        json!({"change_id": id, "title": p.title, "old": p.old_text,
               "new": p.new_text, "by": p.who, "created": p.created_ts, "ttl_secs": CHANGE_TTL_SECS})
      })
      .collect()
  };
  let dir = mcp_dir();
  let _ = std::fs::create_dir_all(&dir);
  let _ = std::fs::write(dir.join("pending.json"), json!(list).to_string());
}

fn pending() -> &'static std::sync::Mutex<std::collections::HashMap<String, Pending>> {
  static P: std::sync::OnceLock<std::sync::Mutex<std::collections::HashMap<String, Pending>>> =
    std::sync::OnceLock::new();
  P.get_or_init(Default::default)
}

/// Append one JSON line to %USERPROFILE%/.appflowy-mcp/audit.jsonl (or APPFLOWY_MCP_LOG).
fn audit(scope: &str, tool: &str, args: &Value, outcome: &str) {
  use std::io::Write;
  let path = std::env::var("APPFLOWY_MCP_LOG")
    .map(std::path::PathBuf::from)
    .unwrap_or_else(|_| mcp_dir().join("audit.jsonl"));
  if let Some(dir) = path.parent() {
    let _ = std::fs::create_dir_all(dir);
  }
  let ts = now_ts();
  let line = json!({"ts": ts, "scope": scope, "tool": tool, "args": args, "outcome": outcome});
  if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(path) {
    let _ = writeln!(f, "{line}");
  }
}

pub async fn serve(handles: McpHandles, cfg: McpConfig) {
  let listener = match TcpListener::bind(("127.0.0.1", cfg.port)).await {
    Ok(l) => l,
    Err(err) => {
      tracing::error!("[mcp] bind failed: {err}");
      return;
    },
  };
  tracing::info!("[mcp] listening on 127.0.0.1:{}", cfg.port);
  sync_pending();
  loop {
    let Ok((stream, _)) = listener.accept().await else {
      continue;
    };
    let h = handles.clone();
    tokio::spawn(async move {
      let _ = handle_conn(stream, h).await;
    });
  }
}

async fn handle_conn(mut s: TcpStream, h: McpHandles) -> std::io::Result<()> {
  let mut buf = Vec::new();
  let mut tmp = [0u8; 4096];
  let head_end = loop {
    let n = s.read(&mut tmp).await?;
    if n == 0 {
      return Ok(());
    }
    buf.extend_from_slice(&tmp[..n]);
    if let Some(p) = buf.windows(4).position(|w| w == b"\r\n\r\n") {
      break p + 4;
    }
    if buf.len() > 16 * 1024 {
      return respond(&mut s, 431, "").await;
    }
  };
  let head = String::from_utf8_lossy(&buf[..head_end]).to_string();
  let mut lines = head.split("\r\n");
  let request_line = lines.next().unwrap_or("");
  let (mut auth, mut len) = (String::new(), 0usize);
  for l in lines {
    if let Some((k, v)) = l.split_once(':') {
      match k.trim().to_ascii_lowercase().as_str() {
        "authorization" => auth = v.trim().to_string(),
        "content-length" => len = v.trim().parse().unwrap_or(0),
        _ => {},
      }
    }
  }
  let eff = effective();
  if !eff.enabled {
    return respond(&mut s, 503, "").await;
  }
  let Some((who, can_write)) = eff
    .tokens
    .iter()
    .find(|(_, t, _)| auth == format!("Bearer {t}"))
    .map(|(n, _, w)| (n.clone(), *w))
  else {
    return respond(&mut s, 401, "").await;
  };
  if !request_line.starts_with("POST ") {
    return respond(&mut s, 405, "").await;
  }
  if len > MAX_BODY {
    return respond(&mut s, 413, "").await;
  }
  while buf.len() < head_end + len {
    let n = s.read(&mut tmp).await?;
    if n == 0 {
      break;
    }
    buf.extend_from_slice(&tmp[..n]);
  }
  let body = &buf[head_end..buf.len().min(head_end + len)];
  let Ok(req) = serde_json::from_slice::<Value>(body) else {
    return respond(&mut s, 400, "").await;
  };
  match dispatch(&h, &req, can_write, &who, eff.require_approval).await {
    Some(resp) => respond(&mut s, 200, &resp.to_string()).await,
    None => respond(&mut s, 202, "").await,
  }
}

async fn respond(s: &mut TcpStream, code: u16, body: &str) -> std::io::Result<()> {
  let reason = match code {
    200 => "OK",
    202 => "Accepted",
    400 => "Bad Request",
    401 => "Unauthorized",
    405 => "Method Not Allowed",
    413 => "Payload Too Large",
    503 => "Service Unavailable",
    _ => "Error",
  };
  let out = format!(
    "HTTP/1.1 {code} {reason}\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
    body.len()
  );
  s.write_all(out.as_bytes()).await?;
  s.shutdown().await
}

fn ok(id: &Value, result: Value) -> Value {
  json!({"jsonrpc":"2.0","id":id,"result":result})
}
fn err(id: &Value, code: i32, msg: &str) -> Value {
  json!({"jsonrpc":"2.0","id":id,"error":{"code":code,"message":msg}})
}

const WRITE_TOOLS: [&str; 5] = [
  "propose_update_cell",
  "propose_create_row",
  "propose_create_page",
  "apply_change",
  "discard_change",
];
const CHANGE_TTL_SECS: u64 = 600;

async fn dispatch(
  h: &McpHandles,
  req: &Value,
  can_write: bool,
  who: &str,
  require_approval: bool,
) -> Option<Value> {
  let id = req.get("id")?.clone(); // notifications have no id -> 202
  let method = req.get("method").and_then(Value::as_str).unwrap_or("");
  Some(match method {
    "initialize" => ok(
      &id,
      json!({
        "protocolVersion": "2025-03-26",
        "capabilities": {"tools": {}},
        "serverInfo": {"name": "appflowy-mcp", "version": "0.2.0"}
      }),
    ),
    "ping" => ok(&id, json!({})),
    "tools/list" => ok(&id, json!({"tools": tools(can_write)})),
    "tools/call" => {
      let name = req["params"]["name"].as_str().unwrap_or("");
      let args = &req["params"]["arguments"];
      let scope = format!("{who}:{}", if can_write { "write" } else { "read" });
      let result = if WRITE_TOOLS.contains(&name) && !can_write {
        Err("this token is read-only; use the write token for this tool".to_string())
      } else {
        call_tool(h, name, args, who, require_approval).await
      };
      let outcome = match &result {
        Ok(_) => "ok".to_string(),
        Err(e) => format!("error: {}", e.chars().take(200).collect::<String>()),
      };
      audit(&scope, name, args, &outcome);
      match result {
        Ok(text) => ok(&id, json!({"content":[{"type":"text","text":text}]})),
        Err(e) => ok(
          &id,
          json!({"isError":true,"content":[{"type":"text","text":e}]}),
        ),
      }
    },
    _ => err(&id, -32601, "method not found"),
  })
}

fn tools(can_write: bool) -> Value {
  let mut v = vec![
    json!({"name":"list_pages","description":"List every page/database in the current workspace as a tree (id, name, layout). Use ids with the other tools.",
     "inputSchema":{"type":"object","properties":{}}}),
    json!({"name":"get_page_text","description":"Plain text of a document page.",
     "inputSchema":{"type":"object","properties":{"view_id":{"type":"string"}},"required":["view_id"]}}),
    json!({"name":"list_databases","description":"List the workspace's databases: database_id, database view ids and the fields of each. Database view ids (not folder page ids) are what get_database and the write tools need.",
     "inputSchema":{"type":"object","properties":{}}}),
    json!({"name":"get_database","description":"Full JSON (fields + rows) of a database. Pass a database view id or database id from list_databases.",
     "inputSchema":{"type":"object","properties":{"view_id":{"type":"string"}},"required":["view_id"]}}),
  ];
  if can_write {
    v.push(json!({"name":"propose_update_cell","description":"Step 1 of 2: propose changing one text cell. Nothing is changed yet; returns a change_id with the old and new value. Show the user the preview and only call apply_change after they agree.",
     "inputSchema":{"type":"object","properties":{"view_id":{"type":"string"},"row_id":{"type":"string"},"field_id":{"type":"string"},"text":{"type":"string"}},"required":["view_id","row_id","field_id","text"]}}));
    v.push(json!({"name":"propose_create_row","description":"Step 1 of 2: propose adding a new row to a database. cells maps text-field ids (from list_databases) to text. Nothing is created yet; returns a change_id and preview. Apply with apply_change after the user agrees.",
     "inputSchema":{"type":"object","properties":{"view_id":{"type":"string"},"cells":{"type":"object","additionalProperties":{"type":"string"}}},"required":["view_id"]}}));
    v.push(json!({"name":"propose_create_page","description":"Step 1 of 2: propose creating a new document page. text is Markdown. parent_view_id is optional (default: the first top-level space in the sidebar; take ids from list_pages). Returns a change_id and preview; apply with apply_change after the user agrees.",
     "inputSchema":{"type":"object","properties":{"name":{"type":"string"},"text":{"type":"string"},"parent_view_id":{"type":"string"}},"required":["name"]}}));
    v.push(json!({"name":"apply_change","description":"Step 2 of 2: apply a proposed change by change_id. Changes expire after 10 minutes.",
     "inputSchema":{"type":"object","properties":{"change_id":{"type":"string"}},"required":["change_id"]}}));
    v.push(json!({"name":"discard_change","description":"Drop a proposed change without applying it.",
     "inputSchema":{"type":"object","properties":{"change_id":{"type":"string"}},"required":["change_id"]}}));
  }
  json!(v)
}

fn layout_name(l: &ViewLayoutPB) -> &'static str {
  match l {
    ViewLayoutPB::Document => "document",
    ViewLayoutPB::Grid => "grid",
    ViewLayoutPB::Board => "board",
    ViewLayoutPB::Calendar => "calendar",
    ViewLayoutPB::Chat => "chat",
  }
}

fn tree(v: &ViewPB) -> Value {
  json!({
    "id": v.id, "name": v.name, "layout": layout_name(&v.layout),
    "children": v.child_views.iter().map(tree).collect::<Vec<_>>()
  })
}

/// Accepts a database view id or a database id; returns a database view id.
async fn resolve_db_view(h: &McpHandles, id: &str) -> Result<String, String> {
  let metas = h.database.get_all_databases_meta().await;
  for m in &metas {
    if m.linked_views.iter().any(|v| v == id) {
      return Ok(id.to_string());
    }
    if m.database_id == id {
      if let Some(v) = m.linked_views.first() {
        return Ok(v.clone());
      }
    }
  }
  let known: Vec<Value> = metas
    .iter()
    .map(|m| json!({"database_id": m.database_id, "views": m.linked_views}))
    .collect();
  Err(format!(
    "{id} is not a database view id or database id (folder page ids are not accepted); call list_databases. Known: {}",
    json!(known)
  ))
}

fn insert_pending(change_id: &str, p: Pending) {
  pending().lock().unwrap().insert(change_id.to_string(), p);
  sync_pending();
}

fn proposal_reply(change_id: &str, preview: Value, require_approval: bool) -> String {
  let mut v = preview;
  v["change_id"] = json!(change_id);
  v["expires_in_secs"] = json!(CHANGE_TTL_SECS);
  v["requires_user_approval"] = json!(require_approval);
  v["next"] = json!(if require_approval {
    "Tell the user a change is waiting in AppFlowy: Settings -> MCP server. Call apply_change; it waits up to 30 s for their click."
  } else {
    "Show this preview to the user. Call apply_change only after they agree."
  });
  v.to_string()
}

async fn call_tool(
  h: &McpHandles,
  name: &str,
  args: &Value,
  who: &str,
  require_approval: bool,
) -> Result<String, String> {
  let view_id = args["view_id"].as_str().unwrap_or("");
  match name {
    "list_pages" => {
      let mut views = h.folder.get_workspace_public_views().await.map_err(|e| e.to_string())?;
      views.extend(h.folder.get_workspace_private_views().await.map_err(|e| e.to_string())?);
      Ok(json!(views.iter().map(tree).collect::<Vec<_>>()).to_string())
    },
    "get_page_text" => {
      let id = Uuid::parse_str(view_id).map_err(|_| "view_id must be a UUID".to_string())?;
      h.document.get_document_text(&id).await.map_err(|e| e.to_string())
    },
    "list_databases" => {
      let mut out = vec![];
      for m in h.database.get_all_databases_meta().await {
        let mut fields = vec![];
        if let Some(vid) = m.linked_views.first() {
          if let Ok(editor) = h.database.get_database_editor_with_view_id(vid).await {
            for f in editor.get_fields(vid, None).await {
              fields.push(json!({"id": f.id, "name": f.name, "field_type": f.field_type}));
            }
          }
        }
        out.push(json!({"database_id": m.database_id, "view_ids": m.linked_views, "fields": fields}));
      }
      Ok(json!(out).to_string())
    },
    "get_database" => {
      if view_id.is_empty() {
        return Err("view_id required".into());
      }
      let vid = resolve_db_view(h, view_id).await?;
      h.database
        .get_database_editor_with_view_id(&vid)
        .await
        .map_err(|e| e.to_string())?;
      h.database.get_database_json_string(&vid).await.map_err(|e| e.to_string())
    },
    "propose_update_cell" => {
      let (row_id, field_id, text) = (
        args["row_id"].as_str().unwrap_or(""),
        args["field_id"].as_str().unwrap_or(""),
        args["text"].as_str().unwrap_or(""),
      );
      if view_id.is_empty() || row_id.is_empty() || field_id.is_empty() {
        return Err("view_id, row_id, field_id and text are required".into());
      }
      let vid = resolve_db_view(h, view_id).await?;
      let editor = h.database.get_database_editor_with_view_id(&vid).await.map_err(|e| e.to_string())?;
      let field = editor.get_field(field_id).await.ok_or("field not found")?;
      if field.field_type != 0 {
        return Err(format!("field '{}' is not a plain text field; only text fields can be edited", field.name));
      }
      let rid = RowId::from(row_id.to_string());
      if editor.get_row(&vid, &rid).await.is_none() {
        return Err("row not found in that view".into());
      }
      let old = editor
        .get_cell(field_id, &rid)
        .await
        .map(|c| stringify_cell(&c, &field))
        .unwrap_or_default();
      let change_id = Uuid::new_v4().to_string();
      insert_pending(
        &change_id,
        Pending {
          action: Action::UpdateCell {
            view_id: vid,
            row_id: row_id.to_string(),
            field_id: field_id.to_string(),
            new_text: text.to_string(),
          },
          title: format!("change \"{}\"", field.name),
          old_text: old.clone(),
          new_text: text.to_string(),
          who: who.to_string(),
          created: std::time::Instant::now(),
          created_ts: now_ts(),
        },
      );

      Ok(json!({
        "change_id": change_id,
        "field": field.name,
        "old_value": old,
        "new_value": text,
        "expires_in_secs": CHANGE_TTL_SECS,
        "requires_user_approval": require_approval,
        "next": if require_approval {
          "Tell the user a change is waiting in AppFlowy: Settings -> MCP. Call apply_change; it waits up to 30 s for their click."
        } else {
          "Show this preview to the user. Call apply_change only after they agree."
        }
      })
      .to_string())
    },
    "propose_create_row" => {
      if view_id.is_empty() {
        return Err("view_id required".into());
      }
      let vid = resolve_db_view(h, view_id).await?;
      let editor = h.database.get_database_editor_with_view_id(&vid).await.map_err(|e| e.to_string())?;
      let mut cells: Vec<(String, String)> = vec![];
      let mut shown: Vec<String> = vec![];
      if let Some(obj) = args["cells"].as_object() {
        for (fid, val) in obj {
          let field = editor.get_field(fid).await.ok_or(format!("field {fid} not found"))?;
          if field.field_type != 0 {
            return Err(format!("field '{}' is not a plain text field; only text fields can be filled", field.name));
          }
          let text = val.as_str().ok_or("cell values must be strings")?.to_string();
          shown.push(format!("{}: {}", field.name, text));
          cells.push((fid.clone(), text));
        }
      }
      let change_id = Uuid::new_v4().to_string();
      let summary = if shown.is_empty() { "(empty row)".to_string() } else { shown.join("; ") };
      insert_pending(
        &change_id,
        Pending {
          action: Action::CreateRow { view_id: vid, cells },
          title: "add a row".to_string(),
          old_text: "(no row yet)".to_string(),
          new_text: summary.clone(),
          who: who.to_string(),
          created: std::time::Instant::now(),
          created_ts: now_ts(),
        },
      );
      Ok(proposal_reply(&change_id, json!({"action": "create_row", "new_row": summary}), require_approval))
    },
    "propose_create_page" => {
      let name_arg = args["name"].as_str().unwrap_or("").trim();
      if name_arg.is_empty() {
        return Err("name required".into());
      }
      let text = args["text"].as_str().unwrap_or("");
      let parent = match args["parent_view_id"].as_str().filter(|p| !p.is_empty()) {
        Some(p) => {
          Uuid::parse_str(p).map_err(|_| "parent_view_id must be a UUID".to_string())?;
          h.folder.get_view_pb(p).await.map_err(|e| format!("parent page not found: {e}"))?;
          p.to_string()
        },
        None => h
          .folder
          .get_workspace_public_views()
          .await
          .map_err(|e| e.to_string())?
          .first()
          .map(|v| v.id.clone())
          .ok_or("no space found to put the page in; pass parent_view_id")?,
      };
      let change_id = Uuid::new_v4().to_string();
      let preview: String = text.chars().take(300).collect();
      insert_pending(
        &change_id,
        Pending {
          action: Action::CreatePage {
            parent_view_id: parent.clone(),
            name: name_arg.to_string(),
            text: text.to_string(),
          },
          title: format!("create the page \"{name_arg}\""),
          old_text: "(no page yet)".to_string(),
          new_text: preview.clone(),
          who: who.to_string(),
          created: std::time::Instant::now(),
          created_ts: now_ts(),
        },
      );
      Ok(proposal_reply(
        &change_id,
        json!({"action": "create_page", "name": name_arg, "parent_view_id": parent, "text_preview": preview}),
        require_approval,
      ))
    },
    "apply_change" => {
      let cid = args["change_id"].as_str().unwrap_or("");
      if require_approval {
        if !pending().lock().unwrap().contains_key(cid) {
          return Err("unknown or expired change_id".into());
        }
        let dir = mcp_dir().join("decisions");
        let (approve, reject) = (dir.join(format!("{cid}.approve")), dir.join(format!("{cid}.reject")));
        let mut waited = 0u32;
        loop {
          if reject.exists() {
            let _ = std::fs::remove_file(&reject);
            pending().lock().unwrap().remove(cid);
            sync_pending();
            return Err("the user rejected this change in AppFlowy".into());
          }
          if approve.exists() {
            let _ = std::fs::remove_file(&approve);
            break;
          }
          if waited >= 30 {
            return Err("still waiting for the user to approve this change in AppFlowy (Settings -> MCP). Ask them to approve it, then call apply_change again.".into());
          }
          tokio::time::sleep(std::time::Duration::from_secs(1)).await;
          waited += 1;
        }
      }
      let p = pending().lock().unwrap().remove(cid).ok_or("unknown or expired change_id")?;
      sync_pending();
      if p.created.elapsed().as_secs() >= CHANGE_TTL_SECS {
        return Err("change expired; propose it again".into());
      }
      match p.action {
        Action::UpdateCell { view_id, row_id, field_id, new_text } => {
          let editor = h.database.get_database_editor_with_view_id(&view_id).await.map_err(|e| e.to_string())?;
          let field = editor.get_field(&field_id).await.ok_or("field no longer exists")?;
          let cell = insert_text_cell(new_text, &field);
          editor
            .update_cell(&view_id, &RowId::from(row_id), &field_id, cell)
            .await
            .map_err(|e| e.to_string())?;
          Ok(json!({"applied": true, "change_id": cid}).to_string())
        },
        Action::CreateRow { view_id, cells } => {
          let editor = h.database.get_database_editor_with_view_id(&view_id).await.map_err(|e| e.to_string())?;
          let payload = CreateRowPayloadPB {
            view_id: view_id.clone(),
            data: cells.into_iter().collect(),
            ..Default::default()
          };
          let detail = editor.create_row(payload).await.map_err(|e| e.to_string())?;
          let row_id = detail.map(|d| d.row.id.to_string());
          Ok(json!({"applied": true, "change_id": cid, "row_id": row_id}).to_string())
        },
        Action::CreatePage { parent_view_id, name, text } => {
          let parent = Uuid::parse_str(&parent_view_id).map_err(|_| "bad parent id".to_string())?;
          let view_id = Uuid::new_v4();
          let initial_data = if text.trim().is_empty() {
            ViewData::Empty
          } else {
            let data = MDImporter::new(None)
              .import(&view_id.to_string(), text)
              .map_err(|e| format!("could not read the Markdown: {e}"))?;
            let pb: DocumentDataPB = data.into();
            ViewData::Data(pb.into_bytes().map_err(|_| "could not encode the page".to_string())?)
          };
          let params = CreateViewParams {
            parent_view_id: parent,
            name,
            layout: ViewLayoutPB::Document,
            view_id,
            initial_data,
            meta: Default::default(),
            set_as_current: false,
            index: None,
            section: None,
            icon: None,
            extra: None,
          };
          h.folder.create_view_with_params(params, true).await.map_err(|e| e.to_string())?;
          Ok(json!({"applied": true, "change_id": cid, "view_id": view_id.to_string()}).to_string())
        },
      }
    },
    "discard_change" => {
      let cid = args["change_id"].as_str().unwrap_or("");
      let removed = pending().lock().unwrap().remove(cid).is_some();
      sync_pending();
      Ok(json!({"discarded": removed}).to_string())
    },
    _ => Err(format!("unknown tool {name}")),
  }
}
