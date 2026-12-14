// AppFlowy Cloud on Cloudflare (proof of concept).
// Speaks the subset of the AppFlowy-Cloud HTTP + websocket API that the
// desktop/mobile apps need to sign in and sync pages:
//   /gotrue/*   GoTrue-compatible auth (password + refresh token)
//   /api/*      user, workspace and collab endpoints
//   /ws/v1      realtime sync, served by the workspace's Durable Object
//   /admin/*    user management (ADMIN_TOKEN)

import decompressBrotli from 'brotli/decompress.js';
import {
  checkPassword, gotrueUser, hashPassword, issueTokens, useRefreshToken, userFromAccessToken,
} from './auth.js';
import { decodeBatchCreateCollabParams, decodeCreateCollabParams } from './protocol.js';
import { handleFiles } from './files.js';
import { handleMcp } from './mcp.js';
import { sha256Hex } from './auth.js';

export { WorkspaceRoom } from './workspace.js';

const ok = (data) => Response.json(data === undefined ? { code: 0, message: '' } : { data, code: 0, message: '' });
const fail = (code, message, status = 200) => Response.json({ code, message }, { status });
const NOT_FOUND = -2;
const NOT_LOGGED_IN = 1011;
const INVALID_REQUEST = 1008;
const iso = (ms) => new Date(ms).toISOString();
const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

function gotrueError(status, error, description) {
  return Response.json({ error, error_description: description, code: status, msg: description }, { status });
}

async function readBody(request) {
  const raw = new Uint8Array(await request.arrayBuffer());
  const type = request.headers.get('x-compression-type') || '';
  // The client brotli-compresses collab uploads (see blocking_brotli_compress).
  if (type.toLowerCase().includes('brotli') || looksBrotli(request)) {
    try { return decompressBrotli(raw); } catch (err) { if (type) throw err; }
  }
  return raw;
}
// create_collab / batch / realtime bodies are always brotli, with or without the header
function looksBrotli(request) {
  const p = new URL(request.url).pathname;
  return /\/collab\/[^/]+$/.test(p) || p.endsWith('/batch/collab') || p.endsWith('/realtime/post/stream');
}

function room(env, workspaceId) {
  return env.ROOM.get(env.ROOM.idFromName(workspaceId));
}

async function roomJson(env, workspaceId, path, body) {
  const res = await room(env, workspaceId).fetch(`https://room${path}`, body === undefined
    ? undefined
    : { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });
  return res.json();
}

// ----------------------------------------------------------------- models
async function workspaceInfo(env, ws, uid) {
  const owner = await env.DB.prepare('SELECT name, email FROM users WHERE uid = ?').bind(ws.owner_uid).first();
  const count = await env.DB.prepare('SELECT count(*) AS n FROM members WHERE workspace_id = ?').bind(ws.workspace_id).first();
  const member = await env.DB.prepare('SELECT role FROM members WHERE workspace_id = ? AND uid = ?').bind(ws.workspace_id, uid).first();
  return {
    workspace_id: ws.workspace_id,
    database_storage_id: ws.database_storage_id,
    owner_uid: ws.owner_uid,
    owner_name: owner?.name || '',
    owner_email: owner?.email || '',
    workspace_type: 0,
    workspace_name: ws.name,
    created_at: iso(ws.created_at),
    icon: ws.icon || '',
    member_count: count?.n ?? 1,
    role: ['', 'Owner', 'Member', 'Guest'][member?.role || 1],
  };
}

function profile(u) {
  return {
    uid: u.uid,
    uuid: u.uuid,
    email: u.email,
    password: null,
    name: u.name || u.email.split('@')[0],
    metadata: u.metadata ? JSON.parse(u.metadata) : null,
    encryption_sign: null,
    latest_workspace_id: u.latest_workspace_id,
    updated_at: Math.floor((u.updated_at || u.created_at) / 1000),
  };
}

async function userWorkspaces(env, uid) {
  const { results } = await env.DB.prepare(
    'SELECT w.* FROM workspaces w JOIN members m ON m.workspace_id = w.workspace_id WHERE m.uid = ? ORDER BY w.created_at',
  ).bind(uid).all();
  return results;
}

