let imports = {};
imports['__wbindgen_placeholder__'] = module.exports;
let wasm;
// patched for Cloudflare Workers: TextDecoder/TextEncoder are globals

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });

cachedTextDecoder.decode();

let cachedUint8Memory0 = null;

function getUint8Memory0() {
    if (cachedUint8Memory0 === null || cachedUint8Memory0.byteLength === 0) {
        cachedUint8Memory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8Memory0;
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return cachedTextDecoder.decode(getUint8Memory0().subarray(ptr, ptr + len));
}

const heap = new Array(128).fill(undefined);

heap.push(undefined, null, true, false);

let heap_next = heap.length;

function addHeapObject(obj) {
    if (heap_next === heap.length) heap.push(heap.length + 1);
    const idx = heap_next;
    heap_next = heap[idx];

    heap[idx] = obj;
    return idx;
}

function getObject(idx) { return heap[idx]; }

function dropObject(idx) {
    if (idx < 132) return;
    heap[idx] = heap_next;
    heap_next = idx;
}

function takeObject(idx) {
    const ret = getObject(idx);
    dropObject(idx);
    return ret;
}

let WASM_VECTOR_LEN = 0;

let cachedTextEncoder = new TextEncoder('utf-8');

const encodeString = (typeof cachedTextEncoder.encodeInto === 'function'
    ? function (arg, view) {
    return cachedTextEncoder.encodeInto(arg, view);
}
    : function (arg, view) {
    const buf = cachedTextEncoder.encode(arg);
    view.set(buf);
    return {
        read: arg.length,
        written: buf.length
    };
});

function passStringToWasm0(arg, malloc, realloc) {

    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8Memory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8Memory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }

    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8Memory0().subarray(ptr + offset, ptr + len);
        const ret = encodeString(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function isLikeNone(x) {
    return x === undefined || x === null;
}

let cachedInt32Memory0 = null;

function getInt32Memory0() {
    if (cachedInt32Memory0 === null || cachedInt32Memory0.byteLength === 0) {
        cachedInt32Memory0 = new Int32Array(wasm.memory.buffer);
    }
    return cachedInt32Memory0;
}

let cachedFloat64Memory0 = null;

function getFloat64Memory0() {
    if (cachedFloat64Memory0 === null || cachedFloat64Memory0.byteLength === 0) {
        cachedFloat64Memory0 = new Float64Array(wasm.memory.buffer);
    }
    return cachedFloat64Memory0;
}

function debugString(val) {
    // primitive types
    const type = typeof val;
    if (type == 'number' || type == 'boolean' || val == null) {
        return  `${val}`;
    }
    if (type == 'string') {
        return `"${val}"`;
    }
    if (type == 'symbol') {
        const description = val.description;
        if (description == null) {
            return 'Symbol';
        } else {
            return `Symbol(${description})`;
        }
    }
    if (type == 'function') {
        const name = val.name;
        if (typeof name == 'string' && name.length > 0) {
            return `Function(${name})`;
        } else {
            return 'Function';
        }
    }
    // objects
    if (Array.isArray(val)) {
        const length = val.length;
        let debug = '[';
        if (length > 0) {
            debug += debugString(val[0]);
        }
        for(let i = 1; i < length; i++) {
            debug += ', ' + debugString(val[i]);
        }
        debug += ']';
        return debug;
    }
    // Test for built-in
    const builtInMatches = /\[object ([^\]]+)\]/.exec(toString.call(val));
    let className;
    if (builtInMatches.length > 1) {
        className = builtInMatches[1];
    } else {
        // Failed to match the standard '[object ClassName]'
        return toString.call(val);
    }
    if (className == 'Object') {
        // we're a user defined class or Object
        // JSON.stringify avoids problems with cycles, and is generally much
        // easier than looping through ownProperties of `val`.
        try {
            return 'Object(' + JSON.stringify(val) + ')';
        } catch (_) {
            return 'Object';
        }
    }
    // errors
    if (val instanceof Error) {
        return `${val.name}: ${val.message}\n${val.stack}`;
    }
    // TODO we could test for more things here, like `Set`s and `Map`s.
    return className;
}

function _assertClass(instance, klass) {
    if (!(instance instanceof klass)) {
        throw new Error(`expected instance of ${klass.name}`);
    }
    return instance.ptr;
}

let stack_pointer = 128;

function addBorrowedObject(obj) {
    if (stack_pointer == 1) throw new Error('out of js stack');
    heap[--stack_pointer] = obj;
    return stack_pointer;
}

let cachedUint32Memory0 = null;

function getUint32Memory0() {
    if (cachedUint32Memory0 === null || cachedUint32Memory0.byteLength === 0) {
        cachedUint32Memory0 = new Uint32Array(wasm.memory.buffer);
    }
    return cachedUint32Memory0;
}

function passArrayJsValueToWasm0(array, malloc) {
    const ptr = malloc(array.length * 4, 4) >>> 0;
    const mem = getUint32Memory0();
    for (let i = 0; i < array.length; i++) {
        mem[ptr / 4 + i] = addHeapObject(array[i]);
    }
    WASM_VECTOR_LEN = array.length;
    return ptr;
}

let cachedBigUint64Memory0 = null;

function getBigUint64Memory0() {
    if (cachedBigUint64Memory0 === null || cachedBigUint64Memory0.byteLength === 0) {
        cachedBigUint64Memory0 = new BigUint64Array(wasm.memory.buffer);
    }
    return cachedBigUint64Memory0;
}

function passArray64ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 8, 8) >>> 0;
    getBigUint64Memory0().set(arg, ptr / 8);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}
/**
* @param {Awareness} awareness
* @param {BigUint64Array} clients
*/
module.exports.removeAwarenessStates = function(awareness, clients) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        _assertClass(awareness, Awareness);
        const ptr0 = passArray64ToWasm0(clients, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.removeAwarenessStates(retptr, awareness.__wbg_ptr, ptr0, len0);
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        if (r1) {
            throw takeObject(r0);
        }
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
};

/**
* @param {Awareness} awareness
* @param {any} clients
* @returns {Uint8Array}
*/
module.exports.encodeAwarenessUpdate = function(awareness, clients) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        _assertClass(awareness, Awareness);
        wasm.encodeAwarenessUpdate(retptr, awareness.__wbg_ptr, addHeapObject(clients));
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        var r2 = getInt32Memory0()[retptr / 4 + 2];
        if (r2) {
            throw takeObject(r1);
        }
        return takeObject(r0);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
};

/**
* @param {Uint8Array} update
* @param {Function} modify
* @returns {Uint8Array}
*/
module.exports.modifyAwarenessUpdate = function(update, modify) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        wasm.modifyAwarenessUpdate(retptr, addHeapObject(update), addHeapObject(modify));
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        var r2 = getInt32Memory0()[retptr / 4 + 2];
        if (r2) {
            throw takeObject(r1);
        }
        return takeObject(r0);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
};

/**
* @param {Awareness} awareness
* @param {Uint8Array} update
* @param {any} _origin
*/
module.exports.applyAwarenessUpdate = function(awareness, update, _origin) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        _assertClass(awareness, Awareness);
        wasm.applyAwarenessUpdate(retptr, awareness.__wbg_ptr, addHeapObject(update), addHeapObject(_origin));
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        if (r1) {
            throw takeObject(r0);
        }
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
};

/**
* When called will call console log errors whenever internal panic is called from within
* WebAssembly module.
*/
module.exports.setPanicHook = function() {
    wasm.setPanicHook();
};

/**
* Encodes a state vector of a given ywasm document into its binary representation using lib0 v1
* encoding. State vector is a compact representation of updates performed on a given document and
* can be used by `encode_state_as_update` on remote peer to generate a delta update payload to
* synchronize changes between peers.
*
* Example:
*
* ```javascript
* import {YDoc, encodeStateVector, encodeStateAsUpdate, applyUpdate} from 'ywasm'
*
* /// document on machine A
* const localDoc = new YDoc()
* const localSV = encodeStateVector(localDoc)
*
* // document on machine B
* const remoteDoc = new YDoc()
* const remoteDelta = encodeStateAsUpdate(remoteDoc, localSV)
*
* applyUpdate(localDoc, remoteDelta)
* ```
* @param {YDoc} doc
* @returns {Uint8Array}
*/
module.exports.encodeStateVector = function(doc) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        _assertClass(doc, YDoc);
        wasm.encodeStateVector(retptr, doc.__wbg_ptr);
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        var r2 = getInt32Memory0()[retptr / 4 + 2];
        if (r2) {
            throw takeObject(r1);
        }
        return takeObject(r0);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
};

/**
* Returns a string dump representation of a given `update` encoded using lib0 v1 encoding.
* @param {Uint8Array} update
* @returns {string}
*/
module.exports.debugUpdateV1 = function(update) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        wasm.debugUpdateV1(retptr, addHeapObject(update));
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        var r2 = getInt32Memory0()[retptr / 4 + 2];
        var r3 = getInt32Memory0()[retptr / 4 + 3];
        var ptr1 = r0;
        var len1 = r1;
        if (r3) {
            ptr1 = 0; len1 = 0;
            throw takeObject(r2);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
};

/**
* Returns a string dump representation of a given `update` encoded using lib0 v2 encoding.
* @param {Uint8Array} update
* @returns {string}
*/
module.exports.debugUpdateV2 = function(update) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        wasm.debugUpdateV2(retptr, addHeapObject(update));
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        var r2 = getInt32Memory0()[retptr / 4 + 2];
        var r3 = getInt32Memory0()[retptr / 4 + 3];
        var ptr1 = r0;
        var len1 = r1;
        if (r3) {
            ptr1 = 0; len1 = 0;
            throw takeObject(r2);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
};

/**
* Encodes all updates that have happened since a given version `vector` into a compact delta
* representation using lib0 v1 encoding. If `vector` parameter has not been provided, generated
* delta payload will contain all changes of a current ywasm document, working effectivelly as its
* state snapshot.
*
* Example:
*
* ```javascript
* import {YDoc, encodeStateVector, encodeStateAsUpdate, applyUpdate} from 'ywasm'
*
* /// document on machine A
* const localDoc = new YDoc()
* const localSV = encodeStateVector(localDoc)
*
* // document on machine B
* const remoteDoc = new YDoc()
* const remoteDelta = encodeStateAsUpdate(remoteDoc, localSV)
*
* applyUpdate(localDoc, remoteDelta)
* ```
* @param {YDoc} doc
* @param {Uint8Array | undefined} [vector]
* @returns {Uint8Array}
*/
module.exports.encodeStateAsUpdate = function(doc, vector) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        _assertClass(doc, YDoc);
        wasm.encodeStateAsUpdate(retptr, doc.__wbg_ptr, isLikeNone(vector) ? 0 : addHeapObject(vector));
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        var r2 = getInt32Memory0()[retptr / 4 + 2];
        if (r2) {
            throw takeObject(r1);
        }
        return takeObject(r0);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
};

/**
* Encodes all updates that have happened since a given version `vector` into a compact delta
* representation using lib0 v2 encoding. If `vector` parameter has not been provided, generated
* delta payload will contain all changes of a current ywasm document, working effectivelly as its
* state snapshot.
*
* Example:
*
* ```javascript
* import {YDoc, encodeStateVector, encodeStateAsUpdate, applyUpdate} from 'ywasm'
*
* /// document on machine A
* const localDoc = new YDoc()
* const localSV = encodeStateVector(localDoc)
*
* // document on machine B
* const remoteDoc = new YDoc()
* const remoteDelta = encodeStateAsUpdateV2(remoteDoc, localSV)
*
* applyUpdate(localDoc, remoteDelta)
* ```
* @param {YDoc} doc
* @param {Uint8Array | undefined} [vector]
* @returns {Uint8Array}
*/
module.exports.encodeStateAsUpdateV2 = function(doc, vector) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        _assertClass(doc, YDoc);
        wasm.encodeStateAsUpdateV2(retptr, doc.__wbg_ptr, isLikeNone(vector) ? 0 : addHeapObject(vector));
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        var r2 = getInt32Memory0()[retptr / 4 + 2];
        if (r2) {
            throw takeObject(r1);
        }
        return takeObject(r0);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
};

/**
* Applies delta update generated by the remote document replica to a current document. This
* method assumes that a payload maintains lib0 v1 encoding format.
*
* Example:
*
* ```javascript
* import {YDoc, encodeStateVector, encodeStateAsUpdate, applyUpdate} from 'ywasm'
*
* /// document on machine A
* const localDoc = new YDoc()
* const localSV = encodeStateVector(localDoc)
*
* // document on machine B
* const remoteDoc = new YDoc()
* const remoteDelta = encodeStateAsUpdate(remoteDoc, localSV)
*
* applyUpdateV2(localDoc, remoteDelta)
* ```
* @param {YDoc} doc
* @param {Uint8Array} update
* @param {any} origin
*/
module.exports.applyUpdate = function(doc, update, origin) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        _assertClass(doc, YDoc);
        wasm.applyUpdate(retptr, doc.__wbg_ptr, addHeapObject(update), addHeapObject(origin));
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        if (r1) {
            throw takeObject(r0);
        }
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
};

