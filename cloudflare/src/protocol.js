// AppFlowy realtime protocol, wire-compatible with collab-rt-entity and
// collab-rt-protocol (AppFlowy-Cloud rev 592f644, pinned by this fork).
//
//   websocket binary frame = bincode(RealtimeMessage)
//   collab message payload  = a sequence of y-protocol messages (lib0 varint)

import { Reader, Writer } from './bincode.js';

// ---------------------------------------------------------------- origins
// enum CollabOrigin { Client(CollabClient{uid:i64, device_id:String}), Server, Empty }
export const ORIGIN_SERVER = { kind: 'server' };
export const ORIGIN_EMPTY = { kind: 'empty' };

function readOrigin(r) {
  const v = r.u32();
  if (v === 0) return { kind: 'client', uid: r.i64(), deviceId: r.str() };
  if (v === 1) return ORIGIN_SERVER;
  if (v === 2) return ORIGIN_EMPTY;
  throw new Error('bad CollabOrigin ' + v);
}
function writeOrigin(w, o) {
  if (o.kind === 'client') { w.u32(0).i64(o.uid).str(o.deviceId); return; }
  w.u32(o.kind === 'server' ? 1 : 2);
}
export function sameOrigin(a, b) {
  if (a.kind !== b.kind) return false;
  return a.kind !== 'client' || (a.uid === b.uid && a.deviceId === b.deviceId);
}

// ------------------------------------------------------ client messages
// enum ClientCollabMessage {
//   0 ClientInitSync{data: InitSync}, 1 ClientUpdateSync{data: UpdateSync},
//   2 ServerInitSync(ServerInit), 3 ClientAwarenessSync(UpdateSync),
//   4 ClientCollabStateCheck(CollabStateCheck) }
const CLIENT_KINDS = ['init', 'update', 'serverInit', 'awareness', 'check'];

function readClientCollabMessage(r) {
  const v = r.u32();
  const kind = CLIENT_KINDS[v];
  if (!kind) throw new Error('bad ClientCollabMessage ' + v);
  const origin = readOrigin(r);
  const objectId = r.str();
  if (kind === 'init') {
    const collabType = r.i32();
    const workspaceId = r.str();
    const msgId = r.u64();
    const payload = r.bytes();
    return { kind, origin, objectId, collabType, workspaceId, msgId, payload };
  }
  const msgId = r.u64();
  const payload = kind === 'check' ? new Uint8Array(0) : r.bytes();
  return { kind, origin, objectId, msgId, payload };
}

// enum RealtimeMessage { 0 Collab, 1 User, 2 System, 3 ClientCollabV1, 4 ClientCollabV2, 5 ServerCollabV1 }
// Returns { type, messages: [{objectId, msgs:[...]}] } for client collab frames.
export function decodeRealtimeMessage(data) {
  const r = new Reader(data);
  const v = r.u32();
  if (v === 4) {
    const n = r.len();
    const groups = [];
    for (let i = 0; i < n; i++) {
      const objectId = r.str();
      const m = r.len();
      const msgs = [];
      for (let j = 0; j < m; j++) msgs.push(readClientCollabMessage(r));
      groups.push({ objectId, msgs });
    }
    return { type: 'collab', groups };
  }
  if (v === 3) {
    const n = r.len();
    const byObject = new Map();
    for (let i = 0; i < n; i++) {
      const msg = readClientCollabMessage(r);
      if (!byObject.has(msg.objectId)) byObject.set(msg.objectId, []);
      byObject.get(msg.objectId).push(msg);
    }
    return { type: 'collab', groups: [...byObject].map(([objectId, msgs]) => ({ objectId, msgs })) };
  }
  return { type: ['collab-v0', 'user', 'system'][v] || 'unknown' };
}

// ------------------------------------------------------ server messages
// enum ServerCollabMessage { 0 ClientAck(CollabAck), 1 ServerInitSync(ServerInit),
//                            2 AwarenessSync(AwarenessSync), 3 ServerBroadcast(BroadcastSync) }
// CollabAck { origin, object_id, meta: AckMeta{data:String, msg_id:u64}, payload, code:u8, msg_id:u64, seq_num:u32 }
// BroadcastSync { origin, object_id, payload, seq_num:u32 }
// AwarenessSync { object_id, payload, origin }
function writeServerMessage(w, m) {
  switch (m.kind) {
    case 'ack':
      w.u32(0);
      writeOrigin(w, m.origin);
      w.str(m.objectId);
      w.str('').u64(m.msgId); // deprecated AckMeta
      w.bytes(m.payload || new Uint8Array(0));
      w.u8(m.code || 0);
      w.u64(m.msgId);
      w.u32(m.seqNum >>> 0);
      return;
    case 'broadcast':
      w.u32(3);
      writeOrigin(w, m.origin);
      w.str(m.objectId);
      w.bytes(m.payload);
      w.u32(m.seqNum >>> 0);
      return;
    case 'awareness':
      w.u32(2);
      w.str(m.objectId);
      w.bytes(m.payload);
      writeOrigin(w, m.origin);
      return;
    default:
      throw new Error('unknown server message ' + m.kind);
  }
}

