// The table: walls are line segments, bumpers are circles, flippers are thick lines that turn. Sizes in pixels, time in seconds.
export const TABLE = [420, 680];
const R = 8;
const seg = (x1, y1, x2, y2, more = {}) => ({ x1, y1, x2, y2, e: 0.45, ...more });
const arc = Array.from({ length: 28 }, (_, i) => { const p = (k) => { const a = Math.PI + (k / 28) * Math.PI; return [210 + Math.cos(a) * 190, 210 + Math.sin(a) * 190]; }; return seg(...p(i), ...p(i + 1), { e: 0.2 }); });
export const WALLS = [
  ...arc, seg(20, 210, 20, 680), seg(400, 210, 400, 680), seg(372, 205, 372, 680),                      // outside, and the lane of the plunger
  seg(46, 505, 46, 588), seg(46, 588, 126, 630), seg(346, 505, 346, 588), seg(346, 588, 266, 630),     // the way back to the flippers
  seg(20, 246, 38, 270), seg(38, 270, 38, 292), seg(38, 392, 38, 410), seg(38, 410, 58, 455), seg(58, 455, 20, 480),           // the wall the targets stand in
  seg(158, 92, 158, 124), seg(196, 86, 196, 124), seg(234, 92, 234, 124),                              // four lanes at the top. The first wall reaches the arc and turns the ball down into them
  seg(120, 40, 120, 128, { e: 0.55 }), seg(272, 104, 272, 128),
  seg(372, 300, 345, 325), seg(345, 325, 345, 362), seg(345, 362, 372, 392),                           // a nose on the right
];
export const SLINGS = [seg(84, 505, 124, 580, { sling: true }), seg(308, 505, 268, 580, { sling: true })];
const SLING_WALLS = [seg(84, 505, 84, 562), seg(84, 562, 124, 580), seg(308, 505, 308, 562), seg(308, 562, 268, 580)];
export const BUMPERS = [{ x: 140, y: 205, r: 25 }, { x: 254, y: 205, r: 25 }, { x: 197, y: 282, r: 25 }];
export const LANES = [139, 177, 215, 253].map((x) => ({ x, y: 112 }));
export const DROPS = [300, 332, 364].map((y) => seg(38, y, 38, y + 24, { e: 0.6 }));
export const HOLE = { x: 318, y: 446, r: 15 };
const GATE = seg(372, 205, 397, 160, { e: 0.3 });
export const FLIPPERS = [{ x: 126, y: 632, rest: 0.5, up: -0.52, len: 58 }, { x: 266, y: 632, rest: Math.PI - 0.5, up: Math.PI + 0.52, len: 58 }];
export const RANKS = [[0, 'New user'], [25000, 'Good with computers'], [75000, 'Cousin'], [150000, 'Cyber café regular'], [300000, 'Administrator'], [600000, 'Falcon']];
const HOME = { x: 386, y: 640 };

export const newGame = () => ({ x: HOME.x, y: HOME.y, vx: 0, vy: 0, inLane: true, power: 0, balls: 3, score: 0, times: 1, over: false, angle: FLIPPERS.map((f) => f.rest), lanes: [false, false, false, false], drops: [true, true, true], bump: [0, 0, 0], sling: [0, 0], hole: 0, holeWait: 0, still: 0, saver: 0, extra: false });

const closest = (s, x, y) => { const dx = s.x2 - s.x1; const dy = s.y2 - s.y1; const t = Math.max(0, Math.min(1, ((x - s.x1) * dx + (y - s.y1) * dy) / (dx * dx + dy * dy))); return [s.x1 + dx * t, s.y1 + dy * t]; };

