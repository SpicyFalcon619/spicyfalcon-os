// The rules of Purble Place, apart from the pictures: guessing the visitor in the shop, and the orders of the cake kitchen.
const pick = (n) => (Math.random() * n) | 0;

/* ---------- Purble Shop: which hat, eyes, nose, mouth and tie is the visitor behind the curtain wearing? ---------- */
export const PARTS = ['Hat', 'Glasses', 'Nose', 'Lips', 'Tie'];
export const SHOP = { Beginner: { parts: 3, colours: 3, tries: 6 }, Intermediate: { parts: 4, colours: 4, tries: 8 }, Advanced: { parts: 5, colours: 5, tries: 10 } };
export const newVisitor = ({ parts, colours }) => Array.from({ length: parts }, () => pick(colours));
/** [right colour on the right part, right colour on another part] */
export const judge = (secret, guess) => {
  const exact = secret.filter((c, i) => c === guess[i]).length;
  const shared = [...new Set(secret)].reduce((n, c) => n + Math.min(secret.filter((x) => x === c).length, guess.filter((x) => x === c).length), 0);
  return [exact, shared - exact];
};

/* ---------- Comfy Cakes: the belt runs from the pans to the box ---------- */
export const STEPS = [['pan', ['Round', 'Square', 'Heart']], ['batter', ['Vanilla', 'Chocolate', 'Strawberry']], ['filling', ['Cream', 'Berry', 'Mint']], ['icing', ['White', 'Cocoa', 'Pink']], ['topping', ['Cherries', 'Stars', 'Sprinkles']]];
export const KITCHEN = { Beginner: { steps: 3, orders: 5, secs: 0, pay: 20 }, Intermediate: { steps: 4, orders: 8, secs: 40, pay: 35 }, Advanced: { steps: 5, orders: 12, secs: 26, pay: 60 } };
// Beginners make cakes without filling or topping, the next level leaves out only the topping
const USED = { 3: ['pan', 'batter', 'icing'], 4: ['pan', 'batter', 'filling', 'icing'], 5: STEPS.map(([id]) => id) };
export const stations = (level) => STEPS.filter(([id]) => USED[KITCHEN[level].steps].includes(id));
export const newOrder = (level) => Object.fromEntries(stations(level).map(([id, all]) => [id, pick(all.length)]));
export const newShift = (level) => ({ level, at: 0, cake: {}, order: newOrder(level), done: 0, strikes: 0, cash: 0, over: null });
/** Press a machine. It only works when the cake is under it, and every machine only once per cake. */
export const pour = (g, id, value) => (g.over || stations(g.level)[g.at]?.[0] !== id || g.cake[id] !== undefined || (id !== 'pan' && g.cake.pan === undefined) ? null : { ...g, cake: { ...g.cake, [id]: value } });
export const roll = (g, by) => ({ ...g, at: Math.max(0, Math.min(stations(g.level).length, g.at + by)) });
export const isRight = (g) => stations(g.level).every(([id]) => g.cake[id] === g.order[id]);
/** The cake reaches the box, or the customer runs out of patience. `spare`: the part of the time that was left. */
export const deliver = (g, spare = 0, late = false) => {
  const right = !late && isRight(g); const { orders, pay } = KITCHEN[g.level];
  const n = { ...g, at: 0, cake: {}, order: newOrder(g.level), done: g.done + (right ? 1 : 0), strikes: g.strikes + (right ? 0 : 1), cash: g.cash + (right ? pay + Math.round(pay * spare) : 0) };
  return { ...n, right, over: n.strikes === 3 ? 'lost' : n.done === orders ? 'won' : null };
};
