// AppFlowy documents and folder views, edited directly as yrs data, in the same
// shape collab-document / collab-folder write (checked against a client-made doc):
//
//   document: { page_id, blocks: { id: {id, ty, parent, children, data(json), external_id, external_type} },
//               meta: { children_map: { childrenId: [blockId] }, text_map: { textId: YText } } }
//   folder:   { views: { id: {id, bid, name, layout, created_at, created_by, last_edited_time,
//                              last_edited_by, icon, desc?, extra?} },
//               relation: { parentId: [{id}] }, section: {...}, meta: {...} }

import * as Y from './yrs.js';

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-';
export function nanoid(n = 10) {
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  let s = '';
  for (const b of bytes) s += ALPHABET[b & 63];
  return s;
}

// ------------------------------------------------------------ markdown -> blocks
// Returns [{ ty, data, delta, children: [...] }]
export function parseMarkdown(md) {
  const lines = String(md || '').replace(/\r\n?/g, '\n').split('\n');
  const root = { children: [] };
  const stack = [{ indent: -1, node: root }];
  let i = 0;
  const push = (indent, block) => {
    while (stack.length > 1 && stack[stack.length - 1].indent >= indent) stack.pop();
    stack[stack.length - 1].node.children.push(block);
    if (['bulleted_list', 'numbered_list', 'todo_list', 'toggle_list'].includes(block.ty)) stack.push({ indent, node: block });
  };
  while (i < lines.length) {
    const raw = lines[i];
    const indent = raw.match(/^\s*/)[0].replace(/\t/g, '  ').length;
    const line = raw.trim();
    i++;
    if (!line) { stack.length = 1; continue; }
    let m;
    if ((m = line.match(/^```\s*([\w+-]*)/))) {
      const code = [];
      while (i < lines.length && !lines[i].trim().startsWith('```')) code.push(lines[i++]);
      i++;
      push(-1, { ty: 'code', data: { language: m[1] || 'plaintext' }, delta: [{ insert: code.join('\n') }], children: [] });
      stack.length = 1;
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) { push(-1, { ty: 'divider', data: {}, children: [] }); stack.length = 1; continue; }
    if ((m = line.match(/^(#{1,6})\s+(.*)$/))) { push(-1, { ty: 'heading', data: { level: Math.min(m[1].length, 3) }, delta: inline(m[2]), children: [] }); stack.length = 1; continue; }
    if ((m = line.match(/^>\s?(.*)$/))) { push(-1, { ty: 'quote', data: {}, delta: inline(m[1]), children: [] }); stack.length = 1; continue; }
    if ((m = line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/))) { push(-1, { ty: 'image', data: { url: m[2], align: 'center', image_type: 2 }, children: [] }); stack.length = 1; continue; }
    if ((m = line.match(/^[-*+]\s+\[([ xX])\]\s+(.*)$/))) { push(indent, { ty: 'todo_list', data: { checked: m[1] !== ' ' }, delta: inline(m[2]), children: [] }); continue; }
    if ((m = line.match(/^[-*+]\s+(.*)$/))) { push(indent, { ty: 'bulleted_list', data: {}, delta: inline(m[1]), children: [] }); continue; }
    if ((m = line.match(/^\d+[.)]\s+(.*)$/))) { push(indent, { ty: 'numbered_list', data: {}, delta: inline(m[1]), children: [] }); continue; }
    stack.length = 1;
    push(-1, { ty: 'paragraph', data: {}, delta: inline(line), children: [] });
  }
  return root.children;
}

// Inline markdown -> delta ops with AppFlowy attributes (bold, italic, strikethrough, code, href)
export function inline(text) {
  const ops = [];
  const re = /(\*\*([^*]+)\*\*|__([^_]+)__|~~([^~]+)~~|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|\*([^*]+)\*|_([^_]+)_)/g;
  let last = 0, m;
  const add = (insert, attributes) => { if (insert) ops.push(attributes ? { insert, attributes } : { insert }); };
  while ((m = re.exec(text))) {
    add(text.slice(last, m.index));
    if (m[2] || m[3]) add(m[2] || m[3], { bold: true });
    else if (m[4]) add(m[4], { strikethrough: true });
    else if (m[5]) add(m[5], { code: true });
    else if (m[6]) add(m[6], { href: m[7] });
    else add(m[8] || m[9], { italic: true });
    last = re.lastIndex;
  }
  add(text.slice(last));
  return ops;
}

// ------------------------------------------------------------ blocks -> markdown
function deltaToMd(ops) {
  return (ops || []).map((op) => {
    let t = typeof op.insert === 'string' ? op.insert : '';
    const a = op.attributes || {};
    if (!t) return '';
    if (a.code) t = '`' + t + '`';
    if (a.bold) t = `**${t}**`;
    if (a.italic) t = `*${t}*`;
    if (a.strikethrough) t = `~~${t}~~`;
    if (a.href) t = `[${t}](${a.href})`;
    if (a.mention) t = `@${a.mention.page_id || a.mention.type || 'mention'}`;
    return t;
  }).join('');
}

function readDocJson(doc) {
  const data = doc.getMap('data').toJson(undefined);
  return data.document;
}

function textDelta(doc, externalId) {
  const textMap = doc.getMap('data').get('document', undefined)?.get('meta', undefined)?.get('text_map', undefined);
  const t = textMap?.get(externalId, undefined);
  if (!t) return [];
  if (typeof t.toDelta === 'function') return t.toDelta(undefined, undefined, undefined);
  return [{ insert: String(t.toString(undefined)) }];
}

export function documentToMarkdown(doc) {
  const d = readDocJson(doc);
  if (!d) return '';
  const blocks = d.blocks || {};
  const cmap = d.meta?.children_map || {};
  const out = [];
  const walk = (blockId, depth, ordinal) => {
    const b = blocks[blockId];
    if (!b) return;
    const data = (() => { try { return JSON.parse(b.data || '{}'); } catch { return {}; } })();
    const text = b.external_id ? deltaToMd(textDelta(doc, b.external_id)) : (data.delta ? deltaToMd(data.delta) : '');
    const pad = '  '.repeat(depth);
    switch (b.ty) {
      case 'page': break;
      case 'heading': out.push(`${'#'.repeat(data.level || 1)} ${text}`); break;
      case 'bulleted_list': out.push(`${pad}- ${text}`); break;
      case 'numbered_list': out.push(`${pad}${ordinal}. ${text}`); break;
      case 'todo_list': out.push(`${pad}- [${data.checked ? 'x' : ' '}] ${text}`); break;
      case 'toggle_list': out.push(`${pad}- ${text}`); break;
      case 'quote': out.push(`> ${text}`); break;
      case 'callout': out.push(`> ${data.icon || ''} ${text}`.trim()); break;
      case 'code': out.push('```' + (data.language || ''), text, '```'); break;
      case 'divider': out.push('---'); break;
      case 'image': out.push(`![](${data.url || ''})`); break;
      default: if (text || b.ty !== 'paragraph') out.push(text || `[${b.ty}]`); else out.push('');
    }
    const kids = cmap[b.children] || [];
    let n = 0;
    for (const k of kids) {
      const kb = blocks[k];
      n = kb?.ty === 'numbered_list' ? n + 1 : 0;
      walk(k, b.ty === 'page' ? 0 : depth + 1, n);
    }
  };
  walk(d.page_id, 0, 0);
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

// ------------------------------------------------------------ writing documents
function docMaps(doc) {
  const data = doc.getMap('data');
  let root = data.get('document', undefined);
  if (!root) {
    data.set('document', new Y.YMap({}), undefined);
    root = data.get('document', undefined);
  }
  for (const k of ['blocks', 'meta']) if (!root.get(k, undefined)) root.set(k, new Y.YMap({}), undefined);
  const meta = root.get('meta', undefined);
  for (const k of ['children_map', 'text_map']) if (!meta.get(k, undefined)) meta.set(k, new Y.YMap({}), undefined);
  return { root, blocks: root.get('blocks', undefined), childrenMap: meta.get('children_map', undefined), textMap: meta.get('text_map', undefined) };
}

function writeText(textMap, externalId, delta) {
  textMap.set(externalId, new Y.YText(''), undefined);
  const t = textMap.get(externalId, undefined);
  let pos = 0;
  for (const op of delta || []) {
    if (!op.insert) continue;
    // explicit attributes ({} for plain) so text does not inherit the previous run's formatting
    t.insert(pos, op.insert, op.attributes || {}, undefined);
    pos += [...op.insert].length;
  }
}

function insertBlock(maps, parentId, block) {
  const id = nanoid();
  const childrenId = nanoid();
  const hasText = block.delta !== undefined;
  const externalId = hasText ? nanoid() : null;
  maps.blocks.set(id, new Y.YMap({
    id, ty: block.ty, parent: parentId, children: childrenId,
    data: JSON.stringify(block.data || {}),
    external_id: externalId, external_type: hasText ? 'text' : null,
  }), undefined);
  maps.childrenMap.set(childrenId, new Y.YArray([]), undefined);
  if (hasText) writeText(maps.textMap, externalId, block.delta);
  const kids = [];
  for (const c of block.children || []) kids.push(insertBlock(maps, id, c));
  if (kids.length) maps.childrenMap.get(childrenId, undefined).push(kids, undefined);
  return id;
}

// Creates a new document in an empty doc.
export function writeNewDocument(doc, markdown) {
  const maps = docMaps(doc);
  const pageId = nanoid();
  const pageChildren = nanoid();
  maps.root.set('page_id', pageId, undefined);
  maps.blocks.set(pageId, new Y.YMap({
    id: pageId, ty: 'page', parent: '', children: pageChildren, data: '{}', external_id: null, external_type: null,
  }), undefined);
  maps.childrenMap.set(pageChildren, new Y.YArray([]), undefined);
  let blocks = parseMarkdown(markdown);
  if (!blocks.length) blocks = [{ ty: 'paragraph', data: {}, delta: [], children: [] }];
  const ids = blocks.map((b) => insertBlock(maps, pageId, b));
  maps.childrenMap.get(pageChildren, undefined).push(ids, undefined);
}

// Appends markdown blocks at the end of an existing document.
export function appendToDocument(doc, markdown) {
  const maps = docMaps(doc);
  const pageId = maps.root.get('page_id', undefined);
  const page = maps.blocks.get(pageId, undefined);
  if (!page) throw new Error('document has no page block');
  const childrenId = page.get('children', undefined);
  let arr = maps.childrenMap.get(childrenId, undefined);
  if (!arr) { maps.childrenMap.set(childrenId, new Y.YArray([]), undefined); arr = maps.childrenMap.get(childrenId, undefined); }
  const ids = parseMarkdown(markdown).map((b) => insertBlock(maps, pageId, b));
  if (ids.length) arr.push(ids, undefined);
  return ids.length;
}

// Replaces the whole body (the old blocks are removed from the page).
export function replaceDocument(doc, markdown) {
  const maps = docMaps(doc);
  const pageId = maps.root.get('page_id', undefined);
  const page = maps.blocks.get(pageId, undefined);
  if (!page) { writeNewDocument(doc, markdown); return; }
  const childrenId = page.get('children', undefined);
  const arr = maps.childrenMap.get(childrenId, undefined);
  const len = arr ? arr.length(undefined) : 0;
  if (len) arr.delete(0, len, undefined);
  appendToDocument(doc, markdown);
}

// ------------------------------------------------------------ folder
export function folderJson(doc) {
  return doc.getMap('data').toJson(undefined)?.folder || null;
}

export function listViews(doc) {
  const f = folderJson(doc);
  if (!f) return [];
  const views = f.views || {};
  const rel = f.relation || {};
  const trash = new Set(Object.values(f.section?.trash || {}).flat().map((x) => x.id));
  const workspaceId = f.meta?.current_workspace;
  const out = [];
  const walk = (id, depth, path) => {
    for (const c of rel[id] || []) {
      const v = views[c.id];
      if (!v || trash.has(c.id)) continue;
      const p = [...path, v.name];
      out.push({ id: v.id, name: v.name, parent_id: v.bid, layout: ['document', 'grid', 'board', 'calendar', 'chat'][Number(v.layout)] || String(v.layout), depth, path: p.join(' / ') });
      walk(c.id, depth + 1, p);
    }
  };
  walk(workspaceId, 0, []);
  return out;
}

export function addView(doc, { id, parentId, name, layout = 0, uid, icon = '' }) {
  const folder = doc.getMap('data').get('folder', undefined);
  if (!folder) throw new Error('workspace folder not found');
  const now = Math.floor(Date.now() / 1000);
  // Plain numbers: ywasm 0.21 cannot write BigInt, and yrs reads Any::Number back as i64.
  folder.get('views', undefined).set(id, new Y.YMap({
    id, bid: parentId, name, layout: layout, created_at: now, created_by: uid,
    last_edited_time: now, last_edited_by: uid, icon,
  }), undefined);
  const relation = folder.get('relation', undefined);
  if (!relation.get(parentId, undefined)) relation.set(parentId, new Y.YArray([]), undefined);
  relation.get(parentId, undefined).push([{ id }], undefined);
  relation.set(id, new Y.YArray([]), undefined);
}

export function renameView(doc, id, name, uid) {
  const v = doc.getMap('data').get('folder', undefined)?.get('views', undefined)?.get(id, undefined);
  if (!v) throw new Error('page not found');
  v.set('name', name, undefined);
  v.set('last_edited_time', Math.floor(Date.now() / 1000), undefined);
  if (uid) v.set('last_edited_by', uid, undefined);
}
