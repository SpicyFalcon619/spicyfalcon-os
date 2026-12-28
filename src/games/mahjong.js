// Mahjong solitaire on six tables. Every deal can be solved: the tiles are laid in pairs, in the order that takes them off again.
import { shuffle } from './spider.js';

const near = (a, b) => Math.abs(a - b) < 1;
const table = (name, spots) => {
  const side = (d) => spots.map((t) => spots.flatMap((o, i) => (o.z === t.z && o.x === t.x + d && near(o.y, t.y) ? [i] : [])));
  return { name, spots, above: spots.map((t) => spots.flatMap((o, i) => (o.z === t.z + 1 && near(o.x, t.x) && near(o.y, t.y) ? [i] : []))), left: side(-1), right: side(1) };
};
const turtle = () => {
  const spots = [];
  const row = (z, y, from, to) => { for (let x = from; x <= to; x++) spots.push({ x, y, z }); };
  [[1, 12], [3, 10], [2, 11], [1, 12], [1, 12], [2, 11], [3, 10], [1, 12]].forEach(([a, b], y) => row(0, y, a, b));
  spots.push({ x: 0, y: 3.5, z: 0 }, { x: 13, y: 3.5, z: 0 }, { x: 14, y: 3.5, z: 0 });
  for (let y = 1; y < 7; y++) row(1, y, 4, 9);
  for (let y = 2; y < 6; y++) row(2, y, 5, 8);
  for (let y = 3; y < 5; y++) row(3, y, 6, 7);
  spots.push({ x: 6.5, y: 3.5, z: 4 });
  return spots;
};
/** A number for every place: how many tiles are stacked there */
const heap = (...rows) => rows.flatMap((r, y) => [...r].flatMap((n, x) => Array.from({ length: Number(n) }, (_, z) => ({ x, y, z })))).sort((a, b) => a.z - b.z);
export const LAYOUTS = [
  table('Turtle', turtle()),
  table('Dragon', heap('000000013310000', '011000122221000', '122111233322110', '012222334433221', '001122345532211', '000011222211100', '000112100121100', '002210000012200')),
  table('Cat', heap('012000000000210', '013200000002310', '012321111123210', '001233222332100', '001223555322100', '001122343221100', '000112222211000', '000022222220000')),
  table('Fortress', heap('221111111111122', '221000000000122', '110022222220011', '110023434320011', '110023434320011', '110022222220011', '221000000000122', '221111111111122')),
  table('Crab', heap('033000000000330', '330000000000033', '221001111100122', '012112333211210', '001233444332100', '012123444321210', '110112222211011', '100100000001001')),
  table('Spider', heap('100200000002001', '120022000220021', '012012232210210', '001234454432100', '001234454432100', '012012232210210', '120022000220021', '100200000002001')),
];
/** `here` says which places still hold a tile */
export const isFree = (here, i, { above, left, right } = LAYOUTS[0]) => here[i] && !above[i].some((k) => here[k]) && (!left[i].some((k) => here[k]) || !right[i].some((k) => here[k]));

// Faces 0-33 come four times. 34-37 are the flowers and 38-41 the seasons, one each, and any two of a kind match.
export const kind = (face) => (face < 34 ? face : face < 38 ? 'flower' : 'season');
const pairs = () => shuffle([...Array.from({ length: 34 }, (_, f) => [[f, f], [f, f]]).flat(), ...[[34, 35], [36, 37], [38, 39], [40, 41]]]);

/** Lay pairs on the places in `on`. Returns the face of every place, or null when it painted itself into a corner. */
const lay = (on, list, map) => {
  const here = [...on];
  const faces = Array(144).fill(null);
  for (const [a, b] of list) {
    const free = shuffle(here.flatMap((h, i) => (h && isFree(here, i, map) ? [i] : [])));
    if (free.length < 2) return null;
    const [i, j] = free;
    faces[i] = a; faces[j] = b; here[i] = false; here[j] = false;
  }
  return faces;
};
export const dealMahjong = (map = LAYOUTS[0]) => { for (;;) { const f = lay(Array(144).fill(true), pairs(), map); if (f) return f; } };
/** Mix what is left. A few corners cannot be mixed into anything solvable: then null. */
export const remix = (faces, map = LAYOUTS[0]) => {
  const left = faces.filter((f) => f !== null).sort((a, b) => a - b);
  const list = []; for (let i = 0; i < left.length; i += 2) list.push([left[i], left[i + 1]]);
  for (let n = 0; n < 400; n++) { const f = lay(faces.map((x) => x !== null), shuffle(list), map); if (f) return f; }
  return null;
};
export const movesLeft = (faces, map = LAYOUTS[0]) => {
  const here = faces.map((f) => f !== null);
  const free = faces.flatMap((f, i) => (isFree(here, i, map) ? [i] : []));
  return free.flatMap((i, n) => free.slice(n + 1).filter((j) => kind(faces[i]) === kind(faces[j])).map((j) => [i, j]));
};
