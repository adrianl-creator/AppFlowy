//! Built-in MCP server for AppFlowy (phase 2).
//!
//! Streamable-HTTP style JSON-RPC over a hand-rolled HTTP/1.1 listener bound to
//! 127.0.0.1 only. Every request needs `Authorization: Bearer <token>`.
//! Read tools: list_pages, get_page_text, list_databases, get_database.
//! Write tools (write token only, two-step propose/apply, audited): propose_update_cell, apply_change, discard_change.

use std::sync::Arc;

use collab_database::rows::RowId;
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
  /// Read-only token.
  pub token: String,
  /// Optional second token that may also use the write tools.
  pub write_token: Option<String>,
}

impl McpConfig {
  /// Enabled only when APPFLOWY_MCP_TOKEN is set (>= 16 chars).
  /// APPFLOWY_MCP_WRITE_TOKEN (>= 16 chars, different) additionally unlocks write tools.
  /// Port from APPFLOWY_MCP_PORT (default 8765).
  pub fn from_env() -> Option<Self> {
    let token = std::env::var("APPFLOWY_MCP_TOKEN").ok()?;
    if token.len() < 16 {
      tracing::warn!("[mcp] APPFLOWY_MCP_TOKEN too short, MCP disabled");
      return None;
    }
    let write_token = std::env::var("APPFLOWY_MCP_WRITE_TOKEN")
      .ok()
      .filter(|t| t.len() >= 16 && *t != token);
    let port = std::env::var("APPFLOWY_MCP_PORT")
      .ok()
      .and_then(|p| p.parse().ok())
      .unwrap_or(8765);
    Some(Self {
      port,
      token,
      write_token,
    })
  }
}

/// Pending (proposed, not yet applied) change.
struct Pending {
  view_id: String,
  row_id: String,
  field_id: String,
  new_text: String,
  created: std::time::Instant,
}

fn pending() -> &'static std::sync::Mutex<std::collections::HashMap<String, Pending>> {
  static P: std::sync::OnceLock<std::sync::Mutex<std::collections::HashMap<String, Pending>>> =
    std::sync::OnceLock::new();
  P.get_or_init(Default::default)
}

/// Append one JSON line to %USERPROFILE%/.appflowy-mcp/audit.jsonl (or APPFLOWY_MCP_LOG).
fn audit(scope: &str, tool: &str, args: &Value, outcome: &str) {
  use std::io::Write;
  let path = std::env::var("APPFLOWY_MCP_LOG").map(std::path::PathBuf::from).unwrap_or_else(|_| {
    let home = std::env::var("USERPROFILE")
      .or_else(|_| std::env::var("HOME"))
      .unwrap_or_else(|_| ".".into());
    std::path::Path::new(&home).join(".appflowy-mcp").join("audit.jsonl")
  });
  if let Some(dir) = path.parent() {
    let _ = std::fs::create_dir_all(dir);
  }
  let ts = std::time::SystemTime::now()
    .duration_since(std::time::UNIX_EPOCH)
    .map(|d| d.as_secs())
    .unwrap_or(0);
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
  loop {
    let Ok((stream, _)) = listener.accept().await else {
      continue;
    };
    let (h, c) = (handles.clone(), cfg.clone());
    tokio::spawn(async move {
      let _ = handle_conn(stream, h, c).await;
    });
  }
}

async fn handle_conn(mut s: TcpStream, h: McpHandles, cfg: McpConfig) -> std::io::Result<()> {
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
  let can_write = match cfg.write_token.as_ref() {
    Some(w) if auth == format!("Bearer {w}") => true,
    _ if auth == format!("Bearer {}", cfg.token) => false,
    _ => return respond(&mut s, 401, "").await,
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
  match dispatch(&h, &req, can_write).await {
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

const WRITE_TOOLS: [&str; 3] = ["propose_update_cell", "apply_change", "discard_change"];
const CHANGE_TTL_SECS: u64 = 600;

async fn dispatch(h: &McpHandles, req: &Value, can_write: bool) -> Option<Value> {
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
      let scope = if can_write { "write" } else { "read" };
      let result = if WRITE_TOOLS.contains(&name) && !can_write {
        Err("this token is read-only; use the write token for this tool".to_string())
      } else {
        call_tool(h, name, args).await
      };
      let outcome = match &result {
        Ok(_) => "ok".to_string(),
        Err(e) => format!("error: {}", e.chars().take(200).collect::<String>()),
      };
      audit(scope, name, args, &outcome);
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

async fn call_tool(h: &McpHandles, name: &str, args: &Value) -> Result<String, String> {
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
      let mut map = pending().lock().unwrap();
      map.retain(|_, p| p.created.elapsed().as_secs() < CHANGE_TTL_SECS);
      map.insert(
        change_id.clone(),
        Pending {
          view_id: vid,
          row_id: row_id.to_string(),
          field_id: field_id.to_string(),
          new_text: text.to_string(),
          created: std::time::Instant::now(),
        },
      );
      Ok(json!({
        "change_id": change_id,
        "field": field.name,
        "old_value": old,
        "new_value": text,
        "expires_in_secs": CHANGE_TTL_SECS,
        "next": "Show this preview to the user. Call apply_change only after they agree."
      })
      .to_string())
    },
    "apply_change" => {
      let cid = args["change_id"].as_str().unwrap_or("");
      let p = pending().lock().unwrap().remove(cid).ok_or("unknown or expired change_id")?;
      if p.created.elapsed().as_secs() >= CHANGE_TTL_SECS {
        return Err("change expired; propose it again".into());
      }
      let editor = h.database.get_database_editor_with_view_id(&p.view_id).await.map_err(|e| e.to_string())?;
      let field = editor.get_field(&p.field_id).await.ok_or("field no longer exists")?;
      let cell = insert_text_cell(p.new_text.clone(), &field);
      editor
        .update_cell(&p.view_id, &RowId::from(p.row_id.clone()), &p.field_id, cell)
        .await
        .map_err(|e| e.to_string())?;
      Ok(json!({"applied": true, "change_id": cid}).to_string())
    },
    "discard_change" => {
      let cid = args["change_id"].as_str().unwrap_or("");
      let removed = pending().lock().unwrap().remove(cid).is_some();
      Ok(json!({"discarded": removed}).to_string())
    },
    _ => Err(format!("unknown tool {name}")),
  }
}