async function isMember(env, workspaceId, uid) {
  return !!(await env.DB.prepare('SELECT 1 FROM members WHERE workspace_id = ? AND uid = ?').bind(workspaceId, uid).first());
}

async function createWorkspace(env, uid, name) {
  const workspaceId = crypto.randomUUID();
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO workspaces (workspace_id, database_storage_id, owner_uid, name, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(workspaceId, crypto.randomUUID(), uid, name, now),
    env.DB.prepare('INSERT INTO members (workspace_id, uid, role, joined_at) VALUES (?, ?, 1, ?)').bind(workspaceId, uid, now),
  ]);
  return workspaceId;
}

// ------------------------------------------------------------------ gotrue
async function handleGotrue(request, env, path, url) {
  if (path === '/gotrue/health') return Response.json({ version: 'appflowy-cf', name: 'GoTrue', description: 'GoTrue-compatible auth on Cloudflare' });
  if (path === '/gotrue/settings') {
    return Response.json({
      external: { email: true, phone: false },
      disable_signup: env.ALLOW_SIGNUP !== 'true',
      mailer_autoconfirm: true,
      phone_autoconfirm: false,
      sms_provider: '',
      mfa_enabled: false,
      saml_enabled: false,
    });
  }
  if (path === '/gotrue/token' && request.method === 'POST') {
    const grant = url.searchParams.get('grant_type');
    const body = await request.json().catch(() => ({}));
    if (grant === 'password') {
      const user = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind((body.email || '').toLowerCase()).first();
      if (!user || !(await checkPassword(body.password || '', user.password_hash))) {
        return gotrueError(400, 'invalid_grant', 'Invalid login credentials');
      }
      return Response.json(await issueTokens(env, user));
    }
    if (grant === 'refresh_token') {
      const found = await useRefreshToken(env, body.refresh_token);
      if (!found) return gotrueError(400, 'invalid_grant', 'Invalid Refresh Token');
      return Response.json(await issueTokens(env, found.user, found.sessionId));
    }
    return gotrueError(400, 'unsupported_grant_type', `grant_type ${grant} is not supported`);
  }
  if (path === '/gotrue/signup' && request.method === 'POST') {
    if (env.ALLOW_SIGNUP !== 'true') return gotrueError(403, 'signup_disabled', 'Signups not allowed for this instance');
    const body = await request.json().catch(() => ({}));
    const user = await createUser(env, body.email, body.password);
    return Response.json(await issueTokens(env, user));
  }
  const auth = (request.headers.get('authorization') || '').replace(/^bearer\s+/i, '');
  const user = await userFromAccessToken(env, auth);
  if (path === '/gotrue/logout') {
    if (user) await env.DB.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE uid = ?').bind(user.uid).run();
    return new Response(null, { status: 204 });
  }
  // AppFlowy's password screens (password_http_service.dart)
  if (path === '/gotrue/user/auth-info') {
    if (!user) return gotrueError(401, 'unauthorized', 'Invalid token');
    return Response.json({ has_password: !!user.password_hash });
  }
  if (path === '/gotrue/user/change-password' && request.method === 'POST') {
    if (!user) return gotrueError(401, 'unauthorized', 'Invalid token');
    const body = await request.json().catch(() => ({}));
    if (user.password_hash && !(await checkPassword(body.current_password || '', user.password_hash))) {
      return gotrueError(400, 'invalid_password', 'Current password is incorrect');
    }
    if (!body.password || body.password.length < 8) {
      return gotrueError(422, 'weak_password', 'Password must be at least 8 characters');
    }
    await env.DB.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE uid = ?')
      .bind(await hashPassword(body.password), Date.now(), user.uid).run();
    // sign out other sessions
    await env.DB.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE uid = ?').bind(user.uid).run();
    return Response.json({});
  }
  if (path === '/gotrue/recover') {
    return gotrueError(400, 'not_supported', 'Password reset by email is not set up on this server yet');
  }
  if (path === '/gotrue/user') {
    if (!user) return gotrueError(401, 'unauthorized', 'Invalid token');
    if (request.method === 'PUT') {
      const body = await request.json().catch(() => ({}));
      if (body.password) {
        await env.DB.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE uid = ?')
          .bind(await hashPassword(body.password), Date.now(), user.uid).run();
      }
    }
    return Response.json(gotrueUser(user));
  }
  return null;
}

