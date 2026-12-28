// The rules of chess and a small opponent. The board is 64 squares, a8 first. Pieces are letters, capitals are White.
const START = 'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR';
export const fresh = () => ({ b: [...START], white: true, castle: 'KQkq', ep: -1, half: 0 });
export const isWhite = (p) => p !== '.' && p < 'a';
const mine = (p, white) => p !== '.' && isWhite(p) === white;
const KNIGHT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const ROOK = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const BISHOP = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ALL = [...ROOK, ...BISHOP];
const table = (dirs) => Array.from({ length: 64 }, (_, i) => dirs.flatMap(([dx, dy]) => { const x = (i % 8) + dx; const y = (i >> 3) + dy; return x >= 0 && x < 8 && y >= 0 && y < 8 ? [y * 8 + x] : []; }));
const rays = (dirs) => Array.from({ length: 64 }, (_, i) => dirs.map(([dx, dy]) => { const out = []; let x = (i % 8) + dx; let y = (i >> 3) + dy; while (x >= 0 && x < 8 && y >= 0 && y < 8) { out.push(y * 8 + x); x += dx; y += dy; } return out; }));
const HOPS = table(KNIGHT);
const STEPS = table(ALL);
const LINES = { r: rays(ROOK), b: rays(BISHOP), q: rays(ALL) };

export const attacked = (b, i, byWhite) => {
  const is = (k, p) => b[k] === (byWhite ? p.toUpperCase() : p);
  const dy = byWhite ? 1 : -1; const x = i % 8; const y = (i >> 3) + dy;
  if (y >= 0 && y < 8 && ((x > 0 && is(y * 8 + x - 1, 'p')) || (x < 7 && is(y * 8 + x + 1, 'p')))) return true;
  if (HOPS[i].some((k) => is(k, 'n')) || STEPS[i].some((k) => is(k, 'k'))) return true;
  for (const t of ['r', 'b']) for (const line of LINES[t][i]) { const k = line.find((q) => b[q] !== '.'); if (k !== undefined && (is(k, t) || is(k, 'q'))) return true; }
  return false;
};
export const inCheck = (s, white = s.white) => attacked(s.b, s.b.indexOf(white ? 'K' : 'k'), !white);

const rough = (s, loud) => {
  const { b, white } = s; const out = [];
  for (let i = 0; i < 64; i++) {
    const p = b[i];
    if (!mine(p, white)) continue;
    const t = p.toLowerCase();
    if (t === 'p') {
      const d = white ? -8 : 8; const x = i % 8; const y = i >> 3; const last = y === (white ? 1 : 6);
      const add = (to, extra) => { if (last) for (const q of loud ? 'q' : 'qrbn') out.push({ from: i, to, promo: q }); else out.push({ from: i, to, ...extra }); };
      if (b[i + d] === '.') { if (!loud || last) add(i + d); if (!loud && y === (white ? 6 : 1) && b[i + d * 2] === '.') out.push({ from: i, to: i + d * 2, two: true }); }
      for (const dx of [-1, 1]) { if (x + dx < 0 || x + dx > 7) continue; const to = i + d + dx; if (mine(b[to], !white)) add(to); else if (to === s.ep) out.push({ from: i, to, ep: true }); }
    } else {
      const go = (to) => { if (b[to] === '.' ? !loud : mine(b[to], !white)) out.push({ from: i, to }); return b[to] === '.'; };
      if (t === 'n') HOPS[i].forEach(go);
      else if (t === 'k') {
        STEPS[i].forEach(go);
        if (!loud) {
          const at = white ? 60 : 4;
          if (i === at && !attacked(b, at, !white)) {
            if (s.castle.includes(white ? 'K' : 'k') && b[at + 1] === '.' && b[at + 2] === '.' && !attacked(b, at + 1, !white)) out.push({ from: i, to: at + 2, castle: true });
            if (s.castle.includes(white ? 'Q' : 'q') && b[at - 1] === '.' && b[at - 2] === '.' && b[at - 3] === '.' && !attacked(b, at - 1, !white)) out.push({ from: i, to: at - 2, castle: true });
          }
        }
      } else for (const line of LINES[t][i]) for (const to of line) if (!go(to)) break;
    }
  }
  return out;
};
const LOSES = { 60: 'KQ', 63: 'K', 56: 'Q', 4: 'kq', 7: 'k', 0: 'q' };
export const make = (s, m) => {
  const b = [...s.b]; const p = b[m.from]; const hit = b[m.to] !== '.' || m.ep;
  b[m.to] = m.promo ? (s.white ? m.promo.toUpperCase() : m.promo) : p; b[m.from] = '.';
  if (m.ep) b[m.to + (s.white ? 8 : -8)] = '.';
  if (m.castle) { const right = m.to > m.from; b[m.to + (right ? -1 : 1)] = b[right ? m.to + 1 : m.to - 2]; b[right ? m.to + 1 : m.to - 2] = '.'; }
  let { castle } = s;
  for (const k of [m.from, m.to]) if (LOSES[k]) castle = [...castle].filter((c) => !LOSES[k].includes(c)).join('');
  return { b, white: !s.white, castle, ep: m.two ? (m.from + m.to) / 2 : -1, half: hit || p.toLowerCase() === 'p' ? 0 : s.half + 1 };
};
export const moves = (s, loud) => rough(s, loud).filter((m) => !inCheck(make(s, m), s.white));
export const key = (s) => s.b.join('') + (s.white ? 'w' : 'b') + s.castle + s.ep;

