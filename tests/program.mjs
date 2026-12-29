// A Windows program that is all header and texts, so that the tests need nothing from Microsoft
const align = (n, a) => Math.ceil(n / a) * a;
/** `texts`: { number: text }. Windows keeps them in blocks of sixteen, each with its length in front. */
export const program = (texts = {}, machine = 0x8664) => {
  const blocks = new Map();
  for (const [id, text] of Object.entries(texts)) { const n = (id >> 4) + 1; if (!blocks.has(n)) blocks.set(n, Array(16).fill('')); blocks.get(n)[id & 15] = text; }
  const data = [...blocks.values()].map((list) => Buffer.concat(list.map((t) => { const b = Buffer.alloc(2 + t.length * 2); b.writeUInt16LE(t.length); b.write(t, 2, 'utf16le'); return b; })));
  const n = blocks.size; const root = 24; const names = root + 16 + n * 8; const entries = names + n * 24; let at = align(entries + n * 16, 8);
  const res = Buffer.alloc(at + data.reduce((s, d) => s + align(d.length, 8), 0));
  if (n) { res.writeUInt16LE(1, 14); res.writeUInt32LE(6, 16); res.writeUInt32LE((0x80000000 | root) >>> 0, 20); }
  res.writeUInt16LE(n, root + 14);
  [...blocks.keys()].forEach((id, i) => {
    res.writeUInt32LE(id, root + 16 + i * 8); res.writeUInt32LE((0x80000000 | (names + i * 24)) >>> 0, root + 20 + i * 8);
    res.writeUInt16LE(1, names + i * 24 + 14); res.writeUInt32LE(1033, names + i * 24 + 16); res.writeUInt32LE(entries + i * 16, names + i * 24 + 20);
    res.writeUInt32LE(0x1000 + at, entries + i * 16); res.writeUInt32LE(data[i].length, entries + i * 16 + 4); data[i].copy(res, at); at += align(data[i].length, 8);
  });
  const head = Buffer.alloc(0x400); const pe = 0x80; const opt = pe + 24; const table = opt + 240;
  head.write('MZ'); head.writeUInt32LE(pe, 60); head.write('PE\0\0', pe); head.writeUInt16LE(machine, pe + 4); head.writeUInt16LE(1, pe + 6); head.writeUInt16LE(240, pe + 20);
  head.writeUInt16LE(0x20b, opt); head.writeUInt32LE(0x1000, opt + 32); head.writeUInt32LE(0x200, opt + 36); head.writeUInt32LE(0x400, opt + 60); head.writeUInt32LE(16, opt + 108);
  head.writeUInt32LE(0x1000, opt + 128); head.writeUInt32LE(res.length, opt + 132);
  head.write('.rsrc', table); [res.length, 0x1000, align(res.length, 0x200), 0x400].forEach((v, i) => head.writeUInt32LE(v, table + 8 + i * 4));
  return Buffer.concat([head, res, Buffer.alloc(align(res.length, 0x200) - res.length)]);
};
/** Every text of a program, read the way Windows does */
export const texts = (bytes) => {
  const b = Buffer.from(bytes); const pe = b.readUInt32LE(60); const opt = pe + 24; const table = opt + b.readUInt16LE(pe + 20);
  const place = (rva) => { for (let i = 0; i < b.readUInt16LE(pe + 6); i++) { const s = table + i * 40; const from = b.readUInt32LE(s + 12); if (rva >= from && rva < from + b.readUInt32LE(s + 16)) return rva - from + b.readUInt32LE(s + 20); } return -1; };
  const base = place(b.readUInt32LE(opt + 128)); const rows = (at) => Array.from({ length: b.readUInt16LE(at + 12) + b.readUInt16LE(at + 14) }, (_, i) => [b.readUInt32LE(at + 16 + i * 8), base + (b.readUInt32LE(at + 20 + i * 8) & 0x7fffffff)]);
  const out = {};
  for (const [, ids] of rows(base).filter(([type]) => type === 6)) for (const [id, langs] of rows(ids)) for (const [, leaf] of rows(langs)) {
    let at = place(b.readUInt32LE(leaf));
    for (let i = 0; i < 16; i++) { const n = b.readUInt16LE(at); if (n) out[(id - 1) * 16 + i] = b.toString('utf16le', at + 2, at + 2 + n * 2); at += 2 + n * 2; }
  }
  return out;
};
