// The visitor's own copy of the games that came with Windows 7, played instead of the ones made here.
// The programs belong to Microsoft, so this site does not carry them. A visitor who has the folder chooses it once;
// it stays in their browser and is never sent anywhere.
import { withWords } from './words';

/** Which program belongs to which game */
export const PROGRAMS = {
  solitaire: 'solitaire.exe', spider: 'spidersolitaire.exe', freecell: 'freecell.exe', hearts: 'hearts.exe', minesweeper: 'minesweeper.exe',
  mahjong: 'mahjong.exe', chess: 'chess.exe', purble: 'purbleplace.exe',
};
// The titles of their boxes ("Exit Game", "Select Difficulty"...), which would run on into the next text. The first row is in every game.
const EVERY = [901, 6001, 6006, 6010, 6014, 6018, 6020];
const TITLES = {
  solitaire: [118, 123, 4024], spider: [4024, 4036, 4037], freecell: [58128, 58129, 58132], hearts: [41017], minesweeper: [104, 4004, 4027, 43236, 44981],
  mahjong: [925, 928, 929, 42369, 48566], chess: [115, 126, 128, 130, 131, 167, 182, 203, 207, 225, 62146, 62147, 62148, 62152, 62157],
  purble: [124, 130, 155, 160, 165, 174, 175, 179, 183, 197, 201, 205, 209, 213, 42184, 44579],
};
const LARGEST = 120 * 1024 * 1024; // the largest original, Purble Place, is 38 MB

let have = {}; // game -> { program, size }
const listeners = new Set();
const tell = (next) => { have = next; listeners.forEach((f) => f()); };
export const watchGames = (f) => { listeners.add(f); return () => listeners.delete(f); };
export const ownGames = () => have;

/* ---------- Kept in this browser: `list` has the small facts, `files` the games themselves ---------- */
const store = (where, mode, work) => new Promise((resolve, reject) => {
  const open = indexedDB.open('spicyfalcon-games', 1);
  open.onupgradeneeded = () => { open.result.createObjectStore('list'); open.result.createObjectStore('files'); };
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const db = open.result;
    const deal = db.transaction(where, mode);
    const asked = work(deal);
    deal.oncomplete = () => { db.close(); resolve(asked?.result); };
    deal.onerror = deal.onabort = () => { db.close(); reject(deal.error); };
  };
});

let loading = null;
export const loadGames = () => (loading ||= (async () => {
  try {
    const found = {};
    await store('list', 'readonly', (d) => { const at = d.objectStore('list').openCursor(); at.onsuccess = () => { const c = at.result; if (c) { found[c.key] = c.value; c.continue(); } }; });
    if (Object.keys(found).length) tell(found);
  } catch { /* private mode: nothing was kept */ }
})());

const bytes = async (file) => new Uint8Array(await file.arrayBuffer());
/** Only the 64-bit games run: the 32-bit half of Wine would double what a visitor has to download */
const runs = async (file) => {
  const v = new DataView(await file.slice(0, 4096).arrayBuffer());
  if (v.byteLength < 64 || v.getUint16(0, true) !== 0x5a4d) return false;
  const pe = v.getUint32(60, true);
  return pe + 6 <= v.byteLength && v.getUint32(pe, true) === 0x4550 && v.getUint16(pe + 4, true) === 0x8664;
};

/** A chosen folder, however deep the games are in it. `onGame(app)` before each one. Returns { found: [app], failed: [app] }. */
export const setGames = async (files, onGame) => {
  const all = [...files].map((file) => { const path = file.webkitRelativePath || file.name; const cut = path.lastIndexOf('/'); return { file, folder: path.slice(0, Math.max(0, cut)), name: path.slice(cut + 1) }; });
  const result = { found: [], failed: [] };
  let next = have;
  for (const [app, program] of Object.entries(PROGRAMS)) {
    const main = all.find((f) => f.name.toLowerCase() === program);
    if (!main) continue;
    onGame?.(app);
    try {
      if (!(await runs(main.file))) throw new Error('not a 64-bit program');
      const beside = all.filter((f) => f.folder === main.folder && f !== main && /\.dll$/i.test(f.name));
      // The language file: English when it is there, else whichever the visitor's Windows had
      const tongues = all.filter((f) => f.folder.startsWith(`${main.folder ? `${main.folder}/` : ''}`) && f.name.toLowerCase() === `${program}.mui`);
      const words = tongues.find((f) => /\/en-us$/i.test(f.folder)) || tongues[0];
      if ([main, ...beside].reduce((n, f) => n + f.file.size, 0) > LARGEST) throw new Error('too large');
      let body = await bytes(main.file);
      if (words) body = withWords(body, await bytes(words.file), [...EVERY, ...TITLES[app]]);
      const out = [{ name: program, data: new Blob([body]) }];
      for (const f of beside) out.push({ name: f.name, data: new Blob([await bytes(f.file)]) });
      const facts = { program, size: out.reduce((n, f) => n + f.data.size, 0) };
      await store(['list', 'files'], 'readwrite', (d) => { d.objectStore('files').put(out, app); d.objectStore('list').put(facts, app); });
      next = { ...next, [app]: facts };
      result.found.push(app);
    } catch { result.failed.push(app); }
  }
  if (result.found.length) tell(next);
  return result;
};
export const forgetGames = async () => {
  try { await store(['list', 'files'], 'readwrite', (d) => { d.objectStore('list').clear(); d.objectStore('files').clear(); }); } catch { /* nothing was kept */ }
  tell({});
};
