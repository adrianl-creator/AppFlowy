//! Built-in MCP server for AppFlowy (phase 1: read-only).
//!
//! Streamable-HTTP style JSON-RPC over a hand-rolled HTTP/1.1 listener bound to
//! 127.0.0.1 only. Every request needs `Authorization: Bearer <token>`.
//! Tools: list_pages, get_page_text, get_database.

use std::sync::Arc;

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
  pub token: String,
}

impl McpConfig {
  /// Enabled only when APPFLOWY_MCP_TOKEN is set (>= 16 chars).
  /// Port from APPFLOWY_MCP_PORT (default 8765).
  pub fn from_env() -> Option<Self> {
    let token = std::env::var("APPFLOWY_MCP_TOKEN").ok()?;
    if token.len() < 16 {
      tracing::warn!("[mcp] APPFLOWY_MCP_TOKEN too short, MCP disabled");
      return None;
    }
    let port = std::env::var("APPFLOWY_MCP_PORT")
      .ok()
      .and_then(|p| p.parse().ok())
      .unwrap_or(8765);
    Some(Self { port, token })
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
  if auth != format!("Bearer {}", cfg.token) {
    return respond(&mut s, 401, "").await;
  }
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
  match dispatch(&h, &req).await {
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

async fn dispatch(h: &McpHandles, req: &Value) -> Option<Value> {
  let id = req.get("id")?.clone(); // notifications have no id -> 202
  let method = req.get("method").and_then(Value::as_str).unwrap_or("");
  Some(match method {
    "initialize" => ok(
      &id,
      json!({
        "protocolVersion": "2025-03-26",
        "capabilities": {"tools": {}},
        "serverInfo": {"name": "appflowy-mcp", "version": "0.1.0"}
      }),
    ),
    "ping" => ok(&id, json!({})),
    "tools/list" => ok(&id, json!({"tools": tools()})),
    "tools/call" => {
      let name = req["params"]["name"].as_str().unwrap_or("");
      let args = &req["params"]["arguments"];
      match call_tool(h, name, args).await {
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

fn tools() -> Value {
  json!([
    {"name":"list_pages","description":"List every page/database in the current workspace as a tree (id, name, layout). Use ids with the other tools.",
     "inputSchema":{"type":"object","properties":{}}},
    {"name":"get_page_text","description":"Plain text of a document page.",
     "inputSchema":{"type":"object","properties":{"view_id":{"type":"string"}},"required":["view_id"]}},
    {"name":"get_database","description":"Full JSON (fields + rows) of a grid/board/calendar database view.",
     "inputSchema":{"type":"object","properties":{"view_id":{"type":"string"}},"required":["view_id"]}}
  ])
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
    "get_database" => {
      if view_id.is_empty() {
        return Err("view_id required".into());
      }
      // Open (load) the database first, otherwise it may not exist in memory yet.
      // Fall back to the workspace's database list when the direct view lookup misses.
      if h.database.get_database_editor_with_view_id(view_id).await.is_err() {
        let metas = h.database.get_all_databases_meta().await;
        let found = metas
          .iter()
          .find(|m| m.linked_views.iter().any(|v| v == view_id));
        match found {
          Some(m) => {
            h.database
              .get_or_init_database_editor(&m.database_id)
              .await
              .map_err(|e| e.to_string())?;
          },
          None => {
            let known: Vec<Value> = metas
              .iter()
              .map(|m| json!({"database_id": m.database_id, "views": m.linked_views}))
              .collect();
            return Err(format!(
              "database for view {view_id} not found; workspace databases: {}",
              json!(known)
            ));
          },
        }
      }
      h.database.get_database_json_string(view_id).await.map_err(|e| e.to_string())
    },
    _ => Err(format!("unknown tool {name}")),
  }
}