const lonely = (b) => { const rest = b.filter((p) => !'.Kk'.includes(p)); return !rest.length || (rest.length === 1 && 'BbNn'.includes(rest[0])); };
/** null while the game goes on */
export const ending = (s, past = []) => {
  if (!moves(s).length) return inCheck(s) ? 'checkmate' : 'stalemate';
  if (lonely(s.b)) return 'too few pieces';
  if (s.half >= 100) return 'fifty moves';
  if (past.filter((k) => k === key(s)).length >= 3) return 'repetition';
  return null;
};

/* ---------- The opponent: looks a few moves ahead and counts ---------- */
const WORTH = { p: 100, n: 320, b: 332, r: 500, q: 900, k: 0 };
const mid = (i) => 3.5 - Math.max(Math.abs((i % 8) - 3.5), Math.abs((i >> 3) - 3.5)); // 0 at the edge, 3 in the middle
const place = (t, i, y, late) => {
  if (t === 'p') return [0, 60, 28, 16, 10, 4, 0, 0][y] + (y > 2 && y < 5 ? mid(i) * 7 : 0) - (y === 6 && (i % 8 === 3 || i % 8 === 4) ? 14 : 0);
  if (t === 'n') return mid(i) * 14 - 20;
  if (t === 'b') return mid(i) * 7 - (y === 7 ? 12 : 0);
  if (t === 'r') return y === 1 ? 22 : 0;
  if (t === 'q') return mid(i) * 2;
  return late ? mid(i) * 14 : (y === 7 ? [18, 30, 8, 0, 0, 6, 32, 18][i % 8] : -28 * (7 - y));
};
export const score = (s) => {
  let sum = 0; let heavy = 0;
  for (const p of s.b) if ('QqRr'.includes(p)) heavy++;
  for (let i = 0; i < 64; i++) {
    const p = s.b[i]; if (p === '.') continue;
    const w = isWhite(p); const t = p.toLowerCase();
    const v = WORTH[t] + place(t, w ? i : i ^ 56, w ? i >> 3 : 7 - (i >> 3), heavy < 4);
    sum += w ? v : -v;
  }
  return s.white ? sum : -sum;
};
const promise = (s, m) => (s.b[m.to] !== '.' ? 10 * WORTH[s.b[m.to].toLowerCase()] - WORTH[s.b[m.from].toLowerCase()] + 5000 : 0) + (m.promo ? 4000 + WORTH[m.promo] : 0) + (m.castle ? 60 : 0);
const inOrder = (s, list) => list.map((m) => [promise(s, m), m]).sort((a, b) => b[0] - a[0]).map(([, m]) => m);

/** Think for `ms`, at most `depth` moves deep. `slack` lets a weaker player pick something almost as good. */
export const think = (s, { depth = 3, ms = 1500, slack = 0, past = [] } = {}) => {
  const end = Date.now() + ms; let nodes = 0;
  const late = () => (++nodes & 255) === 0 && Date.now() > end;
  const quiet = (n, a, b) => {
    if (late()) throw new Error('time');
    const now = score(n); if (now >= b) return b; let best = Math.max(a, now);
    for (const m of inOrder(n, rough(n, true))) { const k = make(n, m); if (inCheck(k, n.white)) continue; const v = -quiet(k, -b, -best); if (v >= b) return b; if (v > best) best = v; }
    return best;
  };
  const search = (n, d, a, b, ply) => {
    if (late()) throw new Error('time');
    const check = inCheck(n);
    if (d <= 0 && !check) return quiet(n, a, b);
    let best = a; let any = false;
    for (const m of inOrder(n, rough(n))) {
      const k = make(n, m); if (inCheck(k, n.white)) continue;
      any = true;
      const v = k.half >= 100 ? 0 : -search(k, d - 1, -b, -best, ply + 1);
      if (v >= b) return b; if (v > best) best = v;
    }
    return any ? best : check ? ply - 99000 : 0;
  };
  let list = inOrder(s, moves(s)).map((m) => ({ m, v: 0 }));
  let done = list;
  for (let d = 1; d <= depth && list.length > 1; d++) {
    try {
      const next = []; let top = -1e6;
      for (const { m } of list) {
        const k = make(s, m);
        const again = past.filter((x) => x === key(k)).length;
        const v = again > 1 ? 0 : -search(k, d - 1, -1e6, slack ? 1e6 : -top + 1, 1); // the whole value when a weaker player has to compare
        next.push({ m, v }); top = Math.max(top, v);
      }
      list = next.sort((x, y) => y.v - x.v); done = list;
    } catch { break; }
  }
  const good = done.filter((x) => x.v >= done[0].v - slack);
  return good[(Math.random() * (slack ? good.length : 1)) | 0]?.m || null;
};
