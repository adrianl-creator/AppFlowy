// GoTrue-compatible auth (the subset AppFlowy's client uses), backed by D1.
// Access tokens are HS256 JWTs with GoTrue's claims; refresh tokens are random
// strings stored hashed and rotated on every use.

const enc = new TextEncoder();
const ACCESS_TTL = 60 * 60; // 1 hour
const REFRESH_TTL = 60 * 60 * 24 * 60; // 60 days

const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlJson = (obj) => b64url(enc.encode(JSON.stringify(obj)));
function b64urlDecode(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}

async function hmacKey(secret) {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function signJwt(claims, secret) {
  const head = b64urlJson({ alg: 'HS256', typ: 'JWT' });
  const body = b64urlJson(claims);
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(`${head}.${body}`));
  return `${head}.${body}.${b64url(sig)}`;
}

export async function verifyJwt(token, secret) {
  const parts = (token || '').split('.');
  if (parts.length !== 3) return null;
  const ok = await crypto.subtle.verify('HMAC', await hmacKey(secret), b64urlDecode(parts[2]), enc.encode(`${parts[0]}.${parts[1]}`));
  if (!ok) return null;
  const claims = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[1])));
  if (!claims.exp || claims.exp < Math.floor(Date.now() / 1000)) return null;
  return claims;
}

export async function sha256Hex(text) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const PBKDF2_ITER = 100000;
export async function hashPassword(password, saltHex) {
  const salt = saltHex ? Uint8Array.from(saltHex.match(/../g).map((h) => parseInt(h, 16))) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: PBKDF2_ITER, hash: 'SHA-256' }, key, 256);
  const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `pbkdf2$${PBKDF2_ITER}$${hex(salt)}$${hex(bits)}`;
}
export async function checkPassword(password, stored) {
  const [, , salt, want] = (stored || '').split('$');
  if (!salt || !want) return false;
  const got = (await hashPassword(password, salt)).split('$')[3];
  if (got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ want.charCodeAt(i);
  return diff === 0;
}

const iso = (ms) => new Date(ms).toISOString();

// GoTrue `User` object
export function gotrueUser(u) {
  const created = iso(u.created_at);
  return {
    id: u.uuid,
    aud: 'authenticated',
    role: 'authenticated',
    email: u.email,
    email_confirmed_at: created,
    invited_at: null,
    phone: '',
    phone_confirmed_at: null,
    confirmation_sent_at: null,
    confirmed_at: created,
    recovery_sent_at: null,
    new_email: null,
    email_change_sent_at: null,
    new_phone: null,
    phone_change_sent_at: null,
    reauthentication_sent_at: null,
    last_sign_in_at: iso(u.last_sign_in_at || u.created_at),
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: u.name ? { name: u.name } : {},
    factors: null,
    identities: [],
    created_at: created,
    updated_at: iso(u.updated_at || u.created_at),
    banned_until: null,
    deleted_at: null,
  };
}

export async function issueTokens(env, user, sessionId) {
  const now = Math.floor(Date.now() / 1000);
  sessionId = sessionId || crypto.randomUUID();
  const access = await signJwt({
    aud: 'authenticated', exp: now + ACCESS_TTL, iat: now, iss: 'appflowy-cf', sub: user.uuid,
    email: user.email, phone: '', app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: {}, role: 'authenticated', aal: 'aal1',
    amr: [{ method: 'password', timestamp: now }], session_id: sessionId,
  }, env.JWT_SECRET);
  const refresh = b64url(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.prepare('INSERT INTO refresh_tokens (token_hash, uid, session_id, expires_at) VALUES (?, ?, ?, ?)')
    .bind(await sha256Hex(refresh), user.uid, sessionId, now + REFRESH_TTL).run();
  await env.DB.prepare('UPDATE users SET last_sign_in_at = ? WHERE uid = ?').bind(Date.now(), user.uid).run();
  return {
    access_token: access,
    token_type: 'bearer',
    expires_in: ACCESS_TTL,
    expires_at: now + ACCESS_TTL,
    refresh_token: refresh,
    user: gotrueUser(user),
    provider_access_token: null,
    provider_refresh_token: null,
  };
}

// Returns the user for a valid refresh token and revokes it (rotation).
export async function useRefreshToken(env, token) {
  const hash = await sha256Hex(token || '');
  const row = await env.DB.prepare('SELECT * FROM refresh_tokens WHERE token_hash = ?').bind(hash).first();
  if (!row || row.revoked || row.expires_at < Math.floor(Date.now() / 1000)) return null;
  await env.DB.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ?').bind(hash).run();
  const user = await env.DB.prepare('SELECT * FROM users WHERE uid = ?').bind(row.uid).first();
  return user ? { user, sessionId: row.session_id } : null;
}

export async function userFromAccessToken(env, token) {
  const claims = await verifyJwt(token, env.JWT_SECRET);
  if (!claims) return null;
  return env.DB.prepare('SELECT * FROM users WHERE uuid = ?').bind(claims.sub).first();
}
