import { useEffect, useRef, useState } from 'react';
import { MenuBar } from '../shared/Menu';
import useWindowStore from '../../store/useWindowStore';
import { message } from '../../lib/launch';
import { find } from '../../store/useEggStore';
import { audio, output } from '../../lib/sounds';

/* The real one. DOOM 1.9 shareware runs inside DOSBox, untouched, exactly as id Software gave it away. */
const HERE = '/doom/';
const NAMED = { Enter: 257, NumpadEnter: 257, Escape: 256, Backspace: 259, Tab: 258, Space: 32, ArrowRight: 262, ArrowLeft: 263, ArrowDown: 264, ArrowUp: 265, ShiftLeft: 340, ShiftRight: 344, ControlLeft: 341, ControlRight: 345, AltLeft: 342, AltRight: 346, Minus: 45, Equal: 61, Comma: 44, Period: 46, Slash: 47, Semicolon: 59, Quote: 39, Pause: 284 };
const keyOf = ({ code }) => NAMED[code] || (/^Key[A-Z]$/.test(code) ? code.charCodeAt(3) : /^(Digit|Numpad)\d$/.test(code) ? code.at(-1).charCodeAt(0) : /^F([1-9]|1[0-2])$/.test(code) ? 289 + Number(code.slice(1)) : null);

// What SETUP.EXE would have written: Sound Blaster for everything
const SETTINGS = 'mouse_sensitivity 6\nsfx_volume 11\nmusic_volume 9\nshow_messages 1\nscreenblocks 10\ndetaillevel 0\nuse_mouse 1\nsnd_channels 8\nsnd_musicdevice 3\nsnd_sfxdevice 3\nsnd_sbport 544\nsnd_sbirq 7\nsnd_sbdma 1\nsnd_mport 816\n';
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

  useEffect(() => {
    let gone = false;
    const seen = { frames: 0, loud: 0, width: 0 };
    if (navigator.webdriver) window.stage = { look: () => ({ ...seen }) };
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
    if (!front) return undefined;
    const down = new Set(); let typed = '';
    const key = (e) => {
      const press = e.type === 'keydown'; const k = keyOf(e);
      if (k === null || !pc.current || (press && (e.metaKey || (e.ctrlKey && e.altKey)))) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (press && e.repeat) return;
      if (press) { down.add(k); if (e.key.length === 1) { typed = (typed + e.key.toLowerCase()).slice(-5); if (typed === 'iddqd' || typed === 'idkfa') find('doom'); } } else down.delete(k);
      pc.current.sendKeyEvent(k, press);
    };
    const drop = () => { down.forEach((k) => pc.current?.sendKeyEvent(k, false)); down.clear(); };
    window.addEventListener('keydown', key, true); window.addEventListener('keyup', key, true); window.addEventListener('blur', drop);
    return () => { drop(); window.removeEventListener('keydown', key, true); window.removeEventListener('keyup', key, true); window.removeEventListener('blur', drop); };
  }, [front]);

  useEffect(() => {
    const lock = () => setHeld(document.pointerLockElement === canvas.current);
    document.addEventListener('pointerlockchange', lock);
    return () => document.removeEventListener('pointerlockchange', lock);
  }, []);
  const mouse = (press) => (e) => {
    if (!pc.current) return;
    if (!held) { if (press) canvas.current.requestPointerLock?.()?.catch?.(() => {}); return; }
    pc.current.sendMouseButton(e.button === 2 ? 1 : 0, press);
  };

  return (
    <div className="col" style={{ height: '100%' }}>
      <MenuBar menus={[
        ['Game', [{ label: 'Full screen', action: () => canvas.current.requestFullscreen?.() }, { label: 'Close', action: () => useWindowStore.getState().closeWindow(windowData.id) }]],
        ['Help', [{ label: 'Keys', action: () => message({ title: 'DOOM', width: 470, main: 'The same keys as in 1993', text: 'Arrow keys: walk and turn\nCtrl: fire          Space: open doors\nShift: run          Alt: move sideways\n1 to 7: weapons     Tab: map\nEsc: the menu       F2, F3: save and load\n\nClick the picture to turn and fire with the mouse. Esc gives the mouse back.\n\nSaved games last until you close the window.' }) },
          { label: 'About DOOM', action: () => message({ title: 'About DOOM', width: 470, main: 'DOOM 1.9, shareware version', text: 'Copyright 1993-1995 id Software. This is the original program, unchanged. Its installer says "PLEASE DISTRIBUTE!!!", so here it is.\n\nIt runs in DOSBox, brought to the browser by js-dos (GPL-2.0).' }) }]],
      ]} />
      <div className="stage doom grow">
        <canvas ref={canvas} width="320" height="200" tabIndex={-1} aria-label="DOOM" onPointerDown={mouse(true)} onPointerUp={mouse(false)} onMouseMove={(e) => held && pc.current?.sendMouseRelativeMotion(e.movementX, 0)} onContextMenu={(e) => e.preventDefault()} />
        {state && <pre role="status">{`C:\\DOOMS>doom\n${state}`}</pre>}
        {!state && !front && <p>Paused</p>}
      </div>
    </div>
  );
};
export default Doom;
