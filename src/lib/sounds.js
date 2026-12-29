// Every sound here is made in the browser with WebAudio. None of them is a recording,
// and none is Microsoft's: they are written to feel like 2009 without copying anything.
// A visitor can put their own files in their place: see ownSounds.js.
import useConfigStore from '../store/useConfigStore';
import { MAY_BE_SILENT, loadOwn, ownBuffer } from './ownSounds';

let ctx = null;
let master = null;
let wet = null;

const level = () => {
  const { volume, muted } = useConfigStore.getState();
  return muted ? 0 : curve(volume);
};

// Every program has its own fader in front of the main one, like the Volume Mixer
export const CHANNELS = ['system', 'player', 'games'];
const channels = {};
const curve = (percent) => Math.pow(percent / 100, 1.6);
const share = (id) => {
  const { mix } = useConfigStore.getState();
  return mix[id]?.muted ? 0 : curve(mix[id]?.volume ?? 100);
};
const samples = new Float32Array(1024);
const listen = (node) => {
  const scope = ctx.createAnalyser();
  scope.fftSize = 1024;
  node.connect(scope);
  return scope;
};
const loudest = (scope) => {
  scope.getFloatTimeDomainData(samples);
  let top = 0;
  for (let i = 0; i < samples.length; i++) top = Math.max(top, Math.abs(samples[i]));
  return top;
};
const height = (top) => (top < 0.0008 ? 0 : Math.min(1, Math.pow(top * 2, 0.42)));

const other = { top: 0, at: -1000 };
/** A game that makes its own sound in its own page says how loud that is, before any slider */
export const heardElsewhere = (top) => { other.top = top; other.at = performance.now(); };
/** How loud a channel is right now, 0 to 1: `heard` with every slider applied, `full` as if they were all at the top. */
export const loudness = (id) => {
  const page = performance.now() - other.at < 300 ? other.top : 0;
  if (!ctx && !page) return { heard: 0, full: 0 };
  let top = ctx ? loudest(channels[id].scope) : 0;
  if (id === 'device') return { heard: height(Math.max(top, page * share('games') * level())), full: 0 };
  if (id === 'games') top = Math.max(top, page);
  return { heard: height(top * share(id) * level()), full: height(top) };
};

/** What the sliders leave of a channel, for a game that makes its own sound in its own page */
export const loudFor = (id) => level() * share(id);

export const audio = () => {
  if (!ctx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    ctx = new Ctx();
    master = ctx.createGain();
    master.gain.value = level();
    const limiter = ctx.createDynamicsCompressor();
    master.connect(limiter).connect(ctx.destination);
    for (const id of CHANNELS) {
      const input = ctx.createGain();
      const fader = ctx.createGain();
      fader.gain.value = share(id);
      input.connect(fader).connect(master);
      channels[id] = { input, fader, scope: listen(input) };
    }
    channels.device = { scope: listen(master) };
    // A short, bright room, so the bells do not sound like a test tone
    const seconds = 1.8;
    const impulse = ctx.createBuffer(2, ctx.sampleRate * seconds, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = impulse.getChannelData(c);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3.2);
    }
    const room = ctx.createConvolver();
    room.buffer = impulse;
    wet = ctx.createGain();
    wet.gain.value = 0.22;
    wet.connect(room).connect(channels.system.input);
    useConfigStore.subscribe(() => {
      master.gain.setTargetAtTime(level(), ctx.currentTime, 0.02);
      CHANNELS.forEach((id) => channels[id].fader.gain.setTargetAtTime(share(id), ctx.currentTime, 0.02));
    });
  }
  return ctx;
};
export const output = (id = 'player') => { audio(); return channels[id].input; };
let speaking = 'system'; // whose sound is being made

// Browsers keep a page silent until the visitor clicks or types once.
let unlocked = false;
const waiting = [];
export const whenAudible = (fn) => { if (unlocked) fn(); else waiting.push(fn); };
if (typeof window !== 'undefined') {
  if (useConfigStore.getState().soundSource === 'own') loadOwn();
  const unlock = () => {
    if (unlocked) return;
    const c = audio();
    if (!c) return;
    c.resume().then(() => { unlocked = true; waiting.splice(0).forEach((fn) => fn()); });
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}

const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);

