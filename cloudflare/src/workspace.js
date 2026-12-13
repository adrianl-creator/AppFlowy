// One Durable Object per workspace: holds every collab (page, folder, database...)
// of the workspace as a yrs document, persists it in the object's SQLite storage,
// and runs AppFlowy's realtime sync for the devices connected to the workspace.
//
// Mirrors services/appflowy-collaborate/src/group/group_init.rs (CollabGroup):
//  - every client message gets one CollabAck (with the y-protocol reply as payload)
//  - SyncStep1(sv)          -> SyncStep2(diff) + SyncStep1(server sv)
//  - Update / SyncStep2     -> apply, broadcast to the other subscribers with seq_num+1
//  - Awareness              -> relay to the other subscribers

import { DurableObject } from 'cloudflare:workers';
import * as Y from './yrs.js';
import {
  ACK, ORIGIN_EMPTY, ORIGIN_SERVER, decodeEncodedCollab, decodeRealtimeMessage,
  decodeYMessages, encodeAwareness, encodeServerMessages, encodeSync, sameOrigin,
  stateVectorsEqual, VarWriter,
} from './protocol.js';
import { Writer } from './bincode.js';
import * as D from './document.js';

const FOLDER = 3;
const DOCUMENT = 0;

const SNAPSHOT_EVERY = 100; // compact the update log after this many updates
const IDLE_UNLOAD_MS = 10 * 60 * 1000;

