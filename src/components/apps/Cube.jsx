import { useCallback, useEffect, useRef, useState } from 'react';
import useWindowStore from '../../store/useWindowStore';
import { find } from '../../store/useEggStore';
import { missionPassed } from '../../lib/eggs';
import { play } from '../../lib/sounds';

const S = 58;
const COLOUR = { '1,0,0': '#c41e2a', '-1,0,0': '#ff7a1a', '0,-1,0': '#ffffff', '0,1,0': '#ffd42a', '0,0,1': '#12994a', '0,0,-1': '#1555c0' };
const FACES = Object.keys(COLOUR).map((k) => k.split(',').map(Number));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mul = (m, v) => m.map((r) => dot(r, v));
const mm = (a, b) => a.map((r) => [0, 1, 2].map((j) => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
const ONE = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const rot = (axis, deg) => { // around a unit axis
  const t = (deg * Math.PI) / 180; const c = Math.cos(t); const s = Math.sin(t); const [x, y, z] = axis; const d = 1 - c;
  return [[c + x * x * d, x * y * d - z * s, x * z * d + y * s], [y * x * d + z * s, c + y * y * d, y * z * d - x * s], [z * x * d - y * s, z * y * d + x * s, c + z * z * d]];
};
const css = (m, p = [0, 0, 0]) => `matrix3d(${m[0][0]},${m[1][0]},${m[2][0]},0,${m[0][1]},${m[1][1]},${m[2][1]},0,${m[0][2]},${m[1][2]},${m[2][2]},0,${p[0] * S},${p[1] * S},${p[2] * S},1)`;
const solved = () => { const out = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x || y || z) out.push({ id: `${x}${y}${z}`, home: [x, y, z], p: [x, y, z], m: ONE }); return out; };
const isSolved = (cubes) => FACES.every((f) => { const seen = new Set(cubes.filter((c) => dot(c.p, f) === 1).map((c) => { const local = mul([0, 1, 2].map((j) => c.m.map((r) => r[j])), f).map(Math.round); return COLOUR[local.join()]; })); return seen.size === 1; });
const KEYS = { u: [[0, -1, 0], 1], d: [[0, 1, 0], 1], l: [[-1, 0, 0], 1], r: [[1, 0, 0], 1], f: [[0, 0, 1], 1], b: [[0, 0, -1], 1] };
const clock = (ms) => `${Math.floor(ms / 60000)}:${((ms % 60000) / 1000).toFixed(1).padStart(4, '0')}`;

const Cube = ({ windowData }) => {
  const cubes = useRef(solved());
  const [, draw] = useState(0);
  const [view, setView] = useState(() => mm(rot([1, 0, 0], -26), rot([0, 1, 0], -34)));
  const turn = useRef(null);
  const queue = useRef([]);
  const past = useRef([]);
  const mode = useRef('idle'); // idle | ready (scrambled) | timing | shown
  const began = useRef(0);
  const [time, setTime] = useState(0);
  const [note, setNote] = useState('Drag a sticker to turn a side, drag outside to look around.');
  const best = useRef(Number(localStorage.getItem('sf-cube') || 0));
  const drag = useRef(null);
  const front = useWindowStore((s) => s.activeWindowId === windowData.id);

  const pump = useCallback(() => {
    if (turn.current || !queue.current.length) return;
    const mv = queue.current.shift();
    const t0 = performance.now();
    play('card');
    const frame = (t) => {
      const k = Math.min(1, (t - t0) / (mv.fast || 190));
      turn.current = { ...mv, now: mv.deg * (1 - (1 - k) ** 3) };
      if (k < 1) { draw((n) => n + 1); requestAnimationFrame(frame); return; }
      const r = rot(mv.axis, mv.deg).map((row) => row.map(Math.round));
      cubes.current = cubes.current.map((c) => (Math.round(dot(c.p, mv.axis)) === mv.layer ? { ...c, p: mul(r, c.p).map(Math.round), m: mm(r, c.m) } : c));
      turn.current = null;
      if (!queue.current.length) {
        if (mv.last === 'scramble') { mode.current = 'ready'; setNote('Scrambled. The clock starts with your first turn.'); }
        if (isSolved(cubes.current)) {
          past.current = [];
          if (mode.current === 'timing') {
            const ms = Date.now() - began.current; setTime(ms); mode.current = 'idle';
            if (!best.current || ms < best.current) { best.current = ms; localStorage.setItem('sf-cube', ms); }
            setNote(`Solved in ${clock(ms)}. You did not even peel the stickers.`); find('cube'); missionPassed(clock(ms));
          } else if (mode.current === 'shown') { mode.current = 'idle'; setNote('That was your moves in reverse. A cousin would call it magic.'); }
        }
      }
      draw((n) => n + 1);
      pump();
    };
    turn.current = { ...mv, now: 0 };
    requestAnimationFrame(frame);
  }, []);
  const make = useCallback((axis, layer, deg, extra = {}) => { queue.current.push({ axis, layer, deg, ...extra }); if (!extra.undo) past.current.push({ axis, layer, deg }); pump(); }, [pump]);
  const byHand = useCallback((axis, layer, deg) => {
    if (mode.current === 'shown') return;
    if (mode.current === 'ready') { mode.current = 'timing'; began.current = Date.now(); setNote('Go.'); }
    make(axis, layer, deg);
  }, [make]);
  useEffect(() => { const t = setInterval(() => { if (mode.current === 'timing') setTime(Date.now() - began.current); }, 100); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (!front) return undefined;
    const keys = (e) => { const k = KEYS[e.key.toLowerCase()]; if (k && !e.ctrlKey) byHand(k[0], 1, e.shiftKey ? -90 : 90); };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [front, byHand]);

  const scramble = () => {
    if (queue.current.length) return;
    setTime(0); mode.current = 'idle'; setNote('Scrambling...');
    let last = -1;
    for (let i = 0; i < 22; i++) { let a; do a = (Math.random() * 3) | 0; while (a === last); last = a; const axis = [0, 0, 0]; axis[a] = 1; make(axis, Math.random() < 0.5 ? -1 : 1, Math.random() < 0.5 ? 90 : -90, { fast: 75, last: i === 21 ? 'scramble' : undefined }); }
  };
  const show = () => { if (queue.current.length || !past.current.length) return; mode.current = 'shown'; setTime(0); setNote('Watch closely.'); const back = past.current.reverse(); past.current = []; back.forEach((m) => make(m.axis, m.layer, -m.deg, { undo: true, fast: 110 })); };

  const down = (e) => {
    const st = e.target.closest('[data-c]');
    let hit = null;
    if (st && !turn.current) { const c = cubes.current.find((x) => x.id === st.dataset.c); hit = { p: c.p, n: mul(c.m, st.dataset.f.split(',').map(Number)).map(Math.round) }; }
    drag.current = { x: e.clientX, y: e.clientY, hit, view };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    const d = drag.current; if (!d) return;
    const dx = e.clientX - d.x; const dy = e.clientY - d.y;
    if (!d.hit) { setView(mm(mm(rot([0, 1, 0], dx * 0.5), rot([1, 0, 0], -dy * 0.5)), d.view)); return; }
    if (Math.hypot(dx, dy) < 14) return;
    // Which of the four directions on this face is the hand moving in?
    let top = null;
    FACES.filter((t) => !dot(t, d.hit.n)).forEach((t) => { const s = mul(view, t); const score = (s[0] * dx + s[1] * dy) / (Math.hypot(s[0], s[1]) || 1); if (!top || score > top.score) top = { score, t }; });
    const axis = cross(d.hit.n, top.t);
    byHand(axis, Math.round(dot(d.hit.p, axis)), 90);
    drag.current = null;
  };
  const t = turn.current;
  return (
    <div className="cube-app" onPointerDown={(e) => !e.target.closest('button') && down(e)} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
      <div className="cube-top"><b>{clock(time)}</b><span>{best.current ? `Best ${clock(best.current)}` : 'No best time yet'}</span></div>
      <div className="cube-stage"><div className="cube-3d" style={{ transform: css(view) }}>
        {cubes.current.map((c) => {
          const moving = t && Math.round(dot(c.p, t.axis)) === t.layer; const r = moving ? rot(t.axis, t.now) : null;
          return <div key={c.id} className="cubie" style={{ transform: moving ? css(mm(r, c.m), mul(r, c.p)) : css(c.m, c.p) }}>
            {FACES.map((f) => { const on = dot(c.home, f) === 1; const spin = f[0] ? `rotateY(${f[0] * 90}deg)` : f[1] ? `rotateX(${-f[1] * 90}deg)` : f[2] < 0 ? 'rotateY(180deg)' : ''; return <i key={f.join()} data-c={on ? c.id : undefined} data-f={on ? f.join() : undefined} style={{ width: S, height: S, margin: -S / 2, transform: `${spin} translateZ(${S / 2}px)` }}>{on && <b style={{ background: COLOUR[f.join()] }} />}</i>; })}
          </div>;
        })}
      </div></div>
      <p>{note}</p>
      <div className="row" style={{ gap: 8, justifyContent: 'center' }}><button type="button" className="btn default" onClick={scramble}>Scramble</button><button type="button" className="btn" onClick={show}>Show me how</button></div>
      <small>Keys: U D L R F B, with Shift for the other way</small>
    </div>
  );
};
export default Cube;
