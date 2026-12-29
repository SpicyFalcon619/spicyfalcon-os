// One original Windows 7 game, from the files the visitor chose (src/lib/ownGames.js keeps them in this browser),
// started on gex: Wine compiled for the browser, in ./engine. Like the engine it loads, this file is AGPL-3.0. This page is an isolated frame of its own because the
// engine needs shared memory. Nothing is sent anywhere: there is no network in the guest at all.
const game = new URLSearchParams(location.search).get('game') || '';
const say = (win7, more) => parent.postMessage({ win7, ...more }, location.origin);

/* ---------- Sound: the engine plays to the speakers itself, so its way out goes through a knob the desktop turns ---------- */
let loud = 1;
const knobs = new Set();
const connect = AudioNode.prototype.connect;
AudioNode.prototype.connect = function (to, ...rest) {
  if (!(to instanceof AudioDestinationNode)) return connect.call(this, to, ...rest);
  const knob = to.context.createGain();
  knob.gain.value = loud;
  knobs.add(knob);
  connect.call(knob, to);
  // How loud it is before the knob, for the green bars of the Volume Mixer
  const scope = to.context.createAnalyser();
  scope.fftSize = 2048;
  connect.call(this, scope);
  const samples = new Float32Array(2048);
  let quiet = true;
  setInterval(() => {
    scope.getFloatTimeDomainData(samples);
    const level = samples.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
    if (level > 0.0005 || !quiet) say('level', { level });
    quiet = level <= 0.0005;
  }, 45);
  return connect.call(this, knob, ...rest);
};
addEventListener('message', (e) => {
  if (e.origin !== location.origin || typeof e.data?.loud !== 'number') return;
  loud = Math.min(1, Math.max(0, e.data.loud));
  knobs.forEach((k) => { k.gain.value = loud; });
});

/* ---------- The colours Windows 7 came with, in place of Wine's grey ones ---------- */
const COLOURS = { ActiveBorder: '180 180 180', ActiveTitle: '153 180 209', AppWorkSpace: '171 171 171', Background: '0 0 0', ButtonAlternateFace: '0 0 0', ButtonDkShadow: '105 105 105', ButtonFace: '240 240 240', ButtonHilight: '255 255 255', ButtonLight: '227 227 227', ButtonShadow: '160 160 160', ButtonText: '0 0 0', GradientActiveTitle: '185 209 234', GradientInactiveTitle: '215 228 242', GrayText: '109 109 109', Hilight: '51 153 255', HilightText: '255 255 255', HotTrackingColor: '0 102 204', InactiveBorder: '244 247 252', InactiveTitle: '191 205 219', InactiveTitleText: '67 78 84', InfoText: '0 0 0', InfoWindow: '255 255 225', Menu: '240 240 240', MenuBar: '240 240 240', MenuHilight: '51 153 255', MenuText: '0 0 0', Scrollbar: '200 200 200', TitleText: '0 0 0', Window: '255 255 255', WindowFrame: '100 100 100', WindowText: '0 0 0' };
const dress = async (fs) => {
  const lines = ['', '[Control Panel\\\\Colors]', ...Object.entries(COLOURS).map(([k, v]) => `"${k}"="${v}"`), '',
    '[Software\\\\Microsoft\\\\Windows\\\\CurrentVersion\\\\ThemeManager]', '"ThemeActive"="1"', '"LoadedBefore"="1"', '"ColorName"="Blue"', '"SizeName"="NormalSize"', '"DllName"="C:\\\\windows\\\\resources\\\\themes\\\\aero\\\\aero.msstyles"', ''];
  await fs.writeFile('/pfx/user.reg', (await fs.readFile('/pfx/user.reg', { encoding: 'utf-8' })) + lines.join('\n'));
};

const store = (mode, work) => new Promise((resolve, reject) => {
  const open = indexedDB.open('spicyfalcon-games', 1);
  open.onupgradeneeded = () => open.transaction.abort(); // nothing was ever chosen here
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const deal = open.result.transaction('files', mode);
    const asked = work(deal.objectStore('files'));
    deal.oncomplete = () => { open.result.close(); resolve(asked.result); };
    deal.onabort = () => { open.result.close(); reject(deal.error); };
  };
});