export class WorkspaceRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS collab (
      oid TEXT PRIMARY KEY, ctype INTEGER NOT NULL, doc BLOB NOT NULL, updated_at INTEGER NOT NULL)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS updates (
      id INTEGER PRIMARY KEY AUTOINCREMENT, oid TEXT NOT NULL, data BLOB NOT NULL)`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS updates_oid ON updates(oid)`);
    this.docs = new Map(); // oid -> { doc, ctype, seq, subs:Set<conn>, logCount, lastUsed }
    this.conns = new Set(); // { ws, uid, deviceId }
  }

  // ------------------------------------------------------------ storage
  exists(oid) {
    if (this.docs.has(oid)) return true;
    return this.sql.exec('SELECT 1 FROM collab WHERE oid = ? UNION SELECT 1 FROM updates WHERE oid = ? LIMIT 1', oid, oid)
      .toArray().length > 0;
  }

  load(oid, ctype) {
    let entry = this.docs.get(oid);
    if (entry) { entry.lastUsed = Date.now(); return entry; }
    const doc = new Y.YDoc({});
    const row = this.sql.exec('SELECT ctype, doc FROM collab WHERE oid = ?', oid).toArray()[0];
    if (row) Y.applyUpdate(doc, new Uint8Array(row.doc), null);
    const logs = this.sql.exec('SELECT data FROM updates WHERE oid = ? ORDER BY id', oid).toArray();
    for (const l of logs) Y.applyUpdate(doc, new Uint8Array(l.data), null);
    entry = {
      doc,
      ctype: row ? row.ctype : (ctype ?? 6),
      seq: 0,
      subs: new Set(),
      logCount: logs.length,
      persisted: !!row || logs.length > 0,
      lastUsed: Date.now(),
    };
    this.docs.set(oid, entry);
    return entry;
  }

  snapshot(oid, entry) {
    const state = Y.encodeStateAsUpdate(entry.doc);
    this.sql.exec(
      `INSERT INTO collab (oid, ctype, doc, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(oid) DO UPDATE SET ctype = excluded.ctype, doc = excluded.doc, updated_at = excluded.updated_at`,
      oid, entry.ctype, state, Date.now());
    this.sql.exec('DELETE FROM updates WHERE oid = ?', oid);
    entry.logCount = 0;
    entry.persisted = true;
  }

  // Applies an update; returns false for an empty update (nothing to store or relay).
  // Updates are idempotent, so a repeated one is harmless to store and relay.
  applyAndPersist(oid, entry, update) {
    if (isEmptyUpdate(update)) return false;
    Y.applyUpdate(entry.doc, update, null);
    if (!entry.persisted) { this.snapshot(oid, entry); return true; }
    this.sql.exec('INSERT INTO updates (oid, data) VALUES (?, ?)', oid, update);
    entry.logCount += 1;
    if (entry.logCount >= SNAPSHOT_EVERY) this.snapshot(oid, entry);
    return true;
  }

  encoded(entry) {
    return {
      state_vector: Array.from(Y.encodeStateVector(entry.doc)),
      doc_state: Array.from(Y.encodeStateAsUpdate(entry.doc)),
      version: 0,
    };
  }

  // ---------------------------------------------------------- HTTP (internal)
  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path === '/ws') return this.acceptSocket(request);
    try {
      if (path === '/collab/get') {
        const oid = url.searchParams.get('oid');
        if (!this.exists(oid)) {
          if (url.searchParams.get('init') !== 'workspace_database') return Response.json({ notFound: true });
          // { data: { databases: [] } }, what collab-database's WorkspaceDatabase requires
          const entry = this.load(oid, 2);
          entry.doc.getMap('data').set('databases', new Y.YArray(), undefined);
          this.snapshot(oid, entry);
        }
        const entry = this.load(oid);
        return Response.json({ ...this.encoded(entry), object_id: oid });
      }
      if (path === '/collab/batch_get') {
        const { items } = await request.json();
        const out = {};
        for (const { object_id } of items) {
          if (!this.exists(object_id)) { out[object_id] = { Failed: { error: 'Record not found' } }; continue; }
          const entry = this.load(object_id);
          out[object_id] = { Success: { encode_collab_v1: Array.from(encodeCollabBincode(entry.doc)) } };
        }
        return Response.json(out);
      }
      if (path === '/collab/put') {
        // body: [{oid, ctype, encoded: bincode EncodedCollab bytes as array}]
        const { items } = await request.json();
        for (const it of items) {
          const enc = decodeEncodedCollab(new Uint8Array(it.encoded));
          const entry = this.load(it.oid, it.ctype);
          if (it.ctype != null) entry.ctype = it.ctype;
          if (enc.version !== 0) throw new Error('v2 encoded collab not supported');
          const changed = this.applyAndPersist(it.oid, entry, enc.docState);
          if (changed) this.broadcastUpdate(it.oid, entry, enc.docState, ORIGIN_SERVER);
        }
        return Response.json({ ok: true });
      }
      if (path === '/collab/delete') {
        const oid = url.searchParams.get('oid');
        this.docs.delete(oid);
        this.sql.exec('DELETE FROM collab WHERE oid = ?', oid);
        this.sql.exec('DELETE FROM updates WHERE oid = ?', oid);
        return Response.json({ ok: true });
      }
      if (path === '/realtime/post') {
        // A websocket frame too large for the socket, sent over HTTP by device `device`.
        const deviceId = url.searchParams.get('device');
        const uid = Number(url.searchParams.get('uid'));
        const data = new Uint8Array(await request.arrayBuffer());
        const conn = [...this.conns].find((c) => c.deviceId === deviceId && c.uid === uid)
          || { ws: null, uid, deviceId };
        this.onFrame(conn, data);
        return Response.json({ ok: true });
      }
      if (path === '/doc/op') {
        return Response.json(await this.docOp(await request.json()));
      }
      if (path === '/restart') {
        // Live rooms keep running the code they started with; this resets one after a deploy.
        // Connected apps reconnect by themselves.
        setTimeout(() => this.ctx.abort('restart after deploy'), 50);
        return Response.json({ restarting: true });
      }
      if (path === '/selftest') {
        const d = new Y.YDoc({});
        return Response.json({ sv: Array.from(Y.encodeStateVector(d)), state: Array.from(Y.encodeStateAsUpdate(d)) });
      }
      if (path === '/stats') {
        const collabs = this.sql.exec('SELECT oid, ctype, length(doc) AS size, updated_at FROM collab').toArray();
        const pending = this.sql.exec('SELECT oid, count(*) AS n FROM updates GROUP BY oid').toArray();
        return Response.json({
          connections: [...this.conns].map((c) => ({ uid: c.uid, device: c.deviceId, subs: c.subs.size })),
          loaded: [...this.docs].map(([oid, e]) => ({ oid, ctype: e.ctype, seq: e.seq, subs: e.subs.size })),
          collabs, pending,
        });
      }
      return new Response('not found', { status: 404 });
    } catch (err) {
      console.error('room error', path, err && err.stack || err);
      return Response.json({ error: String(err && err.message || err) }, { status: 500 });
    }
  }

  // ------------------------------------------------------- server-side edits
  // Runs fn(doc) on a collab, then stores and broadcasts the resulting update like a
  // client edit, so open apps see the change live.
  mutate(oid, ctype, fn) {
    const entry = this.load(oid, ctype);
    if (entry.ctype === 6 && ctype != null) entry.ctype = ctype;
    const before = Y.encodeStateVector(entry.doc);
    const result = fn(entry.doc);
    const update = Y.encodeStateAsUpdate(entry.doc, before);
    if (!isEmptyUpdate(update)) {
      if (!entry.persisted) this.snapshot(oid, entry);
      else {
        this.sql.exec('INSERT INTO updates (oid, data) VALUES (?, ?)', oid, update);
        entry.logCount += 1;
        if (entry.logCount >= SNAPSHOT_EVERY) this.snapshot(oid, entry);
      }
      // Sent as a pseudo device: the client applies server-origin broadcasts to its doc
      // but its sidebar only refreshed live for client-origin updates in testing.
      this.broadcastUpdate(oid, entry, update, { kind: 'client', uid: this.editorUid || 0, deviceId: 'omnithea-server' });
    }
    return result;
  }

  async docOp(req) {
    const ws = req.workspace_id;
    this.editorUid = req.uid;
    if (!this.exists(ws)) throw new Error('workspace folder not found: open the workspace in the app once');
    const folder = () => this.load(ws, FOLDER).doc;
    const views = () => D.listViews(folder());
    const view = (id) => {
      const v = views().find((x) => x.id === id);
      if (!v) throw new Error(`page ${id} not found`);
      return v;
    };
    switch (req.op) {
      case 'list_pages':
        return { pages: views() };
      case 'read_page': {
        const v = view(req.page_id);
        if (v.layout !== 'document') return { page: v, markdown: null, note: `this page is a ${v.layout}, not a document` };
        if (!this.exists(v.id)) return { page: v, markdown: '' };
        return { page: v, markdown: D.documentToMarkdown(this.load(v.id, DOCUMENT).doc) };
      }
      case 'search_pages': {
        const q = String(req.query || '').toLowerCase();
        const hits = [];
        for (const v of views()) {
          let snippet = null;
          if (v.name.toLowerCase().includes(q)) snippet = v.name;
          else if (v.layout === 'document' && this.exists(v.id)) {
            const md = D.documentToMarkdown(this.load(v.id, DOCUMENT).doc);
            const i = md.toLowerCase().indexOf(q);
            if (i >= 0) snippet = md.slice(Math.max(0, i - 60), i + 120).replace(/\n/g, ' ');
          }
          if (snippet !== null) hits.push({ ...v, snippet });
          if (hits.length >= 25) break;
        }
        return { results: hits };
      }
      case 'create_page': {
        const all = views();
        let parentId = req.parent_id;
        if (parentId) view(parentId);
        else parentId = D.folderJson(folder()).meta.current_workspace;
        const id = crypto.randomUUID();
        this.mutate(id, DOCUMENT, (doc) => D.writeNewDocument(doc, req.markdown || ''));
        this.mutate(ws, FOLDER, (doc) => D.addView(doc, { id, parentId, name: req.title || 'Untitled', uid: req.uid, icon: req.icon || '' }));
        return { page_id: id, parent_id: parentId, sibling_count: all.filter((v) => v.parent_id === parentId).length + 1 };
      }
      case 'append_to_page': {
        const v = view(req.page_id);
        if (v.layout !== 'document') throw new Error('only document pages can be edited as text');
        const n = this.mutate(v.id, DOCUMENT, (doc) => (this.exists(v.id) && doc.getMap('data').get('document', undefined)
          ? D.appendToDocument(doc, req.markdown) : (D.writeNewDocument(doc, req.markdown), 1)));
        return { page_id: v.id, blocks_added: n };
      }
      case 'replace_page': {
        const v = view(req.page_id);
        if (v.layout !== 'document') throw new Error('only document pages can be edited as text');
        this.mutate(v.id, DOCUMENT, (doc) => D.replaceDocument(doc, req.markdown || ''));
        return { page_id: v.id };
      }
      case 'rename_page': {
        view(req.page_id);
        this.mutate(ws, FOLDER, (doc) => D.renameView(doc, req.page_id, req.name, req.uid));
        return { page_id: req.page_id, name: req.name };
      }
      default:
        throw new Error('unknown op ' + req.op);
    }
  }

  // ---------------------------------------------------------- websocket
  acceptSocket(request) {
    const uid = Number(request.headers.get('x-af-uid'));
    const deviceId = request.headers.get('x-af-device') || '';
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();
    // Newer compatibility dates deliver binary frames as Blob by default.
    try { server.binaryType = 'arraybuffer'; } catch {}
    const conn = { ws: server, uid, deviceId, subs: new Set() };

    // AppFlowy allows one connection per device: drop an older one.
    for (const other of this.conns) {
      if (other.uid === uid && other.deviceId === deviceId) this.dropConn(other, 'duplicate');
    }
    this.conns.add(conn);
    // Frames are processed strictly in order (a Blob needs an async read).
    let queue = Promise.resolve();
    server.addEventListener('message', (ev) => {
      if (typeof ev.data === 'string') return;
      queue = queue.then(async () => {
        const data = ev.data instanceof ArrayBuffer ? ev.data : await ev.data.arrayBuffer();
        this.onFrame(conn, new Uint8Array(data));
      }).catch((err) => {
        console.error('frame error', err && err.stack || err);
        if (this.env.DEBUG_ERRORS === 'true') try { server.send('ERR ' + (err && err.stack || err)); } catch {}
      });
    });
    const close = () => this.dropConn(conn);
    server.addEventListener('close', close);
    server.addEventListener('error', close);
    this.scheduleIdleCheck();
    return new Response(null, { status: 101, webSocket: client });
  }

  dropConn(conn, reason) {
    if (!this.conns.delete(conn)) return;
    for (const oid of conn.subs) this.docs.get(oid)?.subs.delete(conn);
    if (reason && conn.ws) {
      try { conn.ws.close(1000, reason); } catch {}
    }
  }

  send(conn, msgs) {
    if (!conn.ws || !msgs.length) return;
    try { conn.ws.send(encodeServerMessages(msgs)); } catch (err) { this.dropConn(conn); }
  }

  onFrame(conn, data) {
    const msg = decodeRealtimeMessage(data);
    if (msg.type !== 'collab') return;
    const replies = [];
    for (const { objectId, msgs } of msg.groups) {
      for (const m of msgs) {
        const ack = this.handleClientMessage(conn, objectId, m);
        if (ack) replies.push(ack);
      }
    }
    this.send(conn, replies);
  }

  handleClientMessage(conn, oid, m) {
    const entry = this.load(oid, m.kind === 'init' ? m.collabType : undefined);
    if (m.kind === 'init' && entry.ctype === 6) entry.ctype = m.collabType;
    if (!entry.subs.has(conn)) {
      entry.subs.add(conn);
      conn.subs.add(oid);
    }
    const seqBefore = entry.seq;
    const ack = { kind: 'ack', origin: m.origin, objectId: oid, msgId: m.msgId, seqNum: seqBefore, code: ACK.SUCCESS };
    if (!m.payload.length) return ack; // ping / state check

    ack.origin = ORIGIN_SERVER;
    let replyPayload = null;
    try {
      for (const y of decodeYMessages(m.payload)) {
        let reply = null;
        if (y.type === 'step1') {
          const serverSv = Y.encodeStateVector(entry.doc);
          if (!stateVectorsEqual(serverSv, y.data)) {
            const w = new VarWriter();
            encodeSync('step2', Y.encodeStateAsUpdate(entry.doc, y.data), w);
            encodeSync('step1', serverSv, w);
            reply = w.finish();
          }
        } else if (y.type === 'step2' || y.type === 'update') {
          const changed = this.applyAndPersist(oid, entry, y.data);
          if (changed) this.broadcastUpdate(oid, entry, y.data, m.origin);
        } else if (y.type === 'awareness') {
          this.broadcast(oid, entry, m.origin, {
            kind: 'awareness', objectId: oid, payload: encodeAwareness(y.data), origin: ORIGIN_EMPTY,
          });
        }
        if (replyPayload === null && reply) replyPayload = reply;
      }
    } catch (err) {
      console.error('apply failed', oid, err && err.message || err);
      ack.code = ACK.CANNOT_APPLY;
      return ack;
    }
    if (replyPayload) ack.payload = replyPayload;
    return ack;
  }

  broadcastUpdate(oid, entry, update, origin) {
    entry.seq += 1;
    const payload = encodeSync('update', update).finish();
    this.broadcast(oid, entry, origin, { kind: 'broadcast', origin, objectId: oid, payload, seqNum: entry.seq });
  }

  broadcast(oid, entry, origin, msg) {
    for (const sub of entry.subs) {
      if (sameOrigin({ kind: 'client', uid: sub.uid, deviceId: sub.deviceId }, origin)) continue;
      this.send(sub, [msg]);
    }
  }

  // --------------------------------------------------------- housekeeping
  scheduleIdleCheck() {
    this.ctx.storage.getAlarm().then((t) => {
      if (!t) this.ctx.storage.setAlarm(Date.now() + IDLE_UNLOAD_MS);
    });
  }

  async alarm() {
    const now = Date.now();
    for (const [oid, entry] of this.docs) {
      if (entry.subs.size === 0 && now - entry.lastUsed > IDLE_UNLOAD_MS) {
        if (entry.logCount > 0) this.snapshot(oid, entry);
        entry.doc.free?.();
        this.docs.delete(oid);
      }
    }
    if (this.docs.size || this.conns.size) this.ctx.storage.setAlarm(now + IDLE_UNLOAD_MS);
  }
}

// A v1 update with no structs and an empty delete set is encoded as [0, 0].
function isEmptyUpdate(update) {
  return update.length === 0 || (update.length === 2 && update[0] === 0 && update[1] === 0);
}

// bincode EncodedCollab v1 for batch query results
function encodeCollabBincode(doc) {
  return new Writer().bytes(Y.encodeStateVector(doc)).bytes(Y.encodeStateAsUpdate(doc)).u8(0).finish();
}
