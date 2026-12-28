// The visitor's own sound files, played instead of the ones made here.
// The recordings that came with Windows belong to Microsoft, so this site does not carry them.
// A visitor with a Windows PC already has some: they choose the files, and the files stay in their browser.

/** Which file belongs to which event, best first. The first one is the name Windows 7 used. */
const FILES = {
  startup: ['windows startup', 'startup'],
  logon: ['windows logon sound', 'windows logon'],
  logoff: ['windows logoff sound', 'windows logoff'],
  shutdown: ['windows shutdown'],
  ding: ['windows ding', 'ding'],
  error: ['windows critical stop', 'chord'],
  question: ['windows exclamation'],
  balloon: ['windows balloon'],
  uac: ['windows user account control'],
  recycle: ['windows recycle', 'recycle'],
  connect: ['windows hardware insert'],
  disconnect: ['windows hardware remove'],
  minimize: ['windows minimize'],
  restore: ['windows restore'],
  click: ['windows navigation start'],
};
// Without a file of their own these stay silent, the others keep the sound made here
export const MAY_BE_SILENT = new Set(['startup', 'minimize', 'restore']);
const LARGEST = 12 * 1024 * 1024;

const sounds = new Map(); // event -> { name, buffer }
const listeners = new Set();
let shown = {};
const tell = () => { shown = Object.fromEntries([...sounds].map(([event, s]) => [event, s.name])); listeners.forEach((f) => f()); };
export const watchOwn = (f) => { listeners.add(f); return () => listeners.delete(f); };
/** { event: file name }, the same object until something changes */
export const ownNames = () => shown;
export const ownBuffer = (event) => sounds.get(event)?.buffer;

/* ---------- Kept in this browser ---------- */
const store = (mode, work) => new Promise((resolve, reject) => {
  const open = indexedDB.open('spicyfalcon-sounds', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('files');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const db = open.result;
    const deal = db.transaction('files', mode);
    const asked = work(deal.objectStore('files'));
    deal.oncomplete = () => { db.close(); resolve(asked?.result); };
    deal.onerror = () => { db.close(); reject(deal.error); };
  };
});
// Decoding does not need permission to play, so the sounds are ready before the first click
const decode = async (file) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(await file.arrayBuffer());

let loading = null;
export const loadOwn = () => {
  loading ||= (async () => {
    try {
      const [events, files] = await Promise.all([store('readonly', (s) => s.getAllKeys()), store('readonly', (s) => s.getAll())]);
      await Promise.all(events.map(async (event, i) => { try { sounds.set(event, { name: files[i].name, buffer: await decode(files[i].file) }); } catch { /* not a sound any more */ } }));
      if (events.length) tell();
    } catch { /* private mode: nothing was kept */ }
  })();
  return loading;
};

const keep = async (event, file, buffer) => {
  sounds.set(event, { name: file.name, buffer });
  try { await store('readwrite', (s) => s.put({ name: file.name, file: new Blob([file], { type: file.type }) }, event)); } catch { /* works until the page closes */ }
};

/** One file for one event, whatever it is called. Returns false when it is not a sound. */
export const setFile = async (event, file) => {
  if (!file || file.size > LARGEST) return false;
  try { await keep(event, file, await decode(file)); tell(); return true; } catch { return false; }
};

/** A whole folder of files: each finds its own event by name. Returns how many events now have a sound. */
export const setFolder = async (files) => {
  const byName = new Map([...files].map((f) => [f.name.toLowerCase().replace(/\.[^.]+$/, ''), f]));
  let found = 0;
  for (const [event, names] of Object.entries(FILES)) {
    for (const name of names) {
      const file = byName.get(name);
      if (!file || file.size > LARGEST) continue;
      try {
        const buffer = await decode(file);
        // Newer versions of Windows keep only a stub under this name; the real one is no longer a file
        if (event === 'startup' && buffer.duration < 1) continue;
        await keep(event, file, buffer);
        found++;
        break;
      } catch { /* try the next name */ }
    }
  }
  tell();
  return found;
};
export const forget = async (event) => {
  if (event) sounds.delete(event); else sounds.clear();
  try { await store('readwrite', (s) => (event ? s.delete(event) : s.clear())); } catch { /* nothing was kept */ }
  tell();
};
