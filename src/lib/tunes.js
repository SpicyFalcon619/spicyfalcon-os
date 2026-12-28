// Six short tunes written for this desktop, played live by the synth in sounds.js.
import { audio, output, note, noise, kick } from './sounds';

const at = (list, i) => list[((i % list.length) + list.length) % list.length];
const chord = (root, minor) => [root, root + (minor ? 3 : 4), root + 7];

// step() is called for every sixteenth note
export const TUNES = [
  { name: 'Not Kalimba', artist: 'SpicyFalcon Synth', album: 'Sample Music', bpm: 104, secs: 124, hue: 28,
    step: (i, t, out) => {
      const bar = (i / 16) | 0; const s = i % 16;
      const root = at([53, 53, 58, 60, 50, 58, 53, 60], bar);
      const mel = at([[77, 0, 0, 81, 0, 0, 84, 0, 82, 0, 81, 0, 77, 0, 0, 0], [79, 0, 0, 77, 0, 74, 0, 0, 72, 0, 0, 74, 0, 77, 0, 0], [82, 0, 0, 81, 0, 0, 77, 0, 74, 0, 77, 0, 82, 0, 0, 0], [79, 0, 76, 0, 72, 0, 0, 76, 0, 79, 0, 0, 84, 0, 0, 0]], bar);
      if (bar >= 2 && mel[s]) note(mel[s], t, { len: 0.7, gain: 0.16, kind: 'pluck', dest: out, pan: s % 3 ? 0.25 : -0.2 });
      if ([0, 3, 6, 10, 13].includes(s)) note(at(chord(root + 12, root === 50), s), t, { len: 0.45, gain: 0.09, kind: 'pluck', dest: out, pan: -0.35 });
      if (s === 0 || s === 10) note(root - 12, t, { len: 0.7, gain: 0.2, kind: 'soft', dest: out });
      if (bar >= 4) { if (s % 8 === 0) kick(t, 0.35, out); if (s % 4 === 2) noise(t, { len: 0.05, gain: 0.05, from: 7000, to: 5000, dest: out }); }
    } },
  { name: 'Monsoon on a Tin Roof', artist: 'SpicyFalcon Synth', album: 'Sample Music', bpm: 72, secs: 140, hue: 205,
    step: (i, t, out) => {
      const bar = (i / 16) | 0; const s = i % 16;
      const root = at([50, 58, 53, 48], bar >> 1); const minor = root === 50;
      if (s % 8 === 0) noise(t, { len: 2.4, gain: 0.05, from: 2600, to: 3100, q: 0.3, dest: out });
      if (Math.random() < 0.55) noise(t + Math.random() * 0.15, { len: 0.03, gain: 0.05 + Math.random() * 0.06, from: 3000 + Math.random() * 4000, to: 1800, q: 5, dest: out });
      if (i % 32 === 0) chord(root, minor).forEach((n) => note(n, t, { len: 6.8, gain: 0.07, kind: 'pad', dest: out }));
      const mel = at([[0, 0, 0, 0, 74, 0, 0, 77, 0, 0, 0, 0, 76, 0, 74, 0], [69, 0, 0, 0, 0, 0, 0, 0, 0, 0, 72, 0, 74, 0, 0, 0], [77, 0, 0, 0, 0, 0, 76, 0, 72, 0, 0, 0, 69, 0, 0, 0], [67, 0, 0, 0, 0, 0, 0, 0, 69, 0, 72, 0, 0, 0, 0, 0]], bar);
      if (bar >= 2 && mel[s]) note(mel[s], t, { len: 2, gain: 0.1, dest: out, pan: 0.2 });
      if (bar % 8 === 7 && s === 0) noise(t, { len: 2.8, gain: 0.13, from: 160, to: 45, q: 0.6, type: 'lowpass', dest: out });
    } },
  { name: 'Startup, Extended', artist: 'SpicyFalcon Synth', album: 'Sample Music', bpm: 84, secs: 96, hue: 190,
    step: (i, t, out) => {
      const bar = (i / 16) | 0; const s = i % 16;
      const root = at([50, 45, 55, 50, 47, 55, 45, 50], bar); const minor = root === 47;
      if (s === 0) { chord(root + 12, minor).forEach((n) => note(n, t, { len: 3.6, gain: 0.08, kind: 'pad', dest: out })); note(root - 12 < 36 ? root : root - 12, t, { len: 2.8, gain: 0.16, kind: 'soft', dest: out }); }
      if (s % 2 === 0) note(at([...chord(root + 24, minor), root + 36, root + 31, root + 36], s / 2 + bar), t, { len: 1.4, gain: 0.07, dest: out, pan: s % 4 ? 0.4 : -0.4 });
      if (bar >= 4 && [0, 6, 12].includes(s)) note(at([86, 85, 81, 78, 81, 83], (bar * 3) + s / 6), t, { len: 1.9, gain: 0.09, dest: out });
    } },
  { name: 'Boss Level (8-bit)', artist: 'SpicyFalcon Synth', album: 'Sample Music', bpm: 152, secs: 72, hue: 320,
    step: (i, t, out) => {
      const bar = (i / 16) | 0; const s = i % 16;
      const root = at([45, 45, 41, 43, 45, 48, 41, 40], bar);
      note(root + (s % 4 === 2 ? 12 : 0), t, { len: 0.09, gain: 0.08, kind: 'square', dest: out });
      const mel = at([[69, 0, 72, 0, 76, 0, 72, 76, 81, 0, 79, 0, 76, 0, 72, 0], [74, 0, 76, 0, 72, 0, 69, 0, 71, 72, 0, 71, 69, 0, 0, 0], [77, 0, 77, 0, 76, 0, 72, 0, 69, 0, 72, 0, 77, 0, 81, 0], [79, 0, 78, 79, 0, 74, 0, 71, 74, 0, 79, 0, 83, 0, 80, 0]], bar);
      if (bar >= 1 && mel[s]) note(mel[s], t, { len: 0.13, gain: 0.07, kind: 'square', dest: out, pan: 0.15 });
      if (bar >= 4 && s % 2) note(at([81, 84, 88, 84], s >> 1) + (root === 41 ? -4 : 0), t, { len: 0.05, gain: 0.03, kind: 'square', dest: out, pan: -0.4 });
      if (s % 4 === 0) kick(t, 0.4, out);
      if (s % 8 === 4) noise(t, { len: 0.1, gain: 0.12, from: 2600, to: 1500, q: 0.5, dest: out });
    } },
  { name: 'Neon Avenue', artist: 'SpicyFalcon Synth', album: 'Palm City Radio', bpm: 112, secs: 138, hue: 312,
    step: (i, t, out) => {
      const bar = (i / 16) | 0; const s = i % 16;
      const root = at([45, 45, 41, 41, 48, 48, 43, 43], bar); const minor = root === 45;
      note(root - (s % 2 ? 0 : 12), t, { len: 0.13, gain: 0.13, kind: 'pluck', dest: out });
      if (s === 0 && bar % 2 === 0) chord(root + 12, minor).forEach((n, k) => note(n, t, { len: 4.1, gain: 0.06, kind: 'pad', dest: out, pan: k * 0.4 - 0.4 }));
      const mel = at([[76, 0, 0, 74, 0, 0, 72, 0, 74, 0, 0, 0, 69, 0, 0, 0], [0, 0, 72, 0, 74, 0, 76, 0, 79, 0, 0, 76, 0, 0, 0, 0], [81, 0, 0, 79, 0, 0, 77, 0, 76, 0, 0, 0, 72, 0, 0, 0], [0, 0, 74, 0, 72, 0, 74, 0, 71, 0, 0, 0, 67, 0, 0, 0]], bar >> 1);
      if (bar >= 4 && mel[s]) { note(mel[s], t, { len: 0.75, gain: 0.1, kind: 'pluck', dest: out }); note(mel[s], t + 0.2, { len: 0.5, gain: 0.03, kind: 'pluck', dest: out, pan: 0.5 }); }
      if (bar >= 2) { if (s % 4 === 0) kick(t, 0.45, out); if (s % 8 === 4) { noise(t, { len: 0.24, gain: 0.16, from: 1900, to: 1100, q: 0.4, dest: out }); } if (s % 4 === 2) noise(t, { len: 0.04, gain: 0.05, from: 8000, to: 6500, dest: out }); }
    } },
  { name: 'Sunset Cassette', artist: 'SpicyFalcon Synth', album: 'Palm City Radio', bpm: 88, secs: 131, hue: 18,
    step: (i, t, out) => {
      const bar = (i / 16) | 0; const s = i % 16;
      const root = at([50, 47, 43, 45], bar); const minor = root === 47;
      if (s === 0) [...chord(root + 12, minor), root + 23 - (minor ? 1 : 0)].forEach((n, k) => note(n, t, { len: 2.7, gain: 0.055, kind: 'pad', dest: out, pan: k * 0.3 - 0.45 }));
      if ([0, 3, 7, 10].includes(s)) note(root - 12, t, { len: 0.34, gain: 0.2, kind: 'soft', dest: out });
      if (bar >= 2 && [2, 6, 9, 14].includes(s)) note(at([...chord(root + 24, minor), root + 36], s + bar), t, { len: 0.8, gain: 0.07, dest: out, pan: 0.35 });
      const mel = at([[78, 0, 0, 0, 0, 0, 76, 0, 74, 0, 0, 0, 0, 0, 73, 74], [71, 0, 0, 0, 0, 0, 0, 0, 0, 0, 74, 0, 76, 0, 0, 0], [79, 0, 0, 0, 78, 0, 0, 0, 74, 0, 0, 0, 0, 0, 71, 0], [73, 0, 0, 0, 0, 0, 0, 0, 69, 0, 0, 0, 0, 0, 0, 0]], bar);
      if (bar >= 4 && mel[s]) note(mel[s], t, { len: 1.3, gain: 0.09, kind: 'pluck', dest: out, pan: -0.2 });
      if (bar >= 1) { if (s === 0 || s === 7 || s === 10) kick(t, 0.4, out); if (s % 8 === 4) noise(t, { len: 0.2, gain: 0.11, from: 1700, to: 900, q: 0.5, dest: out }); if (s % 2 === 0) noise(t, { len: 0.03, gain: 0.03, from: 9000, to: 8000, dest: out }); }
    } },
];

