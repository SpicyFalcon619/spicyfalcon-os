// The screen savers. Each one gets a canvas and gives back the function that draws the next picture.
const bubbles = (c, w, h) => {
  const list = Array.from({ length: Math.max(5, Math.min(13, (w * h) / 110000)) }, (_, i) => { const r = Math.min(w, h) * (0.07 + (i % 4) * 0.012); return { r, x: r + Math.random() * (w - r * 2), y: r + Math.random() * (h - r * 2), vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3, hue: Math.random() * 360 }; });
  return (t) => {
    c.clearRect(0, 0, w, h);
    list.forEach((a, i) => {
      a.x += a.vx; a.y += a.vy;
      if (a.x < a.r || a.x > w - a.r) { a.vx = Math.abs(a.vx) * (a.x < a.r ? 1 : -1); } if (a.y < a.r || a.y > h - a.r) { a.vy = Math.abs(a.vy) * (a.y < a.r ? 1 : -1); }
      for (const b of list.slice(i + 1)) { const dx = b.x - a.x; const dy = b.y - a.y; const d = Math.hypot(dx, dy) || 1; if (d < a.r + b.r) { const nx = dx / d; const ny = dy / d; const k = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (k > 0) { a.vx -= k * nx; a.vy -= k * ny; b.vx += k * nx; b.vy += k * ny; } } }
      const hue = a.hue + t * 0.4; const g = c.createRadialGradient(a.x, a.y, a.r * 0.55, a.x, a.y, a.r);
      g.addColorStop(0, `hsla(${hue},90%,75%,.03)`); g.addColorStop(0.72, `hsla(${hue},95%,70%,.14)`); g.addColorStop(0.9, `hsla(${hue + 70},95%,68%,.42)`); g.addColorStop(1, `hsla(${hue + 140},95%,80%,.75)`);
      c.fillStyle = g; c.beginPath(); c.arc(a.x, a.y, a.r, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.75)'; c.save(); c.translate(a.x - a.r * 0.42, a.y - a.r * 0.48); c.rotate(-0.7); c.beginPath(); c.ellipse(0, 0, a.r * 0.24, a.r * 0.11, 0, 0, 7); c.fill(); c.restore();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(a.x + a.r * 0.5, a.y + a.r * 0.52, a.r * 0.07, 0, 7); c.fill();
    });
  };
};
const mystify = (c, w, h) => {
  const k = Math.min(1, w / 900);
  const shapes = [0, 1].map((s) => ({ hue: s * 170, p: Array.from({ length: 4 }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (3 + Math.random() * 4) * k * (Math.random() < 0.5 ? 1 : -1), vy: (3 + Math.random() * 4) * k * (Math.random() < 0.5 ? 1 : -1) })), past: [] }));
  return (t) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    shapes.forEach((s) => {
      s.p.forEach((p) => { p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > w) p.vx = Math.abs(p.vx) * (p.x < 0 ? 1 : -1); if (p.y < 0 || p.y > h) p.vy = Math.abs(p.vy) * (p.y < 0 ? 1 : -1); });
      if (t % 3 === 0) s.past = [s.p.map(({ x, y }) => [x, y]), ...s.past].slice(0, 12);
      s.past.forEach((q, i) => { c.strokeStyle = `hsla(${s.hue + t * 0.5 + i * 6},100%,62%,${1 - i / 12})`; c.lineWidth = Math.max(1, 2 * k); const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; c.beginPath(); c.moveTo(...m(q[3], q[0])); q.forEach((a, n) => c.quadraticCurveTo(...a, ...m(a, q[(n + 1) % 4]))); c.stroke(); });
    });
  };
};
const pipes = (c, w, h) => {
  const S = Math.max(9, Math.min(w, h) / 22); const COLS = ['#d83a34', '#3f8f46', '#3a6fd0', '#d9a928', '#b9bfc8', '#a14fc0', '#2fa7a7'];
  const at = ([x, y, z]) => [w / 2 + (x - y) * S * 0.87, h / 2 + (x + y) * S * 0.5 - z * S];
  const WAYS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  let used; let pipe; let n;
  const begin = () => { for (let k = 0; k < 60; k++) { const p = [0, 0, 0].map(() => Math.round((Math.random() - 0.5) * 18)); if (!used.has(p.join())) { pipe = { p, d: WAYS[(Math.random() * 6) | 0], c: COLS[n % COLS.length] }; used.add(p.join()); n++; ball(p, S * 0.52); return; } } };
  const clear = () => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); used = new Set(); n = (Math.random() * 7) | 0; pipe = null; };
  const ball = (p, r) => { const [x, y] = at(p); const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(0.35, pipe.c); g.addColorStop(1, '#0a0a0a'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  clear();
  const step = () => {
    if (!pipe) begin(); if (!pipe) return;
    const free = WAYS.filter((d) => { const q = pipe.p.map((v, i) => v + d[i]); return q.every((v) => Math.abs(v) < 12) && !used.has(q.join()); });
    if (!free.length || Math.random() < 0.012) { ball(pipe.p, S * 0.52); pipe = null; return; }
    const same = free.includes(pipe.d); const d = same && Math.random() < 0.74 ? pipe.d : free[(Math.random() * free.length) | 0];
    const from = pipe.p; const to = from.map((v, i) => v + d[i]); used.add(to.join());
    if (d !== pipe.d) ball(from, S * 0.46);
    const [a, b] = [at(from), at(to)]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const nx = -(b[1] - a[1]) / len; const ny = (b[0] - a[0]) / len; const r = S * 0.3; const up = ny > 0 || (ny === 0 && nx > 0) ? -1 : 1;
    const g = c.createLinearGradient(a[0] + nx * r * up, a[1] + ny * r * up, a[0] - nx * r * up, a[1] - ny * r * up); g.addColorStop(0, '#1a1a1a'); g.addColorStop(0.12, pipe.c); g.addColorStop(0.32, '#fff'); g.addColorStop(0.5, pipe.c); g.addColorStop(1, '#0c0c0c');
    c.strokeStyle = g; c.lineWidth = r * 2; c.lineCap = 'butt'; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
    pipe.p = to; pipe.d = d;
  };
  return (t) => { if (t % 2 === 0) { step(); if (n > 34) clear(); } };
};
export const SAVERS = { bubbles: ['Bubbles', bubbles], mystify: ['Mystify', mystify], pipes: ['3D Pipes', pipes] };

/** Runs one on a canvas until the returned function is called */
export const runSaver = (canvas, id) => {
  const dpr = Math.min(2, window.devicePixelRatio || 1); const w = canvas.clientWidth; const h = canvas.clientHeight;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const c = canvas.getContext('2d'); c.scale(dpr, dpr);
  const draw = SAVERS[id][1](c, w, h);
  let t = 0; let raf; let last = 0;
  const loop = (now) => { if (now - last > 15) { last = now; draw(++t); } raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(raf);
};