/* ---------- Scores, options and a game left halfway: the registry and whatever the game wrote for this user ---------- */
const PLACES = ['AppData/Local/Microsoft Games', 'AppData/LocalLow/Microsoft Games', 'AppData/Roaming/Microsoft Games', 'Saved Games'].map((d) => `/pfx/drive_c/users/gex/${d}`);
const REGISTRY = '/pfx/user.reg';
const walk = async (fs, dir, out = []) => {
  for (const e of await fs.readdir(dir).catch(() => [])) {
    if (e.name === '.' || e.name === '..') continue;
    if (e.type === 'directory') await walk(fs, `${dir}/${e.name}`, out);
    else if (e.type === 'file') { const st = await fs.stat(`${dir}/${e.name}`); if (st.size < 4e6) out.push(`${dir}/${e.name}`); }
  }
  return out;
};
let keeping = null;
const keep = () => (keeping ||= (async () => {
  const fs = it.filesystem;
  const mark = async () => (await fs.stat(REGISTRY).then((s) => `${s.ino} ${s.size} ${+s.mtime}`, () => ''));
  const was = await mark();
  // Wine writes its registry down when told to, and says nothing once it has
  if (await it.system.signal('wineserver', 'SIGUSR1').then(() => true, () => false)) for (let i = 0; i < 12 && was === await mark(); i++) await pause(50);
  await pause(60);
  const out = [];
  for (const path of [REGISTRY, ...(await Promise.all(PLACES.map((d) => walk(fs, d)))).flat()]) out.push({ name: path, data: new Blob([await fs.readFile(path)]) });
  if (out.some((f) => f.name === REGISTRY && f.data.size > 1000)) await store('readwrite', (d) => d.put(out, `${game}:kept`));
})().catch((e) => console.warn('not kept', e)).finally(() => { keeping = null; }));

/* ---------- The game's own window: opened as large as this frame, its title bar kept above the edge ---------- */
const FRAME = 4, BAR = 23; // Wine's border, and the border with the title bar under it
let it = null;
const view = document.getElementById('view');
const glass = document.getElementById('glass');
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
// The desktop's window may still be taking its shape: measured once that has stood still for a moment
for (let was = '', calm = 0; calm < 4; await pause(60)) {
  const now = `${document.documentElement.clientWidth}x${document.documentElement.clientHeight}`;
  calm = now === was && document.documentElement.clientWidth ? calm + 1 : 0;
  was = now;
}
const wide = Math.max(640, document.documentElement.clientWidth), high = Math.max(480, document.documentElement.clientHeight);
let inside = { x: -FRAME, y: -FRAME, w: wide + 2 * FRAME, h: high + BAR + FRAME }; // the window as it should come: maximised
/** The part of Wine's screen worth seeing, as large as fits. The picture is scaled, not the game: Wine leaves old edges behind in a game that is made larger while it runs. */
const lay = () => {
  const w = inside.w - 2 * FRAME, h = inside.h - BAR - FRAME;
  const k = Math.min(innerWidth / w, innerHeight / h);
  view.style.cssText = `width:${w}px;height:${h}px;transform:translate(${Math.round((innerWidth - w * k) / 2)}px,${Math.round((innerHeight - h * k) / 2)}px) scale(${k})`;
  glass.style.left = `${-inside.x - FRAME}px`; glass.style.top = `${-inside.y - BAR}px`;
};
glass.style.width = `${wide}px`; glass.style.height = `${high + BAR - FRAME}px`;
/** Where the game's window is on Wine's screen; its dialogs are smaller */
let drawn = 0; // pictures the game itself has shown
const rect = async () => {
  const d = await it.describe({ pixels: false }).catch(() => null);
  drawn = +(/presented=(\d+)/.exec(d?.gl || '')?.[1] || 0);
  const all = (d?.list || []).map((l) => /role=1 (\d+)x(\d+)@(-?\d+),(-?\d+)/.exec(l)).filter(Boolean)
    .map(([, w, h, x, y]) => ({ w: +w, h: +h, x: +x, y: +y }));
  return all.sort((a, b) => b.w * b.h - a.w * a.h)[0] || null;
};
/** The size these games open at is in a file of theirs, so it is written to match this frame before they read it */
const FOLDERS = { solitaire: 'Solitaire', spider: 'Spider Solitaire', freecell: 'FreeCell', hearts: 'Hearts', minesweeper: 'Minesweeper', mahjong: 'Mahjong Titans', purble: 'Purble Place' };
const sized = () => {
  if (!FOLDERS[game]) return {};
  const xml = `<Root>\n    <WindowX>0</WindowX>\n    <WindowY>0</WindowY>\n    <WindowWidth>${wide}</WindowWidth>\n    <WindowHeight>${high - 39}</WindowHeight>\n    <Maximized>1</Maximized>\n    <LastInputKeyboard>false</LastInputKeyboard>\n    <MaxX>-4</MaxX>\n    <MaxY>-4</MaxY>\n</Root>\n\0`;
  return { [`/pfx/drive_c/users/gex/AppData/Local/Microsoft Games/${FOLDERS[game]}/windowprefs.xml`]: new Uint8Array(new Uint16Array([0xfeff, ...[...xml].map((c) => c.charCodeAt(0))]).buffer) };
};
const press = async (x, y) => {
  const canvas = glass.querySelector('canvas');
  const b = canvas.getBoundingClientRect();
  const at = { bubbles: true, cancelable: true, clientX: b.left + x * b.width / canvas.width, clientY: b.top + y * b.height / canvas.height, button: 0 };
  canvas.dispatchEvent(new MouseEvent('mousemove', at));
  await pause(40); canvas.dispatchEvent(new MouseEvent('mousedown', { ...at, buttons: 1 }));
  await pause(40); canvas.dispatchEvent(new MouseEvent('mouseup', at));
};
/** Follows the game's window for as long as it runs: one with a size of its own gives this frame that size */
const follow = async (onReady) => {
  let last = '';
  let told = false, slow = false;
  const since = performance.now();
  let first = 0; // when its first picture was there. A game that opens with a question shows one and waits.
  for (let calm = 0; ; await pause(told && calm > 8 ? 1000 : 200)) {
    const r = await rect();
    if (!r || document.hidden) continue;
    const now = `${r.w}x${r.h}@${r.x},${r.y}`;
    calm = now === last ? calm + 1 : 0;
    last = now;
    const t = performance.now();
    if (drawn && !first) first = t;
    if (!told && calm > 1 && (drawn > 1 || (first && t - first > 900) || t - since > 90000)) { told = true; onReady(); }
    else if (!told && !slow && t - since > 12000) { slow = true; say('step', { step: 'Still starting. This computer needs a little longer', part: null }); }
    if (calm !== 2) continue;
    if (['x', 'y', 'w', 'h'].some((k) => r[k] !== inside[k])) { inside = r; lay(); say('size', { width: r.w - 2 * FRAME, height: r.h - BAR - FRAME }); }
  }
};
/** The X on the desktop's window is the X on the game's: it may still ask about the game in progress */
const close = async () => { const r = await rect(); if (r) await press(r.x + r.w - 14, r.y + 13); };

