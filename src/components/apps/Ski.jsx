import { useState } from 'react';
import { MenuBar } from '../shared/Menu';
import { useGameKeys } from '../shared/Cards';
import { useStage, spot } from '../../lib/stage';
import { message } from '../../lib/launch';
import { missionPassed } from '../../lib/eggs';
import { find } from '../../store/useEggStore';
import { play } from '../../lib/sounds';
import { best, count, keepBest } from '../../lib/scores';

/* Small pictures, one letter per dot */
const INK = { k: '#1b1b1f', g: '#1d7a34', G: '#0f5524', b: '#6a4423', r: '#d9251d', s: '#f2c79c', B: '#1f55c4', w: '#fff', e: '#c9d5e4', y: '#f3c21b', n: '#8f9aa8', N: '#626d7b', p: '#c79bd9' };
const ART = {
  down: ['...rrr...', '...sss...', '..kBBBk..', '.k.BBB.k.', '.k.BBB.k.', 'k..BBB..k', '...kkk...', '...k.k...', '...k.k...', '...r.r...', '...r.r...', '...r.r...'],
  slant: ['...rrr....', '...sss....', '..kBBBk...', '.k.BBB.k..', 'k..BBB..k.', '...BBB....', '...kkk....', '..kk.kk...', '..k...k...', '.r...r....', 'rr..rr....', 'r...r.....'],
  side: ['...rrr....', '...sss....', '..BBBBkk..', '.kBBB...k.', '.kBBB.....', '..kkk.....', '..kkk.....', '..k.k.....', 'rrrrrrrr..', '.rrrrrrrr.'],
  crash: ['..r....r....', '...r..r..k..', '....kk..k...', '..kBBBBk....', '.k.BBBB.sss.', 'k..kkkk.srr.', '..k...k..r..', '.k.....k....'],
  jump: ['k..rrr..k', '.k.sss.k.', '..kBBBk..', '...BBB...', '...BBB...', '...kkk...', '..kk.kk..', '.k.....k.', 'r.......r', '.r.....r.', '..r...r..'],
  tree: ['......g......', '.....ggg.....', '.....ggG.....', '....ggggg....', '...gggggGG...', '.....ggG.....', '....gggggG...', '...ggggggGG..', '..ggggggggGG.', '....ggggG....', '...gggggggG..', '..ggggggggGG.', '.gggggggggGGG', '......bb.....', '......bb.....', '....eebbee...'],
  small: ['...g...', '..ggg..', '.ggggG.', '..ggG..', '.gggggG', 'ggggggG', '...b...', '..ebe..'],
  dead: ['..b...b', 'b.b..b.', '.bb.b..', '..bbb..', '...bb..', '...b...', '..ebe..'],
  rock: ['...nnn....', '..nnnnnn..', '.nnnnnNNN.', 'nnnnNNNNNN', 'eNNNNNNNNe'],
  bump: ['....eeee....', '..ee....ee..', 'ee........ee'],
  ramp: ['.yyryyryyr.', 'yyryyryyryy', 'ryyryyryyry', 'NNNNNNNNNNN'],
  dog: ['.......k.', 'b.....bbb', 'bbbbbbbbk', '.bbbbbb..', '.b.b.b.b.'],
  yeti: ['...eeeee...', '..eekekee..', '..eeeeeee..', '..ekwkwke..', 'e.eeeeeee.e', 'eeeeeeeeeee', '.eeeeeeeee.', '..eeeeeee..', '..eeeeeee..', '..eee.eee..', '..ee...ee..', '.eee...eee.'],
  yeti2: ['e..eeeee..e', 'ee.ekeke.ee', '.eeeeeeeee.', '..ekwkwke..', '..eekkkee..', '..eeeeeee..', '.eeeeeeeee.', '..eeeeeee..', '..eeeeeee..', '..eee.eee..', '.eee...ee..', '.......eee.'],
  yum: ['...eeeee...', '..eekekee..', '..erererer.', '..erkBBkre.', '.eeerrreee.', 'eeeeeeeeeee', 'e.eeeeeee.e', '..eeeeeee..', '..eeeeeee..', '..eee.eee..', '.eee...eee.'],
};
const cache = {};
const stamp = (name) => {
  if (cache[name]) return cache[name];
  const rows = ART[name]; const w = Math.max(...rows.map((r) => r.length)); const cv = document.createElement('canvas'); cv.width = w + 2; cv.height = rows.length + 2;
  const c = cv.getContext('2d'); const white = name.startsWith('y');
  // The yeti is white on white, so it gets an outline
  if (white) { c.fillStyle = '#6f8098'; rows.forEach((r, y) => [...r].forEach((k, x) => k !== '.' && c.fillRect(x, y, 3, 3))); }
  rows.forEach((r, y) => [...r].forEach((k, x) => { if (k !== '.') { c.fillStyle = white && k === 'e' ? '#fbfdff' : INK[k]; c.fillRect(x + 1, y + 1, 1, 1); } }));
  return (cache[name] = cv);
};
const Z = 3; const M = 14; // a dot is three pixels, a metre is fourteen
const SOLID = { tree: 9, small: 7, dead: 6, rock: 13 };