/** One tune at a time. `onTick(seconds, playing)` runs about ten times a second. */
export const makeDeck = (onTick, onEnd, channel) => {
  let bus = null; let scope = null; let timer = null; let i = 0; let next = 0; let tune = TUNES[0];
  const len = () => 15 / tune.bpm;
  const stop = () => { clearInterval(timer); timer = null; if (bus) { const g = bus; g.gain.setTargetAtTime(0, audio().currentTime, 0.05); setTimeout(() => g.disconnect(), 400); bus = null; } };
  const tick = () => {
    const c = audio();
    if (next < c.currentTime) next = c.currentTime + 0.03;
    while (next < c.currentTime + 0.16) { tune.step(i, next - c.currentTime, bus); next += len(); i++; }
    onTick(i * len(), true);
    if (i * len() >= tune.secs) { stop(); onEnd(); }
  };
  return {
    load: (n) => { stop(); tune = TUNES[n]; i = 0; onTick(0, false); },
    play: () => {
      const c = audio(); if (!c || timer) return;
      c.resume();
      if (!scope) { scope = c.createAnalyser(); scope.fftSize = 1024; scope.minDecibels = -88; scope.maxDecibels = -32; scope.smoothingTimeConstant = 0.78; scope.connect(output(channel)); }
      bus = c.createGain(); bus.gain.value = 0.9; bus.connect(scope); next = c.currentTime + 0.05; timer = setInterval(tick, 60);
    },
    pause: () => { stop(); onTick(i * len(), false); },
    seek: (secs) => { i = Math.round(secs / len()); i -= i % 16; onTick(i * len(), !!timer); },
    scope: () => scope,
  };
};