/** One sixtieth of a second. `input`: left, right, pull. Tells `on(event)` what happened. */
export const tick = (g, input, on = () => {}) => {
  if (g.over) return;
  g.bump = g.bump.map((n) => Math.max(0, n - 1)); g.sling = g.sling.map((n) => Math.max(0, n - 1));
  if (g.saver) g.saver--; if (g.holeWait) g.holeWait--;
  const add = (n) => { g.score += n * g.times; if (!g.extra && g.score >= 250000) { g.extra = true; g.balls++; on('extra'); } };
  // The plunger
  const resting = g.inLane && g.y > 630 && Math.abs(g.vy) < 40;
  if (resting && input.pull) g.power = Math.min(1, g.power + 0.022);
  else if (g.power) { if (resting) { g.vy = -(960 + 340 * g.power); on('launch'); } g.power = 0; }
  if (g.hole) {
    g.hole--; g.x = HOLE.x; g.y = HOLE.y; g.vx = 0; g.vy = 0;
    if (!g.hole) { g.vx = -260 - Math.random() * 120; g.vy = -330 - Math.random() * 160; g.holeWait = 60; on('kick'); }
  }
  const STEPS = 10; const dt = 1 / 60 / STEPS;
  for (let n = 0; n < STEPS; n++) {
    const spin = FLIPPERS.map((f, i) => {
      const want = (i ? input.right : input.left) ? f.up : f.rest;
      const by = Math.max(-19 * dt, Math.min(19 * dt, want - g.angle[i]));
      g.angle[i] += by;
      return by / dt;
    });
    if (g.hole) continue;
    g.vy += 860 * dt;
    g.x += g.vx * dt; g.y += g.vy * dt;
    const bounce = (px, py, reach, e, kick = 0, wx = 0, wy = 0) => {
      const dx = g.x - px; const dy = g.y - py; const d = Math.hypot(dx, dy) || 0.001;
      if (d >= reach) return false;
      const nx = dx / d; const ny = dy / d;
      g.x = px + nx * reach; g.y = py + ny * reach;
      const into = (g.vx - wx) * nx + (g.vy - wy) * ny;
      if (into < 0) { g.vx -= (1 + e) * into * nx; g.vy -= (1 + e) * into * ny; }
      if (kick) { g.vx += nx * kick; g.vy += ny * kick; }
      return into < -30 || !!kick;
    };
    const wall = (s, kick) => { const [px, py] = closest(s, g.x, g.y); return bounce(px, py, R + 2, s.e, kick); };
    WALLS.forEach((s) => wall(s)); SLING_WALLS.forEach((s) => wall(s));
    if (!g.inLane) wall(GATE);
    SLINGS.forEach((s, i) => { const [px, py] = closest(s, g.x, g.y); if (Math.hypot(g.x - px, g.y - py) < R + 2 && bounce(px, py, R + 2, 0.4, g.sling[i] ? 0 : 260)) { if (!g.sling[i]) { add(110); on('sling'); } g.sling[i] = 9; } });
    BUMPERS.forEach((b, i) => { if (bounce(b.x, b.y, b.r + R, 0.5, 270)) { g.bump[i] = 9; add(500); on('bump'); } });
    DROPS.forEach((s, i) => { if (!g.drops[i]) return; if (wall(s)) { g.drops[i] = false; add(1500); on('drop'); if (!g.drops.some(Boolean)) { add(10000); g.times = Math.min(5, g.times + 1); on('times'); setBack(g); } } });
    FLIPPERS.forEach((f, i) => {
      const a = g.angle[i];
      const [px, py] = closest({ x1: f.x, y1: f.y, x2: f.x + Math.cos(a) * f.len, y2: f.y + Math.sin(a) * f.len }, g.x, g.y);
      bounce(px, py, R + 7, 0.35, 0, -spin[i] * (py - f.y), spin[i] * (px - f.x));
    });
    LANES.forEach((l, i) => { if (!g.lanes[i] && Math.abs(g.x - l.x) < 15 && Math.abs(g.y - l.y) < 9) { g.lanes[i] = true; add(1000); on('lane'); if (g.lanes.every(Boolean)) { g.lanes = [false, false, false, false]; add(15000); on('lanes'); } } });
    if (!g.holeWait && Math.hypot(g.x - HOLE.x, g.y - HOLE.y) < 11 && Math.hypot(g.vx, g.vy) < 620) { g.hole = 70; add(7500); on('hole'); break; }
    const v = Math.hypot(g.vx, g.vy); if (v > 1350) { g.vx *= 1350 / v; g.vy *= 1350 / v; }
    if (g.inLane && g.x < 362) { g.inLane = false; g.saver = g.used ? 0 : 480; on('open'); }
    if (g.inLane && g.y > HOME.y) { g.y = HOME.y; g.vy = Math.abs(g.vy) > 60 ? -g.vy * 0.2 : 0; g.vx = 0; }
  }
  // A ball that lies somewhere and does nothing gets a push
  g.still = !g.inLane && !g.hole && Math.hypot(g.vx, g.vy) < 26 ? g.still + 1 : 0;
  if (g.still > 110) { g.vx = (Math.random() - 0.5) * 420; g.vy = -320; g.still = 0; }
  if (g.y > TABLE[1] + 24) {
    const saved = g.saver > 0;
    g.used = saved; // one save for every ball
    if (!saved) { g.balls--; g.times = 1; setBack(g); g.lanes = [false, false, false, false]; }
    if (!g.balls) { g.over = true; on('over'); return; }
    Object.assign(g, { ...HOME, vx: 0, vy: 0, inLane: true, saver: 0 }); on(saved ? 'saved' : 'drain');
  }
};
const setBack = (g) => { g.drops = [true, true, true]; };
export const rank = (score) => RANKS.filter(([n]) => score >= n).at(-1)[1];
