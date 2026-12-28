import { useEffect, useRef, useState } from 'react';
import { MenuBar } from '../shared/Menu';
import useWindowStore from '../../store/useWindowStore';
import { message } from '../../lib/launch';
import { find } from '../../store/useEggStore';
import { audio, output } from '../../lib/sounds';

/* The real one. DOOM 1.9 shareware runs inside DOSBox, untouched, exactly as id Software gave it away. */
const HERE = '/doom/';
const NAMED = { Enter: 257, NumpadEnter: 257, Escape: 256, Backspace: 259, Tab: 258, Space: 32, ArrowRight: 262, ArrowLeft: 263, ArrowDown: 264, ArrowUp: 265, ShiftLeft: 340, ShiftRight: 344, ControlLeft: 341, ControlRight: 345, AltLeft: 342, AltRight: 346, Minus: 45, Equal: 61, Comma: 44, Period: 46, Slash: 47, Semicolon: 59, Quote: 39, Pause: 284, Home: 268, End: 269, PageUp: 266 };
const keyOf = ({ code }) => NAMED[code] || (/^Key[A-Z]$/.test(code) ? code.charCodeAt(3) : /^(Digit|Numpad)\d$/.test(code) ? code.at(-1).charCodeAt(0) : /^F([1-9]|1[0-2])$/.test(code) ? 289 + Number(code.slice(1)) : null);

/* The game's own settings file puts sidestepping on Home and Page Up and "open" on End, keys that do nothing else.
   Today's keys then send those along with their own letter, so cheats and names of saved games can still be typed. */
const ALSO = { KeyW: [265], KeyS: [264], KeyA: [268], KeyD: [266], Comma: [268], Period: [266], KeyE: [269], Space: [269], KeyF: [341] };
const RUN = 344;
const SPEEDS = [['Slow', 2], ['Normal', 3.3], ['Fast', 5], ['Very fast', 8]];
const kept = () => { try { return JSON.parse(localStorage.getItem('sf-doom')) || {}; } catch { return {}; } };

// What SETUP.EXE would have written: Sound Blaster for everything
const SETTINGS = 'key_strafeleft 71\nkey_straferight 73\nkey_use 79\nmouseb_strafe 2\nmouseb_forward 2\nmouse_sensitivity 5\nsfx_volume 11\nmusic_volume 9\nshow_messages 1\nscreenblocks 10\ndetaillevel 0\nuse_mouse 1\nsnd_channels 8\nsnd_musicdevice 3\nsnd_sfxdevice 3\nsnd_sbport 544\nsnd_sbirq 7\nsnd_sbdma 1\nsnd_mport 816\n';
const machine = (rate) => `[sdl]\nautolock=false\n[dosbox]\nmachine=svga_s3\nmemsize=16\n[cpu]\ncore=auto\ncputype=auto\ncycles=max\n[mixer]\nnosound=false\nrate=${rate}\n[sblaster]\nsbtype=sb16\nsbbase=220\nirq=7\ndma=1\nhdma=5\nsbmixer=true\noplmode=auto\noplrate=${rate}\n[speaker]\npcspeaker=true\npcrate=${rate}\n[autoexec]\n@echo off\nmount c .\nc:\ncls\nDOOM.EXE\nexit\n`;

let engine;
const dosbox = () => (engine ||= new Promise((resolve, reject) => {
  const s = document.createElement('script');
  s.src = `${HERE}emulators.js`;
  s.onload = () => { window.emulators.pathPrefix = HERE; resolve(window.emulators); };
  s.onerror = () => { engine = null; reject(new Error('The DOS machine did not load.')); };
  document.head.append(s);
}));

