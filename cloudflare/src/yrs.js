// yrs (the Rust CRDT AppFlowy uses) compiled to wasm: ywasm 0.21.3, the version
// matching yrs 0.21 in AppFlowy-Collab. Using the same engine as the client keeps
// every update type readable on the server (yjs cannot read yrs "move" items).
import wasmModule from './vendor/ywasm_bg.wasm';
import ywasm from './vendor/ywasm.cjs';

ywasm.__init(wasmModule);

export const { YDoc, YArray, YMap, YText, applyUpdate, encodeStateAsUpdate, encodeStateVector } = ywasm;
