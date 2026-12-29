// Windows keeps a program's menus and texts in a language file beside it (en-US/Game.exe.mui). The Windows in the
// browser does not look there, so a copy of the program gets them back: its own resources and the language file's,
// together in one new section. The visitor's files stay as they are.
const align = (n, a) => Math.ceil(n / a) * a;
const open = (bytes) => {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const pe = v.getUint32(60, true); const opt = pe + 24; const wide = v.getUint16(opt, true) === 0x20b;
  const count = v.getUint16(pe + 6, true); const table = opt + v.getUint16(pe + 20, true);
  const sections = Array.from({ length: count }, (_, i) => { const s = table + i * 40; return { size: v.getUint32(s + 8, true), at: v.getUint32(s + 12, true), raw: v.getUint32(s + 16, true), file: v.getUint32(s + 20, true) }; });
  const place = (rva) => { const s = sections.find((x) => rva >= x.at && rva < x.at + Math.max(x.size, x.raw)); return s ? rva - s.at + s.file : -1; };
  return { bytes, v, pe, opt, count, table, sections, place, dirs: opt + (wide ? 112 : 96) };
};
// type -> name -> language -> { data, page }; names are numbers or texts
const tree = (p) => {
  const root = p.v.getUint32(p.dirs + 16, true); const out = new Map(); if (!root) return out;
  const base = p.place(root);
  const walk = (at, depth, into) => {
    const n = p.v.getUint16(at + 12, true) + p.v.getUint16(at + 14, true);
    for (let i = 0; i < n; i++) {
      let name = p.v.getUint32(at + 16 + i * 8, true); const to = p.v.getUint32(at + 20 + i * 8, true);
      if (name >>> 31) { const s = base + (name & 0x7fffffff); name = String.fromCharCode(...Array.from({ length: p.v.getUint16(s, true) }, (_, k) => p.v.getUint16(s + 2 + k * 2, true))); }
      if (to >>> 31) { const next = new Map(); into.set(name, next); walk(base + (to & 0x7fffffff), depth + 1, next); } else {
        const e = base + to; const from = p.place(p.v.getUint32(e, true)); into.set(name, { data: p.bytes.subarray(from, from + p.v.getUint32(e + 4, true)), page: p.v.getUint32(e + 8, true) });
      }
    }
  };
  walk(base, 0, out); return out;
};
/** Windows' texts lie end to end, each with its length in front and nothing after it. These boxes read on past the end of
 *  their title unless it is closed, so the ones named here get the zero that closes them. */
const closed = (block, which) => {
  const v = new DataView(block.buffer, block.byteOffset, block.byteLength); let at = 0;
  for (let i = 0; i < which; i++) at += 2 + v.getUint16(at, true) * 2;
  const n = v.getUint16(at, true); if (!n) return block;
  const end = at + 2 + n * 2; const out = new Uint8Array(block.length + 2);
  out.set(block.subarray(0, end)); out.set(block.subarray(end), end + 2); new DataView(out.buffer).setUint16(at, n + 1, true);
  return out;
};
export const withWords = (program, words, titles = []) => {
  const p = open(program); const all = tree(p);
  for (const [type, names] of tree(open(words))) { if (!all.has(type)) all.set(type, new Map()); for (const [name, langs] of names) all.get(type).set(name, langs); }
  all.delete('MUI');
  for (const id of titles) for (const leaf of all.get(6)?.get((id >> 4) + 1)?.values() ?? []) leaf.data = closed(leaf.data, id & 15);
  // Lay it out: folders, then texts, then entries, then the data itself
  const fold = []; const leaves = []; const texts = new Map(); let size = 0;
  const visit = (m) => {
    const me = { at: size, rows: [] }; fold.push(me); size += 16 + m.size * 8;
    const keys = [...m.keys()].sort((a, b) => (typeof a === typeof b ? (a < b ? -1 : 1) : typeof a === 'string' ? -1 : 1));
    for (const k of keys) { if (typeof k === 'string') texts.set(k, 0); me.rows.push([k, m.get(k)]); }
    me.rows.forEach((r) => { if (r[1] instanceof Map) r[2] = visit(r[1]); else leaves.push(r); });
    return me;
  };
  visit(all);
  for (const k of texts.keys()) { texts.set(k, size); size += 2 + k.length * 2; }
  size = align(size, 4); leaves.forEach((r) => { r[2] = { at: size, leaf: true }; size += 16; });
  leaves.forEach((r) => { size = align(size, 8); r[3] = size; size += r[1].data.length; });
  const secAlign = p.v.getUint32(p.opt + 32, true); const fileAlign = p.v.getUint32(p.opt + 36, true);
  const last = p.sections.at(-1); const rva = align(last.at + Math.max(last.size, last.raw), secAlign);
  const file = align(program.length, fileAlign); const raw = align(size, fileAlign);
  const head = p.table + p.count * 40;
  if (head + 40 > p.v.getUint32(p.opt + 60, true)) throw new Error('No room for the texts');
  const out = new Uint8Array(file + raw); out.set(program); const v = new DataView(out.buffer);
  // A note about addresses on Microsoft's own machine often sits in the free row. It only saves time there.
  const note = p.v.getUint32(p.dirs + 88, true);
  if (note) { out.fill(0, note, note + p.v.getUint32(p.dirs + 92, true)); v.setUint32(p.dirs + 88, 0, true); v.setUint32(p.dirs + 92, 0, true); }
  if (out.subarray(head, head + 40).some(Boolean)) throw new Error('No room for the texts');
  for (const f of fold) {
    const named = f.rows.filter(([k]) => typeof k === 'string').length; const a = file + f.at;
    v.setUint16(a + 12, named, true); v.setUint16(a + 14, f.rows.length - named, true);
    f.rows.forEach(([k, , to], i) => { v.setUint32(a + 16 + i * 8, typeof k === 'string' ? (0x80000000 | texts.get(k)) >>> 0 : k, true); v.setUint32(a + 20 + i * 8, to.leaf ? to.at : (0x80000000 | to.at) >>> 0, true); });
  }
  for (const [k, at] of texts) { v.setUint16(file + at, k.length, true); for (let i = 0; i < k.length; i++) v.setUint16(file + at + 2 + i * 2, k.charCodeAt(i), true); }
  for (const [, d, e, at] of leaves) { v.setUint32(file + e.at, rva + at, true); v.setUint32(file + e.at + 4, d.data.length, true); v.setUint32(file + e.at + 8, d.page, true); out.set(d.data, file + at); }
  out.set(new TextEncoder().encode('.words'), head);
  [size, rva, raw, file].forEach((n, i) => v.setUint32(head + 8 + i * 4, n, true)); v.setUint32(head + 36, 0x40000040, true);
  v.setUint16(p.pe + 6, p.count + 1, true); v.setUint32(p.opt + 56, align(rva + size, secAlign), true); v.setUint32(p.opt + 64, 0, true);
  v.setUint32(p.dirs + 16, rva, true); v.setUint32(p.dirs + 20, size, true);
  return out;
};
