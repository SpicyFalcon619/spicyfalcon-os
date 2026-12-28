// Mahjong solitaire on the turtle. Every deal can be solved: the tiles are laid in pairs, in the order that takes them off again.
import { shuffle } from './spider.js';

const spots = [];
const row = (z, y, from, to) => { for (let x = from; x <= to; x++) spots.push({ x, y, z }); };
[[1, 12], [3, 10], [2, 11], [1, 12], [1, 12], [2, 11], [3, 10], [1, 12]].forEach(([a, b], y) => row(0, y, a, b));
spots.push({ x: 0, y: 3.5, z: 0 }, { x: 13, y: 3.5, z: 0 }, { x: 14, y: 3.5, z: 0 });
for (let y = 1; y < 7; y++) row(1, y, 4, 9);
for (let y = 2; y < 6; y++) row(2, y, 5, 8);
for (let y = 3; y < 5; y++) row(3, y, 6, 7);
spots.push({ x: 6.5, y: 3.5, z: 4 });
export const SPOTS = spots;

const near = (a, b) => Math.abs(a - b) < 1;
const ABOVE = spots.map((t) => spots.flatMap((o, i) => (o.z === t.z + 1 && near(o.x, t.x) && near(o.y, t.y) ? [i] : [])));
const side = (d) => spots.map((t) => spots.flatMap((o, i) => (o.z === t.z && o.x === t.x + d && near(o.y, t.y) ? [i] : [])));
const LEFT = side(-1);
const RIGHT = side(1);
/** `here` says which places still hold a tile */
export const isFree = (here, i) => here[i] && !ABOVE[i].some((k) => here[k]) && (!LEFT[i].some((k) => here[k]) || !RIGHT[i].some((k) => here[k]));

// Faces 0-33 come four times. 34-37 are the flowers and 38-41 the seasons, one each, and any two of a kind match.
export const kind = (face) => (face < 34 ? face : face < 38 ? 'flower' : 'season');
const pairs = () => shuffle([...Array.from({ length: 34 }, (_, f) => [[f, f], [f, f]]).flat(), ...[[34, 35], [36, 37], [38, 39], [40, 41]]]);

/** Lay pairs on the places in `on`. Returns the face of every place, or null when it painted itself into a corner. */
const lay = (on, list) => {
  const here = [...on];
  const faces = Array(144).fill(null);
  for (const [a, b] of list) {
    const free = shuffle(here.flatMap((h, i) => (h && isFree(here, i) ? [i] : [])));
    if (free.length < 2) return null;
    const [i, j] = free;
    faces[i] = a; faces[j] = b; here[i] = false; here[j] = false;
  }
  return faces;
};
export const dealMahjong = () => { for (;;) { const f = lay(Array(144).fill(true), pairs()); if (f) return f; } };
/** Mix what is left. A few corners cannot be mixed into anything solvable: then null. */
export const remix = (faces) => {
  const left = faces.filter((f) => f !== null).sort((a, b) => a - b);
  const list = []; for (let i = 0; i < left.length; i += 2) list.push([left[i], left[i + 1]]);
  for (let n = 0; n < 400; n++) { const f = lay(faces.map((x) => x !== null), shuffle(list)); if (f) return f; }
  return null;
};
export const movesLeft = (faces) => {
  const here = faces.map((f) => f !== null);
  const free = faces.flatMap((f, i) => (isFree(here, i) ? [i] : []));
  return free.flatMap((i, n) => free.slice(n + 1).filter((j) => kind(faces[i]) === kind(faces[j])).map((j) => [i, j]));
};