async function createUser(env, email, password, name) {
  email = (email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+$/.test(email)) throw new Error('invalid email');
  if (!password || password.length < 8) throw new Error('password must be at least 8 characters');
  const existing = await env.DB.prepare('SELECT uid FROM users WHERE email = ?').bind(email).first();
  if (existing) throw new Error('user already exists');
  const max = await env.DB.prepare('SELECT max(uid) AS m FROM users').first();
  const uid = Math.max(1000001, (max?.m || 0) + 1);
  const now = Date.now();
  await env.DB.prepare('INSERT INTO users (uid, uuid, email, name, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(uid, crypto.randomUUID(), email, name || email.split('@')[0], await hashPassword(password), now, now).run();
  const workspaceId = await createWorkspace(env, uid, 'Workspace');
  await env.DB.prepare('UPDATE users SET latest_workspace_id = ? WHERE uid = ?').bind(workspaceId, uid).run();
  return env.DB.prepare('SELECT * FROM users WHERE uid = ?').bind(uid).first();
}

// --------------------------------------------------------------------- api
async function handleApi(request, env, path, url, user) {
  const m = request.method;
  let p;

  if (path === '/api/user/profile' && m === 'GET') return ok(profile(user));
  if (path === '/api/user/update' && m === 'POST') {
    const body = await request.json().catch(() => ({}));
    if (body.name != null) user.name = body.name;
    if (body.metadata != null) user.metadata = JSON.stringify(body.metadata);
    await env.DB.prepare('UPDATE users SET name = ?, metadata = ?, updated_at = ? WHERE uid = ?')
      .bind(user.name, user.metadata, Date.now(), user.uid).run();
    return ok();
  }
  if (path === '/api/user/workspace' && m === 'GET') {
    const list = await userWorkspaces(env, user.uid);
    const infos = await Promise.all(list.map((w) => workspaceInfo(env, w, user.uid)));
    const visiting = infos.find((w) => w.workspace_id === user.latest_workspace_id) || infos[0];
    return ok({ user_profile: profile(user), visiting_workspace: visiting, workspaces: infos });
  }
  if (path === '/api/workspace' && m === 'GET') {
    const list = await userWorkspaces(env, user.uid);
    return ok(await Promise.all(list.map((w) => workspaceInfo(env, w, user.uid))));
  }

  if ((p = path.match(/^\/api\/file_storage\/([0-9a-f-]{36})(\/.*)?$/i))) {
    const workspaceId = p[1].toLowerCase();
    if (!(await isMember(env, workspaceId, user.uid))) return fail(1012, 'Not a member of this workspace', 403);
    const res = await handleFiles(request, env, workspaceId, p[2] || '');
    if (res) return res;
  }

  if ((p = path.match(/^\/api\/workspace\/([0-9a-f-]{36})(\/.*)?$/i))) {
    const workspaceId = p[1].toLowerCase();
    const rest = p[2] || '';
    if (!(await isMember(env, workspaceId, user.uid))) return fail(1012, 'Not a member of this workspace', 403);
    const ws = await env.DB.prepare('SELECT * FROM workspaces WHERE workspace_id = ?').bind(workspaceId).first();

    if (rest === '/usage-and-limit' && m === 'GET') {
      // Your own server: no plan limits. Storage = bytes in R2 for this workspace.
      let storage = 0, cursor;
      do {
        const page = await env.FILES.list({ prefix: `${workspaceId}/`, cursor });
        for (const o of page.objects) storage += o.size;
        cursor = page.truncated ? page.cursor : undefined;
      } while (cursor);
      const members = await env.DB.prepare('SELECT count(*) AS n FROM members WHERE workspace_id = ?').bind(workspaceId).first();
      return ok({
        member_count: members?.n ?? 1, member_count_limit: 100,
        storage_bytes: storage, storage_bytes_limit: 1099511627776, storage_bytes_unlimited: true,
        single_upload_limit: 104857600, single_upload_unlimited: false,
        ai_responses_count: 0, ai_responses_count_limit: 0, ai_image_responses_count: 0, ai_image_responses_count_limit: 0,
        local_ai: false, ai_responses_unlimited: false,
      });
    }
    if (rest === '/open' && m === 'PUT') {
      await env.DB.prepare('UPDATE users SET latest_workspace_id = ? WHERE uid = ?').bind(workspaceId, user.uid).run();
      return ok(await workspaceInfo(env, ws, user.uid));
    }
    if (rest === '/settings') {
      if (m === 'GET') return ok({ disable_search_indexing: false, ai_model: 'Auto', ...(ws.settings ? JSON.parse(ws.settings) : {}) });
      const change = await request.json().catch(() => ({}));
      const settings = { disable_search_indexing: false, ai_model: 'Auto', ...(ws.settings ? JSON.parse(ws.settings) : {}), ...change };
      await env.DB.prepare('UPDATE workspaces SET settings = ? WHERE workspace_id = ?').bind(JSON.stringify(settings), workspaceId).run();
      return ok(settings);
    }
    if (rest === '/member' && m === 'GET') {
      const { results } = await env.DB.prepare(
        'SELECT u.name, u.email, m.role, m.joined_at FROM members m JOIN users u ON u.uid = m.uid WHERE m.workspace_id = ?',
      ).bind(workspaceId).all();
      return ok(results.map(memberJson));
    }
    if ((p = rest.match(/^\/member\/user\/(\d+)$/)) && m === 'GET') {
      const row = await env.DB.prepare(
        'SELECT u.name, u.email, m.role, m.joined_at FROM members m JOIN users u ON u.uid = m.uid WHERE m.workspace_id = ? AND m.uid = ?',
      ).bind(workspaceId, Number(p[1])).first();
      return row ? ok(memberJson(row)) : fail(NOT_FOUND, 'member not found');
    }
    if ((p = rest.match(/^\/collab\/([0-9a-f-]{36})$/i))) {
      const objectId = p[1].toLowerCase();
      if (m === 'POST' || m === 'PUT') {
        const params = decodeCreateCollabParams(await readBody(request));
        await roomJson(env, workspaceId, '/collab/put', {
          items: [{ oid: objectId, ctype: params.collabType, encoded: Array.from(params.encodedCollab) }],
        });
        return ok();
      }
      if (m === 'GET') return getCollab(env, workspaceId, objectId, url.searchParams.get('collab_type'));
      if (m === 'DELETE') { await roomJson(env, workspaceId, `/collab/delete?oid=${objectId}`); return ok(); }
    }
    if (rest === '/batch/collab' && m === 'POST') {
      const params = decodeBatchCreateCollabParams(await readBody(request));
      await roomJson(env, workspaceId, '/collab/put', {
        items: params.list.map((c) => ({ oid: c.objectId.toLowerCase(), ctype: c.collabType, encoded: Array.from(c.encodedCollab) })),
      });
      return ok();
    }
    if (rest === '/collab_list' && (m === 'GET' || m === 'POST')) {
      const body = await request.json().catch(() => []);
      const items = (Array.isArray(body) ? body : body.queries || []).map((q) => ({ object_id: String(q.object_id).toLowerCase() }));
      return ok(await roomJson(env, workspaceId, '/collab/batch_get', { items }));
    }
  }

  if ((p = path.match(/^\/api\/workspace\/v1\/([0-9a-f-]{36})\/collab\/([0-9a-f-]{36})$/i)) && m === 'GET') {
    const workspaceId = p[1].toLowerCase();
    if (!(await isMember(env, workspaceId, user.uid))) return fail(1012, 'Not a member of this workspace', 403);
    return getCollab(env, workspaceId, p[2].toLowerCase(), url.searchParams.get('collab_type'));
  }

  if (path === '/api/realtime/post/stream' && m === 'POST') {
    const workspaceId = user.latest_workspace_id;
    const deviceId = request.headers.get('device-id') || request.headers.get('device_id') || '';
    const body = await readBody(request);
    await room(env, workspaceId).fetch(`https://room/realtime/post?uid=${user.uid}&device=${encodeURIComponent(deviceId)}`, { method: 'POST', body });
    return ok();
  }
  return null;
}

function memberJson(r) {
  return { name: r.name || r.email, email: r.email, role: ['', 'Owner', 'Member', 'Guest'][r.role] || 'Member', avatar_url: null, joined_at: iso(r.joined_at) };
}

const WORKSPACE_DATABASE = '2';

async function getCollab(env, workspaceId, objectId, collabType) {
  // AppFlowy-Cloud creates the workspace database collab with every workspace and the
  // client cannot start without it: the room creates it on first request.
  const init = collabType === WORKSPACE_DATABASE ? '&init=workspace_database' : '';
  const res = await roomJson(env, workspaceId, `/collab/get?oid=${objectId}${init}`);
  if (res.notFound) return fail(NOT_FOUND, `collab ${objectId} not found (type ${collabType})`);
  if (res.error) return fail(1017, res.error, 500);
  return ok(res);
}

// ------------------------------------------------------------------- admin
async function handleAdmin(request, env, path) {
  const token = (request.headers.get('authorization') || '').replace(/^bearer\s+/i, '');
  if (!env.ADMIN_TOKEN || token !== env.ADMIN_TOKEN) return new Response('unauthorized', { status: 401 });
  const body = request.method === 'POST' ? await request.json().catch(() => ({})) : {};
  try {
    if (path === '/admin/users' && request.method === 'POST') {
      const user = await createUser(env, body.email, body.password, body.name);
      return Response.json({ uid: user.uid, email: user.email, workspace_id: user.latest_workspace_id });
    }
    if (path === '/admin/session' && request.method === 'POST') {
      // Issues a refresh token for a user: lets an app sign in through a deep link
      // (appflowy-flutter://login-callback#...&refresh_token=...) without the login screen.
      const user = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind((body.email || '').toLowerCase()).first();
      if (!user) return Response.json({ error: 'no such user' }, { status: 404 });
      return Response.json(await issueTokens(env, user));
    }
    if (path === '/admin/mcp-tokens' && request.method === 'POST') {
      // body: { email, name, scope: 'read' | 'write' } -> the token is shown once
      const user = await env.DB.prepare('SELECT uid FROM users WHERE email = ?').bind((body.email || '').toLowerCase()).first();
      if (!user) return Response.json({ error: 'no such user' }, { status: 404 });
      const scope = body.scope === 'write' ? 'write' : 'read';
      const bytes = crypto.getRandomValues(new Uint8Array(24));
      const token = 'omt_' + [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
      await env.DB.prepare('INSERT INTO mcp_tokens (token_hash, uid, name, scope, created_at) VALUES (?, ?, ?, ?, ?)')
        .bind(await sha256Hex(token), user.uid, body.name || 'mcp', scope, Date.now()).run();
      return Response.json({ token, scope, url_path: `/mcp/${token}` });
    }
    if (path === '/admin/users' && request.method === 'GET') {
      const { results } = await env.DB.prepare('SELECT uid, email, name, latest_workspace_id, created_at, last_sign_in_at FROM users').all();
      return Response.json(results);
    }
    if (path === '/admin/unhandled') {
      const { results } = await env.DB.prepare('SELECT * FROM unhandled ORDER BY last_at DESC').all();
      return Response.json(results);
    }
    if (path.startsWith('/admin/room/')) {
      const [, , , workspaceId, what] = path.split('/');
      const target = ['selftest', 'restart'].includes(what) ? what : 'stats';
      return room(env, workspaceId).fetch(`https://room/${target}`);
    }
  } catch (err) {
    return Response.json({ error: String(err.message || err) }, { status: 400 });
  }
  return new Response('not found', { status: 404 });
}

// ------------------------------------------------------------------- entry
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    try {
      if (url.hostname === 'omnithea.app' && !['/health', '/api/health', '/api/server'].includes(path)) return landingPage(path);
      if (path === '/') return landingPage('/');
      // Public checks newer apps run before signing in (AppFlowy-Cloud: /health, /api/server)
      if (path === '/health' || path === '/api/health') return new Response('OK');
      if (path === '/api/server' || path === '/api/server/info') {
        return ok({ supported_client_features: [], minimum_supported_client_version: null, appflowy_web_url: 'https://omnithea.app' });
      }
      if (path.startsWith('/gotrue/')) {
        const res = await handleGotrue(request, env, path, url);
        if (res) return res;
      } else if (path.startsWith('/admin/')) {
        return await handleAdmin(request, env, path);
      } else if (path.startsWith('/mcp/')) {
        return await handleMcp(request, env, path.slice(5), (ws) => room(env, ws));
      } else if (path === '/ws/v1') {
        return await handleWebsocket(request, env, url);
      } else if (path.startsWith('/api/')) {
        if (path.startsWith('/api/user/verify/')) {
          const user = await userFromAccessToken(env, decodeURIComponent(path.slice('/api/user/verify/'.length)));
          if (!user) return fail(NOT_LOGGED_IN, 'invalid token', 401);
          if (!user.verified) await env.DB.prepare('UPDATE users SET verified = 1 WHERE uid = ?').bind(user.uid).run();
          return ok({ is_new: !user.verified });
        }
        const token = (request.headers.get('authorization') || '').replace(/^bearer\s+/i, '');
        const user = await userFromAccessToken(env, token);
        if (!user) {
          ctx.waitUntil(recordUnhandled(env, `401 ${request.method}`, path));
          return fail(NOT_LOGGED_IN, 'not logged in', 401);
        }
        const res = await handleApi(request, env, path, url, user);
        if (res) return res;
      }
      ctx.waitUntil(recordUnhandled(env, request.method, path));
      console.log('unhandled', request.method, path);
      return fail(NOT_FOUND, `not implemented: ${request.method} ${path}`, 404);
    } catch (err) {
      console.error('error', request.method, path, err && err.stack || err);
      return fail(1017, String(err && err.message || err), 500);
    }
  },
};

