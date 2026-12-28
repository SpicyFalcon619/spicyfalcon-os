// FreeCell: the numbered deals of 1995, dealt the same way, so an old favourite number still gives the same cards.
// Suits: 0 hearts, 1 diamonds, 2 spades, 3 clubs. Ranks: 0 is the ace, 12 the king.
const SUIT = [3, 1, 0, 2]; // the original counted clubs, diamonds, hearts, spades
export const isRed = (c) => c.s < 2;

export const dealNumber = (number) => {
  let seed = number;
  const random = () => { seed = (Math.imul(seed, 214013) + 2531011) & 0x7fffffff; return seed >> 16; };
  const deck = Array.from({ length: 52 }, (_, i) => i);
  const cols = Array.from({ length: 8 }, () => []);
  for (let i = 0; i < 52; i++) {
    const j = random() % (52 - i);
    const n = deck[j];
    deck[j] = deck[51 - i];
    cols[i % 8].push({ id: n, s: SUIT[n % 4], r: (n / 4) | 0, up: true });
  }
  return { cols, cells: [null, null, null, null], home: [0, 0, 0, 0] }; // home: how many cards of each suit are in
};

const under = (top, c) => !top || (isRed(top) !== isRed(c) && top.r === c.r + 1);
export const isRun = (cards) => cards.every((c, i) => !i || under(cards[i - 1], c));
/** How many cards can travel together, one free space at a time */
export const reach = (g, toEmpty) => (g.cells.filter((c) => !c).length + 1) * 2 ** Math.max(0, g.cols.filter((c) => !c.length).length - (toEmpty ? 1 : 0));

export const canPut = (g, cards, to) => {
  if (to.pile === 'cell') return cards.length === 1 && !g.cells[to.i];
  if (to.pile === 'home') return cards.length === 1 && cards[0].s === to.i && g.home[to.i] === cards[0].r;
  const col = g.cols[to.i];
  return isRun(cards) && under(col.at(-1), cards[0]) && cards.length <= reach(g, !col.length);
};
export const move = (g, from, cards, to) => {
  const n = structuredClone(g);
  if (from.pile === 'cell') n.cells[from.i] = null; else n.cols[from.i].splice(-cards.length);
  if (to.pile === 'cell') [n.cells[to.i]] = cards; else if (to.pile === 'home') n.home[to.i]++; else n.cols[to.i].push(...cards);
  return n;
};
const loose = (g) => [...g.cells.map((c, i) => c && [{ pile: 'cell', i }, c]), ...g.cols.map((c, i) => c.length && [{ pile: 'col', i }, c.at(-1)])].filter(Boolean);
/** A card nobody will need again: everything that could sit on it is home already */
export const safeHome = (g) => loose(g).find(([, c]) => g.home[c.s] === c.r && (c.r < 2 || (isRed(c) ? [2, 3] : [0, 1]).every((s) => g.home[s] >= c.r)));
export const isWon = (g) => g.home.every((n) => n === 13);
export const isStuck = (g) => !isWon(g) && g.cells.every(Boolean) && g.cols.every((c) => c.length)
  && !loose(g).some(([from, c]) => g.home[c.s] === c.r || g.cols.some((_, i) => !(from.pile === 'col' && from.i === i) && canPut(g, [c], { pile: 'col', i })));
