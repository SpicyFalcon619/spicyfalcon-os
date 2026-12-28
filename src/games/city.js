// Palm City: a small island of seven by seven blocks. Roads lie on a grid, buildings are boxes with a height.
export const PITCH = 600;           // from one road to the next
export const ROAD = 88;             // half the width of a road
export const N = 7;
export const SIZE = N * PITCH;      // the last road; the beach is behind it
export const SHORE = { west: -250, north: -250, south: SIZE + 250, east: SIZE + 560 };
const seeded = (n) => () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };

const NEON = ['#ff4fa3', '#35e0ff', '#ffb13d', '#9b6bff', '#4dffb0', '#ff6b5a'];
const WALL = ['#c9a7c7', '#e8b8a0', '#9fc7cf', '#d9cfa8', '#b8a5d8', '#e59fae', '#a8c2a0'];
const SIGNS = ['HOTEL', 'ARCADE', 'DISCO', 'CAFÉ', 'VIDEO', 'MALL', 'BAR', 'RADIO', 'CINEMA', 'MOTEL', 'VINYL', 'BAKERY'];

export const buildCity = (seed = 1986) => {
  const r = seeded(seed);
  const boxes = []; const parks = []; const palms = []; const lots = [];
  const box = (x, y, w, h, up) => boxes.push({ x, y, w, h, up, wall: WALL[(r() * WALL.length) | 0], neon: NEON[(r() * NEON.length) | 0], sign: r() < 0.55 ? SIGNS[(r() * SIGNS.length) | 0] : null, roof: (r() * 3) | 0 });
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * PITCH + ROAD; const y = j * PITCH + ROAD; const s = PITCH - ROAD * 2; // the inside of the block, sidewalk included
    const kind = i === 3 && j === 3 ? 'park' : i === N - 1 ? 'hotels' : r() < 0.13 ? 'park' : r() < 0.22 ? 'lot' : r() < 0.55 ? 'towers' : 'houses';
    const e = 34; // sidewalk
    if (kind === 'park') { parks.push({ x: x + e, y: y + e, s: s - e * 2, pond: r() < 0.7 }); for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283; palms.push({ x: x + s / 2 + Math.cos(a) * 158, y: y + s / 2 + Math.sin(a) * 158, h: 0.2 + r() * 0.1 }); } }
    else if (kind === 'lot') { lots.push({ x: x + e, y: y + e, s: s - e * 2 }); box(x + e, y + e, 130, 120, 0.16); }
    else if (kind === 'hotels') { box(x + e + 10, y + e, 170, 160, 0.3 + r() * 0.2); box(x + e + 10, y + s - e - 160, 170, 160, 0.24 + r() * 0.3); box(x + 240, y + e + 30, 140, 290, 0.2 + r() * 0.12); }
    else if (kind === 'towers') { const c = 168; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => { if (r() < 0.9) box(x + e + a * (s - e * 2 - c), y + e + b * (s - e * 2 - c), c, c, 0.28 + r() * 0.5); }); }
    else { const w = 104; [0, 1, 2].forEach((a) => [0, 2].forEach((b) => { if (r() < 0.85) box(x + e + a * 126, y + e + b * 126, w, w - 8, 0.1 + r() * 0.09); })); if (r() < 0.7) palms.push({ x: x + s / 2, y: y + s / 2, h: 0.24 }, { x: x + s / 2 + 90, y: y + s / 2 + 12, h: 0.2 }); }
  }
  // Palms along the ocean road and on the sand
  for (let y = 60; y < SIZE; y += 150) { if (Math.abs(y % PITCH) > 110 && Math.abs(y % PITCH) < PITCH - 110) palms.push({ x: SIZE + ROAD + 26, y, h: 0.26 }); if (r() < 0.6) palms.push({ x: SIZE + 220 + r() * 180, y: y + r() * 90, h: 0.2 + r() * 0.1 }); }
  // Ten cassettes: up to four in parks, three on the sand, the rest along the bay
  const tapes = parks.slice(0, 4).map((k) => ({ x: k.x + 24, y: k.y + 24 }));
  for (let k = 0; k < 3; k++) tapes.push({ x: SIZE + 230 + r() * 220, y: (k + 0.2 + r() * 0.6) * (SIZE / 3) });
  for (let k = 0, n = 10 - tapes.length; k < n; k++) tapes.push({ x: -165, y: (k + 0.2 + r() * 0.6) * (SIZE / n) });
  return { boxes, parks, palms, lots, tapes, spray: { x: 2 * PITCH, y: 4.5 * PITCH } };
};
export const isWater = (x, y) => x < SHORE.west || x > SHORE.east || y < SHORE.north || y > SHORE.south;
export const nearRoad = (v) => Math.max(0, Math.min(N, Math.round(v / PITCH))) * PITCH;

export const newCar = (x, y, a, kind = 'sedan', color = '#d8d2c4') => ({ x, y, a, vx: 0, vy: 0, kind, color, brake: false, skid: false });

