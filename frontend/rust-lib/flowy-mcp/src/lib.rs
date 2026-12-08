//! Built-in MCP server for AppFlowy (phase 2).
//!
//! Streamable-HTTP style JSON-RPC over a hand-rolled HTTP/1.1 listener bound to
//! 127.0.0.1 only. Every request needs `Authorization: Bearer <token>`.
//! Read tools: list_pages, get_page_text, list_databases, get_database.
//! Write tools (write token only, two-step propose/apply, audited): propose_update_cell, apply_change, discard_change.

use std::sync::Arc;

mod db;

use collab_database::rows::RowId;
use collab_document::importer::md_importer::MDImporter;
use flowy_database2::entities::{CreateFieldParams, CreateRowPayloadPB, FieldType};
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
    /// (field_id, value) - any supported property type.
    values: Vec<(String, Value)>,
  },
  SetValues {
    view_id: String,
    row_id: String,
    values: Vec<(String, Value)>,
  },
  CreatePage {
    parent_view_id: String,
    name: String,
    text: String,
  },
  CreateDatabase {
    parent_view_id: String,
    name: String,
    properties: Vec<(String, FieldType)>,
  },
  AddProperty {
    view_id: String,
    name: String,
    field_type: FieldType,
  },
  DeleteRows {
    view_id: String,
    row_ids: Vec<String>,
  },
  DeletePage {
    view_id: String,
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

const WRITE_TOOLS: [&str; 10] = [
  "propose_update_cell",
  "propose_set_values",
  "propose_create_row",
  "propose_create_page",
  "propose_create_database",
  "propose_add_property",
  "propose_delete_rows",
  "propose_delete_page",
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
        "serverInfo": {"name": "appflowy-mcp", "version": "0.3.0"}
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
    let values_schema = json!({"type":"object","description":"Property name (or id) -> value. text/url: string; number: number; checkbox: true/false; date: \"2026-12-31\" or \"2026-12-31 14:30\" (local time); select: option name; multi_select: list of option names. Missing select options are created.","additionalProperties":{}});
    v.push(json!({"name":"propose_create_row","description":"Step 1 of 2: propose adding a row to a database, with any property values. Nothing is created yet; returns a change_id and preview. Apply with apply_change after the user agrees.",
     "inputSchema":{"type":"object","properties":{"view_id":{"type":"string"},"values":values_schema},"required":["view_id"]}}));
    v.push(json!({"name":"propose_set_values","description":"Step 1 of 2: propose setting one or more property values on an existing row (any supported type). Returns old and new values and a change_id.",
     "inputSchema":{"type":"object","properties":{"view_id":{"type":"string"},"row_id":{"type":"string"},"values":values_schema},"required":["view_id","row_id","values"]}}));
    v.push(json!({"name":"propose_create_database","description":format!("Step 1 of 2: propose creating a new table (Grid) database page, like a Notion table. properties: list of {{name, type}} added after AppFlowy's default columns; types: {}. parent_view_id optional (default: first space).", db::TYPE_NAMES),
     "inputSchema":{"type":"object","properties":{"name":{"type":"string"},"parent_view_id":{"type":"string"},"properties":{"type":"array","items":{"type":"object","properties":{"name":{"type":"string"},"type":{"type":"string"}},"required":["name","type"]}}},"required":["name"]}}));
    v.push(json!({"name":"propose_add_property","description":format!("Step 1 of 2: propose adding a property (column) to a database. Types: {}.", db::TYPE_NAMES),
     "inputSchema":{"type":"object","properties":{"view_id":{"type":"string"},"name":{"type":"string"},"type":{"type":"string"}},"required":["view_id","name","type"]}}));
    v.push(json!({"name":"propose_delete_rows","description":"Step 1 of 2: propose deleting rows from a database (permanent).",
     "inputSchema":{"type":"object","properties":{"view_id":{"type":"string"},"row_ids":{"type":"array","items":{"type":"string"}}},"required":["view_id","row_ids"]}}));
    v.push(json!({"name":"propose_delete_page","description":"Step 1 of 2: propose moving a page or database page to the Trash (the user can restore it from Trash).",
     "inputSchema":{"type":"object","properties":{"view_id":{"type":"string","description":"page id from list_pages"}},"required":["view_id"]}}));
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

/// Validate a {property: value} object. Returns (field_id, value) pairs and display lines
/// ("Name: new" or, with a row, "Name: old -> new").
async fn check_values(
  editor: &Arc<flowy_database2::services::database::DatabaseEditor>,
  view_id: &str,
  src: &Value,
  row: Option<&RowId>,
) -> Result<(Vec<(String, Value)>, Vec<String>), String> {
  let mut values = vec![];
  let mut shown = vec![];
  if let Some(obj) = src.as_object() {
    for (key, val) in obj {
      let field = db::resolve_field(editor, view_id, key).await?;
      let display = db::check_value(&field, val)?;
      match row {
        Some(r) => {
          let old = db::current_value(editor, &field, r).await;
          shown.push(format!("{}: {old} -> {display}", field.name));
        },
        None => shown.push(format!("{}: {display}", field.name)),
      }
      values.push((field.id.clone(), val.clone()));
    }
  }
  Ok((values, shown))
}

/// Write values one by one; returns per-property errors (empty when all succeeded).
async fn write_values(
  editor: &Arc<flowy_database2::services::database::DatabaseEditor>,
  view_id: &str,
  row: &RowId,
  values: &[(String, Value)],
) -> Vec<String> {
  let mut errors = vec![];
  // Like the UI's InitRow: attach the row's persistence/sync plugins first, otherwise the
  // edits only live in memory and are gone after a restart.
  if let Err(e) = editor.init_database_row(row).await {
    return vec![format!("could not open the row: {e}")];
  }
  for (fid, val) in values {
    match editor.get_field(fid).await {
      Some(field) => {
        if let Err(e) = db::write_value(editor, view_id, row, &field, val).await {
          errors.push(format!("{}: {e}", field.name));
        }
      },
      None => errors.push(format!("{fid}: property no longer exists")),
    }
  }
  errors
}

async fn resolve_parent(h: &McpHandles, parent: Option<&str>) -> Result<String, String> {
  match parent.filter(|p| !p.is_empty()) {
    Some(p) => {
      Uuid::parse_str(p).map_err(|_| "parent_view_id must be a UUID".to_string())?;
      h.folder.get_view_pb(p).await.map_err(|e| format!("parent page not found: {e}"))?;
      Ok(p.to_string())
    },
    None => h
      .folder
      .get_workspace_public_views()
      .await
      .map_err(|e| e.to_string())?
      .first()
      .map(|v| v.id.clone())
      .ok_or_else(|| "no space found; pass parent_view_id".to_string()),
  }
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
              fields.push(db::describe_field(&f));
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
      let old = db::current_value(&editor, &field, &rid).await;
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
      // "values" (any type, by name or id); "cells" kept for older clients.
      let src = if args["values"].is_object() { &args["values"] } else { &args["cells"] };
      let (values, shown) = check_values(&editor, &vid, src, None).await?;
      let change_id = Uuid::new_v4().to_string();
      let summary = if shown.is_empty() { "(empty row)".to_string() } else { shown.join("; ") };
      insert_pending(
        &change_id,
        Pending {
          action: Action::CreateRow { view_id: vid, values },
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
    "propose_set_values" => {
      let row_id = args["row_id"].as_str().unwrap_or("");
      if view_id.is_empty() || row_id.is_empty() || !args["values"].is_object() {
        return Err("view_id, row_id and values are required".into());
      }
      let vid = resolve_db_view(h, view_id).await?;
      let editor = h.database.get_database_editor_with_view_id(&vid).await.map_err(|e| e.to_string())?;
      let rid = RowId::from(row_id.to_string());
      if editor.get_row(&vid, &rid).await.is_none() {
        return Err("row not found in that view".into());
      }
      let (values, shown) = check_values(&editor, &vid, &args["values"], Some(&rid)).await?;
      if values.is_empty() {
        return Err("values is empty".into());
      }
      let olds: Vec<String> = shown.iter().map(|s| s.split(" -> ").next().unwrap_or("").to_string()).collect();
      let news: Vec<String> = shown
        .iter()
        .map(|s| {
          let (name, rest) = s.split_once(": ").unwrap_or(("", s));
          format!("{name}: {}", rest.split(" -> ").nth(1).unwrap_or(""))
        })
        .collect();
      let change_id = Uuid::new_v4().to_string();
      insert_pending(
        &change_id,
        Pending {
          action: Action::SetValues { view_id: vid, row_id: row_id.to_string(), values },
          title: "change a row".to_string(),
          old_text: olds.join("; "),
          new_text: news.join("; "),
          who: who.to_string(),
          created: std::time::Instant::now(),
          created_ts: now_ts(),
        },
      );
      Ok(proposal_reply(&change_id, json!({"action": "set_values", "changes": shown}), require_approval))
    },
    "propose_create_database" => {
      let name_arg = args["name"].as_str().unwrap_or("").trim();
      if name_arg.is_empty() {
        return Err("name required".into());
      }
      let parent = resolve_parent(h, args["parent_view_id"].as_str()).await?;
      let mut properties = vec![];
      let mut shown = vec![];
      if let Some(arr) = args["properties"].as_array() {
        for p in arr {
          let pname = p["name"].as_str().unwrap_or("").trim();
          let ptype = p["type"].as_str().unwrap_or("");
          if pname.is_empty() {
            return Err("every property needs a name".into());
          }
          let ft = db::parse_type(ptype)
            .ok_or_else(|| format!("unknown property type '{ptype}'; use one of: {}", db::TYPE_NAMES))?;
          shown.push(format!("{pname} ({})", db::type_name(ft.into())));
          properties.push((pname.to_string(), ft));
        }
      }
      let change_id = Uuid::new_v4().to_string();
      let summary = if shown.is_empty() { "default columns".to_string() } else { format!("default columns + {}", shown.join(", ")) };
      insert_pending(
        &change_id,
        Pending {
          action: Action::CreateDatabase { parent_view_id: parent.clone(), name: name_arg.to_string(), properties },
          title: format!("create the table \"{name_arg}\""),
          old_text: "(no table yet)".to_string(),
          new_text: summary.clone(),
          who: who.to_string(),
          created: std::time::Instant::now(),
          created_ts: now_ts(),
        },
      );
      Ok(proposal_reply(
        &change_id,
        json!({"action": "create_database", "name": name_arg, "parent_view_id": parent, "columns": summary}),
        require_approval,
      ))
    },
    "propose_add_property" => {
      let (pname, ptype) = (args["name"].as_str().unwrap_or("").trim(), args["type"].as_str().unwrap_or(""));
      if view_id.is_empty() || pname.is_empty() {
        return Err("view_id, name and type are required".into());
      }
      let ft = db::parse_type(ptype)
        .ok_or_else(|| format!("unknown property type '{ptype}'; use one of: {}", db::TYPE_NAMES))?;
      let vid = resolve_db_view(h, view_id).await?;
      let editor = h.database.get_database_editor_with_view_id(&vid).await.map_err(|e| e.to_string())?;
      if db::resolve_field(&editor, &vid, pname).await.is_ok() {
        return Err(format!("a property named '{pname}' already exists"));
      }
      let change_id = Uuid::new_v4().to_string();
      let shown = format!("{pname} ({})", db::type_name(ft.into()));
      insert_pending(
        &change_id,
        Pending {
          action: Action::AddProperty { view_id: vid, name: pname.to_string(), field_type: ft },
          title: "add a property".to_string(),
          old_text: "(no property yet)".to_string(),
          new_text: shown.clone(),
          who: who.to_string(),
          created: std::time::Instant::now(),
          created_ts: now_ts(),
        },
      );
      Ok(proposal_reply(&change_id, json!({"action": "add_property", "property": shown}), require_approval))
    },
    "propose_delete_rows" => {
      let ids: Vec<String> = args["row_ids"]
        .as_array()
        .map(|a| a.iter().filter_map(|v| v.as_str().map(String::from)).collect())
        .unwrap_or_default();
      if view_id.is_empty() || ids.is_empty() {
        return Err("view_id and row_ids are required".into());
      }
      let vid = resolve_db_view(h, view_id).await?;
      let editor = h.database.get_database_editor_with_view_id(&vid).await.map_err(|e| e.to_string())?;
      let primary = editor.get_fields(&vid, None).await.into_iter().find(|f| f.is_primary);
      let mut shown = vec![];
      for id in &ids {
        let rid = RowId::from(id.clone());
        if editor.get_row(&vid, &rid).await.is_none() {
          return Err(format!("row {id} not found in that view"));
        }
        let label = match &primary {
          Some(f) => db::current_value(&editor, f, &rid).await,
          None => String::new(),
        };
        shown.push(if label.is_empty() { id.clone() } else { label });
      }
      let change_id = Uuid::new_v4().to_string();
      insert_pending(
        &change_id,
        Pending {
          action: Action::DeleteRows { view_id: vid, row_ids: ids.clone() },
          title: format!("delete {} row(s) permanently", ids.len()),
          old_text: shown.join("; "),
          new_text: "(deleted)".to_string(),
          who: who.to_string(),
          created: std::time::Instant::now(),
          created_ts: now_ts(),
        },
      );
      Ok(proposal_reply(&change_id, json!({"action": "delete_rows", "rows": shown}), require_approval))
    },
    "propose_delete_page" => {
      if view_id.is_empty() {
        return Err("view_id required".into());
      }
      let view = h.folder.get_view_pb(view_id).await.map_err(|e| format!("page not found: {e}"))?;
      let change_id = Uuid::new_v4().to_string();
      insert_pending(
        &change_id,
        Pending {
          action: Action::DeletePage { view_id: view_id.to_string() },
          title: format!("move the page \"{}\" to Trash", view.name),
          old_text: view.name.clone(),
          new_text: "(in Trash, restorable)".to_string(),
          who: who.to_string(),
          created: std::time::Instant::now(),
          created_ts: now_ts(),
        },
      );
      Ok(proposal_reply(&change_id, json!({"action": "delete_page", "page": view.name}), require_approval))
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
          let rid = RowId::from(row_id);
          editor.init_database_row(&rid).await.map_err(|e| e.to_string())?;
          editor
            .update_cell(&view_id, &rid, &field_id, cell)
            .await
            .map_err(|e| e.to_string())?;
          Ok(json!({"applied": true, "change_id": cid}).to_string())
        },
        Action::CreateRow { view_id, values } => {
          let editor = h.database.get_database_editor_with_view_id(&view_id).await.map_err(|e| e.to_string())?;
          let payload = CreateRowPayloadPB {
            view_id: view_id.clone(),
            ..Default::default()
          };
          let detail = editor.create_row(payload).await.map_err(|e| e.to_string())?;
          let row_id = detail.map(|d| d.row.id.to_string()).ok_or("row was not created")?;
          let rid = RowId::from(row_id.clone());
          let errors = write_values(&editor, &view_id, &rid, &values).await;
          Ok(json!({"applied": true, "change_id": cid, "row_id": row_id, "value_errors": errors}).to_string())
        },
        Action::SetValues { view_id, row_id, values } => {
          let editor = h.database.get_database_editor_with_view_id(&view_id).await.map_err(|e| e.to_string())?;
          let errors = write_values(&editor, &view_id, &RowId::from(row_id.clone()), &values).await;
          Ok(json!({"applied": errors.is_empty(), "change_id": cid, "row_id": row_id, "value_errors": errors}).to_string())
        },
        Action::CreateDatabase { parent_view_id, name, properties } => {
          let parent = Uuid::parse_str(&parent_view_id).map_err(|_| "bad parent id".to_string())?;
          let view_id = Uuid::new_v4();
          let params = CreateViewParams {
            parent_view_id: parent,
            name,
            layout: ViewLayoutPB::Grid,
            view_id,
            initial_data: ViewData::Empty,
            meta: Default::default(),
            set_as_current: false,
            index: None,
            section: None,
            icon: None,
            extra: None,
          };
          h.folder.create_view_with_params(params, true).await.map_err(|e| e.to_string())?;
          let vid = view_id.to_string();
          let editor = h.database.get_database_editor_with_view_id(&vid).await.map_err(|e| e.to_string())?;
          for (pname, ft) in properties {
            editor
              .create_field_with_type_option(CreateFieldParams {
                view_id: vid.clone(),
                field_name: Some(pname),
                field_type: ft,
                type_option_data: None,
                position: Default::default(),
              })
              .await
              .map_err(|e| e.to_string())?;
          }
          let fields: Vec<Value> = editor.get_fields(&vid, None).await.iter().map(db::describe_field).collect();
          Ok(json!({"applied": true, "change_id": cid, "view_id": vid, "properties": fields}).to_string())
        },
        Action::AddProperty { view_id, name, field_type } => {
          let editor = h.database.get_database_editor_with_view_id(&view_id).await.map_err(|e| e.to_string())?;
          let f = editor
            .create_field_with_type_option(CreateFieldParams {
              view_id: view_id.clone(),
              field_name: Some(name),
              field_type,
              type_option_data: None,
              position: Default::default(),
            })
            .await
            .map_err(|e| e.to_string())?;
          Ok(json!({"applied": true, "change_id": cid, "field_id": f.id}).to_string())
        },
        Action::DeleteRows { view_id, row_ids } => {
          let editor = h.database.get_database_editor_with_view_id(&view_id).await.map_err(|e| e.to_string())?;
          let ids: Vec<RowId> = row_ids.iter().map(|r| RowId::from(r.clone())).collect();
          editor.delete_rows(&ids).await;
          Ok(json!({"applied": true, "change_id": cid, "deleted": row_ids}).to_string())
        },
        Action::DeletePage { view_id } => {
          h.folder.move_view_to_trash(&view_id).await.map_err(|e| e.to_string())?;
          Ok(json!({"applied": true, "change_id": cid, "trashed": view_id}).to_string())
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