/**
* Applies delta update generated by the remote document replica to a current document. This
* method assumes that a payload maintains lib0 v2 encoding format.
*
* Example:
*
* ```javascript
* import {YDoc, encodeStateVector, encodeStateAsUpdate, applyUpdate} from 'ywasm'
*
* /// document on machine A
* const localDoc = new YDoc()
* const localSV = encodeStateVector(localDoc)
*
* // document on machine B
* const remoteDoc = new YDoc()
* const remoteDelta = encodeStateAsUpdateV2(remoteDoc, localSV)
*
* applyUpdateV2(localDoc, remoteDelta)
* ```
* @param {YDoc} doc
* @param {Uint8Array} update
* @param {any} origin
*/
module.exports.applyUpdateV2 = function(doc, update, origin) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        _assertClass(doc, YDoc);
        wasm.applyUpdateV2(retptr, doc.__wbg_ptr, addHeapObject(update), addHeapObject(origin));
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        if (r1) {
            throw takeObject(r0);
        }
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
};

/**
* @param {YDoc} doc
* @returns {any}
*/
module.exports.snapshot = function(doc) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        _assertClass(doc, YDoc);
        wasm.snapshot(retptr, doc.__wbg_ptr);
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        var r2 = getInt32Memory0()[retptr / 4 + 2];
        if (r2) {
            throw takeObject(r1);
        }
        return takeObject(r0);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
};

/**
* @param {any} snap1
* @param {any} snap2
* @returns {boolean}
*/
module.exports.equalSnapshots = function(snap1, snap2) {
    try {
        const ret = wasm.equalSnapshots(addBorrowedObject(snap1), addBorrowedObject(snap2));
        return ret !== 0;
    } finally {
        heap[stack_pointer++] = undefined;
        heap[stack_pointer++] = undefined;
    }
};

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8Memory0().subarray(ptr / 1, ptr / 1 + len);
}
/**
* @param {any} snapshot
* @returns {Uint8Array}
*/
module.exports.encodeSnapshotV1 = function(snapshot) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        wasm.encodeSnapshotV1(retptr, addBorrowedObject(snapshot));
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        var v1 = getArrayU8FromWasm0(r0, r1).slice();
        wasm.__wbindgen_free(r0, r1 * 1, 1);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        heap[stack_pointer++] = undefined;
    }
};

/**
* @param {any} snapshot
* @returns {Uint8Array}
*/
module.exports.encodeSnapshotV2 = function(snapshot) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        wasm.encodeSnapshotV2(retptr, addBorrowedObject(snapshot));
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        var v1 = getArrayU8FromWasm0(r0, r1).slice();
        wasm.__wbindgen_free(r0, r1 * 1, 1);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        heap[stack_pointer++] = undefined;
    }
};

function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8Memory0().set(arg, ptr / 1);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}
/**
* @param {Uint8Array} snapshot
* @returns {any}
*/
module.exports.decodeSnapshotV2 = function(snapshot) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        const ptr0 = passArray8ToWasm0(snapshot, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.decodeSnapshotV2(retptr, ptr0, len0);
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        var r2 = getInt32Memory0()[retptr / 4 + 2];
        if (r2) {
            throw takeObject(r1);
        }
        return takeObject(r0);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
};

/**
* @param {Uint8Array} snapshot
* @returns {any}
*/
module.exports.decodeSnapshotV1 = function(snapshot) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        const ptr0 = passArray8ToWasm0(snapshot, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.decodeSnapshotV1(retptr, ptr0, len0);
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        var r2 = getInt32Memory0()[retptr / 4 + 2];
        if (r2) {
            throw takeObject(r1);
        }
        return takeObject(r0);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
};

/**
* @param {YDoc} doc
* @param {any} snapshot
* @returns {Uint8Array}
*/
module.exports.encodeStateFromSnapshotV1 = function(doc, snapshot) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        _assertClass(doc, YDoc);
        wasm.encodeStateFromSnapshotV1(retptr, doc.__wbg_ptr, addHeapObject(snapshot));
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        var r2 = getInt32Memory0()[retptr / 4 + 2];
        var r3 = getInt32Memory0()[retptr / 4 + 3];
        if (r3) {
            throw takeObject(r2);
        }
        var v1 = getArrayU8FromWasm0(r0, r1).slice();
        wasm.__wbindgen_free(r0, r1 * 1, 1);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
};

/**
* @param {YDoc} doc
* @param {any} snapshot
* @returns {Uint8Array}
*/
module.exports.encodeStateFromSnapshotV2 = function(doc, snapshot) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        _assertClass(doc, YDoc);
        wasm.encodeStateFromSnapshotV2(retptr, doc.__wbg_ptr, addHeapObject(snapshot));
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        var r2 = getInt32Memory0()[retptr / 4 + 2];
        var r3 = getInt32Memory0()[retptr / 4 + 3];
        if (r3) {
            throw takeObject(r2);
        }
        var v1 = getArrayU8FromWasm0(r0, r1).slice();
        wasm.__wbindgen_free(r0, r1 * 1, 1);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
};

/**
* Retrieves a sticky index corresponding to a given human-readable `index` pointing into
* the shared `ytype`. Unlike standard indexes sticky indexes enables to track
* the location inside of a shared y-types, even in the face of concurrent updates.
*
* If association is >= 0, the resulting position will point to location **after** the referenced index.
* If association is < 0, the resulting position will point to location **before** the referenced index.
* @param {any} ytype
* @param {number} index
* @param {number} assoc
* @param {YTransaction | undefined} txn
* @returns {any}
*/
module.exports.createStickyIndexFromType = function(ytype, index, assoc, txn) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        wasm.createStickyIndexFromType(retptr, addBorrowedObject(ytype), index, assoc, addBorrowedObject(txn));
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        var r2 = getInt32Memory0()[retptr / 4 + 2];
        if (r2) {
            throw takeObject(r1);
        }
        return takeObject(r0);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        heap[stack_pointer++] = undefined;
        heap[stack_pointer++] = undefined;
    }
};

/**
* Converts a sticky index (see: `createStickyIndexFromType`) into an object
* containing human-readable index.
* @param {any} rpos
* @param {YDoc} doc
* @returns {any}
*/
module.exports.createOffsetFromStickyIndex = function(rpos, doc) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        _assertClass(doc, YDoc);
        wasm.createOffsetFromStickyIndex(retptr, addBorrowedObject(rpos), doc.__wbg_ptr);
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        var r2 = getInt32Memory0()[retptr / 4 + 2];
        if (r2) {
            throw takeObject(r1);
        }
        return takeObject(r0);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        heap[stack_pointer++] = undefined;
    }
};

/**
* Serializes sticky index created by `createStickyIndexFromType` into a binary
* payload.
* @param {any} rpos
* @returns {Uint8Array}
*/
module.exports.encodeStickyIndex = function(rpos) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        wasm.encodeStickyIndex(retptr, addBorrowedObject(rpos));
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        var r2 = getInt32Memory0()[retptr / 4 + 2];
        if (r2) {
            throw takeObject(r1);
        }
        return takeObject(r0);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        heap[stack_pointer++] = undefined;
    }
};

/**
* Deserializes sticky index serialized previously by `encodeStickyIndex`.
* @param {Uint8Array} bin
* @returns {any}
*/
module.exports.decodeStickyIndex = function(bin) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        wasm.decodeStickyIndex(retptr, addHeapObject(bin));
        var r0 = getInt32Memory0()[retptr / 4 + 0];
        var r1 = getInt32Memory0()[retptr / 4 + 1];
        var r2 = getInt32Memory0()[retptr / 4 + 2];
        if (r2) {
            throw takeObject(r1);
        }
        return takeObject(r0);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
};

function handleError(f, args) {
    try {
        return f.apply(this, args);
    } catch (e) {
        wasm.__wbindgen_exn_store(addHeapObject(e));
    }
}

const AwarenessFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_awareness_free(ptr >>> 0));
/**
*/
class Awareness {

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        AwarenessFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_awareness_free(ptr);
    }
    /**
    * @param {YDoc} doc
    */
    constructor(doc) {
        _assertClass(doc, YDoc);
        var ptr0 = doc.__destroy_into_raw();
        const ret = wasm.awareness_new(ptr0);
        this.__wbg_ptr = ret >>> 0;
        return this;
    }
    /**
    * @returns {YDoc}
    */
    get doc() {
        const ret = wasm.awareness_doc(this.__wbg_ptr);
        return YDoc.__wrap(ret);
    }
    /**
    * @returns {Map<any, any>}
    */
    get meta() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.awareness_meta(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    */
    destroy() {
        wasm.awareness_destroy(this.__wbg_ptr);
    }
    /**
    * @returns {any}
    */
    getLocalState() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.awareness_getLocalState(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {any} state
    */
    setLocalState(state) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.awareness_setLocalState(retptr, this.__wbg_ptr, addHeapObject(state));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {string} key
    * @param {any} value
    */
    setLocalStateField(key, value) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.awareness_setLocalStateField(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(value));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @returns {Map<any, any>}
    */
    getStates() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.awareness_getStates(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {string} event
    * @param {Function} callback
    */
    on(event, callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(event, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.awareness_on(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {string} event
    * @param {Function} callback
    * @returns {boolean}
    */
    off(event, callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(event, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.awareness_off(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 !== 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
}
module.exports.Awareness = Awareness;

const YArrayFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_yarray_free(ptr >>> 0));
/**
* A collection used to store data in an indexed sequence structure. This type is internally
* implemented as a double linked list, which may squash values inserted directly one after another
* into single list node upon transaction commit.
*
* Reading a root-level type as an YArray means treating its sequence components as a list, where
* every countable element becomes an individual entity:
*
* - JSON-like primitives (booleans, numbers, strings, JSON maps, arrays etc.) are counted
*   individually.
* - Text chunks inserted by [Text] data structure: each character becomes an element of an
*   array.
* - Embedded and binary values: they count as a single element even though they correspond of
*   multiple bytes.
*
* Like all Yrs shared data types, YArray is resistant to the problem of interleaving (situation
* when elements inserted one after another may interleave with other peers concurrent inserts
* after merging all updates together). In case of Yrs conflict resolution is solved by using
* unique document id to determine correct and consistent ordering.
*/
class YArray {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(YArray.prototype);
        obj.__wbg_ptr = ptr;
        YArrayFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        YArrayFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_yarray_free(ptr);
    }
    /**
    * Creates a new preliminary instance of a `YArray` shared data type, with its state
    * initialized to provided parameter.
    *
    * Preliminary instances can be nested into other shared data types such as `YArray` and `YMap`.
    * Once a preliminary instance has been inserted this way, it becomes integrated into ywasm
    * document store and cannot be nested again: attempt to do so will result in an exception.
    * @param {any[] | undefined} [items]
    */
    constructor(items) {
        var ptr0 = isLikeNone(items) ? 0 : passArrayJsValueToWasm0(items, wasm.__wbindgen_malloc);
        var len0 = WASM_VECTOR_LEN;
        const ret = wasm.yarray_new(ptr0, len0);
        this.__wbg_ptr = ret >>> 0;
        return this;
    }
    /**
    * @returns {number}
    */
    get type() {
        const ret = wasm.yarray_type(this.__wbg_ptr);
        return ret;
    }
    /**
    * Gets unique logical identifier of this type, shared across peers collaborating on the same
    * document.
    * @returns {any}
    */
    get id() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yarray_id(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Returns true if this is a preliminary instance of `YArray`.
    *
    * Preliminary instances can be nested into other shared data types such as `YArray` and `YMap`.
    * Once a preliminary instance has been inserted this way, it becomes integrated into ywasm
    * document store and cannot be nested again: attempt to do so will result in an exception.
    * @returns {boolean}
    */
    get prelim() {
        const ret = wasm.yarray_prelim(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
    * Checks if current YArray reference is alive and has not been deleted by its parent collection.
    * This method only works on already integrated shared types and will return false is current
    * type is preliminary (has not been integrated into document).
    * @param {YTransaction} txn
    * @returns {boolean}
    */
    alive(txn) {
        _assertClass(txn, YTransaction);
        const ret = wasm.yarray_alive(this.__wbg_ptr, txn.__wbg_ptr);
        return ret !== 0;
    }
    /**
    * Returns a number of elements stored within this instance of `YArray`.
    * @param {YTransaction | undefined} txn
    * @returns {number}
    */
    length(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yarray_length(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 >>> 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Converts an underlying contents of this `YArray` instance into their JSON representation.
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    toJson(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yarray_toJson(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Inserts a given range of `items` into this `YArray` instance, starting at given `index`.
    * @param {number} index
    * @param {any[]} items
    * @param {YTransaction | undefined} txn
    */
    insert(index, items, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passArrayJsValueToWasm0(items, wasm.__wbindgen_malloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.yarray_insert(retptr, this.__wbg_ptr, index, ptr0, len0, addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Appends a range of `items` at the end of this `YArray` instance.
    * @param {any[]} items
    * @param {YTransaction | undefined} txn
    */
    push(items, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passArrayJsValueToWasm0(items, wasm.__wbindgen_malloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.yarray_push(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Deletes a range of items of given `length` from current `YArray` instance,
    * starting from given `index`.
    * @param {number} index
    * @param {number | undefined} length
    * @param {YTransaction | undefined} txn
    */
    delete(index, length, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yarray_delete(retptr, this.__wbg_ptr, index, !isLikeNone(length), isLikeNone(length) ? 0 : length, addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Moves element found at `source` index into `target` index position.
    * @param {number} source
    * @param {number} target
    * @param {YTransaction | undefined} txn
    */
    move(source, target, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yarray_move(retptr, this.__wbg_ptr, source, target, addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Returns an element stored under given `index`.
    * @param {number} index
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    get(index, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yarray_get(retptr, this.__wbg_ptr, index, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * @param {number} lower
    * @param {number} upper
    * @param {boolean | undefined} lower_open
    * @param {boolean | undefined} upper_open
    * @param {YTransaction | undefined} txn
    * @returns {YWeakLink}
    */
    quote(lower, upper, lower_open, upper_open, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yarray_quote(retptr, this.__wbg_ptr, lower, upper, isLikeNone(lower_open) ? 0xFFFFFF : lower_open ? 1 : 0, isLikeNone(upper_open) ? 0xFFFFFF : upper_open ? 1 : 0, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return YWeakLink.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Returns an iterator that can be used to traverse over the values stored withing this
    * instance of `YArray`.
    *
    * Example:
    *
    * ```javascript
    * import YDoc from 'ywasm'
    *
    * /// document on machine A
    * const doc = new YDoc()
    * const array = doc.getArray('name')
    * const txn = doc.beginTransaction()
    * try {
    *     array.push(txn, ['hello', 'world'])
    *     for (let item of array.values(txn)) {
    *         console.log(item)
    *     }
    * } finally {
    *     txn.free()
    * }
    * ```
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    values(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yarray_values(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Subscribes to all operations happening over this instance of `YArray`. All changes are
    * batched and eventually triggered during transaction commit phase.
    * @param {Function} callback
    */
    observe(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yarray_observe(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {Function} callback
    * @returns {boolean}
    */
    unobserve(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yarray_unobserve(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 !== 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Subscribes to all operations happening over this Y shared type, as well as events in
    * shared types stored within this one. All changes are batched and eventually triggered
    * during transaction commit phase.
    * @param {Function} callback
    */
    observeDeep(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yarray_observeDeep(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {Function} callback
    * @returns {boolean}
    */
    unobserveDeep(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yarray_unobserveDeep(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 !== 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
}
module.exports.YArray = YArray;

const YArrayEventFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_yarrayevent_free(ptr >>> 0));
/**
* Event generated by `YArray.observe` method. Emitted during transaction commit phase.
*/
class YArrayEvent {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(YArrayEvent.prototype);
        obj.__wbg_ptr = ptr;
        YArrayEventFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        YArrayEventFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_yarrayevent_free(ptr);
    }
    /**
    * Returns an array of keys and indexes creating a path from root type down to current instance
    * of shared type (accessible via `target` getter).
    * @returns {any}
    */
    path() {
        const ret = wasm.yarrayevent_path(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * Returns a current shared type instance, that current event changes refer to.
    * @returns {any}
    */
    get target() {
        const ret = wasm.yarrayevent_target(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * @returns {any}
    */
    get origin() {
        const ret = wasm.yarrayevent_origin(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * Returns a list of text changes made over corresponding `YArray` collection within
    * bounds of current transaction. These changes follow a format:
    *
    * - { insert: any[] }
    * - { delete: number }
    * - { retain: number }
    * @returns {any}
    */
    get delta() {
        const ret = wasm.yarrayevent_delta(this.__wbg_ptr);
        return takeObject(ret);
    }
}
module.exports.YArrayEvent = YArrayEvent;

const YDocFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_ydoc_free(ptr >>> 0));
/**
* A ywasm document type. Documents are most important units of collaborative resources management.
* All shared collections live within a scope of their corresponding documents. All updates are
* generated on per-document basis (rather than individual shared type). All operations on shared
* collections happen via [YTransaction], which lifetime is also bound to a document.
*
* Document manages so-called root types, which are top-level shared types definitions (as opposed
* to recursively nested types).
*
* A basic workflow sample:
*
* ```javascript
* import YDoc from 'ywasm'
*
* const doc = new YDoc()
* const txn = doc.beginTransaction()
* try {
*     const text = txn.getText('name')
*     text.push(txn, 'hello world')
*     const output = text.toString(txn)
*     console.log(output)
* } finally {
*     txn.free()
* }
* ```
*/
class YDoc {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(YDoc.prototype);
        obj.__wbg_ptr = ptr;
        YDocFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        YDocFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_ydoc_free(ptr);
    }
    /**
    * Creates a new ywasm document. If `id` parameter was passed it will be used as this document
    * globally unique identifier (it's up to caller to ensure that requirement). Otherwise it will
    * be assigned a randomly generated number.
    * @param {any} options
    */
    constructor(options) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ydoc_new(retptr, addBorrowedObject(options));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            this.__wbg_ptr = r0 >>> 0;
            return this;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * @returns {number}
    */
    get type() {
        const ret = wasm.ydoc_type(this.__wbg_ptr);
        return ret;
    }
    /**
    * Checks if a document is a preliminary type. It returns false, if current document
    * is already a sub-document of another document.
    * @returns {boolean}
    */
    get prelim() {
        const ret = wasm.ydoc_prelim(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
    * Returns a parent document of this document or null if current document is not sub-document.
    * @returns {YDoc | undefined}
    */
    get parentDoc() {
        const ret = wasm.ydoc_parentDoc(this.__wbg_ptr);
        return ret === 0 ? undefined : YDoc.__wrap(ret);
    }
    /**
    * Gets unique peer identifier of this `YDoc` instance.
    * @returns {number}
    */
    get id() {
        const ret = wasm.ydoc_id(this.__wbg_ptr);
        return ret;
    }
    /**
    * Gets globally unique identifier of this `YDoc` instance.
    * @returns {string}
    */
    get guid() {
        let deferred1_0;
        let deferred1_1;
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ydoc_guid(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            deferred1_0 = r0;
            deferred1_1 = r1;
            return getStringFromWasm0(r0, r1);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
    * @returns {boolean}
    */
    get shouldLoad() {
        const ret = wasm.ydoc_shouldLoad(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
    * @returns {boolean}
    */
    get autoLoad() {
        const ret = wasm.ydoc_autoLoad(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
    * Returns a new transaction for this document. Ywasm shared data types execute their
    * operations in a context of a given transaction. Each document can have only one active
    * transaction at the time - subsequent attempts will cause exception to be thrown.
    *
    * Transactions started with `doc.beginTransaction` can be released using `transaction.free`
    * method.
    *
    * Example:
    *
    * ```javascript
    * import YDoc from 'ywasm'
    *
    * // helper function used to simplify transaction
    * // create/release cycle
    * YDoc.prototype.transact = callback => {
    *     const txn = this.transaction()
    *     try {
    *         return callback(txn)
    *     } finally {
    *         txn.free()
    *     }
    * }
    *
    * const doc = new YDoc()
    * const text = doc.getText('name')
    * doc.transact(txn => text.insert(txn, 0, 'hello world'))
    * ```
    * @param {any} origin
    * @returns {YTransaction}
    */
    beginTransaction(origin) {
        const ret = wasm.ydoc_beginTransaction(this.__wbg_ptr, addHeapObject(origin));
        return YTransaction.__wrap(ret);
    }
    /**
    * Returns a `YText` shared data type, that's accessible for subsequent accesses using given
    * `name`.
    *
    * If there was no instance with this name before, it will be created and then returned.
    *
    * If there was an instance with this name, but it was of different type, it will be projected
    * onto `YText` instance.
    * @param {string} name
    * @returns {YText}
    */
    getText(name) {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.ydoc_getText(this.__wbg_ptr, ptr0, len0);
        return YText.__wrap(ret);
    }
    /**
    * Returns a `YArray` shared data type, that's accessible for subsequent accesses using given
    * `name`.
    *
    * If there was no instance with this name before, it will be created and then returned.
    *
    * If there was an instance with this name, but it was of different type, it will be projected
    * onto `YArray` instance.
    * @param {string} name
    * @returns {YArray}
    */
    getArray(name) {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.ydoc_getArray(this.__wbg_ptr, ptr0, len0);
        return YArray.__wrap(ret);
    }
    /**
    * Returns a `YMap` shared data type, that's accessible for subsequent accesses using given
    * `name`.
    *
    * If there was no instance with this name before, it will be created and then returned.
    *
    * If there was an instance with this name, but it was of different type, it will be projected
    * onto `YMap` instance.
    * @param {string} name
    * @returns {YMap}
    */
    getMap(name) {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.ydoc_getMap(this.__wbg_ptr, ptr0, len0);
        return YMap.__wrap(ret);
    }
    /**
    * Returns a `YXmlFragment` shared data type, that's accessible for subsequent accesses using
    * given `name`.
    *
    * If there was no instance with this name before, it will be created and then returned.
    *
    * If there was an instance with this name, but it was of different type, it will be projected
    * onto `YXmlFragment` instance.
    * @param {string} name
    * @returns {YXmlFragment}
    */
    getXmlFragment(name) {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.ydoc_getXmlFragment(this.__wbg_ptr, ptr0, len0);
        return YXmlFragment.__wrap(ret);
    }
    /**
    * @param {string} event
    * @param {Function} callback
    */
    on(event, callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(event, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.ydoc_on(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {string} event
    * @param {Function} callback
    * @returns {boolean}
    */
    off(event, callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(event, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.ydoc_off(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 !== 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Notify the parent document that you request to load data into this subdocument
    * (if it is a subdocument).
    * @param {YTransaction | undefined} parent_txn
    */
    load(parent_txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ydoc_load(retptr, this.__wbg_ptr, addBorrowedObject(parent_txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Emit `onDestroy` event and unregister all event handlers.
    * @param {YTransaction | undefined} parent_txn
    */
    destroy(parent_txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ydoc_destroy(retptr, this.__wbg_ptr, addBorrowedObject(parent_txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Returns a list of sub-documents existings within the scope of this document.
    * @param {YTransaction | undefined} txn
    * @returns {Array<any>}
    */
    getSubdocs(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ydoc_getSubdocs(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Returns a list of unique identifiers of the sub-documents existings within the scope of
    * this document.
    * @param {YTransaction | undefined} txn
    * @returns {Set<any>}
    */
    getSubdocGuids(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ydoc_getSubdocGuids(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Returns a list of all root-level replicated collections, together with their types.
    * These collections can then be accessed via `getMap`/`getText` etc. methods.
    *
    * Example:
    * ```js
    * import * as Y from 'ywasm'
    *
    * const doc = new Y.YDoc()
    * const ymap = doc.getMap('a')
    * const yarray = doc.getArray('b')
    * const ytext = doc.getText('c')
    * const yxml = doc.getXmlFragment('d')
    *
    * const roots = doc.roots() // [['a',ymap], ['b',yarray], ['c',ytext], ['d',yxml]]
    * ```
    * @param {YTransaction | undefined} txn
    * @returns {Array<any>}
    */
    roots(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ydoc_roots(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
}
module.exports.YDoc = YDoc;

const YMapFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_ymap_free(ptr >>> 0));
/**
* Collection used to store key-value entries in an unordered manner. Keys are always represented
* as UTF-8 strings. Values can be any value type supported by Yrs: JSON-like primitives as well as
* shared data types.
*
* In terms of conflict resolution, [Map] uses logical last-write-wins principle, meaning the past
* updates are automatically overridden and discarded by newer ones, while concurrent updates made
* by different peers are resolved into a single value using document id seniority to establish
* order.
*/
class YMap {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(YMap.prototype);
        obj.__wbg_ptr = ptr;
        YMapFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        YMapFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_ymap_free(ptr);
    }
    /**
    * Creates a new preliminary instance of a `YMap` shared data type, with its state
    * initialized to provided parameter.
    *
    * Preliminary instances can be nested into other shared data types such as `YArray` and `YMap`.
    * Once a preliminary instance has been inserted this way, it becomes integrated into ywasm
    * document store and cannot be nested again: attempt to do so will result in an exception.
    * @param {object | undefined} [init]
    */
    constructor(init) {
        const ret = wasm.ymap_new(isLikeNone(init) ? 0 : addHeapObject(init));
        this.__wbg_ptr = ret >>> 0;
        return this;
    }
    /**
    * @returns {number}
    */
    get type() {
        const ret = wasm.ymap_type(this.__wbg_ptr);
        return ret;
    }
    /**
    * Gets unique logical identifier of this type, shared across peers collaborating on the same
    * document.
    * @returns {any}
    */
    get id() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ymap_id(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Returns true if this is a preliminary instance of `YMap`.
    *
    * Preliminary instances can be nested into other shared data types such as `YArray` and `YMap`.
    * Once a preliminary instance has been inserted this way, it becomes integrated into ywasm
    * document store and cannot be nested again: attempt to do so will result in an exception.
    * @returns {boolean}
    */
    get prelim() {
        const ret = wasm.ymap_prelim(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
    * Checks if current YMap reference is alive and has not been deleted by its parent collection.
    * This method only works on already integrated shared types and will return false is current
    * type is preliminary (has not been integrated into document).
    * @param {YTransaction} txn
    * @returns {boolean}
    */
    alive(txn) {
        _assertClass(txn, YTransaction);
        const ret = wasm.ymap_alive(this.__wbg_ptr, txn.__wbg_ptr);
        return ret !== 0;
    }
    /**
    * Returns a number of entries stored within this instance of `YMap`.
    * @param {YTransaction | undefined} txn
    * @returns {number}
    */
    length(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ymap_length(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 >>> 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Converts contents of this `YMap` instance into a JSON representation.
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    toJson(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ymap_toJson(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Sets a given `key`-`value` entry within this instance of `YMap`. If another entry was
    * already stored under given `key`, it will be overridden with new `value`.
    * @param {string} key
    * @param {any} value
    * @param {YTransaction | undefined} txn
    */
    set(key, value, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.ymap_set(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(value), addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Removes an entry identified by a given `key` from this instance of `YMap`, if such exists.
    * @param {string} key
    * @param {YTransaction | undefined} txn
    */
    delete(key, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.ymap_delete(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Returns value of an entry stored under given `key` within this instance of `YMap`,
    * or `undefined` if no such entry existed.
    * @param {string} key
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    get(key, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.ymap_get(retptr, this.__wbg_ptr, ptr0, len0, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * @param {string} key
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    link(key, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.ymap_link(retptr, this.__wbg_ptr, ptr0, len0, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Returns an iterator that can be used to traverse over all entries stored within this
    * instance of `YMap`. Order of entry is not specified.
    *
    * Example:
    *
    * ```javascript
    * import YDoc from 'ywasm'
    *
    * /// document on machine A
    * const doc = new YDoc()
    * const map = doc.getMap('name')
    * const txn = doc.beginTransaction()
    * try {
    *     map.set(txn, 'key1', 'value1')
    *     map.set(txn, 'key2', true)
    *
    *     for (let [key, value] of map.entries(txn)) {
    *         console.log(key, value)
    *     }
    * } finally {
    *     txn.free()
    * }
    * ```
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    entries(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ymap_entries(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Subscribes to all operations happening over this instance of `YMap`. All changes are
    * batched and eventually triggered during transaction commit phase.
    * @param {Function} callback
    */
    observe(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ymap_observe(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Unsubscribes a callback previously subscribed with `observe` method.
    * @param {Function} callback
    * @returns {boolean}
    */
    unobserve(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ymap_unobserve(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 !== 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Subscribes to all operations happening over this Y shared type, as well as events in
    * shared types stored within this one. All changes are batched and eventually triggered
    * during transaction commit phase.
    * @param {Function} callback
    */
    observeDeep(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ymap_observeDeep(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Unsubscribes a callback previously subscribed with `observeDeep` method.
    * @param {Function} callback
    * @returns {boolean}
    */
    unobserveDeep(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ymap_unobserveDeep(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 !== 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
}
module.exports.YMap = YMap;

const YMapEventFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_ymapevent_free(ptr >>> 0));
/**
* Event generated by `YMap.observe` method. Emitted during transaction commit phase.
*/
class YMapEvent {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(YMapEvent.prototype);
        obj.__wbg_ptr = ptr;
        YMapEventFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        YMapEventFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_ymapevent_free(ptr);
    }
    /**
    * @returns {any}
    */
    get origin() {
        const ret = wasm.ymapevent_origin(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * Returns an array of keys and indexes creating a path from root type down to current instance
    * of shared type (accessible via `target` getter).
    * @returns {any}
    */
    path() {
        const ret = wasm.ymapevent_path(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * Returns a current shared type instance, that current event changes refer to.
    * @returns {any}
    */
    get target() {
        const ret = wasm.ymapevent_target(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * Returns a list of key-value changes made over corresponding `YMap` collection within
    * bounds of current transaction. These changes follow a format:
    *
    * - { action: 'add'|'update'|'delete', oldValue: any|undefined, newValue: any|undefined }
    * @returns {any}
    */
    get keys() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ymapevent_keys(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
}
module.exports.YMapEvent = YMapEvent;

const YSubdocsEventFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_ysubdocsevent_free(ptr >>> 0));
/**
*/
class YSubdocsEvent {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(YSubdocsEvent.prototype);
        obj.__wbg_ptr = ptr;
        YSubdocsEventFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        YSubdocsEventFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_ysubdocsevent_free(ptr);
    }
    /**
    * @returns {Array<any>}
    */
    get added() {
        const ret = wasm.ysubdocsevent_added(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * @returns {Array<any>}
    */
    get removed() {
        const ret = wasm.ysubdocsevent_removed(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * @returns {Array<any>}
    */
    get loaded() {
        const ret = wasm.ysubdocsevent_loaded(this.__wbg_ptr);
        return takeObject(ret);
    }
}
module.exports.YSubdocsEvent = YSubdocsEvent;

const YTextFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_ytext_free(ptr >>> 0));
/**
* A shared data type used for collaborative text editing. It enables multiple users to add and
* remove chunks of text in efficient manner. This type is internally represented as a mutable
* double-linked list of text chunks - an optimization occurs during `YTransaction.commit`, which
* allows to squash multiple consecutively inserted characters together as a single chunk of text
* even between transaction boundaries in order to preserve more efficient memory model.
*
* `YText` structure internally uses UTF-8 encoding and its length is described in a number of
* bytes rather than individual characters (a single UTF-8 code point can consist of many bytes).
*
* Like all Yrs shared data types, `YText` is resistant to the problem of interleaving (situation
* when characters inserted one after another may interleave with other peers concurrent inserts
* after merging all updates together). In case of Yrs conflict resolution is solved by using
* unique document id to determine correct and consistent ordering.
*/
class YText {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(YText.prototype);
        obj.__wbg_ptr = ptr;
        YTextFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        YTextFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_ytext_free(ptr);
    }
    /**
    * Creates a new preliminary instance of a `YText` shared data type, with its state initialized
    * to provided parameter.
    *
    * Preliminary instances can be nested into other shared data types such as `YArray` and `YMap`.
    * Once a preliminary instance has been inserted this way, it becomes integrated into ywasm
    * document store and cannot be nested again: attempt to do so will result in an exception.
    * @param {string | undefined} [init]
    */
    constructor(init) {
        var ptr0 = isLikeNone(init) ? 0 : passStringToWasm0(init, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len0 = WASM_VECTOR_LEN;
        const ret = wasm.ytext_new(ptr0, len0);
        this.__wbg_ptr = ret >>> 0;
        return this;
    }
    /**
    * @returns {number}
    */
    get type() {
        const ret = wasm.ytext_type(this.__wbg_ptr);
        return ret;
    }
    /**
    * Gets unique logical identifier of this type, shared across peers collaborating on the same
    * document.
    * @returns {any}
    */
    get id() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytext_id(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Returns true if this is a preliminary instance of `YArray`.
    *
    * Preliminary instances can be nested into other shared data types such as `YArray` and `YMap`.
    * Once a preliminary instance has been inserted this way, it becomes integrated into ywasm
    * document store and cannot be nested again: attempt to do so will result in an exception.
    * @returns {boolean}
    */
    get prelim() {
        const ret = wasm.ytext_prelim(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
    * Checks if current YArray reference is alive and has not been deleted by its parent collection.
    * This method only works on already integrated shared types and will return false is current
    * type is preliminary (has not been integrated into document).
    * @param {YTransaction} txn
    * @returns {boolean}
    */
    alive(txn) {
        _assertClass(txn, YTransaction);
        const ret = wasm.ytext_alive(this.__wbg_ptr, txn.__wbg_ptr);
        return ret !== 0;
    }
    /**
    * Returns length of an underlying string stored in this `YText` instance,
    * understood as a number of UTF-8 encoded bytes.
    * @param {YTransaction | undefined} txn
    * @returns {number}
    */
    length(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytext_length(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 >>> 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Returns an underlying shared string stored in this data type.
    * @param {YTransaction | undefined} txn
    * @returns {string}
    */
    toString(txn) {
        let deferred2_0;
        let deferred2_1;
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytext_toString(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            var r3 = getInt32Memory0()[retptr / 4 + 3];
            var ptr1 = r0;
            var len1 = r1;
            if (r3) {
                ptr1 = 0; len1 = 0;
                throw takeObject(r2);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
    * Returns an underlying shared string stored in this data type.
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    toJson(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytext_toJson(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Inserts a given `chunk` of text into this `YText` instance, starting at a given `index`.
    *
    * Optional object with defined `attributes` will be used to wrap provided text `chunk`
    * with a formatting blocks.`attributes` are only supported for a `YText` instance which
    * already has been integrated into document store.
    * @param {number} index
    * @param {string} chunk
    * @param {any} attributes
    * @param {YTransaction | undefined} txn
    */
    insert(index, chunk, attributes, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(chunk, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.ytext_insert(retptr, this.__wbg_ptr, index, ptr0, len0, addHeapObject(attributes), addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Inserts a given `embed` object into this `YText` instance, starting at a given `index`.
    *
    * Optional object with defined `attributes` will be used to wrap provided `embed`
    * with a formatting blocks.`attributes` are only supported for a `YText` instance which
    * already has been integrated into document store.
    * @param {number} index
    * @param {any} embed
    * @param {any} attributes
    * @param {YTransaction | undefined} txn
    */
    insertEmbed(index, embed, attributes, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytext_insertEmbed(retptr, this.__wbg_ptr, index, addHeapObject(embed), addHeapObject(attributes), addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Wraps an existing piece of text within a range described by `index`-`length` parameters with
    * formatting blocks containing provided `attributes` metadata. This method only works for
    * `YText` instances that already have been integrated into document store.
    * @param {number} index
    * @param {number} length
    * @param {any} attributes
    * @param {YTransaction | undefined} txn
    */
    format(index, length, attributes, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytext_format(retptr, this.__wbg_ptr, index, length, addHeapObject(attributes), addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Appends a given `chunk` of text at the end of current `YText` instance.
    *
    * Optional object with defined `attributes` will be used to wrap provided text `chunk`
    * with a formatting blocks.`attributes` are only supported for a `YText` instance which
    * already has been integrated into document store.
    * @param {string} chunk
    * @param {any} attributes
    * @param {YTransaction | undefined} txn
    */
    push(chunk, attributes, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(chunk, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.ytext_push(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(attributes), addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Deletes a specified range of of characters, starting at a given `index`.
    * Both `index` and `length` are counted in terms of a number of UTF-8 character bytes.
    * @param {number} index
    * @param {number} length
    * @param {YTransaction | undefined} txn
    */
    delete(index, length, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytext_delete(retptr, this.__wbg_ptr, index, length, addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {number} lower
    * @param {number} upper
    * @param {boolean | undefined} lower_open
    * @param {boolean | undefined} upper_open
    * @param {YTransaction | undefined} txn
    * @returns {YWeakLink}
    */
    quote(lower, upper, lower_open, upper_open, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytext_quote(retptr, this.__wbg_ptr, lower, upper, isLikeNone(lower_open) ? 0xFFFFFF : lower_open ? 1 : 0, isLikeNone(upper_open) ? 0xFFFFFF : upper_open ? 1 : 0, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return YWeakLink.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Returns the Delta representation of this YText type.
    * @param {any} snapshot
    * @param {any} prev_snapshot
    * @param {Function | undefined} compute_ychange
    * @param {YTransaction | undefined} txn
    * @returns {Array<any>}
    */
    toDelta(snapshot, prev_snapshot, compute_ychange, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytext_toDelta(retptr, this.__wbg_ptr, addHeapObject(snapshot), addHeapObject(prev_snapshot), isLikeNone(compute_ychange) ? 0 : addHeapObject(compute_ychange), addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {Array<any>} delta
    * @param {YTransaction | undefined} txn
    */
    applyDelta(delta, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytext_applyDelta(retptr, this.__wbg_ptr, addHeapObject(delta), addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Subscribes to all operations happening over this instance of `YText`. All changes are
    * batched and eventually triggered during transaction commit phase.
    * @param {Function} callback
    */
    observe(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytext_observe(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Unsubscribes a callback previously subscribed with `observe` method.
    * @param {Function} callback
    * @returns {boolean}
    */
    unobserve(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytext_unobserve(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 !== 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Subscribes to all operations happening over this Y shared type, as well as events in
    * shared types stored within this one. All changes are batched and eventually triggered
    * during transaction commit phase.
    * @param {Function} callback
    */
    observeDeep(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytext_observeDeep(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Unsubscribes a callback previously subscribed with `observeDeep` method.
    * @param {Function} callback
    * @returns {boolean}
    */
    unobserveDeep(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytext_unobserveDeep(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 !== 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
}
module.exports.YText = YText;

const YTextEventFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_ytextevent_free(ptr >>> 0));
/**
* Event generated by `YYText.observe` method. Emitted during transaction commit phase.
*/
class YTextEvent {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(YTextEvent.prototype);
        obj.__wbg_ptr = ptr;
        YTextEventFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        YTextEventFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_ytextevent_free(ptr);
    }
    /**
    * Returns an array of keys and indexes creating a path from root type down to current instance
    * of shared type (accessible via `target` getter).
    * @returns {any}
    */
    path() {
        const ret = wasm.ytextevent_path(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * Returns a current shared type instance, that current event changes refer to.
    * @returns {any}
    */
    get target() {
        const ret = wasm.ytextevent_target(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * @returns {any}
    */
    get origin() {
        const ret = wasm.ymapevent_origin(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * Returns a list of text changes made over corresponding `YText` collection within
    * bounds of current transaction. These changes follow a format:
    *
    * - { insert: string, attributes: any|undefined }
    * - { delete: number }
    * - { retain: number, attributes: any|undefined }
    * @returns {any}
    */
    get delta() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytextevent_delta(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
}
module.exports.YTextEvent = YTextEvent;

const YTransactionFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_ytransaction_free(ptr >>> 0));
/**
*/
class YTransaction {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(YTransaction.prototype);
        obj.__wbg_ptr = ptr;
        YTransactionFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        YTransactionFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_ytransaction_free(ptr);
    }
    /**
    * Returns state vector describing the state of the document
    * at the moment when the transaction began.
    * @returns {Map<any, any>}
    */
    get beforeState() {
        const ret = wasm.ytransaction_beforeState(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * Returns state vector describing the current state of
    * the document.
    * @returns {Map<any, any>}
    */
    get afterState() {
        const ret = wasm.ytransaction_afterState(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * @returns {any}
    */
    get pendingStructs() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytransaction_pendingStructs(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Returns a unapplied delete set, that was received in one of the previous remote updates.
    * This DeleteSet is waiting for a missing updates to arrive in order to be applied.
    * @returns {Map<any, any> | undefined}
    */
    get pendingDeleteSet() {
        const ret = wasm.ytransaction_pendingDeleteSet(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * Returns a delete set containing information about
    * all blocks removed as part of a current transaction.
    * @returns {Map<any, any>}
    */
    get deleteSet() {
        const ret = wasm.ytransaction_deleteSet(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * @returns {any}
    */
    get origin() {
        const ret = wasm.ytransaction_origin(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * Given a logical identifier of the collection (obtained via `YText.id`, `YArray.id` etc.),
    * attempts to return an instance of that collection in the scope of current document.
    *
    * Returns `undefined` if an instance was not defined locally, haven't been integrated or
    * has been deleted.
    * @param {any} id
    * @returns {any}
    */
    get(id) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytransaction_get(retptr, this.__wbg_ptr, addHeapObject(id));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Triggers a post-update series of operations without `free`ing the transaction. This includes
    * compaction and optimization of internal representation of updates, triggering events etc.
    * ywasm transactions are auto-committed when they are `free`d.
    */
    commit() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytransaction_commit(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Encodes a state vector of a given transaction document into its binary representation using
    * lib0 v1 encoding. State vector is a compact representation of updates performed on a given
    * document and can be used by `encode_state_as_update` on remote peer to generate a delta
    * update payload to synchronize changes between peers.
    *
    * Example:
    *
    * ```javascript
    * import YDoc from 'ywasm'
    *
    * /// document on machine A
    * const localDoc = new YDoc()
    * const localTxn = localDoc.beginTransaction()
    *
    * // document on machine B
    * const remoteDoc = new YDoc()
    * const remoteTxn = localDoc.beginTransaction()
    *
    * try {
    *     const localSV = localTxn.stateVectorV1()
    *     const remoteDelta = remoteTxn.diffV1(localSv)
    *     localTxn.applyV1(remoteDelta)
    * } finally {
    *     localTxn.free()
    *     remoteTxn.free()
    * }
    * ```
    * @returns {Uint8Array}
    */
    stateVectorV1() {
        const ret = wasm.ytransaction_stateVectorV1(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * Encodes all updates that have happened since a given version `vector` into a compact delta
    * representation using lib0 v1 encoding. If `vector` parameter has not been provided, generated
    * delta payload will contain all changes of a current ywasm document, working effectively as
    * its state snapshot.
    *
    * Example:
    *
    * ```javascript
    * import YDoc from 'ywasm'
    *
    * /// document on machine A
    * const localDoc = new YDoc()
    * const localTxn = localDoc.beginTransaction()
    *
    * // document on machine B
    * const remoteDoc = new YDoc()
    * const remoteTxn = localDoc.beginTransaction()
    *
    * try {
    *     const localSV = localTxn.stateVectorV1()
    *     const remoteDelta = remoteTxn.diffV1(localSv)
    *     localTxn.applyV1(remoteDelta)
    * } finally {
    *     localTxn.free()
    *     remoteTxn.free()
    * }
    * ```
    * @param {Uint8Array | undefined} [vector]
    * @returns {Uint8Array}
    */
    diffV1(vector) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytransaction_diffV1(retptr, this.__wbg_ptr, isLikeNone(vector) ? 0 : addHeapObject(vector));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Encodes all updates that have happened since a given version `vector` into a compact delta
    * representation using lib0 v1 encoding. If `vector` parameter has not been provided, generated
    * delta payload will contain all changes of a current ywasm document, working effectively as
    * its state snapshot.
    *
    * Example:
    *
    * ```javascript
    * import YDoc from 'ywasm'
    *
    * /// document on machine A
    * const localDoc = new YDoc()
    * const localTxn = localDoc.beginTransaction()
    *
    * // document on machine B
    * const remoteDoc = new YDoc()
    * const remoteTxn = localDoc.beginTransaction()
    *
    * try {
    *     const localSV = localTxn.stateVectorV1()
    *     const remoteDelta = remoteTxn.diffV2(localSv)
    *     localTxn.applyV2(remoteDelta)
    * } finally {
    *     localTxn.free()
    *     remoteTxn.free()
    * }
    * ```
    * @param {Uint8Array | undefined} [vector]
    * @returns {Uint8Array}
    */
    diffV2(vector) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytransaction_diffV2(retptr, this.__wbg_ptr, isLikeNone(vector) ? 0 : addHeapObject(vector));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Applies delta update generated by the remote document replica to a current transaction's
    * document. This method assumes that a payload maintains lib0 v1 encoding format.
    *
    * Example:
    *
    * ```javascript
    * import YDoc from 'ywasm'
    *
    * /// document on machine A
    * const localDoc = new YDoc()
    * const localTxn = localDoc.beginTransaction()
    *
    * // document on machine B
    * const remoteDoc = new YDoc()
    * const remoteTxn = localDoc.beginTransaction()
    *
    * try {
    *     const localSV = localTxn.stateVectorV1()
    *     const remoteDelta = remoteTxn.diffV1(localSv)
    *     localTxn.applyV1(remoteDelta)
    * } finally {
    *     localTxn.free()
    *     remoteTxn.free()
    * }
    * ```
    * @param {Uint8Array} diff
    */
    applyV1(diff) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytransaction_applyV1(retptr, this.__wbg_ptr, addHeapObject(diff));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Applies delta update generated by the remote document replica to a current transaction's
    * document. This method assumes that a payload maintains lib0 v2 encoding format.
    *
    * Example:
    *
    * ```javascript
    * import YDoc from 'ywasm'
    *
    * /// document on machine A
    * const localDoc = new YDoc()
    * const localTxn = localDoc.beginTransaction()
    *
    * // document on machine B
    * const remoteDoc = new YDoc()
    * const remoteTxn = localDoc.beginTransaction()
    *
    * try {
    *     const localSV = localTxn.stateVectorV1()
    *     const remoteDelta = remoteTxn.diffV2(localSv)
    *     localTxn.applyV2(remoteDelta)
    * } finally {
    *     localTxn.free()
    *     remoteTxn.free()
    * }
    * ```
    * @param {Uint8Array} diff
    */
    applyV2(diff) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytransaction_applyV2(retptr, this.__wbg_ptr, addHeapObject(diff));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @returns {Uint8Array}
    */
    encodeUpdate() {
        const ret = wasm.ytransaction_encodeUpdate(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * @returns {Uint8Array}
    */
    encodeUpdateV2() {
        const ret = wasm.ytransaction_encodeUpdateV2(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * Force garbage collection of the deleted elements, regardless of a parent doc was created
    * with `gc` option turned on or off.
    */
    gc() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.ytransaction_gc(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
}
module.exports.YTransaction = YTransaction;

const YUndoEventFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_yundoevent_free(ptr >>> 0));
/**
*/
class YUndoEvent {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(YUndoEvent.prototype);
        obj.__wbg_ptr = ptr;
        YUndoEventFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        YUndoEventFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_yundoevent_free(ptr);
    }
    /**
    * @returns {any}
    */
    get origin() {
        const ret = wasm.yundoevent_origin(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * @returns {any}
    */
    get kind() {
        const ret = wasm.yundoevent_kind(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * @returns {any}
    */
    get meta() {
        const ret = wasm.yundoevent_meta(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * @param {any} value
    */
    set meta(value) {
        try {
            wasm.yundoevent_set_meta(this.__wbg_ptr, addBorrowedObject(value));
        } finally {
            heap[stack_pointer++] = undefined;
        }
    }
}
module.exports.YUndoEvent = YUndoEvent;

const YUndoManagerFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_yundomanager_free(ptr >>> 0));
/**
*/
class YUndoManager {

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        YUndoManagerFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_yundomanager_free(ptr);
    }
    /**
    * @param {YDoc} doc
    * @param {any} scope
    * @param {any} options
    */
    constructor(doc, scope, options) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            _assertClass(doc, YDoc);
            wasm.yundomanager_new(retptr, doc.__wbg_ptr, addHeapObject(scope), addHeapObject(options));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            this.__wbg_ptr = r0 >>> 0;
            return this;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {Array<any>} ytypes
    */
    addToScope(ytypes) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yundomanager_addToScope(retptr, this.__wbg_ptr, addHeapObject(ytypes));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {any} origin
    */
    addTrackedOrigin(origin) {
        wasm.yundomanager_addTrackedOrigin(this.__wbg_ptr, addHeapObject(origin));
    }
    /**
    * @param {any} origin
    */
    removeTrackedOrigin(origin) {
        wasm.yundomanager_removeTrackedOrigin(this.__wbg_ptr, addHeapObject(origin));
    }
    /**
    */
    clear() {
        wasm.yundomanager_clear(this.__wbg_ptr);
    }
    /**
    */
    stopCapturing() {
        wasm.yundomanager_stopCapturing(this.__wbg_ptr);
    }
    /**
    */
    undo() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yundomanager_undo(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    */
    redo() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yundomanager_redo(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @returns {boolean}
    */
    get canUndo() {
        const ret = wasm.yundomanager_canUndo(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
    * @returns {boolean}
    */
    get canRedo() {
        const ret = wasm.yundomanager_canRedo(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
    * @param {string} event
    * @param {Function} callback
    */
    on(event, callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(event, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.yundomanager_on(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {string} event
    * @param {Function} callback
    * @returns {boolean}
    */
    off(event, callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(event, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.yundomanager_off(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 !== 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
}
module.exports.YUndoManager = YUndoManager;

const YWeakLinkFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_yweaklink_free(ptr >>> 0));
/**
*/
class YWeakLink {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(YWeakLink.prototype);
        obj.__wbg_ptr = ptr;
        YWeakLinkFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        YWeakLinkFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_yweaklink_free(ptr);
    }
    /**
    * Returns true if this is a preliminary instance of `YWeakLink`.
    *
    * Preliminary instances can be nested into other shared data types such as `YArray` and `YMap`.
    * Once a preliminary instance has been inserted this way, it becomes integrated into ywasm
    * document store and cannot be nested again: attempt to do so will result in an exception.
    * @returns {boolean}
    */
    get prelim() {
        const ret = wasm.yweaklink_prelim(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
    * @returns {number}
    */
    get type() {
        const ret = wasm.yweaklink_type(this.__wbg_ptr);
        return ret;
    }
    /**
    * Gets unique logical identifier of this type, shared across peers collaborating on the same
    * document.
    * @returns {any}
    */
    get id() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yweaklink_id(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Checks if current YWeakLink reference is alive and has not been deleted by its parent collection.
    * This method only works on already integrated shared types and will return false is current
    * type is preliminary (has not been integrated into document).
    * @param {YTransaction} txn
    * @returns {boolean}
    */
    alive(txn) {
        _assertClass(txn, YTransaction);
        const ret = wasm.yweaklink_alive(this.__wbg_ptr, txn.__wbg_ptr);
        return ret !== 0;
    }
    /**
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    deref(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yweaklink_deref(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * @param {YTransaction | undefined} txn
    * @returns {Array<any>}
    */
    unquote(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yweaklink_unquote(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * @param {YTransaction | undefined} txn
    * @returns {string}
    */
    toString(txn) {
        let deferred2_0;
        let deferred2_1;
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yweaklink_toString(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            var r3 = getInt32Memory0()[retptr / 4 + 3];
            var ptr1 = r0;
            var len1 = r1;
            if (r3) {
                ptr1 = 0; len1 = 0;
                throw takeObject(r2);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
    * Subscribes to all operations happening over this instance of `YMap`. All changes are
    * batched and eventually triggered during transaction commit phase.
    * @param {Function} callback
    */
    observe(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yweaklink_observe(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Unsubscribes a callback previously subscribed with `observe` method.
    * @param {Function} callback
    * @returns {boolean}
    */
    unobserve(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yweaklink_unobserve(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 !== 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Subscribes to all operations happening over this Y shared type, as well as events in
    * shared types stored within this one. All changes are batched and eventually triggered
    * during transaction commit phase.
    * @param {Function} callback
    */
    observeDeep(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yweaklink_observeDeep(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Unsubscribes a callback previously subscribed with `observeDeep` method.
    * @param {Function} callback
    * @returns {boolean}
    */
    unobserveDeep(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yweaklink_unobserveDeep(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 !== 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
}
module.exports.YWeakLink = YWeakLink;

const YWeakLinkEventFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_yweaklinkevent_free(ptr >>> 0));
/**
* Event generated by `YXmlElement.observe` method. Emitted during transaction commit phase.
*/
class YWeakLinkEvent {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(YWeakLinkEvent.prototype);
        obj.__wbg_ptr = ptr;
        YWeakLinkEventFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        YWeakLinkEventFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_yweaklinkevent_free(ptr);
    }
    /**
    * @returns {any}
    */
    get origin() {
        const ret = wasm.yweaklinkevent_origin(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * Returns a current shared type instance, that current event changes refer to.
    * @returns {any}
    */
    get target() {
        const ret = wasm.yweaklinkevent_target(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * Returns an array of keys and indexes creating a path from root type down to current instance
    * of shared type (accessible via `target` getter).
    * @returns {any}
    */
    path() {
        const ret = wasm.yweaklinkevent_path(this.__wbg_ptr);
        return takeObject(ret);
    }
}
module.exports.YWeakLinkEvent = YWeakLinkEvent;

const YXmlElementFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_yxmlelement_free(ptr >>> 0));
/**
* XML element data type. It represents an XML node, which can contain key-value attributes
* (interpreted as strings) as well as other nested XML elements or rich text (represented by
* `YXmlText` type).
*
* In terms of conflict resolution, `YXmlElement` uses following rules:
*
* - Attribute updates use logical last-write-wins principle, meaning the past updates are
*   automatically overridden and discarded by newer ones, while concurrent updates made by
*   different peers are resolved into a single value using document id seniority to establish
*   an order.
* - Child node insertion uses sequencing rules from other Yrs collections - elements are inserted
*   using interleave-resistant algorithm, where order of concurrent inserts at the same index
*   is established using peer's document id seniority.
*/
class YXmlElement {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(YXmlElement.prototype);
        obj.__wbg_ptr = ptr;
        YXmlElementFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        YXmlElementFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_yxmlelement_free(ptr);
    }
    /**
    * @param {string} name
    * @param {any} attributes
    * @param {any} children
    */
    constructor(name, attributes, children) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.yxmlelement_new(retptr, ptr0, len0, addHeapObject(attributes), addHeapObject(children));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            this.__wbg_ptr = r0 >>> 0;
            return this;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @returns {number}
    */
    get type() {
        const ret = wasm.yxmlelement_type(this.__wbg_ptr);
        return ret;
    }
    /**
    * Gets unique logical identifier of this type, shared across peers collaborating on the same
    * document.
    * @returns {any}
    */
    get id() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlelement_id(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Returns true if this is a preliminary instance of `YXmlElement`.
    *
    * Preliminary instances can be nested into other shared data types.
    * Once a preliminary instance has been inserted this way, it becomes integrated into ywasm
    * document store and cannot be nested again: attempt to do so will result in an exception.
    * @returns {boolean}
    */
    get prelim() {
        const ret = wasm.yxmlelement_prelim(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
    * Checks if current shared type reference is alive and has not been deleted by its parent collection.
    * This method only works on already integrated shared types and will return false is current
    * type is preliminary (has not been integrated into document).
    * @param {YTransaction} txn
    * @returns {boolean}
    */
    alive(txn) {
        _assertClass(txn, YTransaction);
        const ret = wasm.yxmlelement_alive(this.__wbg_ptr, txn.__wbg_ptr);
        return ret !== 0;
    }
    /**
    * Returns a tag name of this XML node.
    * @param {YTransaction | undefined} txn
    * @returns {string}
    */
    name(txn) {
        let deferred2_0;
        let deferred2_1;
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlelement_name(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            var r3 = getInt32Memory0()[retptr / 4 + 3];
            var ptr1 = r0;
            var len1 = r1;
            if (r3) {
                ptr1 = 0; len1 = 0;
                throw takeObject(r2);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
    * Returns a number of child XML nodes stored within this `YXMlElement` instance.
    * @param {YTransaction | undefined} txn
    * @returns {number}
    */
    length(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlelement_length(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 >>> 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * @param {number} index
    * @param {any} xml_node
    * @param {YTransaction | undefined} txn
    */
    insert(index, xml_node, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlelement_insert(retptr, this.__wbg_ptr, index, addHeapObject(xml_node), addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {any} xml_node
    * @param {YTransaction | undefined} txn
    */
    push(xml_node, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlelement_push(retptr, this.__wbg_ptr, addHeapObject(xml_node), addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {number} index
    * @param {number | undefined} length
    * @param {YTransaction | undefined} txn
    */
    delete(index, length, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlelement_delete(retptr, this.__wbg_ptr, index, !isLikeNone(length), isLikeNone(length) ? 0 : length, addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Returns a first child of this XML node.
    * It can be either `YXmlElement`, `YXmlText` or `undefined` if current node has not children.
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    firstChild(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlelement_firstChild(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Returns a next XML sibling node of this XMl node.
    * It can be either `YXmlElement`, `YXmlText` or `undefined` if current node is a last child of
    * parent XML node.
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    nextSibling(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlelement_nextSibling(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Returns a previous XML sibling node of this XMl node.
    * It can be either `YXmlElement`, `YXmlText` or `undefined` if current node is a first child
    * of parent XML node.
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    prevSibling(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlelement_prevSibling(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Returns a parent `YXmlElement` node or `undefined` if current node has no parent assigned.
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    parent(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlelement_parent(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Returns a string representation of this XML node.
    * @param {YTransaction | undefined} txn
    * @returns {string}
    */
    toString(txn) {
        let deferred2_0;
        let deferred2_1;
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlelement_toString(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            var r3 = getInt32Memory0()[retptr / 4 + 3];
            var ptr1 = r0;
            var len1 = r1;
            if (r3) {
                ptr1 = 0; len1 = 0;
                throw takeObject(r2);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
    * Sets a `name` and `value` as new attribute for this XML node. If an attribute with the same
    * `name` already existed on that node, its value with be overridden with a provided one.
    * @param {string} name
    * @param {string} value
    * @param {YTransaction | undefined} txn
    */
    setAttribute(name, value, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ptr1 = passStringToWasm0(value, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            wasm.yxmlelement_setAttribute(retptr, this.__wbg_ptr, ptr0, len0, ptr1, len1, addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Returns a value of an attribute given its `name`. If no attribute with such name existed,
    * `null` will be returned.
    * @param {string} name
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    getAttribute(name, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.yxmlelement_getAttribute(retptr, this.__wbg_ptr, ptr0, len0, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Removes an attribute from this XML node, given its `name`.
    * @param {string} name
    * @param {YTransaction | undefined} txn
    */
    removeAttribute(name, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.yxmlelement_removeAttribute(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Returns an iterator that enables to traverse over all attributes of this XML node in
    * unspecified order.
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    attributes(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlelement_attributes(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Returns an iterator that enables a deep traversal of this XML node - starting from first
    * child over this XML node successors using depth-first strategy.
    * @param {YTransaction | undefined} txn
    * @returns {Array<any>}
    */
    treeWalker(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlelement_treeWalker(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Subscribes to all operations happening over this instance of `YXmlElement`. All changes are
    * batched and eventually triggered during transaction commit phase.
    * @param {Function} callback
    */
    observe(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlelement_observe(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Unsubscribes a callback previously subscribed with `observe` method.
    * @param {Function} callback
    * @returns {boolean}
    */
    unobserve(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlelement_unobserve(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 !== 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Subscribes to all operations happening over this Y shared type, as well as events in
    * shared types stored within this one. All changes are batched and eventually triggered
    * during transaction commit phase.
    * @param {Function} callback
    */
    observeDeep(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlelement_observeDeep(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Unsubscribes a callback previously subscribed with `observeDeep` method.
    * @param {Function} callback
    * @returns {boolean}
    */
    unobserveDeep(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlelement_unobserveDeep(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 !== 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
}
module.exports.YXmlElement = YXmlElement;

const YXmlEventFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_yxmlevent_free(ptr >>> 0));
/**
* Event generated by `YXmlElement.observe` method. Emitted during transaction commit phase.
*/
class YXmlEvent {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(YXmlEvent.prototype);
        obj.__wbg_ptr = ptr;
        YXmlEventFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        YXmlEventFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_yxmlevent_free(ptr);
    }
    /**
    * Returns an array of keys and indexes creating a path from root type down to current instance
    * of shared type (accessible via `target` getter).
    * @returns {any}
    */
    path() {
        const ret = wasm.yxmlevent_path(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * Returns a current shared type instance, that current event changes refer to.
    * @returns {any}
    */
    get target() {
        const ret = wasm.yxmlevent_target(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * @returns {any}
    */
    get origin() {
        const ret = wasm.yxmlevent_origin(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * Returns a list of attribute changes made over corresponding `YXmlText` collection within
    * bounds of current transaction. These changes follow a format:
    *
    * - { action: 'add'|'update'|'delete', oldValue: string|undefined, newValue: string|undefined }
    * @returns {any}
    */
    get keys() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlevent_keys(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Returns a list of XML child node changes made over corresponding `YXmlElement` collection
    * within bounds of current transaction. These changes follow a format:
    *
    * - { insert: (YXmlText|YXmlElement)[] }
    * - { delete: number }
    * - { retain: number }
    * @returns {any}
    */
    get delta() {
        const ret = wasm.yxmlevent_delta(this.__wbg_ptr);
        return takeObject(ret);
    }
}
module.exports.YXmlEvent = YXmlEvent;

const YXmlFragmentFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_yxmlfragment_free(ptr >>> 0));
/**
* Represents a list of `YXmlElement` and `YXmlText` types.
* A `YXmlFragment` is similar to a `YXmlElement`, but it does not have a
* nodeName and it does not have attributes. Though it can be bound to a DOM
* element - in this case the attributes and the nodeName are not shared
*/
class YXmlFragment {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(YXmlFragment.prototype);
        obj.__wbg_ptr = ptr;
        YXmlFragmentFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        YXmlFragmentFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_yxmlfragment_free(ptr);
    }
    /**
    * @param {any[]} children
    */
    constructor(children) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passArrayJsValueToWasm0(children, wasm.__wbindgen_malloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.yxmlfragment_new(retptr, ptr0, len0);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            this.__wbg_ptr = r0 >>> 0;
            return this;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @returns {number}
    */
    get type() {
        const ret = wasm.yxmlfragment_type(this.__wbg_ptr);
        return ret;
    }
    /**
    * Gets unique logical identifier of this type, shared across peers collaborating on the same
    * document.
    * @returns {any}
    */
    get id() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlfragment_id(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Returns true if this is a preliminary instance of `YXmlFragment`.
    *
    * Preliminary instances can be nested into other shared data types.
    * Once a preliminary instance has been inserted this way, it becomes integrated into ywasm
    * document store and cannot be nested again: attempt to do so will result in an exception.
    * @returns {boolean}
    */
    get prelim() {
        const ret = wasm.yarray_prelim(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
    * Checks if current shared type reference is alive and has not been deleted by its parent collection.
    * This method only works on already integrated shared types and will return false is current
    * type is preliminary (has not been integrated into document).
    * @param {YTransaction} txn
    * @returns {boolean}
    */
    alive(txn) {
        _assertClass(txn, YTransaction);
        const ret = wasm.yarray_alive(this.__wbg_ptr, txn.__wbg_ptr);
        return ret !== 0;
    }
    /**
    * Returns a number of child XML nodes stored within this `YXMlElement` instance.
    * @param {YTransaction | undefined} txn
    * @returns {number}
    */
    length(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlfragment_length(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 >>> 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * @param {number} index
    * @param {any} xml_node
    * @param {YTransaction | undefined} txn
    */
    insert(index, xml_node, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlfragment_insert(retptr, this.__wbg_ptr, index, addHeapObject(xml_node), addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {any} xml_node
    * @param {YTransaction | undefined} txn
    */
    push(xml_node, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlfragment_push(retptr, this.__wbg_ptr, addHeapObject(xml_node), addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {number} index
    * @param {number | undefined} length
    * @param {YTransaction | undefined} txn
    */
    delete(index, length, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlfragment_delete(retptr, this.__wbg_ptr, index, !isLikeNone(length), isLikeNone(length) ? 0 : length, addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Returns a first child of this XML node.
    * It can be either `YXmlElement`, `YXmlText` or `undefined` if current node has not children.
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    firstChild(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlfragment_firstChild(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Returns a string representation of this XML node.
    * @param {YTransaction | undefined} txn
    * @returns {string}
    */
    toString(txn) {
        let deferred2_0;
        let deferred2_1;
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlfragment_toString(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            var r3 = getInt32Memory0()[retptr / 4 + 3];
            var ptr1 = r0;
            var len1 = r1;
            if (r3) {
                ptr1 = 0; len1 = 0;
                throw takeObject(r2);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
    * Returns an iterator that enables a deep traversal of this XML node - starting from first
    * child over this XML node successors using depth-first strategy.
    * @param {YTransaction | undefined} txn
    * @returns {Array<any>}
    */
    treeWalker(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlfragment_treeWalker(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Subscribes to all operations happening over this instance of `YXmlFragment`. All changes are
    * batched and eventually triggered during transaction commit phase.
    * @param {Function} callback
    */
    observe(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlfragment_observe(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Unsubscribes a callback previously subscribed with `observe` method.
    * @param {Function} callback
    * @returns {boolean}
    */
    unobserve(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlfragment_unobserve(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 !== 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Subscribes to all operations happening over this Y shared type, as well as events in
    * shared types stored within this one. All changes are batched and eventually triggered
    * during transaction commit phase.
    * @param {Function} callback
    */
    observeDeep(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlfragment_observeDeep(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Unsubscribes a callback previously subscribed with `observeDeep` method.
    * @param {Function} callback
    * @returns {boolean}
    */
    unobserveDeep(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmlfragment_unobserveDeep(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 !== 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
}
module.exports.YXmlFragment = YXmlFragment;

const YXmlTextFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_yxmltext_free(ptr >>> 0));
/**
* A shared data type used for collaborative text editing, that can be used in a context of
* `YXmlElement` nodee. It enables multiple users to add and remove chunks of text in efficient
* manner. This type is internally represented as a mutable double-linked list of text chunks
* - an optimization occurs during `YTransaction.commit`, which allows to squash multiple
* consecutively inserted characters together as a single chunk of text even between transaction
* boundaries in order to preserve more efficient memory model.
*
* Just like `YXmlElement`, `YXmlText` can be marked with extra metadata in form of attributes.
*
* `YXmlText` structure internally uses UTF-8 encoding and its length is described in a number of
* bytes rather than individual characters (a single UTF-8 code point can consist of many bytes).
*
* Like all Yrs shared data types, `YXmlText` is resistant to the problem of interleaving (situation
* when characters inserted one after another may interleave with other peers concurrent inserts
* after merging all updates together). In case of Yrs conflict resolution is solved by using
* unique document id to determine correct and consistent ordering.
*/
class YXmlText {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(YXmlText.prototype);
        obj.__wbg_ptr = ptr;
        YXmlTextFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        YXmlTextFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_yxmltext_free(ptr);
    }
    /**
    * @param {string | undefined} text
    * @param {any} attributes
    */
    constructor(text, attributes) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            var ptr0 = isLikeNone(text) ? 0 : passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            var len0 = WASM_VECTOR_LEN;
            wasm.yxmltext_new(retptr, ptr0, len0, addHeapObject(attributes));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            this.__wbg_ptr = r0 >>> 0;
            return this;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @returns {number}
    */
    get type() {
        const ret = wasm.yxmltext_type(this.__wbg_ptr);
        return ret;
    }
    /**
    * Gets unique logical identifier of this type, shared across peers collaborating on the same
    * document.
    * @returns {any}
    */
    get id() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmltext_id(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Returns true if this is a preliminary instance of `YXmlText`.
    *
    * Preliminary instances can be nested into other shared data types.
    * Once a preliminary instance has been inserted this way, it becomes integrated into ywasm
    * document store and cannot be nested again: attempt to do so will result in an exception.
    * @returns {boolean}
    */
    get prelim() {
        const ret = wasm.yxmltext_prelim(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
    * Checks if current shared type reference is alive and has not been deleted by its parent collection.
    * This method only works on already integrated shared types and will return false is current
    * type is preliminary (has not been integrated into document).
    * @param {YTransaction} txn
    * @returns {boolean}
    */
    alive(txn) {
        _assertClass(txn, YTransaction);
        const ret = wasm.yxmltext_alive(this.__wbg_ptr, txn.__wbg_ptr);
        return ret !== 0;
    }
    /**
    * Returns length of an underlying string stored in this `YXmlText` instance,
    * understood as a number of UTF-8 encoded bytes.
    * @param {YTransaction | undefined} txn
    * @returns {number}
    */
    length(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmltext_length(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 >>> 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Inserts a given `chunk` of text into this `YXmlText` instance, starting at a given `index`.
    *
    * Optional object with defined `attributes` will be used to wrap provided text `chunk`
    * with a formatting blocks.
    * @param {number} index
    * @param {string} chunk
    * @param {any} attributes
    * @param {YTransaction | undefined} txn
    */
    insert(index, chunk, attributes, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(chunk, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.yxmltext_insert(retptr, this.__wbg_ptr, index, ptr0, len0, addHeapObject(attributes), addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Formats text within bounds specified by `index` and `len` with a given formatting
    * attributes.
    * @param {number} index
    * @param {number} length
    * @param {any} attributes
    * @param {YTransaction | undefined} txn
    */
    format(index, length, attributes, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmltext_format(retptr, this.__wbg_ptr, index, length, addHeapObject(attributes), addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {number} lower
    * @param {number} upper
    * @param {boolean | undefined} lower_open
    * @param {boolean | undefined} upper_open
    * @param {YTransaction | undefined} txn
    * @returns {YWeakLink}
    */
    quote(lower, upper, lower_open, upper_open, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmltext_quote(retptr, this.__wbg_ptr, lower, upper, isLikeNone(lower_open) ? 0xFFFFFF : lower_open ? 1 : 0, isLikeNone(upper_open) ? 0xFFFFFF : upper_open ? 1 : 0, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return YWeakLink.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Returns the Delta representation of this YXmlText type.
    * @param {any} snapshot
    * @param {any} prev_snapshot
    * @param {Function | undefined} compute_ychange
    * @param {YTransaction | undefined} txn
    * @returns {Array<any>}
    */
    toDelta(snapshot, prev_snapshot, compute_ychange, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmltext_toDelta(retptr, this.__wbg_ptr, addHeapObject(snapshot), addHeapObject(prev_snapshot), isLikeNone(compute_ychange) ? 0 : addHeapObject(compute_ychange), addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Inserts a given `embed` object into this `YXmlText` instance, starting at a given `index`.
    *
    * Optional object with defined `attributes` will be used to wrap provided `embed`
    * with a formatting blocks.`attributes` are only supported for a `YXmlText` instance which
    * already has been integrated into document store.
    * @param {number} index
    * @param {any} embed
    * @param {any} attributes
    * @param {YTransaction | undefined} txn
    */
    insertEmbed(index, embed, attributes, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmltext_insertEmbed(retptr, this.__wbg_ptr, index, addHeapObject(embed), addHeapObject(attributes), addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Appends a given `chunk` of text at the end of `YXmlText` instance.
    *
    * Optional object with defined `attributes` will be used to wrap provided text `chunk`
    * with a formatting blocks.
    * @param {string} chunk
    * @param {any} attributes
    * @param {YTransaction | undefined} txn
    */
    push(chunk, attributes, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(chunk, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.yxmltext_push(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(attributes), addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * @param {Array<any>} delta
    * @param {YTransaction | undefined} txn
    */
    applyDelta(delta, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmltext_applyDelta(retptr, this.__wbg_ptr, addHeapObject(delta), addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Deletes a specified range of of characters, starting at a given `index`.
    * Both `index` and `length` are counted in terms of a number of UTF-8 character bytes.
    * @param {number} index
    * @param {number} length
    * @param {YTransaction | undefined} txn
    */
    delete(index, length, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmltext_delete(retptr, this.__wbg_ptr, index, length, addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Returns a next XML sibling node of this XMl node.
    * It can be either `YXmlElement`, `YXmlText` or `undefined` if current node is a last child of
    * parent XML node.
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    nextSibling(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmltext_nextSibling(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Returns a previous XML sibling node of this XMl node.
    * It can be either `YXmlElement`, `YXmlText` or `undefined` if current node is a first child
    * of parent XML node.
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    prevSibling(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmltext_prevSibling(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Returns a parent `YXmlElement` node or `undefined` if current node has no parent assigned.
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    parent(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmltext_parent(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Returns an underlying string stored in this `YXmlText` instance.
    * @param {YTransaction | undefined} txn
    * @returns {string}
    */
    toString(txn) {
        let deferred2_0;
        let deferred2_1;
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmltext_toString(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            var r3 = getInt32Memory0()[retptr / 4 + 3];
            var ptr1 = r0;
            var len1 = r1;
            if (r3) {
                ptr1 = 0; len1 = 0;
                throw takeObject(r2);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
    * Sets a `name` and `value` as new attribute for this XML node. If an attribute with the same
    * `name` already existed on that node, its value with be overridden with a provided one.
    * @param {string} name
    * @param {string} value
    * @param {YTransaction | undefined} txn
    */
    setAttribute(name, value, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ptr1 = passStringToWasm0(value, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            wasm.yxmltext_setAttribute(retptr, this.__wbg_ptr, ptr0, len0, ptr1, len1, addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Returns a value of an attribute given its `name`. If no attribute with such name existed,
    * `null` will be returned.
    * @param {string} name
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    getAttribute(name, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.yxmltext_getAttribute(retptr, this.__wbg_ptr, ptr0, len0, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Removes an attribute from this XML node, given its `name`.
    * @param {string} name
    * @param {YTransaction | undefined} txn
    */
    removeAttribute(name, txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.yxmltext_removeAttribute(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Returns an iterator that enables to traverse over all attributes of this XML node in
    * unspecified order.
    * @param {YTransaction | undefined} txn
    * @returns {any}
    */
    attributes(txn) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmltext_attributes(retptr, this.__wbg_ptr, addBorrowedObject(txn));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            heap[stack_pointer++] = undefined;
        }
    }
    /**
    * Subscribes to all operations happening over this instance of `YXmlText`. All changes are
    * batched and eventually triggered during transaction commit phase.
    * @param {Function} callback
    */
    observe(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmltext_observe(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Unsubscribes a callback previously subscribed with `observe` method.
    * @param {Function} callback
    * @returns {boolean}
    */
    unobserve(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmltext_unobserve(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 !== 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Subscribes to all operations happening over this Y shared type, as well as events in
    * shared types stored within this one. All changes are batched and eventually triggered
    * during transaction commit phase.
    * @param {Function} callback
    */
    observeDeep(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmltext_observeDeep(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Unsubscribes a callback previously subscribed with `observe` method.
    * @param {Function} callback
    * @returns {boolean}
    */
    unobserveDeep(callback) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmltext_unobserveDeep(retptr, this.__wbg_ptr, addHeapObject(callback));
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return r0 !== 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
}
module.exports.YXmlText = YXmlText;

const YXmlTextEventFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_yxmltextevent_free(ptr >>> 0));
/**
* Event generated by `YXmlText.observe` method. Emitted during transaction commit phase.
*/
class YXmlTextEvent {

    static __wrap(ptr) {
        ptr = ptr >>> 0;
        const obj = Object.create(YXmlTextEvent.prototype);
        obj.__wbg_ptr = ptr;
        YXmlTextEventFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }

    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        YXmlTextEventFinalization.unregister(this);
        return ptr;
    }

    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_yxmltextevent_free(ptr);
    }
    /**
    * Returns an array of keys and indexes creating a path from root type down to current instance
    * of shared type (accessible via `target` getter).
    * @returns {any}
    */
    path() {
        const ret = wasm.yxmltextevent_path(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * Returns a current shared type instance, that current event changes refer to.
    * @returns {any}
    */
    get target() {
        const ret = wasm.yxmltextevent_target(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * @returns {any}
    */
    get origin() {
        const ret = wasm.yxmltextevent_origin(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
    * Returns a list of text changes made over corresponding `YText` collection within
    * bounds of current transaction. These changes follow a format:
    *
    * - { insert: string, attributes: any|undefined }
    * - { delete: number }
    * - { retain: number, attributes: any|undefined }
    * @returns {any}
    */
    get delta() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmltextevent_delta(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
    * Returns a list of attribute changes made over corresponding `YXmlText` collection within
    * bounds of current transaction. These changes follow a format:
    *
    * - { action: 'add'|'update'|'delete', oldValue: string|undefined, newValue: string|undefined }
    * @returns {any}
    */
    get keys() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.yxmltextevent_keys(retptr, this.__wbg_ptr);
            var r0 = getInt32Memory0()[retptr / 4 + 0];
            var r1 = getInt32Memory0()[retptr / 4 + 1];
            var r2 = getInt32Memory0()[retptr / 4 + 2];
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
}
module.exports.YXmlTextEvent = YXmlTextEvent;

module.exports.__wbindgen_string_new = function(arg0, arg1) {
    const ret = getStringFromWasm0(arg0, arg1);
    return addHeapObject(ret);
};

module.exports.__wbindgen_is_undefined = function(arg0) {
    const ret = getObject(arg0) === undefined;
    return ret;
};

module.exports.__wbg_yweaklink_new = function(arg0) {
    const ret = YWeakLink.__wrap(arg0);
    return addHeapObject(ret);
};

module.exports.__wbindgen_object_drop_ref = function(arg0) {
    takeObject(arg0);
};

module.exports.__wbindgen_is_null = function(arg0) {
    const ret = getObject(arg0) === null;
    return ret;
};

module.exports.__wbg_ysubdocsevent_new = function(arg0) {
    const ret = YSubdocsEvent.__wrap(arg0);
    return addHeapObject(ret);
};

module.exports.__wbg_ydoc_new = function(arg0) {
    const ret = YDoc.__wrap(arg0);
    return addHeapObject(ret);
};

module.exports.__wbg_yweaklinkevent_new = function(arg0) {
    const ret = YWeakLinkEvent.__wrap(arg0);
    return addHeapObject(ret);
};

module.exports.__wbg_ytextevent_new = function(arg0) {
    const ret = YTextEvent.__wrap(arg0);
    return addHeapObject(ret);
};

module.exports.__wbg_yxmlevent_new = function(arg0) {
    const ret = YXmlEvent.__wrap(arg0);
    return addHeapObject(ret);
};

module.exports.__wbg_yundoevent_new = function(arg0) {
    const ret = YUndoEvent.__wrap(arg0);
    return addHeapObject(ret);
};

module.exports.__wbg_yxmltextevent_new = function(arg0) {
    const ret = YXmlTextEvent.__wrap(arg0);
    return addHeapObject(ret);
};

module.exports.__wbg_ymapevent_new = function(arg0) {
    const ret = YMapEvent.__wrap(arg0);
    return addHeapObject(ret);
};

module.exports.__wbg_yarrayevent_new = function(arg0) {
    const ret = YArrayEvent.__wrap(arg0);
    return addHeapObject(ret);
};

module.exports.__wbg_ytransaction_new = function(arg0) {
    const ret = YTransaction.__wrap(arg0);
    return addHeapObject(ret);
};

module.exports.__wbindgen_string_get = function(arg0, arg1) {
    const obj = getObject(arg1);
    const ret = typeof(obj) === 'string' ? obj : undefined;
    var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    var len1 = WASM_VECTOR_LEN;
    getInt32Memory0()[arg0 / 4 + 1] = len1;
    getInt32Memory0()[arg0 / 4 + 0] = ptr1;
};

module.exports.__wbindgen_object_clone_ref = function(arg0) {
    const ret = getObject(arg0);
    return addHeapObject(ret);
};

module.exports.__wbg_ymap_new = function(arg0) {
    const ret = YMap.__wrap(arg0);
    return addHeapObject(ret);
};

module.exports.__wbindgen_is_object = function(arg0) {
    const val = getObject(arg0);
    const ret = typeof(val) === 'object' && val !== null;
    return ret;
};

module.exports.__wbg_ytext_new = function(arg0) {
    const ret = YText.__wrap(arg0);
    return addHeapObject(ret);
};

module.exports.__wbg_yxmltext_new = function(arg0) {
    const ret = YXmlText.__wrap(arg0);
    return addHeapObject(ret);
};

module.exports.__wbindgen_number_get = function(arg0, arg1) {
    const obj = getObject(arg1);
    const ret = typeof(obj) === 'number' ? obj : undefined;
    getFloat64Memory0()[arg0 / 8 + 1] = isLikeNone(ret) ? 0 : ret;
    getInt32Memory0()[arg0 / 4 + 0] = !isLikeNone(ret);
};

module.exports.__wbindgen_number_new = function(arg0) {
    const ret = arg0;
    return addHeapObject(ret);
};

module.exports.__wbg_yarray_new = function(arg0) {
    const ret = YArray.__wrap(arg0);
    return addHeapObject(ret);
};

module.exports.__wbg_yxmlelement_new = function(arg0) {
    const ret = YXmlElement.__wrap(arg0);
    return addHeapObject(ret);
};

module.exports.__wbg_yxmlfragment_new = function(arg0) {
    const ret = YXmlFragment.__wrap(arg0);
    return addHeapObject(ret);
};

module.exports.__wbindgen_boolean_get = function(arg0) {
    const v = getObject(arg0);
    const ret = typeof(v) === 'boolean' ? (v ? 1 : 0) : 2;
    return ret;
};

module.exports.__wbindgen_bigint_from_i64 = function(arg0) {
    const ret = arg0;
    return addHeapObject(ret);
};

module.exports.__wbindgen_is_bigint = function(arg0) {
    const ret = typeof(getObject(arg0)) === 'bigint';
    return ret;
};

module.exports.__wbindgen_bigint_from_u64 = function(arg0) {
    const ret = BigInt.asUintN(64, arg0);
    return addHeapObject(ret);
};

module.exports.__wbg_new_abda76e883ba8a5f = function() {
    const ret = new Error();
    return addHeapObject(ret);
};

module.exports.__wbg_stack_658279fe44541cf6 = function(arg0, arg1) {
    const ret = getObject(arg1).stack;
    const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len1 = WASM_VECTOR_LEN;
    getInt32Memory0()[arg0 / 4 + 1] = len1;
    getInt32Memory0()[arg0 / 4 + 0] = ptr1;
};

module.exports.__wbg_error_f851667af71bcfc6 = function(arg0, arg1) {
    let deferred0_0;
    let deferred0_1;
    try {
        deferred0_0 = arg0;
        deferred0_1 = arg1;
        console.error(getStringFromWasm0(arg0, arg1));
    } finally {
        wasm.__wbindgen_free(deferred0_0, deferred0_1, 1);
    }
};

module.exports.__wbg_crypto_566d7465cdbb6b7a = function(arg0) {
    const ret = getObject(arg0).crypto;
    return addHeapObject(ret);
};

module.exports.__wbg_process_dc09a8c7d59982f6 = function(arg0) {
    const ret = getObject(arg0).process;
    return addHeapObject(ret);
};

module.exports.__wbg_versions_d98c6400c6ca2bd8 = function(arg0) {
    const ret = getObject(arg0).versions;
    return addHeapObject(ret);
};

module.exports.__wbg_node_caaf83d002149bd5 = function(arg0) {
    const ret = getObject(arg0).node;
    return addHeapObject(ret);
};

module.exports.__wbindgen_is_string = function(arg0) {
    const ret = typeof(getObject(arg0)) === 'string';
    return ret;
};

module.exports.__wbg_require_94a9da52636aacbf = function() { return handleError(function () {
    const ret = module.require;
    return addHeapObject(ret);
}, arguments) };

module.exports.__wbindgen_is_function = function(arg0) {
    const ret = typeof(getObject(arg0)) === 'function';
    return ret;
};

module.exports.__wbg_msCrypto_0b84745e9245cdf6 = function(arg0) {
    const ret = getObject(arg0).msCrypto;
    return addHeapObject(ret);
};

module.exports.__wbg_randomFillSync_290977693942bf03 = function() { return handleError(function (arg0, arg1) {
    getObject(arg0).randomFillSync(takeObject(arg1));
}, arguments) };

module.exports.__wbg_getRandomValues_260cc23a41afad9a = function() { return handleError(function (arg0, arg1) {
    getObject(arg0).getRandomValues(getObject(arg1));
}, arguments) };

module.exports.__wbg_get_bd8e338fbd5f5cc8 = function(arg0, arg1) {
    const ret = getObject(arg0)[arg1 >>> 0];
    return addHeapObject(ret);
};

module.exports.__wbg_length_cd7af8117672b8b8 = function(arg0) {
    const ret = getObject(arg0).length;
    return ret;
};

module.exports.__wbg_new_16b304a2cfa7ff4a = function() {
    const ret = new Array();
    return addHeapObject(ret);
};

module.exports.__wbg_newnoargs_e258087cd0daa0ea = function(arg0, arg1) {
    const ret = new Function(getStringFromWasm0(arg0, arg1));
    return addHeapObject(ret);
};

module.exports.__wbg_new_d9bc3a0147634640 = function() {
    const ret = new Map();
    return addHeapObject(ret);
};

module.exports.__wbg_get_e3c254076557e348 = function() { return handleError(function (arg0, arg1) {
    const ret = Reflect.get(getObject(arg0), getObject(arg1));
    return addHeapObject(ret);
}, arguments) };

module.exports.__wbg_call_27c0f87801dedf93 = function() { return handleError(function (arg0, arg1) {
    const ret = getObject(arg0).call(getObject(arg1));
    return addHeapObject(ret);
}, arguments) };

module.exports.__wbg_new_72fb9a18b5ae2624 = function() {
    const ret = new Object();
    return addHeapObject(ret);
};

module.exports.__wbg_new_32f8dd294d1394fd = function(arg0) {
    const ret = new Set(getObject(arg0));
    return addHeapObject(ret);
};

module.exports.__wbg_self_ce0dbfc45cf2f5be = function() { return handleError(function () {
    const ret = self.self;
    return addHeapObject(ret);
}, arguments) };

module.exports.__wbg_window_c6fb939a7f436783 = function() { return handleError(function () {
    const ret = window.window;
    return addHeapObject(ret);
}, arguments) };

module.exports.__wbg_globalThis_d1e6af4856ba331b = function() { return handleError(function () {
    const ret = globalThis.globalThis;
    return addHeapObject(ret);
}, arguments) };

module.exports.__wbg_global_207b558942527489 = function() { return handleError(function () {
    const ret = global.global;
    return addHeapObject(ret);
}, arguments) };

module.exports.__wbg_from_89e3fc3ba5e6fb48 = function(arg0) {
    const ret = Array.from(getObject(arg0));
    return addHeapObject(ret);
};

module.exports.__wbg_isArray_2ab64d95e09ea0ae = function(arg0) {
    const ret = Array.isArray(getObject(arg0));
    return ret;
};

module.exports.__wbg_push_a5b05aedc7234f9f = function(arg0, arg1) {
    const ret = getObject(arg0).push(getObject(arg1));
    return ret;
};

module.exports.__wbg_call_b3ca7c6051f9bec1 = function() { return handleError(function (arg0, arg1, arg2) {
    const ret = getObject(arg0).call(getObject(arg1), getObject(arg2));
    return addHeapObject(ret);
}, arguments) };

module.exports.__wbg_call_8e7cb608789c2528 = function() { return handleError(function (arg0, arg1, arg2, arg3) {
    const ret = getObject(arg0).call(getObject(arg1), getObject(arg2), getObject(arg3));
    return addHeapObject(ret);
}, arguments) };

module.exports.__wbg_set_8417257aaedc936b = function(arg0, arg1, arg2) {
    const ret = getObject(arg0).set(getObject(arg1), getObject(arg2));
    return addHeapObject(ret);
};

module.exports.__wbg_now_3014639a94423537 = function() {
    const ret = Date.now();
    return ret;
};

module.exports.__wbg_entries_95cc2c823b285a09 = function(arg0) {
    const ret = Object.entries(getObject(arg0));
    return addHeapObject(ret);
};

module.exports.__wbg_buffer_12d079cc21e14bdb = function(arg0) {
    const ret = getObject(arg0).buffer;
    return addHeapObject(ret);
};

module.exports.__wbg_newwithbyteoffsetandlength_aa4a17c33a06e5cb = function(arg0, arg1, arg2) {
    const ret = new Uint8Array(getObject(arg0), arg1 >>> 0, arg2 >>> 0);
    return addHeapObject(ret);
};

module.exports.__wbg_new_63b92bc8671ed464 = function(arg0) {
    const ret = new Uint8Array(getObject(arg0));
    return addHeapObject(ret);
};

module.exports.__wbg_set_a47bac70306a19a7 = function(arg0, arg1, arg2) {
    getObject(arg0).set(getObject(arg1), arg2 >>> 0);
};

module.exports.__wbg_length_c20a40f15020d68a = function(arg0) {
    const ret = getObject(arg0).length;
    return ret;
};

module.exports.__wbg_newwithlength_e9b4878cebadb3d3 = function(arg0) {
    const ret = new Uint8Array(arg0 >>> 0);
    return addHeapObject(ret);
};

module.exports.__wbg_subarray_a1f73cd4b5b42fe1 = function(arg0, arg1, arg2) {
    const ret = getObject(arg0).subarray(arg1 >>> 0, arg2 >>> 0);
    return addHeapObject(ret);
};

module.exports.__wbg_set_1f9b04f170055d33 = function() { return handleError(function (arg0, arg1, arg2) {
    const ret = Reflect.set(getObject(arg0), getObject(arg1), getObject(arg2));
    return ret;
}, arguments) };

module.exports.__wbg_parse_66d1801634e099ac = function() { return handleError(function (arg0, arg1) {
    const ret = JSON.parse(getStringFromWasm0(arg0, arg1));
    return addHeapObject(ret);
}, arguments) };

module.exports.__wbg_stringify_8887fe74e1c50d81 = function() { return handleError(function (arg0) {
    const ret = JSON.stringify(getObject(arg0));
    return addHeapObject(ret);
}, arguments) };

module.exports.__wbindgen_debug_string = function(arg0, arg1) {
    const ret = debugString(getObject(arg1));
    const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len1 = WASM_VECTOR_LEN;
    getInt32Memory0()[arg0 / 4 + 1] = len1;
    getInt32Memory0()[arg0 / 4 + 0] = ptr1;
};

module.exports.__wbindgen_throw = function(arg0, arg1) {
    throw new Error(getStringFromWasm0(arg0, arg1));
};

module.exports.__wbindgen_memory = function() {
    const ret = wasm.memory;
    return addHeapObject(ret);
};

// patched for Cloudflare Workers: the wasm module is imported by the bundler and
// instantiated synchronously through __init (runtime compilation is not allowed).
module.exports.__init = function (wasmModule) {
  if (wasm) return;
  const instance = new WebAssembly.Instance(wasmModule, imports);
  wasm = instance.exports;
  module.exports.__wasm = wasm;
};