const Doom = ({ windowData }) => {
  const canvas = useRef(null);
  const pc = useRef(null);
  const [state, setState] = useState('Loading DOS...');
  const [held, setHeld] = useState(false); // the mouse belongs to the game
  const active = useWindowStore((s) => s.activeWindowId === windowData.id);
  const small = useWindowStore((s) => s.windows.find((w) => w.id === windowData.id)?.isMinimized);
  const front = active && !small;
  const [set, setSet] = useState(() => ({ speed: 'Normal', run: true, ...kept() }));
  const [begun, setBegun] = useState(false); // the card with the keys has been read
  const send = useRef(null); // (codes, press), filled in while the window is in front
  const gun = useRef(2);
  const escaped = useRef(-1e4); // when the game last got Esc itself
  const change = (part) => setSet((old) => { const next = { ...old, ...part }; try { localStorage.setItem('sf-doom', JSON.stringify(next)); } catch { /* only for now */ } return next; });

  useEffect(() => {
    let gone = false;
    const seen = { frames: 0, loud: 0, width: 0 };
    if (navigator.webdriver) window.stage = { look: () => ({ ...seen }), pc };
    (async () => {
      const [dos, zip] = await Promise.all([dosbox(), fetch(`${HERE}doom19.zip`).then((r) => { if (!r.ok) throw new Error('The game files did not load.'); return r.arrayBuffer(); })]);
      if (gone) return;
      const speaker = audio(); const rate = speaker?.sampleRate || 44100;
      const ci = await dos.dosboxWorker([new Uint8Array(zip), { path: 'DEFAULT.CFG', contents: new TextEncoder().encode(SETTINGS) }, { dosboxConf: machine(rate), jsdosConf: { version: '8' } }]);
      if (gone) { ci.exit(); return; }
      pc.current = ci;
      const c = canvas.current.getContext('2d'); let image;
      const size = (w, h) => { canvas.current.width = w; canvas.current.height = h; image = c.createImageData(w, h); image.data.fill(255); seen.width = w; };
      size(ci.width() || 320, ci.height() || 200);
      const on = ci.events();
      on.onFrameSize((w, h) => !gone && size(w, h));
      on.onFrame((rgb, rgba) => {
        if (gone) return;
        const from = rgb || rgba; const n = rgb ? 3 : 4; const to = image.data;
        for (let i = 0, j = 0; i < to.length; i += 4, j += n) { to[i] = from[j]; to[i + 1] = from[j + 1]; to[i + 2] = from[j + 2]; }
        c.putImageData(image, 0, 0);
        if (++seen.frames === 1) setState('');
      });
      // Every piece of sound goes right behind the one before it
      let at = 0;
      if (speaker) on.onSoundPush((samples) => {
        if (gone || !samples.length) return;
        const b = speaker.createBuffer(1, samples.length, rate); b.copyToChannel(samples, 0);
        const now = speaker.currentTime;
        if (at < now) at = now + 0.05;
        if (navigator.webdriver) seen.loud = Math.max(seen.loud, ...samples.subarray(0, 512));
        if (at > now + 0.3) return; // running ahead: drop a little rather than lag behind
        const s = speaker.createBufferSource(); s.buffer = b; s.connect(output('games')); s.start(at); at += b.duration;
      });
      on.onExit(() => { if (!gone) useWindowStore.getState().closeWindow(windowData.id); });
    })().catch((e) => !gone && setState(`${e.message || 'DOS did not start.'} Close this window and try again.`));
    return () => { gone = true; pc.current?.exit(); pc.current = null; };
  }, [windowData.id]);

  useEffect(() => { const ci = pc.current; if (front) ci?.resume(); else ci?.pause(); if (!front && document.pointerLockElement === canvas.current) document.exitPointerLock(); }, [front, state]);

  // While the window is in front every key is the game's, except the ones that start with Ctrl + Alt
  useEffect(() => {
    if (!front || state) return undefined;
    const down = new Map(); // DOS key -> how many real ones hold it
    let typed = ''; let turn = 0; let raf; const pad = new Set();
    const one = (k, press) => {
      const n = (down.get(k) || 0) + (press ? 1 : -1);
      if (n < 0) return;
      down.set(k, n);
      if (press ? n === 1 : n === 0) pc.current?.sendKeyEvent(k, press);
    };
    const all = (codes, press) => codes.forEach((k) => one(k, press));
    const tap = (k) => { one(k, true); setTimeout(() => one(k, false), 90); };
    const weapon = (by) => { gun.current = (gun.current - 1 + by + 7) % 7 + 1; tap(48 + gun.current); };
    send.current = { all, tap, weapon, turn: (x) => { turn += x; } };
    const real = new Set();
    const run = (on) => { if (set.run) one(RUN, on); };
    run(true);
    const key = (e) => {
      const press = e.type === 'keydown'; const k = keyOf(e);
      if (k === null || (press && (e.metaKey || (e.ctrlKey && e.altKey)))) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (press === real.has(e.code)) return; // held down, or let go of before we looked
      if (press) real.add(e.code); else real.delete(e.code);
      if (/^Shift/.test(e.code)) { if (set.run) one(RUN, !press); else one(RUN, press); return; }
      if (press) {
        setBegun(true);
        if (k === 256) escaped.current = performance.now();
        if (k > 48 && k < 56) gun.current = k - 48;
        if (e.key.length === 1) { typed = (typed + e.key.toLowerCase()).slice(-5); if (typed === 'iddqd' || typed === 'idkfa') find('doom'); }
      }
      all([k, ...(ALSO[e.code] || [])], press);
    };
    // Turning is gathered and handed over once a picture. A controller works too.
    const each = () => {
      const p = [...(navigator.getGamepads?.() || [])].find((x) => x?.connected && x.mapping === 'standard');
      if (p) {
        const hold = (name, on, f) => { if (on === pad.has(name)) return; if (on) pad.add(name); else pad.delete(name); f(on); };
        const keys = (name, on, k) => hold(name, on, (press) => one(k, press));
        const b = (i) => p.buttons[i]?.pressed; const [x, y, rx] = p.axes;
        keys('up', y < -0.35 || b(12), 265); keys('back', y > 0.35 || b(13), 264); keys('left', x < -0.35, 268); keys('right', x > 0.35, 266);
        keys('fire', b(7) || b(5), 341); keys('open', b(0), 269); keys('yes', b(0), 257); keys('no', b(1), 259); keys('menu', b(9), 256); keys('map', b(8), 258);
        hold('next', !!b(3), (on) => on && weapon(1)); hold('last', !!b(2), (on) => on && weapon(-1));
        if (Math.abs(rx) > 0.15) turn += rx * Math.abs(rx) * 22;
      }
      const whole = Math.trunc(turn);
      if (whole) { turn -= whole; pc.current?.sendMouseRelativeMotion(whole, 0); }
      raf = requestAnimationFrame(each);
    };
    raf = requestAnimationFrame(each);
    const drop = () => { down.forEach((n, k) => n > 0 && pc.current?.sendKeyEvent(k, false)); down.clear(); real.clear(); pad.clear(); };
    const back = () => run(true);
    // Ctrl + W, fired and walked at once, would close the whole tab
    const stay = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('keydown', key, true); window.addEventListener('keyup', key, true); window.addEventListener('blur', drop); window.addEventListener('focus', back); window.addEventListener('beforeunload', stay);
    return () => { drop(); send.current = null; cancelAnimationFrame(raf); window.removeEventListener('keydown', key, true); window.removeEventListener('keyup', key, true); window.removeEventListener('blur', drop); window.removeEventListener('focus', back); window.removeEventListener('beforeunload', stay); };
  }, [front, state, set.run]);

  // Esc gives the mouse back before the game hears of it, so the game is told: its menu opens, and it waits
  useEffect(() => {
    const lock = () => {
      const mine = document.pointerLockElement === canvas.current;
      setHeld((was) => { if (was && !mine && document.hasFocus() && performance.now() - escaped.current > 300) send.current?.tap(256); return mine; });
    };
    document.addEventListener('pointerlockchange', lock);
    return () => document.removeEventListener('pointerlockchange', lock);
  }, []);
  const take = () => { setBegun(true); canvas.current.requestPointerLock?.()?.catch?.(() => {}); };
  const big = async () => {
    take();
    try { await canvas.current.parentElement.requestFullscreen(); await navigator.keyboard?.lock?.(['Escape', 'KeyW', 'Tab']); } catch { /* the window will do */ }
  };
  const buttons = useRef(new Set());
  const mouse = (press) => (e) => {
    if (e.pointerType === 'touch' || !pc.current) return;
    if (press && !held) { take(); return; }
    if (press === buttons.current.has(e.button)) return;
    if (press) buttons.current.add(e.button); else buttons.current.delete(e.button);
    if (e.button === 1) { if (press) send.current?.weapon(1); return; }
    // The game knows two buttons: in its menu they mean yes and back, and the first one fires
    pc.current.sendMouseButton(e.button === 2 ? 1 : 0, press);
    if (e.button === 2) send.current?.all([269], press);
  };
  const speed = SPEEDS.find(([name]) => name === set.speed)?.[1] || 3.3;
  // A finger: drag the picture to turn, buttons for the rest
  const finger = useRef(null);
  const drag = (e) => {
    if (e.pointerType === 'touch') { if (finger.current?.id === e.pointerId) { send.current?.turn((e.clientX - finger.current.x) * 3); finger.current.x = e.clientX; } return; }
    if (held) send.current?.turn(e.movementX * speed);
  };
  const hold = (k) => ({ onPointerDown: (e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setBegun(true); send.current?.all([k], true); }, onPointerUp: () => send.current?.all([k], false), onPointerCancel: () => send.current?.all([k], false), onContextMenu: (e) => e.preventDefault() });

  return (
    <div className="col" style={{ height: '100%' }}>
      <MenuBar menus={[
        ['Game', [
          { label: 'Full screen', action: big }, '-',
          { label: 'Always run', mark: set.run, action: () => change({ run: !set.run }) },
          { label: 'Mouse speed', sub: SPEEDS.map(([name]) => ({ label: name, mark: set.speed === name && 'dot', action: () => change({ speed: name }) })) }, '-',
          { label: 'Close', action: () => useWindowStore.getState().closeWindow(windowData.id) }]],
        ['Help', [{ label: 'Keys', action: () => setBegun(false) },
          { label: 'About DOOM', action: () => message({ title: 'About DOOM', width: 470, main: 'DOOM 1.9, shareware version', text: 'Copyright 1993-1995 id Software. This is the original program, unchanged. Its installer says "PLEASE DISTRIBUTE!!!", so here it is.\n\nIt runs in DOSBox, brought to the browser by js-dos (GPL-2.0).' }) }]],
      ]} />
      <div className="stage doom grow">
        <canvas ref={canvas} width="320" height="200" tabIndex={-1} aria-label="DOOM" onPointerDown={(e) => { if (e.pointerType === 'touch') { finger.current = { id: e.pointerId, x: e.clientX }; setBegun(true); } else mouse(true)(e); }} onPointerUp={mouse(false)} onPointerMove={drag} onWheel={(e) => held && Math.abs(e.deltaY) > 20 && send.current?.weapon(e.deltaY > 0 ? 1 : -1)} onContextMenu={(e) => e.preventDefault()} />
        {state && <pre role="status">{`C:\\DOOMS>doom\n${state}`}</pre>}
        {!state && !front && <p>Paused</p>}
        {!state && front && !begun && (
          <div className="doom-keys" role="dialog" aria-label="How to play">
            <dl>
              <dt><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></dt><dd>Walk</dd>
              <dt>Mouse</dt><dd>Look around</dd>
              <dt>Left button</dt><dd>Fire</dd>
              <dt>Right button or <kbd>E</kbd></dt><dd>Open doors</dd>
              <dt>Wheel or <kbd>1</kbd> to <kbd>7</kbd></dt><dd>Weapons</dd>
              <dt><kbd>Shift</kbd></dt><dd>{set.run ? 'Walk slowly' : 'Run'}</dd>
              <dt><kbd>Tab</kbd></dt><dd>Map</dd>
              <dt><kbd>Esc</kbd></dt><dd>Menu, and your mouse back</dd>
            </dl>
            <p>In the menu: arrow keys, then Enter or a click. The keys of 1993 (arrows, Ctrl, Space) and a controller work too.</p>
            <div><button type="button" className="btn" onClick={take}>Play</button><button type="button" className="btn" onClick={big}>Play full screen</button></div>
          </div>
        )}
        {!state && front && begun && !held && <p className="doom-hint">Click the picture to play with the mouse</p>}
        {!state && <div className="doom-touch">
          <div>{[['Forward', 265, 'M12 5l7 9H5z'], ['Left', 268, 'M5 12l9-7v14z'], ['Back', 264, 'M12 19l7-9H5z'], ['Right', 266, 'M19 12l-9-7v14z']].map(([name, k, d]) => <button key={name} type="button" aria-label={name} className={name.toLowerCase()} {...hold(k)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} fill="currentColor" /></svg></button>)}</div>
          <div><button type="button" {...hold(256)}>Menu</button><button type="button" {...hold(257)}>Enter</button><button type="button" {...hold(269)}>Open</button><button type="button" className="fire" {...hold(341)}>Fire</button></div>
        </div>}
      </div>
    </div>
  );
};
export default Doom;