class Told extends Error {} // written for the visitor
const run = async () => {
  if (!navigator.gpu || !(await navigator.gpu.requestAdapter())) throw new Told('The original games draw with WebGPU, which this browser does not offer. A recent Chrome or Edge on a computer does.');
  if (!crossOriginIsolated) throw new Told('This browser cannot give the original games the memory they need. A recent Chrome or Edge can.');
  const files = await store('readonly', (d) => d.get(game)).catch(() => null);
  const saved = (await store('readonly', (d) => d.get(`${game}:kept`)).catch(() => null)) || [];
  if (!files) throw new Told('Your copy of this game is no longer in this browser. Choose the folder again in Original Games.');
  const { start } = await import('./engine/site/windemo.mjs');
  const laid = {};
  for (const f of files) laid[`/pfx/drive_c/Games/${game}/${f.name}`] = new Uint8Array(await f.data.arrayBuffer());
  for (const f of saved) laid[f.name] = new Uint8Array(await f.data.arrayBuffer());
  Object.assign(laid, sized());
  let shown = false;
  it = await start({
    container: glass, size: { w: wide, h: high + BAR - FRAME }, background: { color: '#000000' }, files: laid, restAhead: false, before: dress,
    filesystem: 'memory', saveRegistry: true,
    args: [`C:\\Games\\${game}\\${files[0].name}`],
    onProgress(p) {
      if (p.phase === 'download') say('step', { step: 'Getting Windows ready', part: p.download.total ? p.download.done / p.download.total : null });
      else if (p.phase === 'boot') say('step', { step: 'Starting the game', part: null });
      else if (p.phase === 'failed') say('failed', { why: 'The game could not start.' });
      else if (p.phase === 'ready' && !shown) { shown = true; setTimeout(() => follow(() => { say('ready'); glass.querySelector('canvas').focus(); })); }
    },
    onCrash: (c) => console.warn('crash', JSON.stringify(c)),
  });
  // Its sound. A browser may hold that back until the first click in here; without it the game simply plays on.
  import('./engine/rt/audio.mjs').then(({ WebAudio }) => new WebAudio(it.system).ready).catch((e) => console.warn('no sound', e));
  addEventListener('focus', () => glass.querySelector('canvas').focus());
  addEventListener('message', (e) => { if (e.origin === location.origin && e.data?.close) close(); });
  // A closed tab waits for nobody, so it is also kept every minute and whenever the page is put away
  setInterval(keep, 60000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
  await it.exited;
  await keep();
  say('closed');
};
addEventListener('resize', lay);
lay();
addEventListener('mousedown', (e) => { if (e.isTrusted) say('touched'); }, true);
setInterval(() => say('beat'), 2000); // a page that ran out of memory cannot say so, but it falls silent
run().catch((e) => {
  if (e instanceof Told) console.info(e.message); else console.error(e);
  say('failed', { why: e instanceof Told ? e.message : 'The original game could not start. Check the connection and open it again.' });
});
