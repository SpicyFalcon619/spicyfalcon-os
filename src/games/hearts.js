// Hearts for one person and three programs. You are player 0, then clockwise: left, across, right.
import { shuffle } from './spider.js';

export const high = (c) => (c.r === 0 ? 13 : c.r); // the ace is high
const QUEEN = (c) => c.s === 2 && c.r === 11;
export const points = (c) => (c.s === 0 ? 1 : QUEEN(c) ? 13 : 0);
const ORDER = [3, 1, 2, 0]; // clubs, diamonds, spades, hearts
export const sorted = (hand) => [...hand].sort((a, b) => ORDER.indexOf(a.s) - ORDER.indexOf(b.s) || high(a) - high(b));
export const PASS = [1, 3, 2, 0]; // left, right, across, keep

export const dealHearts = (round, totals = [0, 0, 0, 0]) => {
  const deck = shuffle(Array.from({ length: 52 }, (_, i) => ({ id: i, s: (i / 13) | 0, r: i % 13, up: true })));
  return start({ round, totals, hands: [0, 1, 2, 3].map((p) => sorted(deck.slice(p * 13, p * 13 + 13))), took: [[], [], [], []], trick: [], broken: false, played: 0, turn: -1, phase: PASS[round % 4] ? 'pass' : 'play' });
};
const start = (g) => (g.phase === 'play' ? { ...g, turn: g.hands.findIndex((h) => h.some((c) => c.s === 3 && c.r === 1)) } : g);

export const passed = (g, mine) => {
  const to = PASS[g.round % 4];
  const give = [mine, ...[1, 2, 3].map((p) => botPass(g.hands[p]))];
  const hands = g.hands.map((h, p) => sorted([...h.filter((c) => !give[p].some((x) => x.id === c.id)), ...give[(p + 4 - to) % 4]]));
  return { ...start({ ...g, hands, phase: 'play' }), got: give[(4 - to) % 4].map((c) => c.id) };
};
export const botPass = (hand) => {
  const spades = hand.filter((c) => c.s === 2).length;
  const fear = (c) => (c.s === 2 ? (high(c) >= 11 ? (spades < 5 ? 40 + (QUEEN(c) ? 5 : 0) : 2) : 0) : high(c) + (c.s === 0 ? 3 : 0) + (hand.filter((x) => x.s === c.s).length < 4 ? 3 : 0));
  return [...hand].sort((a, b) => fear(b) - fear(a)).slice(0, 3);
};

export const legal = (g, p) => {
  const hand = g.hands[p];
  const first = g.played === 0;
  if (!g.trick.length) {
    if (first) return hand.filter((c) => c.s === 3 && c.r === 1);
    const other = hand.filter((c) => c.s !== 0);
    return g.broken || !other.length ? hand : other;
  }
  const follow = hand.filter((c) => c.s === g.trick[0].card.s);
  if (follow.length) return follow;
  const clean = hand.filter((c) => !points(c));
  return first && clean.length ? clean : hand;
};
const winning = (trick) => trick.reduce((a, b) => (b.card.s === trick[0].card.s && high(b.card) > high(a.card) ? b : a));

export const botPlay = (g, p) => {
  const can = [...legal(g, p)].sort((a, b) => high(a) - high(b));
  const mine = g.hands[p];
  const queenOut = !g.took.flat().concat(g.trick.map((t) => t.card)).some(QUEEN);
  if (!g.trick.length) {
    const calm = can.filter((c) => !(c.s === 2 && queenOut && high(c) >= 11));
    // Fish for the queen with small spades when she is somebody else's problem
    const fish = queenOut && !mine.some((c) => c.s === 2 && high(c) >= 11) && calm.filter((c) => c.s === 2);
    return (fish?.length ? fish : calm.length ? calm : can)[0];
  }
  const lead = g.trick[0].card.s;
  if (can[0].s !== lead) return can.find(QUEEN) || can.filter((c) => c.s === 2 && queenOut && high(c) > 11).at(-1) || can.filter((c) => c.s === 0).at(-1) || can.at(-1);
  const top = high(winning(g.trick).card);
  const low = can.filter((c) => high(c) < top);
  if (low.some(QUEEN)) return low.find(QUEEN);
  if (low.length && (g.trick.length < 3 || g.trick.some((t) => points(t.card)))) return low.at(-1);
  const rest = can.filter((c) => !QUEEN(c));
  if (g.trick.length === 3 && !g.trick.some((t) => points(t.card))) return (rest.length ? rest : can).at(-1);
  return (rest.length ? rest : can)[0];
};

export const playCard = (g, p, card) => ({
  ...g, hands: g.hands.map((h, i) => (i === p ? h.filter((c) => c.id !== card.id) : h)), trick: [...g.trick, { p, card }],
  broken: g.broken || card.s === 0, turn: g.trick.length === 3 ? -1 : (p + 1) % 4, phase: g.trick.length === 3 ? 'trick' : 'play',
});
export const takeTrick = (g) => {
  const { p } = winning(g.trick);
  const took = g.took.map((t, i) => (i === p ? [...t, ...g.trick.map((x) => x.card)] : t));
  const n = { ...g, took, trick: [], played: g.played + 1, turn: p, phase: 'play' };
  if (n.hands[0].length) return n;
  let gained = took.map((t) => t.reduce((sum, c) => sum + points(c), 0));
  const moon = gained.indexOf(26);
  if (moon >= 0) gained = gained.map((_, i) => (i === moon ? 0 : 26));
  return { ...n, turn: -1, phase: 'round', gained, moon, totals: g.totals.map((t, i) => t + gained[i]) };
};
