# AppFlowy Cloud on Cloudflare (proof of concept)

A Cloudflare Worker that speaks enough of the AppFlowy-Cloud API for the
AppFlowy apps to sign in and sync pages, with no server to run.

| AppFlowy-Cloud piece | Here |
|---|---|
| GoTrue (auth) | `src/auth.js`: password + refresh-token grants, HS256 JWTs, users in D1 |
| Postgres (users, workspaces) | D1 (`schema.sql`) |
| Realtime collab server + Redis | one Durable Object per workspace (`src/workspace.js`), SQLite storage |
| yrs (CRDT) | `ywasm` 0.21.3 (same yrs version as the client), `src/vendor/` |
| S3 / MinIO | R2 bucket `omnithea-files` (`src/files.js`): single and multipart uploads, download, metadata, usage |

Protocol notes: `src/protocol.js` (bincode `RealtimeMessage`, y-protocol
payloads). Pinned to the AppFlowy-Cloud revision this fork's client uses
(`592f644`).

## Deploy

```sh
npm install
npx wrangler d1 create appflowy-cf          # put the id in wrangler.jsonc
npm run db:init
npx wrangler secret put JWT_SECRET          # long random string
npx wrangler secret put ADMIN_TOKEN         # long random string
npx wrangler deploy
```

Create a user (sign-up from the app is off):

```sh
curl -X POST https://<worker>/admin/users -H "authorization: Bearer $ADMIN_TOKEN" \
  -H 'content-type: application/json' -d '{"email":"me@example.com","password":"..."}'
```

In the app: Settings → Cloud → AppFlowy Cloud (self-hosted) → `https://cloud.omnithea.app`
(the production address; the workers.dev address is turned off).

The client needs one change from this fork (`flowy-core/src/app_life_cycle.rs`):
when a new account's workspace folder does not exist on the server, the app
builds the default folder locally and syncs it up, because this server does
not generate AppFlowy's workspace template.

## Status

Working: file uploads to R2, password sign-in, token refresh, profile, workspace list/open/settings,
collab get/create/batch-create, realtime sync (init sync, updates, awareness,
broadcast with sequence numbers), persistence with update-log compaction.

Not yet: multiple workspaces on one socket, sharing/members,
publish, search, AI, magic-link / OAuth sign-in, the server's "missing update"
detection (clients recover through init sync).

`GET /admin/unhandled` lists the endpoints the apps called that are not
implemented yet.

## MCP

`POST /mcp/<token>` is a remote MCP server (Streamable HTTP, JSON responses).
Tools: list_pages, read_page, search_pages (read) and create_page, append_to_page,
replace_page, rename_page (write tokens only). Tokens: `POST /admin/mcp-tokens`
`{email, name, scope: "read"|"write"}`; stored hashed in D1.

Known issue: pages created through the MCP are stored and synced, but the desktop
sidebar only lists a new page after the app restarts (edits to existing pages
and renames show live).

## License

Derived from AppFlowy-Cloud's protocol and behavior: AGPL-3.0, like the rest
of this repository. `src/vendor/ywasm*` is MIT (y-crdt).