const make = (tell) => ({ size }) => {
  let s; let things; let rows; let trail; let flakes = [];
  const again = () => { s = { x: 0, y: 0, dir: 0, v: 0, z: 0, vz: 0, down: 0, points: 0, mode: 'ready', t: 0, yeti: null, warned: false, passed: false, fast: false, say: null }; things = []; rows = 0; trail = []; };
  again();
  const fill = (to) => {
    while (rows < to) {
      rows += 34;
      const n = Math.min(5, 2.2 + rows / 9000);
      for (let i = 0; i < n; i++) { const x = s.x + (Math.random() - 0.5) * 1900; if (rows < 500 && Math.abs(x) < 110) continue; const r = Math.random(); things.push({ x, y: rows + Math.random() * 30, k: r < 0.4 ? 'tree' : r < 0.62 ? 'small' : r < 0.68 ? 'dead' : r < 0.77 ? 'rock' : r < 0.95 ? 'bump' : r < 0.987 ? 'ramp' : 'dog' }); }
    }
  };
  const turn = (d) => { if (s.mode === 'ready') s.mode = 'ski'; if (s.mode !== 'ski' || s.down || s.z > 0) return; s.dir = Math.max(-3, Math.min(3, s.dir + d)); play('card'); };
  const end = () => { s.mode = 'eaten'; s.t = 0; play('error'); find('yeti'); const m = Math.floor(s.y / M); count('ski', false); keepBest('ski', m); };
  tell.current = { again, start: () => { if (s.mode === 'ready') s.mode = 'ski'; else if (s.mode === 'eaten' && s.t > 100) again(); }, aim: (x, y) => { if (s.mode !== 'ski' || s.down || s.z > 0) return; const a = Math.atan2(x, Math.max(4, y)); s.dir = Math.max(-3, Math.min(3, Math.round(a / 0.5))); } };
  return {
    peek: { look: () => ({ m: s.y / M, mode: s.mode, dir: s.dir, down: s.down }), put: (o) => { Object.assign(s, o); rows = s.y; things = []; } },
    key: (k) => {
      if (k === 'f') { s.fast = !s.fast; s.say = [s.fast ? 'Fast. Now you can outrun it' : 'Normal speed', 110]; }
      else if (k === 'space' || k === 'enter') { if (s.mode === 'ski' && !s.z && !s.down) { s.vz = 3.2; s.z = 0.1; play('flap'); } else tell.current.start(); }
      else if (k === 'arrowleft' || k === 'a') turn(-1); else if (k === 'arrowright' || k === 'd') turn(1);
      else if (k === 'arrowdown' || k === 's') { tell.current.start(); if (!s.z && !s.down) s.dir = 0; }
    },
    update: () => {
      s.t++; if (s.say && --s.say[1] < 0) s.say = null;
      fill(s.y + size.h + 200);
      if (s.mode === 'ski') {
        const steep = [1, 0.86, 0.55, 0][Math.abs(s.dir)];
        if (s.down) { s.down--; s.v *= 0.86; } else s.v += (steep * (s.fast ? 8.4 : 5.4) - s.v) * 0.045;
        const a = s.dir * 0.42;
        s.y += s.v * (s.dir ? Math.cos(a) : 1); s.x += s.down ? 0 : Math.sign(s.dir) * (Math.abs(s.dir) === 3 ? 1.1 : s.v * Math.abs(Math.sin(a)) * 1.5);
        if (s.z > 0) { s.z += s.vz; s.vz -= 0.17; if (s.z <= 0) { s.z = 0; play('hit'); } } else if (!s.down) { trail.push([s.x, s.y]); if (trail.length > 160) trail.shift(); }
        for (const o of things) {
          if (o.hit || Math.abs(o.y - s.y) > 9 || Math.abs(o.x - s.x) > 40) continue;
          if (o.k === 'ramp' && s.z < 6 && Math.abs(o.x - s.x) < 22) { o.hit = true; s.z = 1; s.vz = 3.4 + s.v * 0.42; s.points += 25; s.say = ['Nice air: 25', 80]; play('coin'); }
          else if (o.k === 'bump' && s.z === 0 && Math.abs(o.x - s.x) < 20) { o.hit = true; s.z = 1; s.vz = 1.6; }
          else if (o.k === 'dog' && s.z < 14 && Math.abs(o.x - s.x) < 18) { o.hit = true; s.say = ['The dog is fine. You are rude', 120]; s.points -= 10; play('question'); }
          else if (SOLID[o.k] && Math.abs(o.x - s.x) < SOLID[o.k] + 5 && s.z < (o.k === 'tree' ? 42 : 20) && !s.down) { o.hit = true; s.down = 62; s.v = 0; s.z = 0; s.points -= 15; play('hit'); }
        }
      }
      const m = s.y / M;
      if (!s.warned && m > 850) { s.warned = true; s.say = ['Did you hear that?', 170]; play('wasted'); }
      if (!s.yeti && m > 1000 && s.mode === 'ski') s.yeti = { x: s.x + 300, y: s.y - 260 };
      if (s.yeti && s.mode === 'ski') { const y = s.yeti; const dx = s.x - y.x; const dy = s.y - y.y; const d = Math.hypot(dx, dy) || 1; const v = 6.1; y.x += (dx / d) * v; y.y += (dy / d) * v; if (d > 620) { y.x += dx * 0.02; y.y += dy * 0.02; } if (d < 17 && s.z < 24) end(); }
      if (m > 2000 && !s.passed) { s.passed = true; count('ski', true); keepBest('ski', Math.floor(m)); s.yeti = null; s.say = ['It gave up. Nobody will believe you', 260]; missionPassed('Faster than the yeti'); }
      things = things.filter((o) => o.y > s.y - 420);
      flakes = flakes.filter((f) => { f.y += f.v; f.x += Math.sin((s.t + f.y) / 40) * 0.5; return f.y < size.h; }); if (flakes.length < 45) flakes.push({ x: Math.random() * size.w, y: -5, v: 0.8 + Math.random() });
    },
    draw: (c, w, h) => {
      const ox = w / 2 - s.x; const oy = h * 0.36 - s.y; c.imageSmoothingEnabled = false;
      c.fillStyle = '#fbfdff'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#e8eff8'; const from = Math.floor((s.y - 400) / 90); for (let r = from; r < from + 14; r++) for (let q = 0; q < 6; q++) { const x = ((r * 137 + q * 331) % 1700) + ox - ((((ox - w / 2) / 1700) | 0) * 1700) - 850; c.fillRect(((x % 1700) + 1700) % 1700 - 300, r * 90 + oy + ((q * 37) % 60), 26, 3); }
      c.strokeStyle = '#d3deeb'; c.lineWidth = 2; [-4, 4].forEach((d) => { c.beginPath(); trail.forEach(([x, y], i) => { const cut = i && y - trail[i - 1][1] > 24; (i && !cut ? c.lineTo(x + d + ox, y + oy) : c.moveTo(x + d + ox, y + oy)); }); c.stroke(); });
      const put = (name, x, y, flip, up = 0) => { const p = stamp(name); const pw = p.width * Z; const ph = p.height * Z; c.save(); c.translate(Math.round(x + ox), Math.round(y + oy - up)); if (flip) c.scale(-1, 1); c.drawImage(p, -pw / 2, -ph, pw, ph); c.restore(); };
      if (s.y < 700) { c.fillStyle = '#2b4a78'; c.textAlign = 'center'; c.font = '700 22px Consolas, monospace'; c.fillText('SLOPE FALCON', ox, oy - 120); c.font = '13px Consolas, monospace'; ['Arrow keys or the mouse to steer', 'Space jumps, F goes faster', 'Nobody has ever come back from below 1000 m'].forEach((l, i) => c.fillText(l, ox, oy - 96 + i * 18)); c.textAlign = 'left'; }
      const me = () => { if (s.mode === 'eaten') return; if (s.z > 0) { c.fillStyle = 'rgba(60,80,120,.25)'; c.beginPath(); c.ellipse(s.x + ox, s.y + oy, 12, 4, 0, 0, 7); c.fill(); } const d = Math.abs(s.dir); put(s.down ? 'crash' : s.z > 5 ? 'jump' : d === 0 ? 'down' : d < 3 ? 'slant' : 'side', s.x, s.y, s.dir > 0, s.z); };
      const beast = s.yeti && { y: s.yeti.y, draw: () => put(s.mode === 'eaten' ? (s.t % 30 < 15 ? 'yum' : 'yeti2') : s.t % 16 < 8 ? 'yeti' : 'yeti2', s.yeti.x, s.yeti.y) };
      [...things.map((o) => ({ y: o.y, draw: () => put(o.k, o.x, o.y) })), { y: s.y, draw: me }, beast].filter(Boolean).sort((a, b) => a.y - b.y).forEach((o) => o.draw());
      c.fillStyle = '#c6d6ea'; flakes.forEach((f) => c.fillRect(f.x, f.y, 3, 3));
      c.fillStyle = '#fff'; c.strokeStyle = '#1b1b1f'; c.lineWidth = 1; c.fillRect(w - 152, 8, 144, 62); c.strokeRect(w - 152.5, 8.5, 144, 62); c.fillStyle = '#1b1b1f'; c.font = '13px Consolas, monospace'; [`Dist:  ${Math.floor(s.y / M)} m`, `Speed: ${Math.round(s.v * 9)} km/h`, `Style: ${s.points}`].forEach((l, i) => c.fillText(l, w - 144, 26 + i * 17));
      c.textAlign = 'center'; if (s.say) { c.font = '700 18px Consolas, monospace'; c.fillStyle = '#b3261e'; c.fillText(s.say[0], w / 2, 40); }
      if (s.mode === 'ready') { c.font = '700 16px Consolas, monospace'; c.fillStyle = '#1f55c4'; c.fillText('Press an arrow key to start', w / 2, h - 40); }
      if (s.mode === 'eaten' && s.t > 80) { c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(w / 2 - 190, h - 120, 380, 78); c.strokeRect(w / 2 - 190, h - 120, 380, 78); c.fillStyle = '#1b1b1f'; c.font = '700 17px Consolas, monospace'; c.fillText(`The yeti had lunch. ${Math.floor(s.y / M)} m`, w / 2, h - 88); c.font = '13px Consolas, monospace'; c.fillText(`Best: ${best('ski')} m. Space to try again`, w / 2, h - 62); }
      c.textAlign = 'left';
    },
  };
};
const Ski = ({ windowData }) => {
  const [tell] = useState(() => ({ current: {} }));
  const ref = useStage(windowData, make(tell));
  useGameKeys(windowData, { f2: () => tell.current.again() });
  const at = (e) => { const r = e.currentTarget.getBoundingClientRect(); const [x, y] = spot(e, [r.width, r.height]); return [x - r.width / 2, y - r.height * 0.36]; };
  return (
    <div className="col" style={{ height: '100%' }}>
      <MenuBar menus={[['Game', [{ label: 'New game', short: 'F2', action: () => tell.current.again() }]], ['Help', [{ label: 'How to play', action: () => message({ title: 'Slope Falcon', text: 'Left and right arrow steer, Down goes straight, Space jumps. The mouse steers too.\n\nRamps throw you over trees. The dog did nothing wrong.\n\nSomething lives below 1000 metres.' }) }]]]} />
      <div className="stage grow" style={{ background: '#fff' }}><canvas ref={ref} aria-label="Skiing. Steer with the arrow keys, Space jumps." onPointerMove={(e) => tell.current.aim(...at(e))} onPointerDown={() => tell.current.start()} /></div>
    </div>
  );
};
export default Ski;
