// How public/win7/engine was made from the published gex demo: node tools/win7-engine.mjs <the demo, unpacked> <where to>
// It leaves out the demo's own programs and the 32-bit half of Wine, which a 64-bit game never opens.
import { readFileSync, writeFileSync, mkdirSync, cpSync, readdirSync } from 'node:fs'; import { join } from 'node:path'; import { zstdDecompressSync, zstdCompressSync, constants } from 'node:zlib'; import { createHash } from 'node:crypto';
const [src, out] = process.argv.slice(2); const web = join(src, 'project/build/web');
const ix = JSON.parse(readFileSync(join(web, 'rest.bin.json'))), lazy = JSON.parse(readFileSync(join(web, 'lazy.json'))), bin = readFileSync(join(web, 'rest.bin'));
const drop = /i386-windows|syswow64|\/Program Files( \(x86\))?\/(?!Licenses)|\/Downloads\/|\/Desktop\/|\/windemo\/|winedbg|mshtml|winsqlite3|msxml|jscript|vbscript|wineconsole|\/gecko|\/mono|icu\.dll|ieframe|msi\.dll|taskmgr|regedit|wordpad|winemine|openal|opencl|d3dx10|d3dx11|d3dcompiler_(3|4[0-6])|msvcp(6|7|8|9|1[012])|msvcr(7|8|9|1[012])/i;
const keep = lazy.files.filter(([p]) => !drop.test(p));
const gone = lazy.files.filter(([p]) => drop.test(p));
const cache = new Map(); const frame = (k) => { if (!cache.has(k)) { if (cache.size > 4) cache.delete(cache.keys().next().value); const [o, n] = ix.frames[k]; cache.set(k, zstdDecompressSync(bin.subarray(o, o + n))); } return cache.get(k); };
const read = (off, n) => { const parts = []; while (n > 0) { const k = Math.floor(off / ix.frame), at = off % ix.frame, m = Math.min(n, ix.frame - at); parts.push(Buffer.from(frame(k).subarray(at, at + m))); off += m; n -= m; } return Buffer.concat(parts); };
const spots = new Map(); for (const f of keep) { const m = /^rest\.bin#(\d+)$/.exec(f[2]); if (m) { const o = +m[1]; spots.set(o, Math.max(spots.get(o) || 0, f[1])); } }
let size = 0; const moved = new Map(); const buf = []; for (const [o, n] of [...spots].sort((a, b) => a[0] - b[0])) { const a = (4096 - (size % 4096)) % 4096; if (a) { buf.push(Buffer.alloc(a)); size += a; } moved.set(o, size); buf.push(read(o, n)); size += n; }
const all = Buffer.concat(buf); const frames = [], packed = []; let at = 0; for (let o = 0; o < all.length; o += ix.frame) { const z = zstdCompressSync(all.subarray(o, o + ix.frame), { params: { [constants.ZSTD_c_compressionLevel]: 19 } }); frames.push([at, z.length]); at += z.length; packed.push(z); }
mkdirSync(join(out, 'project/build/web'), { recursive: true });
for (const d of ['rt', 'vendor']) cpSync(join(src, d), join(out, d), { recursive: true }); mkdirSync(join(out, 'site'), { recursive: true }); for (const f of ['windemo.mjs', 'lazy-source.mjs']) cpSync(join(src, 'site', f), join(out, 'site', f));
const ow = join(out, 'project/build/web'); for (const f of readdirSync(web)) if (!/^(rest|lazy)/.test(f)) cpSync(join(web, f), join(ow, f), { recursive: true });
const nt = JSON.parse(readFileSync(join(web, 'nt.json'))); for (const f of Object.keys(nt.xattrs)) if (drop.test(f)) delete nt.xattrs[f]; writeFileSync(join(ow, 'nt.json'), JSON.stringify(nt)); // notes about files that are gone
const rest = Buffer.concat(packed); const h = createHash('sha256').update(rest).digest('hex').slice(0, 16);
writeFileSync(join(ow, 'rest.bin'), rest); writeFileSync(join(ow, 'rest.bin.json'), JSON.stringify({ frame: ix.frame, size, h, frames }));
const lj = JSON.stringify({ base: lazy.base, files: keep.map((f) => { const m = /^rest\.bin#(\d+)$/.exec(f[2]); return m ? [f[0], f[1], `rest.bin#${moved.get(+m[1])}`, ...f.slice(3)] : f; }) });
const pack = JSON.parse(readFileSync(join(src, 'pack.json'))); const key = Object.keys(pack.files).find((k) => k.endsWith('/lazy.json')); if (key) { const z = zstdCompressSync(Buffer.from(lj), { params: { [constants.ZSTD_c_compressionLevel]: 19 } }); writeFileSync(join(ow, 'lazy.json.zst'), z); pack.files[key] = { size: Buffer.byteLength(lj), zsize: z.length, h }; } else writeFileSync(join(ow, 'lazy.json'), lj);
pack.build = h.slice(0, 12); writeFileSync(join(out, 'pack.json'), JSON.stringify(pack));
console.log('kept', keep.length, 'dropped', gone.length, 'rest', (rest.length / 1e6).toFixed(1), 'MB, unpacked', (size / 1e6).toFixed(0), 'other keys', keep.filter((f) => !/^rest\.bin#/.test(f[2])).length);