/** One note. `kind`: bell | pad | pluck | soft | square */
export const note = (n, at = 0, { len = 0.6, gain = 0.2, kind = 'bell', to = null, dest = null, pan = 0 } = {}) => {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + at;
  const g = c.createGain();
  const p = c.createStereoPanner();
  p.pan.value = pan;
  g.connect(p);
  p.connect(dest || channels[speaking].input);
  if (!dest && speaking === 'system' && kind !== 'square') p.connect(wet);
  const parts = {
    bell: [['sine', 1, 1], ['sine', 2, 0.42], ['sine', 3.01, 0.16], ['sine', 5.4, 0.05]],
    pad: [['triangle', 1, 0.8], ['sine', 2, 0.3], ['sine', 1.004, 0.6]],
    pluck: [['triangle', 1, 1], ['sine', 2, 0.25], ['sine', 4, 0.1]],
    soft: [['sine', 1, 1]],
    square: [['square', 1, 0.5]],
  }[kind];
  const attack = kind === 'pad' ? Math.min(0.28, len / 3) : 0.006;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  parts.forEach(([type, mult, amount]) => {
    const o = c.createOscillator();
    const a = c.createGain();
    a.gain.value = amount;
    o.type = type;
    o.frequency.setValueAtTime(hz(n) * mult, t);
    if (to !== null) o.frequency.exponentialRampToValueAtTime(hz(to) * mult, t + len * 0.8);
    o.connect(a).connect(g);
    o.start(t);
    o.stop(t + len + 0.05);
  });
};