async function handleWebsocket(request, env, url) {
  if (request.headers.get('upgrade') !== 'websocket') return new Response('expected websocket', { status: 426 });
  const token = (request.headers.get('authorization') || url.searchParams.get('token') || '').replace(/^bearer\s+/i, '');
  const user = await userFromAccessToken(env, token);
  if (!user) return new Response('unauthorized', { status: 401 });
  const deviceId = request.headers.get('device-id') || url.searchParams.get('device_id') || '';
  const headers = new Headers(request.headers);
  headers.set('x-af-uid', String(user.uid));
  headers.set('x-af-device', deviceId);
  // Proof of concept: one socket serves the user's current workspace.
  return room(env, user.latest_workspace_id).fetch(new Request('https://room/ws', { headers }));
}

async function recordUnhandled(env, method, path) {
  const norm = path.replace(UUID_RE, ':id').replace(/\/\d{3,}(?=\/|$)/g, '/:n');
  await env.DB.prepare(
    `INSERT INTO unhandled (method, path, count, last_at) VALUES (?, ?, 1, ?)
     ON CONFLICT(method, path) DO UPDATE SET count = count + 1, last_at = excluded.last_at`,
  ).bind(method, norm, Date.now()).run().catch(() => {});
}

// omnithea.app (and cloud.omnithea.app/) in a browser: a small page instead of plain text.
function landingPage(path) {
  if (path !== '/') return Response.redirect('https://omnithea.app/', 302);
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Omnithea</title>
<style>
  :root{color-scheme:dark}
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0b0c;color:#f3f3f4;
       font:16px/1.5 system-ui,-apple-system,Segoe UI,sans-serif}
  .card{max-width:440px;margin:24px;padding:32px;border-radius:22px;background:rgba(28,28,31,.72);
        border:1px solid rgba(255,255,255,.1);box-shadow:0 24px 60px rgba(0,0,0,.5);backdrop-filter:blur(20px)}
  h1{margin:0 0 4px;font-size:30px;letter-spacing:-.02em}
  .dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:#d7ff3a;margin-right:8px}
  p{color:#a8a8b0;margin:10px 0}
  code{background:#1c1c1f;border:1px solid #2a2a2f;border-radius:8px;padding:2px 8px;color:#d7ff3a}
  ol{color:#a8a8b0;padding-left:20px}
</style></head><body><main class="card">
<h1>Omnithea</h1>
<p><span class="dot"></span>Server online</p>
<p>Your workspace syncs through the AppFlowy apps (desktop and phone).</p>
<ol>
  <li>Open AppFlowy and choose <b>AppFlowy Cloud (self-hosted)</b>.</li>
  <li>Server address: <code>https://cloud.omnithea.app</code></li>
  <li>Continue with password and sign in.</li>
</ol>
</main></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}
