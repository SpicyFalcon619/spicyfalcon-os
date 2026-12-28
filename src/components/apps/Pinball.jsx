import { useState } from 'react';
import { MenuBar } from '../shared/Menu';
import { useGameKeys } from '../shared/Cards';
import { useStage, spot } from '../../lib/stage';
import { message } from '../../lib/launch';
import { missionPassed } from '../../lib/eggs';
import { play } from '../../lib/sounds';
import { best, count, keepBest } from '../../lib/scores';
import { BUMPERS, DROPS, FLIPPERS, HOLE, LANES, RANKS, SLINGS, TABLE, WALLS, newGame, rank, tick } from '../../games/pinball';

const SOUND = { launch: 'flap', bump: 'coin', sling: 'click', drop: 'hit', lane: 'click', lanes: 'achievement', times: 'achievement', hole: 'question', kick: 'flap', drain: 'disconnect', saved: 'connect', extra: 'achievement', over: 'powercut' };
const SAYS = { launch: 'Good luck', drop: 'Target down', lanes: 'All four lanes: 15,000', times: 'Multiplier up', hole: 'Wormhole: 7,500', drain: 'Ball lost', saved: 'Saved. Go again', extra: 'Extra ball', bump: null };

const make = (tell) => ({ held }) => {
  let g = newGame(); let trail = []; let words = 'Hold Space, then let go'; let t = 0; let level = 0; let shown = -1; let sparks = [];
  const touch = { left: false, right: false, pull: false };
  const stars = Array.from({ length: 70 }, (_, i) => [((i * 97) % 380) + 20, ((i * 173) % 640) + 20, (i % 3) / 2 + 0.4]);
  const on = (e) => {
    play(SOUND[e]);
    if (SAYS[e]) words = SAYS[e];
    if (e === 'bump' || e === 'drop') sparks.push(...Array.from({ length: 7 }, () => ({ x: g.x, y: g.y, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6, n: 18 })));
    if (e === 'over') { words = 'Game over. Press Space'; count('pinball', g.score >= RANKS[3][0]); keepBest('pinball', g.score); if (g.score >= RANKS[3][0]) missionPassed(`${g.score.toLocaleString('en-US')} points`); }
  };
  const again = () => { g = newGame(); trail = []; level = 0; words = 'Hold Space, then let go'; };
  tell.current = { again, touch };
  return {
    peek: { look: () => ({ score: g.score, balls: g.balls, over: g.over, inLane: g.inLane }) },
    key: (k) => { if (g.over && k === 'space') again(); else if (/^(arrowleft|arrowright|z|\/)$/.test(k)) play('card'); },
    update: () => {
      t++;
      tick(g, { left: held.has('arrowleft') || held.has('z') || touch.left, right: held.has('arrowright') || held.has('/') || touch.right, pull: held.has('space') || held.has('arrowdown') || touch.pull }, on);
      trail = [[g.x, g.y], ...trail].slice(0, 9);
      sparks = sparks.filter((s) => { s.x += s.vx; s.y += s.vy; return s.n-- > 0; });
      const now = RANKS.findLastIndex(([n]) => g.score >= n);
      if (now > level) { level = now; words = `Promoted: ${RANKS[now][1]}`; play('mission'); }
      if (g.score !== shown) { shown = g.score; tell.current.score?.(g.score); }
    },
    draw: (c) => {
      const line = (s, w, col, glow) => { c.lineWidth = w; c.strokeStyle = col; c.shadowColor = glow || 'transparent'; c.shadowBlur = glow ? 11 : 0; c.beginPath(); c.moveTo(s.x1, s.y1); c.lineTo(s.x2, s.y2); c.stroke(); c.shadowBlur = 0; };
      const sky = c.createLinearGradient(0, 0, 0, 680); sky.addColorStop(0, '#0c1445'); sky.addColorStop(0.55, '#1c2f7c'); sky.addColorStop(1, '#0a1030'); c.fillStyle = sky; c.fillRect(0, 0, 420, 680);
      stars.forEach(([x, y, r], i) => { c.globalAlpha = 0.35 + 0.35 * Math.sin(t / 30 + i); c.fillStyle = '#cfe4ff'; c.fillRect(x, y, r * 2, r * 2); }); c.globalAlpha = 1;
      // A planet with a ring, painted on the wood
      const p = c.createRadialGradient(180, 395, 8, 205, 420, 82); p.addColorStop(0, '#ffc46b'); p.addColorStop(0.6, '#d8562f'); p.addColorStop(1, '#6a1b3a'); c.fillStyle = p; c.beginPath(); c.arc(205, 420, 74, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,226,160,.75)'; c.lineWidth = 7; c.beginPath(); c.ellipse(205, 420, 122, 24, -0.32, 0.12, Math.PI - 0.12); c.stroke(); c.strokeStyle = 'rgba(255,226,160,.3)'; c.lineWidth = 3; c.beginPath(); c.ellipse(205, 420, 138, 31, -0.32, 0, Math.PI); c.stroke();
      c.textAlign = 'center'; c.font = '700 15px "Segoe UI", sans-serif'; c.fillStyle = 'rgba(255,255,255,.85)'; c.fillText(`x${g.times}`, 205, 426);
      // The lane of the plunger
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(373, 205, 26, 475); c.fillStyle = '#c33'; c.fillRect(379, 652 + g.power * 18, 14, 8); c.strokeStyle = '#aab'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { const y = 662 + g.power * 18 + i * (5 - g.power * 3); c.beginPath(); c.moveTo(380, y); c.lineTo(392, y + 2); c.stroke(); }
      LANES.forEach((l, i) => { c.fillStyle = g.lanes[i] ? '#ffe14a' : 'rgba(255,255,255,.16)'; c.shadowColor = '#ffe14a'; c.shadowBlur = g.lanes[i] ? 12 : 0; c.beginPath(); c.arc(l.x, 144, 6, 0, 7); c.fill(); }); c.shadowBlur = 0;
      const h = c.createRadialGradient(HOLE.x, HOLE.y, 2, HOLE.x, HOLE.y, 24); h.addColorStop(0, '#000'); h.addColorStop(0.55, '#150428'); h.addColorStop(0.75, g.hole ? '#e58bff' : '#8a3fd1'); h.addColorStop(1, 'transparent'); c.fillStyle = h; c.beginPath(); c.arc(HOLE.x, HOLE.y, 24, 0, 7); c.fill();
      c.lineCap = 'round';
      WALLS.forEach((s) => line(s, 6, '#3f63b8')); WALLS.forEach((s) => line(s, 2, '#bcd6ff'));
      SLINGS.forEach((s, i) => { const x = i ? 308 : 84; c.fillStyle = g.sling[i] ? '#ff9f5a' : '#7a2a6c'; c.beginPath(); c.moveTo(x, 505); c.lineTo(x, 562); c.lineTo(i ? 268 : 124, 580); c.closePath(); c.fill(); line(s, 5, g.sling[i] ? '#fff' : '#ff6ec4', '#ff6ec4'); });
      DROPS.forEach((s, i) => line(s, g.drops[i] ? 7 : 2, g.drops[i] ? '#ffd23f' : 'rgba(255,210,63,.25)', g.drops[i] ? '#ffb300' : null));
      BUMPERS.forEach((b, i) => { const hot = g.bump[i]; const r = b.r + (hot ? 3 : 0); const f = c.createRadialGradient(b.x - 7, b.y - 9, 2, b.x, b.y, r); f.addColorStop(0, '#fff'); f.addColorStop(0.35, hot ? '#fff08a' : ['#ff5a5a', '#58d66d', '#4aa8ff'][i]); f.addColorStop(1, ['#8c1226', '#12632c', '#0e3f94'][i]); c.shadowColor = ['#ff5a5a', '#58d66d', '#4aa8ff'][i]; c.shadowBlur = hot ? 30 : 10; c.fillStyle = f; c.beginPath(); c.arc(b.x, b.y, r, 0, 7); c.fill(); c.shadowBlur = 0; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(b.x, b.y, r - 6, 0, 7); c.stroke(); });
      FLIPPERS.forEach((f, i) => { const a = g.angle[i]; const s = { x1: f.x, y1: f.y, x2: f.x + Math.cos(a) * f.len, y2: f.y + Math.sin(a) * f.len }; line(s, 15, '#7c0f1a'); line(s, 11, '#ff4b4b'); c.fillStyle = '#ffd9d9'; c.beginPath(); c.arc(f.x, f.y, 3.5, 0, 7); c.fill(); });
      sparks.forEach((s) => { c.globalAlpha = s.n / 18; c.fillStyle = '#ffe98a'; c.fillRect(s.x, s.y, 3, 3); }); c.globalAlpha = 1;
      if (!g.over && !g.hole) { trail.forEach(([x, y], i) => { c.globalAlpha = 0.16 - i * 0.017; c.fillStyle = '#cfe6ff'; c.beginPath(); c.arc(x, y, 8 - i * 0.5, 0, 7); c.fill(); }); c.globalAlpha = 1; const b = c.createRadialGradient(g.x - 3, g.y - 3, 1, g.x, g.y, 8.5); b.addColorStop(0, '#fff'); b.addColorStop(0.5, '#b9c4d2'); b.addColorStop(1, '#4d5866'); c.fillStyle = b; c.beginPath(); c.arc(g.x, g.y, 8, 0, 7); c.fill(); }
      if (g.saver > 0 && !g.inLane) { c.fillStyle = t % 30 < 18 ? '#9dff8a' : '#3b6b34'; c.font = '700 11px "Segoe UI", sans-serif'; c.fillText('BALL SAVE', 196, 668); }
      // The board beside the table
      c.textAlign = 'left'; c.fillStyle = '#05070f'; c.fillRect(420, 0, 200, 680); c.fillStyle = '#16204a'; c.fillRect(420, 0, 3, 680);
      const say = (s, y, size, col, mono) => { c.fillStyle = col; c.font = `${mono ? '700' : '400'} ${size}px ${mono ? 'Consolas, monospace' : '"Segoe UI", sans-serif'}`; c.fillText(s, 440, y); };
      say('SPACE FALCON', 48, 21, '#ffcf5a', true); say('Score', 100, 13, '#7f93c4'); say(g.score.toLocaleString('en-US'), 130, 27, '#ff9d3c', true);
      say('Best', 170, 13, '#7f93c4'); say(Math.max(best('pinball'), g.score).toLocaleString('en-US'), 192, 17, '#c8d6f7', true);
      say('Ball', 232, 13, '#7f93c4'); for (let i = 0; i < g.balls; i++) { c.fillStyle = '#c9d3df'; c.beginPath(); c.arc(449 + i * 22, 250, 7, 0, 7); c.fill(); }
      say('Rank', 292, 13, '#7f93c4'); say(rank(g.score), 314, 16, '#9dff8a', true);
      c.fillStyle = '#0d1636'; c.fillRect(434, 344, 172, 62); c.strokeStyle = '#2f4487'; c.lineWidth = 1; c.strokeRect(434, 344, 172, 62); c.fillStyle = '#ffcf5a'; c.font = '14px "Segoe UI", sans-serif'; wrap(c, words, 444, 368, 154, 20);
      ['Left flipper: \u2190 or Z', 'Right flipper: \u2192 or /', 'Plunger: Space', 'New game: F2'].forEach((s, i) => say(s, 590 + i * 20, 12, '#7f93c4'));
    },
  };
};
export const wrap = (c, text, x, y, w, h) => { let line = ''; text.split(' ').forEach((word) => { if (line && c.measureText(`${line} ${word}`).width > w) { c.fillText(line, x, y); y += h; line = word; } else line = line ? `${line} ${word}` : word; }); c.fillText(line, x, y); };