/** Drive one step. `input`: gas -1..1, steer -1..1, hand (the handbrake) */
export const drive = (car, input, dt, top = 640) => {
  const cos = Math.cos(car.a); const sin = Math.sin(car.a);
  let f = car.vx * cos + car.vy * sin; let s = -car.vx * sin + car.vy * cos;
  car.brake = input.gas < 0 && f > 20;
  if (input.gas > 0) f += (f < 0 ? 900 : 430 * (1 - f / top)) * input.gas * dt; else if (input.gas < 0) f += (f > 0 ? -900 : -340 * (1 + f / 210)) * -input.gas * dt;
  f *= Math.exp(-dt * (input.hand ? 1.5 : input.gas ? 0.12 : 0.65));
  car.skid = Math.abs(s) > 95 || (input.hand && Math.abs(f) > 150);
  s *= Math.exp(-dt * (input.hand ? 1.7 : Math.abs(s) > 130 ? 4.2 : 9));
  const turn = input.steer * Math.min(1, Math.abs(f) / 140) * (input.hand ? 3.7 : 2.9 - Math.min(1.1, Math.abs(f) / 640)) * Math.sign(f || 1);
  car.vx = f * cos - s * sin; car.vy = f * sin + s * cos;
  car.a += turn * dt; car.x += car.vx * dt; car.y += car.vy * dt;
  return f;
};
const ENDS = [21, -21]; const RAD = 19; // a car is two circles, one at each end

/** Push a car out of the walls. Returns how hard it hit. */
export const crash = (car, boxes) => {
  let hard = 0;
  for (const b of boxes) {
    if (car.x < b.x - 60 || car.x > b.x + b.w + 60 || car.y < b.y - 60 || car.y > b.y + b.h + 60) continue;
    for (const e of ENDS) {
      const x = car.x + Math.cos(car.a) * e; const y = car.y + Math.sin(car.a) * e;
      const px = Math.max(b.x, Math.min(b.x + b.w, x)); const py = Math.max(b.y, Math.min(b.y + b.h, y));
      let dx = x - px; let dy = y - py; let d = Math.hypot(dx, dy);
      if (d >= RAD) continue;
      if (d < 0.01) { // the middle of the circle is inside: leave by the nearest wall
        const ways = [[x - b.x, -1, 0], [b.x + b.w - x, 1, 0], [y - b.y, 0, -1], [b.y + b.h - y, 0, 1]].sort((m, n) => m[0] - n[0])[0];
        [, dx, dy] = ways; d = 1; car.x += dx * (ways[0] + RAD); car.y += dy * (ways[0] + RAD);
      } else { car.x += (dx / d) * (RAD - d); car.y += (dy / d) * (RAD - d); }
      const nx = dx / d; const ny = dy / d; const into = car.vx * nx + car.vy * ny;
      if (into < 0) { hard = Math.max(hard, -into); car.vx -= 1.35 * into * nx; car.vy -= 1.35 * into * ny; car.a += Math.sign(e) * (nx * -Math.sin(car.a) + ny * Math.cos(car.a)) * Math.min(0.05, -into / 6000); }
    }
  }
  return hard;
};
/** Two cars. Returns how hard they met. */
export const bump = (a, b) => {
  if (Math.abs(a.x - b.x) > 84 || Math.abs(a.y - b.y) > 84) return 0;
  let hard = 0;
  for (const i of ENDS) for (const j of ENDS) {
    const dx = b.x + Math.cos(b.a) * j - a.x - Math.cos(a.a) * i; const dy = b.y + Math.sin(b.a) * j - a.y - Math.sin(a.a) * i; const d = Math.hypot(dx, dy) || 0.01;
    if (d >= RAD * 2) continue;
    const nx = dx / d; const ny = dy / d; const lap = (RAD * 2 - d) / 2;
    a.x -= nx * lap; a.y -= ny * lap; b.x += nx * lap; b.y += ny * lap;
    const into = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (into > 0) { hard = Math.max(hard, into); a.vx -= nx * into * 0.62; a.vy -= ny * into * 0.62; b.vx += nx * into * 0.62; b.vy += ny * into * 0.62; }
  }
  return hard;
};

