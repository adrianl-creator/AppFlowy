-- Users, workspaces and sessions. Collab (page/database) content lives in the
-- per-workspace Durable Object (WorkspaceRoom), not here.
CREATE TABLE IF NOT EXISTS users (
  uid INTEGER PRIMARY KEY,
  uuid TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  password_hash TEXT,
  metadata TEXT,
  latest_workspace_id TEXT,
  verified INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER,
  last_sign_in_at INTEGER
);

CREATE TABLE IF NOT EXISTS workspaces (
  workspace_id TEXT PRIMARY KEY,
  database_storage_id TEXT NOT NULL,
  owner_uid INTEGER NOT NULL,
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT '',
  settings TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS members (
  workspace_id TEXT NOT NULL,
  uid INTEGER NOT NULL,
  role INTEGER NOT NULL, -- 1 owner, 2 member, 3 guest
  joined_at INTEGER NOT NULL,
  PRIMARY KEY (workspace_id, uid)
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  token_hash TEXT PRIMARY KEY,
  uid INTEGER NOT NULL,
  session_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  revoked INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS refresh_tokens_uid ON refresh_tokens(uid);

-- Requests the Worker does not implement yet (to see what the app needs).
CREATE TABLE IF NOT EXISTS unhandled (
  method TEXT NOT NULL,
  path TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  last_at INTEGER NOT NULL,
  PRIMARY KEY (method, path)
);

-- MCP access tokens (URL /mcp/<token>); stored hashed
CREATE TABLE IF NOT EXISTS mcp_tokens (
  token_hash TEXT PRIMARY KEY,
  uid INTEGER NOT NULL,
  name TEXT NOT NULL,
  scope TEXT NOT NULL, -- read | write
  created_at INTEGER NOT NULL,
  revoked INTEGER NOT NULL DEFAULT 0
);
