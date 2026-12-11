// Minimal bincode (v1, fixint, little-endian) reader/writer: the encoding
// AppFlowy's Rust client uses for realtime messages (collab-rt-entity) and
// for collab params (database-entity). Strings/bytes/vecs/maps carry a u64
// length, enum variants a u32 index, Option a u8 tag.

const te = new TextEncoder();
const td = new TextDecoder();

export class Writer {
  constructor() {
    this.buf = new Uint8Array(256);
    this.view = new DataView(this.buf.buffer);
    this.pos = 0;
  }
  ensure(n) {
    if (this.pos + n <= this.buf.length) return;
    let size = this.buf.length * 2;
    while (size < this.pos + n) size *= 2;
    const next = new Uint8Array(size);
    next.set(this.buf.subarray(0, this.pos));
    this.buf = next;
    this.view = new DataView(next.buffer);
  }
  u8(v) { this.ensure(1); this.view.setUint8(this.pos, v); this.pos += 1; return this; }
  u32(v) { this.ensure(4); this.view.setUint32(this.pos, v, true); this.pos += 4; return this; }
  i32(v) { this.ensure(4); this.view.setInt32(this.pos, v, true); this.pos += 4; return this; }
  u64(v) { this.ensure(8); this.view.setBigUint64(this.pos, BigInt(v), true); this.pos += 8; return this; }
  i64(v) { this.ensure(8); this.view.setBigInt64(this.pos, BigInt(v), true); this.pos += 8; return this; }
  bytes(b) { this.u64(b.length); this.ensure(b.length); this.buf.set(b, this.pos); this.pos += b.length; return this; }
  str(s) { return this.bytes(te.encode(s)); }
  finish() { return this.buf.slice(0, this.pos); }
}

export class Reader {
  constructor(data) {
    this.buf = data instanceof Uint8Array ? data : new Uint8Array(data);
    this.view = new DataView(this.buf.buffer, this.buf.byteOffset, this.buf.byteLength);
    this.pos = 0;
  }
  need(n) {
    if (this.pos + n > this.buf.length) throw new Error('bincode: unexpected end of data');
  }
  u8() { this.need(1); const v = this.view.getUint8(this.pos); this.pos += 1; return v; }
  u32() { this.need(4); const v = this.view.getUint32(this.pos, true); this.pos += 4; return v; }
  i32() { this.need(4); const v = this.view.getInt32(this.pos, true); this.pos += 4; return v; }
  // u64/i64 are returned as Number: message ids and uids stay far below 2^53.
  u64() { this.need(8); const v = this.view.getBigUint64(this.pos, true); this.pos += 8; return Number(v); }
  i64() { this.need(8); const v = this.view.getBigInt64(this.pos, true); this.pos += 8; return Number(v); }
  len() { return this.u64(); }
  bytes() { const n = this.len(); this.need(n); const b = this.buf.slice(this.pos, this.pos + n); this.pos += n; return b; }
  str() { return td.decode(this.bytes()); }
}