/* ---------- Everybody else ---------- */
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const inside = ([x, y]) => x >= 0 && x <= N && y >= 0 && y <= N;
const LANE = 42;
/** A car that keeps to its lane. `node` is the crossing ahead, `dir` where it is going. */
export const newDriver = (node, dir, back, kind, color) => {
  const [dx, dy] = DIRS[dir];
  return { ...newCar(node[0] * PITCH - dx * back - dy * LANE, node[1] * PITCH - dy * back + dx * LANE, Math.atan2(dy, dx), kind, color), node, dir, next: null, cross: false, wait: 0, top: 170 + Math.random() * 70 };
};
const choose = (node, dir) => { const ways = [0, 0, 1, 3].map((t) => (dir + t) % 4).filter((d) => inside([node[0] + DIRS[d][0], node[1] + DIRS[d][1]])); return ways.length ? ways[(Math.random() * ways.length) | 0] : (dir + 2) % 4; };
const angle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const toward = (car, x, y, speed, dt) => {
  const off = angle(Math.atan2(y - car.y, x - car.x) - car.a); const f = car.vx * Math.cos(car.a) + car.vy * Math.sin(car.a);
  const want = speed * Math.max(0.28, 1 - Math.abs(off) * 0.75);
  return drive(car, { gas: f < want ? 0.8 : f > want + 30 ? -0.6 : 0, steer: Math.max(-1, Math.min(1, off * 2.6)), hand: false }, dt, 700);
};
export const driveAlong = (car, others, dt) => {
  if (car.next === null) car.next = choose(car.node, car.dir);
  const [dx, dy] = DIRS[car.dir]; const [ex, ey] = DIRS[car.next]; const cx = car.node[0] * PITCH; const cy = car.node[1] * PITCH;
  // First to the edge of the crossing in this lane, then to the start of the next road
  const to = car.cross ? [cx + ex * ROAD * 1.25 - ey * LANE, cy + ey * ROAD * 1.25 + ex * LANE] : [cx - dx * ROAD * 0.95 - dy * LANE, cy - dy * ROAD * 0.95 + dx * LANE];
  const gone = (to[0] - car.x) * (car.cross ? ex : dx) + (to[1] - car.y) * (car.cross ? ey : dy);
  if (gone < 14) { if (car.cross) { car.dir = car.next; car.node = [car.node[0] + ex, car.node[1] + ey]; car.next = null; car.cross = false; } else car.cross = true; }
  const cos = Math.cos(car.a); const sin = Math.sin(car.a);
  let gap = 999;
  for (const o of others) { if (o === car) continue; const x = o.x - car.x; const y = o.y - car.y; const f = x * cos + y * sin; if (f > 0 && f < 170 && Math.abs(-x * sin + y * cos) < 30) gap = Math.min(gap, f); }
  car.wait = gap < 80 ? car.wait + dt : 0;
  const speed = gap < 80 && car.wait < 3.5 ? 0 : gap < 170 ? 80 : car.top * (car.cross && car.next !== car.dir ? 0.55 : 1);
  // Aim a little ahead in the lane, not at the far end of the road
  const along = Math.max(0, gone); const look = Math.min(along, 120); const d = car.cross ? [ex, ey] : [dx, dy];
  if (speed) toward(car, to[0] - d[0] * (along - look), to[1] - d[1] * (along - look), speed, dt); else drive(car, { gas: car.vx * cos + car.vy * sin > 8 ? -0.7 : 0, steer: 0, hand: false }, dt);
};
/** The police: along the roads while buildings are between, straight at you when not */
export const chase = (car, me, dt) => {
  const rx = nearRoad(car.x); const ry = nearRoad(car.y); const mx = nearRoad(me.x); const my = nearRoad(me.y);
  const onX = Math.abs(car.x - rx) < ROAD; const onY = Math.abs(car.y - ry) < ROAD; // on a road that goes north-south, or east-west
  let to = [me.x + me.vx * 0.25, me.y + me.vy * 0.25];
  const near = Math.hypot(me.x - car.x, me.y - car.y);
  if (near > 260 && !(onX && mx === rx && Math.abs(me.x - rx) < ROAD) && !(onY && my === ry && Math.abs(me.y - ry) < ROAD)) {
    if (onX && onY) to = Math.abs(me.x - car.x) > Math.abs(me.y - car.y) ? [rx + Math.sign(me.x - car.x) * PITCH, ry] : [rx, ry + Math.sign(me.y - car.y) * PITCH];
    else if (onX) to = [rx, Math.abs(me.y - car.y) < PITCH / 2 ? my : ry + (Math.sign(me.y - car.y) * PITCH) * (Math.sign(me.y - car.y) === Math.sign(ry - car.y) ? 0 : 1)];
    else if (onY) to = [Math.abs(me.x - car.x) < PITCH / 2 ? mx : rx + (Math.sign(me.x - car.x) * PITCH) * (Math.sign(me.x - car.x) === Math.sign(rx - car.x) ? 0 : 1), ry];
    else to = [rx, ry];
  }
  // Stuck against something: back up for a moment
  const v = Math.hypot(car.vx, car.vy); car.jam = v < 25 && near > 90 ? (car.jam || 0) + dt : Math.max(0, (car.jam || 0) - dt * 2);
  if (car.jam > 0.9) car.back = 0.8; if (car.back > 0) { car.back -= dt; car.jam = 0; drive(car, { gas: -1, steer: 0.8, hand: false }, dt); return; }
  toward(car, to[0], to[1], near < 160 ? 430 : 590, dt);
};