const BOX = [TABLE[0] + 200, TABLE[1]];
const Pinball = ({ windowData }) => {
  const [tell] = useState(() => ({ current: {} })); // the way into the running game
  const ref = useStage(windowData, make(tell), BOX);
  useGameKeys(windowData, { f2: () => tell.current.again() });
  const press = (down) => (e) => { const { touch } = tell.current; const [x, y] = spot(e, BOX); touch.left = false; touch.right = false; touch.pull = false; if (!down) return; e.currentTarget.setPointerCapture(e.pointerId); if (x > 360) touch.pull = true; else if (y > 200) touch[x < 196 ? 'left' : 'right'] = true; };
  return (
    <div className="col" style={{ height: '100%' }}>
      <MenuBar menus={[['Game', [{ label: 'New game', short: 'F2', action: () => tell.current.again() }]], ['Help', [{ label: 'How to play', action: () => message({ title: 'Space Falcon Pinball', text: 'Hold Space to pull the plunger and let go. Left and right arrow, or Z and /, move the flippers. The mouse works too: click the left or right half of the table, or the lane.\n\nKnock down all three yellow targets for a multiplier, light the four lanes at the top, and find the wormhole.' }) }]]]} />
      <div className="stage grow"><canvas ref={ref} aria-label="Pinball table. Space launches, the arrow keys move the flippers." onPointerDown={press(true)} onPointerUp={press(false)} onPointerCancel={press(false)} /></div>
    </div>
  );
};
export default Pinball;