export function encodeServerMessages(msgs) {
  const w = new Writer();
  w.u32(5).u64(msgs.length);
  for (const m of msgs) writeServerMessage(w, m);
  return w.finish();
}

// SystemMessage { 0 RateLimit(u32), 1 KickOff, 2 DuplicateConnection }
export function encodeSystemMessage(kind) {
  return new Writer().u32(2).u32(kind === 'kickoff' ? 1 : 2).finish();
}

export const ACK = { SUCCESS: 0, CANNOT_APPLY: 1, RETRY: 2, INTERNAL: 3, ENCODE_FAIL: 4, MISS_UPDATE: 5 };

// ------------------------------------------------------- y-protocol (lib0)
class VarReader {
  constructor(buf) { this.buf = buf; this.pos = 0; }
  done() { return this.pos >= this.buf.length; }
  uint() {
    let num = 0, mult = 1;
    for (;;) {
      if (this.pos >= this.buf.length) throw new Error('varint: end of buffer');
      const b = this.buf[this.pos++];
      num += (b & 0x7f) * mult;
      if (b < 0x80) return num;
      mult *= 128;
      if (mult > 2 ** 53) throw new Error('varint too long');
    }
  }
  buf8() {
    const n = this.uint();
    if (this.pos + n > this.buf.length) throw new Error('varbuf: end of buffer');
    const out = this.buf.subarray(this.pos, this.pos + n);
    this.pos += n;
    return out;
  }
  str() { return new TextDecoder().decode(this.buf8()); }
}

class VarWriter {
  constructor() { this.parts = []; this.size = 0; }
  uint(n) {
    const bytes = [];
    while (n > 0x7f) { bytes.push((n % 128) | 0x80); n = Math.floor(n / 128); }
    bytes.push(n);
    this.push(Uint8Array.from(bytes));
    return this;
  }
  buf8(b) { this.uint(b.length); this.push(b); return this; }
  push(b) { this.parts.push(b); this.size += b.length; }
  finish() {
    const out = new Uint8Array(this.size);
    let o = 0;
    for (const p of this.parts) { out.set(p, o); o += p.length; }
    return out;
  }
}

// Decodes a payload into [{type:'step1'|'step2'|'update', data} | {type:'awareness', data} | {type:'auth'|'custom'}]
export function decodeYMessages(payload) {
  const r = new VarReader(payload);
  const out = [];
  while (!r.done()) {
    const tag = r.uint();
    if (tag === 0) {
      const sub = r.uint();
      const data = r.buf8();
      out.push({ type: ['step1', 'step2', 'update'][sub] || 'invalid', data });
    } else if (tag === 1) {
      out.push({ type: 'awareness', data: r.buf8() });
    } else if (tag === 2) {
      const perm = r.uint();
      out.push({ type: 'auth', denied: perm === 0 ? r.str() : null });
    } else if (tag === 3) {
      r.uint();
      r.buf8();
      out.push({ type: 'custom' });
    } else {
      throw new Error('unknown y-protocol tag ' + tag);
    }
  }
  return out;
}

export function encodeSync(sub, data, w = new VarWriter()) {
  const code = { step1: 0, step2: 1, update: 2 }[sub];
  return w.uint(0).uint(code).buf8(data);
}
export function encodeAwareness(data) {
  return new VarWriter().uint(1).buf8(data).finish();
}
export { VarWriter };

// State vector (v1): varuint count, then (client, clock) pairs.
export function decodeStateVector(sv) {
  const r = new VarReader(sv);
  const map = new Map();
  if (r.done()) return map;
  const n = r.uint();
  for (let i = 0; i < n; i++) map.set(r.uint(), r.uint());
  return map;
}
export function stateVectorsEqual(a, b) {
  const ma = decodeStateVector(a), mb = decodeStateVector(b);
  const keys = new Set([...ma.keys(), ...mb.keys()]);
  for (const k of keys) if ((ma.get(k) || 0) !== (mb.get(k) || 0)) return false;
  return true;
}

// -------------------------------------------------- collab params (HTTP)
// EncodedCollab { state_vector: Bytes, doc_state: Bytes, version: u8 (0 = v1) } (bincode)
export function decodeEncodedCollab(bytes) {
  const r = new Reader(bytes);
  const stateVector = r.bytes();
  const docState = r.bytes();
  const version = r.pos < r.buf.length ? r.u8() : 0;
  return { stateVector, docState, version };
}
// CreateCollabParams { workspace_id: String, object_id: String, encoded_collab_v1: Vec<u8>, collab_type: i32 }
export function decodeCreateCollabParams(bytes) {
  const r = new Reader(bytes);
  return { workspaceId: r.str(), objectId: r.str(), encodedCollab: r.bytes(), collabType: r.i32() };
}
// BatchCreateCollabParams { workspace_id: String, params_list: Vec<CollabParams{object_id, encoded_collab_v1, collab_type}> }
export function decodeBatchCreateCollabParams(bytes) {
  const r = new Reader(bytes);
  const workspaceId = r.str();
  const n = r.len();
  const list = [];
  for (let i = 0; i < n; i++) list.push({ objectId: r.str(), encodedCollab: r.bytes(), collabType: r.i32() });
  return { workspaceId, list };
}
