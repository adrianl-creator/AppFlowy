// Remote MCP server (Streamable HTTP, JSON responses) at /mcp/<token>.
// The token decides the user and whether writes are allowed. Pages are read and
// written through the workspace Durable Object, so open apps update live.

import { sha256Hex } from './auth.js';

const PROTOCOL = '2025-06-18';

const TOOLS = [
  {
    name: 'list_pages',
    description: 'List every page in the Omnithea workspace as a tree (id, name, parent, type, path).',
    inputSchema: { type: 'object', properties: {} },
    write: false,
  },
  {
    name: 'read_page',
    description: 'Read a document page as Markdown.',
    inputSchema: { type: 'object', properties: { page_id: { type: 'string' } }, required: ['page_id'] },
    write: false,
  },
  {
    name: 'search_pages',
    description: 'Find pages whose title or text contains the query (case-insensitive).',
    inputSchema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
    write: false,
  },
  {
    name: 'create_page',
    description: 'Create a document page from Markdown (headings, lists, to-dos, quotes, code, dividers, links, **bold**, *italic*). Without parent_id it goes at the top level.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        markdown: { type: 'string' },
        parent_id: { type: 'string', description: 'Page to nest under (from list_pages).' },
        icon_emoji: { type: 'string' },
      },
      required: ['title'],
    },
    write: true,
  },
  {
    name: 'append_to_page',
    description: 'Add Markdown blocks to the end of a document page.',
    inputSchema: { type: 'object', properties: { page_id: { type: 'string' }, markdown: { type: 'string' } }, required: ['page_id', 'markdown'] },
    write: true,
  },
  {
    name: 'replace_page',
    description: 'Replace the whole body of a document page with Markdown.',
    inputSchema: { type: 'object', properties: { page_id: { type: 'string' }, markdown: { type: 'string' } }, required: ['page_id', 'markdown'] },
    write: true,
  },
  {
    name: 'rename_page',
    description: 'Rename a page.',
    inputSchema: { type: 'object', properties: { page_id: { type: 'string' }, name: { type: 'string' } }, required: ['page_id', 'name'] },
    write: true,
  },
];

const rpcResult = (id, result) => Response.json({ jsonrpc: '2.0', id, result });
const rpcError = (id, code, message) => Response.json({ jsonrpc: '2.0', id, error: { code, message } });

export async function tokenUser(env, token) {
  if (!token) return null;
  const row = await env.DB.prepare('SELECT * FROM mcp_tokens WHERE token_hash = ? AND revoked = 0').bind(await sha256Hex(token)).first();
  if (!row) return null;
  const user = await env.DB.prepare('SELECT * FROM users WHERE uid = ?').bind(row.uid).first();
  return user ? { user, scope: row.scope, tokenName: row.name } : null;
}

export async function handleMcp(request, env, token, roomFor) {
  if (request.method === 'GET') return new Response('Omnithea MCP: POST JSON-RPC here.\n', { status: 405, headers: { allow: 'POST' } });
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  const auth = await tokenUser(env, token);
  if (!auth) return new Response('unauthorized', { status: 401 });
  let msg;
  try { msg = await request.json(); } catch { return rpcError(null, -32700, 'parse error'); }
  if (Array.isArray(msg)) return rpcError(null, -32600, 'batches are not supported');
  const { id, method, params } = msg;
  if (id === undefined || id === null) return new Response(null, { status: 202 }); // notification

  if (method === 'initialize') {
    return rpcResult(id, {
      protocolVersion: params?.protocolVersion || PROTOCOL,
      capabilities: { tools: {} },
      serverInfo: { name: 'omnithea', version: '0.1.0' },
      instructions: 'Omnithea is an AppFlowy workspace. Use list_pages to find page ids, read_page to read, and the write tools to create or edit pages. Changes appear live in the apps.',
    });
  }
  if (method === 'ping') return rpcResult(id, {});
  if (method === 'tools/list') {
    const tools = TOOLS.filter((t) => auth.scope === 'write' || !t.write).map(({ write, ...t }) => t);
    return rpcResult(id, { tools });
  }
  if (method === 'tools/call') {
    const tool = TOOLS.find((t) => t.name === params?.name);
    if (!tool) return rpcError(id, -32602, `unknown tool ${params?.name}`);
    if (tool.write && auth.scope !== 'write') return rpcResult(id, { isError: true, content: [{ type: 'text', text: 'This token is read-only.' }] });
    const args = params.arguments || {};
    try {
      const workspaceId = auth.user.latest_workspace_id;
      const res = await roomFor(workspaceId).fetch('https://room/doc/op', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...args, icon: args.icon_emoji ? JSON.stringify({ ty: 0, value: args.icon_emoji }) : '', op: tool.name, workspace_id: workspaceId, uid: auth.user.uid }),
      });
      const out = await res.json();
      if (!res.ok || out.error) throw new Error(out.error || `HTTP ${res.status}`);
      const text = tool.name === 'read_page' && out.markdown != null
        ? `# ${out.page.name}\n(page_id ${out.page.id}, path: ${out.page.path})\n\n${out.markdown}`
        : JSON.stringify(out, null, 2);
      return rpcResult(id, { content: [{ type: 'text', text }] });
    } catch (err) {
      return rpcResult(id, { isError: true, content: [{ type: 'text', text: String(err.message || err) }] });
    }
  }
  return rpcError(id, -32601, `method not found: ${method}`);
}
