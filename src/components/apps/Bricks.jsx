import { useState } from 'react';
import { MenuBar } from '../shared/Menu';
import { useGameKeys } from '../shared/Cards';
import { useStage, spot } from '../../lib/stage';
import { message } from '../../lib/launch';
import { missionPassed } from '../../lib/eggs';
import { play } from '../../lib/sounds';
import { best, count, keepBest } from '../../lib/scores';

const BOX = [560, 600]; const [W, H] = BOX;
const BW = 40; const BH = 18; const TOP = 64;
const INK = { r: ['#ff8a6b', '#d5361c'], g: ['#a9e06a', '#4c9a1f'], b: ['#7cc0ff', '#1d67bd'], y: ['#ffe27a', '#e6a412'], p: ['#ffa3dc', '#c23a94'], w: ['#ffffff', '#b9c4d1'], s: ['#c9d2dc', '#6d7884'], k: ['#8a93a0', '#2c323b'] };
// s takes two hits, k never breaks
const LEVELS = [
  ['Break the Windows', ['..............', '....rrr.......', '..rrrrr.ggg...', '..rrrrr.ggggg.', '..rrrrr.ggggg.', '..rr....ggggg.', '...........gg.', '..bbb.........', '.bbbbb.yy.....', '.bbbbb.yyyyy..', '.bbbbb.yyyyy..', '....bb.yyyyy..', '........yyy...']],
  ['Four tiles, two years early', ['..............', '.rrrrrr.gggggg', '.rrrrrr.gggggg', '.ssssss.ssssss', '..............', '.bbbbbb.yyyyyy', '.bbbbbb.yyyyyy', '.ssssss.ssssss']],
  ['Neon skyline', ['......p.......', '......p....b..', '..p..ppp...b..', '..p..pwp.b.bb.', '.ppp.ppp.b.bw.', '.pwp.pwpbbbbb.', '.ppp.pppbwbwb.', '.pwppppwbbbbb.', '.ppppwppbwbwbb', 'ssssssssssssss']],
  ['Smiley from 2009', ['.....yyyy.....', '...yyyyyyyy...', '..yykkyykkyy..', '..yykkyykkyy..', '.yyyyyyyyyyyy.', '.yyyyyyyyyyyy.', '.yyryyyyyyryy.', '..yyrrrrrryy..', '...yyyyyyyy...', '.....yyyy.....']],
  ['The last updates', ['kkk.kkkkkk.kkk', '.bbbbbbbbbbbb.', '.bssssssssssb.', '.bsrrrrrrrrsb.', '.bsrwwwwwwrsb.', '.bsrrrrrrrrsb.', '.bssssssssssb.', '.bbbbbbbbbbbb.', 'kkk.kkkkkk.kkk']],
];
const GIFTS = { wide: ['W', '#3aa0ff', 'Wide paddle'], many: ['3', '#ff5fb0', 'Three balls'], slow: ['S', '#59c25a', 'Slow'], life: ['+', '#ffb21c', 'One more life'], fire: ['F', '#f0502a', 'Fireball'] };

