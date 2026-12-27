import { useEffect, useRef } from 'react';
import useWindowStore from '../../store/useWindowStore';
import { find } from '../../store/useEggStore';
import { play } from '../../lib/sounds';

const W = 342; const H = 520; const GAP = 142; const PW = 62;
const MEDALS = [[40, '#cfe8ff', 'Platinum'], [30, '#f5c542', 'Gold'], [20, '#cfd6dd', 'Silver'], [10, '#d08a4a', 'Bronze']];

// The pillars are stacks of error messages
const dialog = (c, x, y, h) => {
  c.fillStyle = '#1b2b40'; c.fillRect(x - 1, y - 1, PW + 2, h + 2);
  const g = c.createLinearGradient(0, y, 0, y + 13); g.addColorStop(0, '#dcebfb'); g.addColorStop(1, '#8fb7de'); c.fillStyle = g; c.fillRect(x, y, PW, 13);
  c.fillStyle = '#c9402a'; c.fillRect(x + PW - 14, y, 12, 8); c.fillStyle = '#fff'; c.font = '8px Segoe UI'; c.fillText('x', x + PW - 10, y + 7);
  c.fillStyle = '#fff'; c.fillRect(x + 3, y + 13, PW - 6, h - 16);
  if (h > 34) { c.fillStyle = '#d4301e'; c.beginPath(); c.arc(x + 15, y + 27, 7, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 12, y + 24); c.lineTo(x + 18, y + 30); c.moveTo(x + 18, y + 24); c.lineTo(x + 12, y + 30); c.stroke(); c.fillStyle = '#b9c0c8'; c.fillRect(x + 27, y + 23, 26, 3); c.fillRect(x + 27, y + 29, 18, 3); }
};
const pillar = (c, x, top, bottom, up) => { const N = 44; if (up) for (let y = bottom - N; y > top - N; y -= N - 3) dialog(c, x, y, N); else for (let y = top; y < bottom; y += N - 3) dialog(c, x, y, N); };
const falcon = (c, y, tilt, wing) => {
  c.save(); c.translate(88, y); c.rotate(tilt); c.lineWidth = 1.5; c.strokeStyle = '#231a3a'; c.lineJoin = 'round';
  c.fillStyle = '#5b4bb0'; c.beginPath(); c.moveTo(-13, 1); c.lineTo(-27, -4); c.lineTo(-24, 3); c.lineTo(-28, 8); c.lineTo(-12, 7); c.fill(); c.stroke();
  c.fillStyle = '#7a69d6'; c.beginPath(); c.ellipse(0, 1, 17, 12, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#e9e4ff'; c.beginPath(); c.ellipse(3, 6, 10, 6, 0, 0, 7); c.fill();
  c.fillStyle = '#4b3c9c'; c.beginPath(); c.moveTo(-9, -1); c.quadraticCurveTo(-8, -16 * wing - 2, 7, -1); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#ffb21c'; c.beginPath(); c.moveTo(14, -4); c.quadraticCurveTo(28, -4, 24, 6); c.quadraticCurveTo(20, 2, 14, 4); c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(9, -5, 5, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#111'; c.beginPath(); c.arc(11, -5, 2.2, 0, 7); c.fill(); c.beginPath(); c.moveTo(3, -11); c.lineTo(14, -8); c.stroke(); c.restore();
};

const Flappy = ({ windowData }) => {
  const ref = useRef(null);
  const front = useRef(true);
  const active = useWindowStore((s) => s.activeWindowId === windowData.id);
  const flapRef = useRef(null);
  useEffect(() => { front.current = active; }, [active]);
  useEffect(() => {
    const c = ref.current.getContext('2d');
    const s = { mode: 'ready', y: 230, v: 0, t: 0, x: 0, pipes: [], score: 0, best: Number(localStorage.getItem('sf-flappy') || 0), dead: 0 };
    const reset = () => Object.assign(s, { mode: 'ready', y: 230, v: 0, x: 0, pipes: [], score: 0 });
    flapRef.current = () => {
      if (s.mode === 'dead') { if (performance.now() - s.dead > 650) reset(); return; }
      if (s.mode === 'ready') s.mode = 'fly';
      s.v = -6.1; play('flap');
    };
    const die = () => { s.mode = 'dead'; s.dead = performance.now(); play('hit'); if (s.score > s.best) { s.best = s.score; localStorage.setItem('sf-flappy', s.best); } if (s.score > 10) find('flappy'); };
    const text = (t, y, size, fill = '#fff') => { c.font = `900 ${size}px "Arial Black", Impact, sans-serif`; c.textAlign = 'center'; c.lineWidth = size / 6; c.strokeStyle = '#1d2a3a'; c.lineJoin = 'round'; c.strokeText(t, W / 2, y); c.fillStyle = fill; c.fillText(t, W / 2, y); c.textAlign = 'left'; };
    let raf; let last = performance.now(); let left = 0;
    const update = () => {
      s.t++;
      if (s.mode === 'ready') { s.y = 230 + Math.sin(s.t / 14) * 7; s.x += 1.7; return; }
      s.v = Math.min(9.5, s.v + 0.34); s.y = Math.min(H - 62, s.y + s.v);
      if (s.mode === 'dead') return;
      s.x += 2.1;
      if (!s.pipes.length || s.pipes.at(-1).x < W - 178) s.pipes.push({ x: W + 20, top: 70 + Math.random() * (H - 60 - GAP - 130), done: false });
      s.pipes.forEach((p) => { p.x -= 2.1; if (!p.done && p.x + PW < 80) { p.done = true; s.score++; play('coin'); } });
      s.pipes = s.pipes.filter((p) => p.x > -PW - 10);
      if (s.y >= H - 62 || s.y < -30 || s.pipes.some((p) => 88 + 14 > p.x && 88 - 14 < p.x + PW && (s.y - 10 < p.top || s.y + 11 > p.top + GAP))) die();
    };
    const draw = () => {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2d7fd0'); g.addColorStop(0.75, '#a9dcf5'); g.addColorStop(1, '#dff3e2'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 5; i++) { const x = ((i * 110 - s.x * 0.25) % 480 + 480) % 480 - 70; const y = 80 + (i * 67) % 150; c.beginPath(); c.arc(x, y, 17, 0, 7); c.arc(x + 20, y - 8, 21, 0, 7); c.arc(x + 43, y, 16, 0, 7); c.fill(); }
      // A skyline, with rooftop water tanks
      c.fillStyle = 'rgba(60,110,140,.4)'; for (let i = 0; i < 12; i++) { const x = ((i * 48 - s.x * 0.5) % 576 + 576) % 576 - 60; const h = 60 + (i * 53) % 90; c.fillRect(x, H - 45 - h, 40, h); c.fillRect(x + 8, H - 55 - h, 13, 10); }
      s.pipes.forEach((p) => { pillar(c, p.x, 0, p.top, true); pillar(c, p.x, p.top + GAP, H - 45, false); });
      c.fillStyle = '#6aa13a'; c.fillRect(0, H - 45, W, 45); c.fillStyle = '#8cc653'; c.fillRect(0, H - 45, W, 9); c.fillStyle = 'rgba(0,0,0,.1)'; for (let i = 0; i < 12; i++) c.fillRect(((i * 34 - s.x) % 408 + 408) % 408 - 30, H - 45, 14, 9);
      falcon(c, s.y, s.mode === 'ready' ? 0 : Math.max(-0.4, Math.min(1.3, s.v * 0.085)), Math.sin(s.t * (s.v < 0 ? 0.7 : 0.25)));
      if (s.mode === 'fly') text(s.score, 76, 42);
      if (s.mode === 'ready') { text('FLAPPY', 118, 40, '#ffd84a'); text('FALCON', 158, 40, '#ffd84a'); text('Click or press Space', 330, 15); }
      if (s.mode === 'dead') {
        text('Game Over', 150, 36, '#ffb35c'); c.fillStyle = '#f3e6bd'; c.strokeStyle = '#6d4c1e'; c.lineWidth = 3; c.beginPath(); c.roundRect(46, 176, W - 92, 116, 8); c.fill(); c.stroke();
        const m = MEDALS.find(([n]) => s.score >= n); c.fillStyle = m ? m[1] : '#d8c998'; c.beginPath(); c.arc(102, 238, 25, 0, 7); c.fill(); c.lineWidth = 2; c.stroke(); c.fillStyle = '#6d4c1e'; c.font = '700 12px Segoe UI'; c.textAlign = 'center'; c.fillText(m ? m[2] : 'No medal', 102, 282);
        c.textAlign = 'right'; c.fillText('SCORE', W - 66, 204); c.fillText('BEST', W - 66, 250); c.font = '900 22px "Arial Black", sans-serif'; c.fillText(s.score, W - 66, 228); c.fillText(s.best, W - 66, 275); c.textAlign = 'left'; text('Click to try again', 330, 15);
      }
    };
    const loop = (now) => { left += Math.min(80, now - last); last = now; while (left >= 16.6) { if (front.current || s.mode === 'ready') update(); left -= 16.6; } draw(); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    const keys = (e) => { if (front.current && (e.key === ' ' || e.key === 'ArrowUp')) { e.preventDefault(); if (!e.repeat) flapRef.current(); } };
    window.addEventListener('keydown', keys);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', keys); };
  }, []);
  return <canvas ref={ref} width={W} height={H} aria-label="Flappy Falcon. Press Space to flap." style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }} onPointerDown={() => flapRef.current()} />;
};
export default Flappy;
