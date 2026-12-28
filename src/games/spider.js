// Spider Solitaire: two decks, ten columns, one, two or four suits.
export const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const SUITS = { 1: [2], 2: [2, 0], 4: [2, 0, 3, 1] };

export const dealSpider = (suits) => {
  const deck = shuffle(Array.from({ length: 104 }, (_, i) => ({ id: i, s: SUITS[suits][((i / 13) | 0) % suits], r: i % 13, up: false })));
  const cols = Array.from({ length: 10 }, (_, i) => deck.splice(0, i < 4 ? 6 : 5).map((c, k, a) => ({ ...c, up: k === a.length - 1 })));
  return { cols, stock: deck, done: [], score: 500, moves: 0 };
};
/** A run that can be lifted: one suit, going down */
export const isRun = (cards) => cards.every((c, i) => c.up && (!i || (cards[i - 1].s === c.s && cards[i - 1].r === c.r + 1)));
export const canPut = (g, cards, i) => { const top = g.cols[i].at(-1); return isRun(cards) && (!top || top.r === cards[0].r + 1); };

// King to ace in one suit leaves the table, and the card under it turns over
const tidy = (n) => {
  n.cols.forEach((col) => {
    const last = col.slice(-13);
    if (last.length === 13 && last[0].r === 12 && isRun(last)) { col.splice(-13); n.done.push(last[0].s); n.score += 100; }
    if (col.length && !col.at(-1).up) col.at(-1).up = true;
  });
  return n;
};
export const move = (g, from, count, to) => {
  const n = structuredClone(g);
  n.cols[to].push(...n.cols[from].splice(-count));
  n.moves++; n.score = Math.max(0, n.score - 1);
  return tidy(n);
};
export const dealRow = (g) => {
  const n = structuredClone(g);
  n.cols.forEach((col) => col.push({ ...n.stock.pop(), up: true }));
  return tidy(n);
};
/** The best move there is: same suit first, then any, and never one that only undoes itself */
export const hint = (g) => {
  let best = null;
  g.cols.forEach((col, i) => {
    let k = col.length - 1;
    while (k > 0 && isRun(col.slice(k - 1))) k--;
    if (k < 0) return;
    const run = col.slice(k);
    const over = k ? col[k - 1] : null;
    g.cols.forEach((other, j) => {
      if (i === j || !canPut(g, run, j)) return;
      const top = other.at(-1);
      if (!top && !over) return; // a whole column to an empty place changes nothing
      if (top && over?.up && over.r === top.r && (over.s === top.s || top.s !== run[0].s)) return;
      const worth = (top ? (top.s === run[0].s ? 60 : 30) : 5) + run.length + (over && !over.up ? 12 : 0);
      if (!best || worth > best.worth) best = { from: i, k, to: j, worth };
    });
  });
  return best;
};