/** Filtered noise: paper, wind, hi-hats, static */
export const noise = (at = 0, { len = 0.2, gain = 0.15, from = 2000, to = 2000, q = 0.8, type = 'bandpass', dest = null } = {}) => {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + at;
  const buffer = c.createBuffer(1, Math.max(1, c.sampleRate * len), c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource();
  s.buffer = buffer;
  const f = c.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.02, len / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(dest || channels[speaking].input);
  s.start(t);
};

export const kick = (at = 0, gain = 0.5, dest = null) => note(48, at, { len: 0.22, gain, kind: 'soft', to: 24, dest });

const SOUNDS = {
  startup: () => {
    [[50, 0], [57, 0.05], [62, 0.1]].forEach(([n, t]) => note(n, t, { len: 3.4, gain: 0.09, kind: 'pad' }));
    [[69, 0.25], [74, 0.55], [78, 0.85], [81, 1.3], [86, 1.75]].forEach(([n, t], i) => note(n, t, { len: 2.4, gain: 0.13, pan: i % 2 ? 0.4 : -0.4 }));
    noise(0, { len: 1.6, gain: 0.018, from: 900, to: 6000 });
  },
  logoff: () => [[81, 0], [78, 0.16], [74, 0.34], [69, 0.56]].forEach(([n, t]) => note(n, t, { len: 1.3, gain: 0.12 })),
  shutdown: () => {
    [[81, 0], [76, 0.26], [73, 0.52], [69, 0.8]].forEach(([n, t]) => note(n, t, { len: 1.9, gain: 0.12 }));
    [45, 52, 57].forEach((n) => note(n, 0.5, { len: 2.6, gain: 0.08, kind: 'pad' }));
  },
  logon: () => { note(74, 0, { len: 1, gain: 0.12 }); note(81, 0.13, { len: 1.4, gain: 0.12 }); },
  minimize: () => noise(0, { len: 0.16, gain: 0.05, from: 2600, to: 700, q: 1.4 }),
  restore: () => noise(0, { len: 0.16, gain: 0.05, from: 700, to: 2600, q: 1.4 }),
  click: () => { noise(0, { len: 0.03, gain: 0.12, from: 3200, to: 1500, q: 2 }); noise(0.045, { len: 0.02, gain: 0.05, from: 4000, to: 2500, q: 2 }); },
  ding: () => { note(79, 0, { len: 0.9, gain: 0.16 }); note(83, 0.02, { len: 0.7, gain: 0.07 }); },
  question: () => { note(72, 0, { len: 0.6, gain: 0.13 }); note(79, 0.12, { len: 0.8, gain: 0.13 }); },
  error: () => { [55, 58, 61].forEach((n) => note(n, 0, { len: 0.75, gain: 0.12, kind: 'pluck' })); note(43, 0, { len: 0.6, gain: 0.16, kind: 'soft' }); },
  balloon: () => { note(86, 0, { len: 0.5, gain: 0.09 }); note(91, 0.08, { len: 0.7, gain: 0.08 }); },
  uac: () => { [57, 64, 69].forEach((n) => note(n, 0, { len: 1, gain: 0.1, kind: 'pluck' })); note(76, 0.1, { len: 1.1, gain: 0.1 }); },
  recycle: () => [0, 0.07, 0.13, 0.22, 0.29].forEach((t, i) => noise(t, { len: 0.08, gain: 0.14 - i * 0.015, from: 3500 - i * 300, to: 1400 + i * 200, q: 0.7 })),
  connect: () => { note(69, 0, { len: 0.3, gain: 0.13, kind: 'pluck' }); note(76, 0.13, { len: 0.45, gain: 0.13, kind: 'pluck' }); },
  disconnect: () => { note(76, 0, { len: 0.3, gain: 0.13, kind: 'pluck' }); note(69, 0.13, { len: 0.45, gain: 0.13, kind: 'pluck' }); },
  achievement: () => [[76, 0], [79, 0.09], [84, 0.18], [88, 0.3]].forEach(([n, t]) => note(n, t, { len: 1.1, gain: 0.11 })),
  mission: () => {
    [[62, 0], [66, 0.18], [69, 0.36], [74, 0.54]].forEach(([n, t]) => { note(n, t, { len: 0.5, gain: 0.13, kind: 'pluck' }); note(n - 12, t, { len: 0.5, gain: 0.1, kind: 'pad' }); });
    [62, 66, 69, 74, 78].forEach((n) => note(n, 0.8, { len: 2.4, gain: 0.09, kind: 'pad' }));
    kick(0.8, 0.4);
  },
  wasted: () => { note(38, 0, { len: 2.6, gain: 0.3, kind: 'pad', to: 26 }); noise(0, { len: 1.8, gain: 0.08, from: 900, to: 90, q: 0.5 }); },
  coin: () => { note(83, 0, { len: 0.09, gain: 0.12, kind: 'square' }); note(88, 0.08, { len: 0.4, gain: 0.12, kind: 'square' }); },
  flap: () => noise(0, { len: 0.09, gain: 0.12, from: 500, to: 1500, q: 1.5 }),
  hit: () => { noise(0, { len: 0.16, gain: 0.25, from: 900, to: 150, q: 0.6 }); kick(0, 0.35); },
  boom: () => { noise(0, { len: 1.1, gain: 0.45, from: 900, to: 50, q: 0.4, type: 'lowpass' }); kick(0, 0.6); },
  message: () => { note(83, 0, { len: 0.25, gain: 0.1, kind: 'pluck' }); note(88, 0.09, { len: 0.25, gain: 0.1, kind: 'pluck' }); note(83, 0.18, { len: 0.4, gain: 0.1, kind: 'pluck' }); },
  nudge: () => { for (let i = 0; i < 7; i++) note(i % 2 ? 45 : 48, i * 0.055, { len: 0.07, gain: 0.22, kind: 'square' }); },
  card: () => noise(0, { len: 0.05, gain: 0.1, from: 4200, to: 2200, q: 1.2 }),
  sticky: () => { [84, 79, 84, 79].forEach((n, i) => note(n, i * 0.11, { len: 0.1, gain: 0.09, kind: 'square' })); },
  siren: () => { note(74, 0, { len: 0.42, gain: 0.035, kind: 'soft', to: 81 }); note(81, 0.4, { len: 0.42, gain: 0.035, kind: 'soft', to: 74 }); },
  static: () => noise(0, { len: 1.4, gain: 0.1, from: 3000, to: 1200, q: 0.2 }),
  creeper: () => noise(0, { len: 1.4, gain: 0.2, from: 5200, to: 7600, q: 0.6 }),
  dialup: () => {
    [[79, 0], [76, 0.12], [83, 0.24], [74, 0.36], [81, 0.48], [77, 0.6]].forEach(([n, t]) => note(n, t, { len: 0.1, gain: 0.06, kind: 'square' }));
    note(98, 1, { len: 0.9, gain: 0.05, kind: 'soft' });
    [1.9, 2.25, 2.5].forEach((t, i) => note(84 + i * 3, t, { len: 0.25, gain: 0.05, kind: 'square', to: 72 + i * 5 }));
    noise(2.8, { len: 1.5, gain: 0.07, from: 1900, to: 2300, q: 1.6 });
  },
  powercut: () => { note(50, 0, { len: 1.1, gain: 0.2, kind: 'pad', to: 20 }); noise(0, { len: 0.1, gain: 0.3, from: 3000, to: 400 }); },
};

export const SOUND_EVENTS = [
  ['startup', 'Windows Startup'], ['logon', 'Windows Logon'], ['logoff', 'Windows Logoff'], ['shutdown', 'Exit Windows'],
  ['ding', 'Default Beep'], ['error', 'Critical Stop'], ['question', 'Question'],
  ['balloon', 'System Notification'], ['uac', 'User Account Control'], ['recycle', 'Empty Recycle Bin'],
  ['connect', 'Device Connect'], ['disconnect', 'Device Disconnect'],
  ['minimize', 'Minimize'], ['restore', 'Restore Up'], ['click', 'Start Navigation'],
];
const SYSTEM = new Set([...SOUND_EVENTS.map(([id]) => id), 'sticky', 'achievement']);

export const play = (name) => {
  const { systemSounds, muted } = useConfigStore.getState();
  if (muted || (!systemSounds && SYSTEM.has(name)) || !unlocked) return;
  if (SYSTEM.has(name) && useConfigStore.getState().soundSource === 'own') {
    const buffer = ownBuffer(name);
    if (buffer) {
      const source = audio().createBufferSource();
      source.buffer = buffer;
      source.connect(channels.system.input);
      source.start();
      return;
    }
    if (MAY_BE_SILENT.has(name)) return;
  }
  speaking = SYSTEM.has(name) ? 'system' : 'games';
  SOUNDS[name]?.();
  speaking = 'system';
};
export default play;