const make = (tell) => ({ held }) => {
  let s; let bricks; let balls; let gifts; let bits = []; let t = 0;
  const level = (n) => {
    bricks = LEVELS[n][1].flatMap((row, y) => [...row].flatMap((k, x) => (k === '.' ? [] : [{ x: x * BW, y: TOP + y * BH, k, hits: k === 's' ? 2 : 1 }])));
    balls = [{ x: s.x, y: H - 47, vx: 0, vy: 0, on: true }]; gifts = []; s.wide = 0; s.fire = 0; s.n = n; s.say = [LEVELS[n][0], 150];
  };
  const again = () => { s = { x: W / 2, score: 0, lives: 3, n: 0, wide: 0, fire: 0, over: null, say: null, combo: 0 }; level(0); };
  again();
  const half = () => (s.wide > 0 ? 68 : 44);
  const speed = () => 5.6 + s.n * 0.45;
  const fly = () => { if (s.over) { again(); return; } balls.forEach((b) => { if (b.on) { b.on = false; const a = -Math.PI / 2 + (Math.random() - 0.5) * 0.7; b.vx = Math.cos(a) * speed(); b.vy = Math.sin(a) * speed(); play('flap'); } }); };
  tell.current = { again, fly, to: (x) => { s.x = x; } };
  const finish = (won) => { s.over = won ? 'won' : 'lost'; count('bricks', won); keepBest('bricks', s.score); if (won) missionPassed(`${s.score} points`); else play('powercut'); };
  const smash = (b) => {
    if (b.k === 'k') { play('click'); return; }
    b.hits--; s.combo++; s.score += 10 * Math.min(8, s.combo);
    if (b.hits > 0) { play('click'); return; }
    play('coin'); bricks.splice(bricks.indexOf(b), 1);
    bits.push(...Array.from({ length: 8 }, () => ({ x: b.x + BW / 2, y: b.y + BH / 2, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 3, n: 26, c: INK[b.k][0] })));
    if (Math.random() < 0.13) { const ids = Object.keys(GIFTS); gifts.push({ x: b.x + BW / 2, y: b.y, id: ids[(Math.random() * (s.lives > 4 ? 3 : 5)) | 0] }); }
  };
  const step = (b) => {
    b.x += b.vx / 3; b.y += b.vy / 3;
    if (b.x < 7) { b.x = 7; b.vx = Math.abs(b.vx); play('card'); } if (b.x > W - 7) { b.x = W - 7; b.vx = -Math.abs(b.vx); play('card'); } if (b.y < 41) { b.y = 41; b.vy = Math.abs(b.vy); play('card'); }
    if (b.vy > 0 && b.y > H - 47 && b.y < H - 34 && Math.abs(b.x - s.x) < half() + 7) { const a = -Math.PI / 2 + ((b.x - s.x) / (half() + 7)) * 1.08; const v = Math.hypot(b.vx, b.vy); b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.y = H - 47; s.combo = 0; play('hit'); }
    const hit = bricks.find((k) => b.x > k.x - 7 && b.x < k.x + BW + 7 && b.y > k.y - 7 && b.y < k.y + BH + 7);
    if (!hit) return;
    if (!(s.fire > 0 && hit.k !== 'k')) { const ox = Math.min(b.x - hit.x + 7, hit.x + BW + 7 - b.x); const oy = Math.min(b.y - hit.y + 7, hit.y + BH + 7 - b.y); if (ox < oy) { b.vx = Math.abs(b.vx) * (b.x < hit.x + BW / 2 ? -1 : 1); b.x += Math.sign(b.vx) * ox; } else { b.vy = Math.abs(b.vy) * (b.y < hit.y + BH / 2 ? -1 : 1); b.y += Math.sign(b.vy) * oy; } }
    if (Math.abs(b.vy) < 0.7) b.vy = b.vy < 0 ? -1.1 : 1.1; // never stuck between two walls
    smash(hit);
  };
  const take = (id) => {
    play('achievement'); s.say = [GIFTS[id][2], 70];
    if (id === 'wide') s.wide = 1100; else if (id === 'fire') s.fire = 420; else if (id === 'life') s.lives++;
    else if (id === 'slow') balls.forEach((b) => { b.vx *= 0.68; b.vy *= 0.68; });
    else { const b = balls.find((x) => !x.on); if (b) balls.push(...[-0.5, 0.5].map((a) => ({ ...b, vx: b.vx * Math.cos(a) - b.vy * Math.sin(a), vy: b.vx * Math.sin(a) + b.vy * Math.cos(a) }))); }
  };
  return {
    peek: { look: () => ({ score: s.score, lives: s.lives, level: s.n, bricks: bricks.length, over: s.over, ball: balls[0]?.x }), to: (x) => { s.x = x; }, clear: () => { bricks = bricks.slice(0, 1); balls.forEach((b) => { b.x = bricks[0].x + BW / 2; b.y = bricks[0].y + 60; b.vx = 0; b.vy = -5; b.on = false; }); } },
    key: (k) => { if (k === 'space' || k === 'arrowup') fly(); },
    update: () => {
      t++; if (s.say && --s.say[1] < 0) s.say = null;
      bits = bits.filter((b) => { b.x += b.vx; b.vy += 0.25; b.y += b.vy; return b.n-- > 0; });
      if (s.over) return;
      if (s.wide > 0) s.wide--; if (s.fire > 0) s.fire--;
      if (held.has('arrowleft') || held.has('a')) s.x -= 9; if (held.has('arrowright') || held.has('d')) s.x += 9;
      s.x = Math.max(half(), Math.min(W - half(), s.x));
      balls.forEach((b) => { if (b.on) { b.x = s.x; return; } const v = Math.hypot(b.vx, b.vy); if (v < speed() + 1.6) { b.vx *= 1.0006; b.vy *= 1.0006; } for (let i = 0; i < 3; i++) step(b); });
      balls = balls.filter((b) => b.y < H + 10);
      gifts = gifts.filter((g) => { g.y += 2.3; if (g.y > H - 48 && g.y < H - 26 && Math.abs(g.x - s.x) < half() + 12) { take(g.id); return false; } return g.y < H + 20; });
      if (!bricks.some((b) => b.k !== 'k')) { if (s.n + 1 < LEVELS.length) { play('ding'); s.lives++; level(s.n + 1); } else finish(true); return; }
      if (!balls.length) { s.lives--; play('disconnect'); if (s.lives > 0) balls = [{ x: s.x, y: H - 47, vx: 0, vy: 0, on: true }]; else finish(false); }
    },
    draw: (c) => {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b3a6e'); g.addColorStop(0.6, '#1d7fc0'); g.addColorStop(1, '#0a2f59'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.globalAlpha = 0.13; c.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-80 + i * 130 + Math.sin(t / 160 + i) * 26, 0); c.lineTo(20 + i * 130, 0); c.lineTo(-160 + i * 190, H); c.lineTo(-250 + i * 170, H); c.fill(); } c.globalAlpha = 1;
      c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, 0, W, 34); c.fillStyle = '#fff'; c.font = '600 14px "Segoe UI", sans-serif'; c.textAlign = 'left'; c.fillText(`Score ${s.score}`, 14, 23); c.fillText(`Best ${Math.max(best('bricks'), s.score)}`, 140, 23); c.textAlign = 'center'; c.fillText(`${s.n + 1} of ${LEVELS.length}`, W / 2 + 40, 23);
      for (let i = 0; i < Math.min(8, s.lives); i++) { c.fillStyle = '#d7e3f0'; c.beginPath(); c.roundRect(W - 34 - i * 27, 14, 20, 7, 3); c.fill(); }
      bricks.forEach((b) => { const [a, z] = INK[b.k]; const f = c.createLinearGradient(0, b.y, 0, b.y + BH); f.addColorStop(0, a); f.addColorStop(1, z); c.fillStyle = f; c.beginPath(); c.roundRect(b.x + 1, b.y + 1, BW - 2, BH - 2, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.38)'; c.fillRect(b.x + 3, b.y + 2, BW - 6, 5); if (b.k === 's' && b.hits === 1) { c.strokeStyle = '#333'; c.lineWidth = 1; c.beginPath(); c.moveTo(b.x + 9, b.y + 2); c.lineTo(b.x + 17, b.y + 9); c.lineTo(b.x + 14, b.y + 16); c.moveTo(b.x + 17, b.y + 9); c.lineTo(b.x + 30, b.y + 12); c.stroke(); } });
      bits.forEach((b) => { c.globalAlpha = b.n / 26; c.fillStyle = b.c; c.fillRect(b.x, b.y, 5, 4); }); c.globalAlpha = 1;
      gifts.forEach((x) => { const [l, col] = GIFTS[x.id]; c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.roundRect(x.x - 15, x.y - 9, 30, 18, 9); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = '700 13px "Segoe UI", sans-serif'; c.textAlign = 'center'; c.fillText(l, x.x, x.y + 5); });
      const h = half(); const p = c.createLinearGradient(0, H - 40, 0, H - 24); p.addColorStop(0, '#fdfefe'); p.addColorStop(0.48, '#b7d3ee'); p.addColorStop(0.52, '#6ea6da'); p.addColorStop(1, '#a8d4f7'); c.fillStyle = p; c.strokeStyle = '#0a2c50'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(s.x - h, H - 40, h * 2, 15, 7); c.fill(); c.stroke();
      balls.forEach((b) => { c.shadowColor = s.fire > 0 ? '#ff7a1c' : '#fff'; c.shadowBlur = s.fire > 0 ? 18 : 7; c.fillStyle = s.fire > 0 ? '#ffb04a' : '#fff'; c.beginPath(); c.arc(b.x, b.y, 7, 0, 7); c.fill(); }); c.shadowBlur = 0;
      c.textAlign = 'center'; c.fillStyle = '#fff';
      if (s.over) { c.fillStyle = 'rgba(0,12,30,.62)'; c.fillRect(0, 230, W, 130); c.fillStyle = '#fff'; c.font = '300 34px "Segoe UI", sans-serif'; c.fillText(s.over === 'won' ? 'Every window is broken' : 'Game over', W / 2, 288); c.font = '15px "Segoe UI", sans-serif'; c.fillText('Click or press Space to play again', W / 2, 322); }
      else if (s.say) { c.globalAlpha = Math.min(1, s.say[1] / 30); c.font = '300 26px "Segoe UI", sans-serif'; c.fillText(s.say[0], W / 2, H - 130); c.globalAlpha = 1; }
      if (!s.over && balls.some((b) => b.on)) { c.font = '14px "Segoe UI", sans-serif'; c.fillText('Click or press Space', W / 2, H - 92); }
      c.textAlign = 'left';
    },
  };
};
const Bricks = ({ windowData }) => {
  const [tell] = useState(() => ({ current: {} }));
  const ref = useStage(windowData, make(tell), BOX);
  useGameKeys(windowData, { f2: () => tell.current.again() });
  return (
    <div className="col" style={{ height: '100%' }}>
      <MenuBar menus={[['Game', [{ label: 'New game', short: 'F2', action: () => tell.current.again() }]], ['Help', [{ label: 'How to play', action: () => message({ title: 'Brick Breaker', text: 'Move with the mouse or the arrow keys. Click or press Space to let the ball go.\n\nGrey bricks need two hits. Catch what falls: W is a wide paddle, 3 is three balls, S is slow, F burns through everything, + is a life.\n\nThere are five levels.' }) }]]]} />
      <div className="stage grow"><canvas ref={ref} aria-label="Brick Breaker. Move with the arrow keys, Space lets the ball go." onPointerMove={(e) => tell.current.to(spot(e, BOX)[0])} onPointerDown={(e) => { tell.current.to(spot(e, BOX)[0]); tell.current.fly(); }} /></div>
    </div>
  );
};
export default Bricks;
