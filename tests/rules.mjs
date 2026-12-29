// The rules of the games, without a browser: known numbers, and thousands of games nobody has to watch
import * as chess from '../src/games/chess.js';
import * as city from '../src/games/city.js';
import * as freecell from '../src/games/freecell.js';
import * as hearts from '../src/games/hearts.js';
import * as mahjong from '../src/games/mahjong.js';
import * as pinball from '../src/games/pinball.js';
import * as purble from '../src/games/purble.js';
import * as spider from '../src/games/spider.js';
import { withWords } from '../src/lib/words.js';
import { program, texts } from './program.mjs';

let good = 0;
const bad = [];
const is = (name, got, want) => {
  if (String(got) === String(want)) good++;
  else bad.push(`${name}: got ${got}, expected ${want}`);
};

/* FreeCell: the numbered deals of 1995 */
const tops = (n) => freecell.dealNumber(n).cols.map(([c]) => 'A23456789TJQK'[c.r] + 'HDSC'[c.s]).join(' ');
is('FreeCell game 1', tops(1), 'JD 2D 9H JC 5D 7H 7C 5H');
is('FreeCell game 617', tops(617), '7D AD 5C 3S 5S 8C 2D AH');

/* Chess: how many positions there are after n moves. Everybody who writes a chess program checks these */
const count = (s, n) => (n ? chess.moves(s).reduce((sum, m) => sum + count(chess.make(s, m), n - 1), 0) : 1);
const fen = (text) => {
  const [board, side, castle, ep] = text.split(' ');
  return { b: [...board.replace(/\//g, '').replace(/\d/g, (x) => '.'.repeat(x))], white: side === 'w', castle: castle.replace('-', ''), ep: ep === '-' ? -1 : (8 - ep[1]) * 8 + 'abcdefgh'.indexOf(ep[0]), half: 0 };
};
is('chess, the start', count(chess.fresh(), 3), 8902);
is('chess, castling and pins', count(fen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -'), 3), 97862);
is('chess, en passant', count(fen('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -'), 4), 43238);
is('chess, promotion', count(fen('rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -'), 3), 62379);
const back = fen('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - -');
is('chess, mate in one', chess.ending(chess.make(back, chess.think(back, { depth: 3 }))), 'checkmate');

/* Mahjong: the right 144 tiles, and every deal can be solved after a remix as well */
let right = 0;
let mixed = 0;
is('Mahjong layouts', mahjong.LAYOUTS.map((m) => m.spots.length), Array(6).fill(144));
for (let i = 0; i < 60; i++) {
  const table = mahjong.LAYOUTS[i % 6];
  let faces = mahjong.dealMahjong(table);
  const n = {};
  faces.forEach((f) => { n[f] = (n[f] || 0) + 1; });
  if (Object.keys(n).length === 42 && Object.entries(n).every(([f, k]) => k === (f < 34 ? 4 : 1))) right++;
  for (let k = 0; k < 30; k++) {
    const pairs = mahjong.movesLeft(faces, table);
    if (!pairs.length) break;
    const pair = pairs[(Math.random() * pairs.length) | 0];
    faces = faces.map((f, j) => (pair.includes(j) ? null : f));
  }
  const again = mahjong.remix(faces, table);
  if (again && mahjong.movesLeft(again, table).length) mixed++;
}
is('Mahjong deals', right, 60);
is('Mahjong remixes', mixed, 60);

/* Purble Place: the answers in the shop, and a whole day in the kitchen */
is('shop, all right', purble.judge([0, 1, 2], [0, 1, 2]), [3, 0]);
is('shop, all elsewhere', purble.judge([0, 1, 2], [1, 2, 0]), [0, 3]);
is('shop, a colour twice', purble.judge([0, 0, 1, 2], [0, 1, 1, 1]), [2, 0]);
is('shop, nothing', purble.judge([0, 0, 0], [1, 2, 1]), [0, 0]);
for (const level of Object.keys(purble.KITCHEN)) {
  let g = purble.newShift(level);
  while (!g.over) {
    for (const [id] of purble.stations(level)) { g = purble.pour(g, id, g.order[id]); g = purble.roll(g, 1); }
    g = purble.deliver(g, 0);
  }
  is(`kitchen, ${level}`, `${g.over} ${g.done} ${g.cash}`, `won ${purble.KITCHEN[level].orders} ${purble.KITCHEN[level].orders * purble.KITCHEN[level].pay}`);
}
is('kitchen, no batter without a pan', purble.pour(purble.roll(purble.newShift('Beginner'), 1), 'batter', 0), null);

/* Hearts: four computers play. Nobody cheats, and the points always add up */
let wrong = 0;
for (let round = 0; round < 500; round++) {
  let g = hearts.dealHearts(round);
  if (g.phase === 'pass') g = hearts.passed(g, hearts.botPass(g.hands[0]));
  for (let n = 0; g.phase !== 'round' && n < 200; n++) {
    if (g.phase === 'trick') { g = hearts.takeTrick(g); continue; }
    const card = hearts.botPlay(g, g.turn);
    if (!hearts.legal(g, g.turn).some((c) => c.id === card.id)) wrong++;
    g = hearts.playCard(g, g.turn, card);
  }
  if (![26, 78].includes(g.gained?.reduce((a, b) => a + b, 0))) wrong++;
}
is('Hearts, wrong plays', wrong, 0);

/* Spider: follow the hints and count the cards after every move */
let lost = 0;
for (let i = 0; i < 40; i++) {
  let g = spider.dealSpider([1, 2, 4][i % 3]);
  for (let k = 0; k < 700; k++) {
    const h = spider.hint(g);
    if (h) g = spider.move(g, h.from, g.cols[h.from].length - h.k, h.to);
    else if (g.stock.length && g.cols.every((c) => c.length)) g = spider.dealRow(g);
    else break;
    if (g.cols.flat().length + g.stock.length + g.done.length * 13 !== 104) { lost++; break; }
  }
}
is('Spider, games with lost cards', lost, 0);

/* Pinball: a robot plays. The ball never leaves the table and never gets stuck in the lane */
let escaped = 0;
let stuck = 0;
for (let n = 0; n < 6; n++) {
  const g = pinball.newGame();
  let pull = 0;
  let waiting = 0;
  for (let i = 0; i < 60 * 180 && !g.over; i++) {
    waiting = g.inLane ? waiting + 1 : 0;
    if (waiting > 900) { stuck++; break; }
    pull = g.inLane && g.y > 630 && pull < 20 + n * 5 ? pull + 1 : 0;
    const near = g.y > 585 && g.y < 650 && g.vy > 0 && Math.random() < 0.8;
    pinball.tick(g, { left: near && g.x < 205, right: near && g.x >= 187, pull: pull > 0 }, () => {});
    if (!Number.isFinite(g.x) || g.x < 8 || g.x > 412 || g.y < 8) { escaped++; break; }
  }
}
is('pinball, lost balls', `${escaped} ${stuck}`, '0 0');

/* Palm City: no house on a road, no car in a house, and the police always find you */
const map = city.buildCity();
const onRoad = (x, y) => Math.abs(x - city.nearRoad(x)) < city.ROAD || Math.abs(y - city.nearRoad(y)) < city.ROAD;
is('city, houses on the road', map.boxes.filter((b) => [[0, 0], [b.w, 0], [0, b.h], [b.w, b.h]].some(([x, y]) => onRoad(b.x + x, b.y + y))).length, 0);
is('city, ten tapes on land', map.tapes.filter((p) => !city.isWater(p.x, p.y)).length, 10);
const DT = 1 / 60;
const cars = Array.from({ length: 30 }, (_, i) => city.newDriver([1 + (i % 6), 1 + (((i / 6) | 0) % 6)], i % 4, 300 - (i % 3) * 60));
let off = 0;
for (let t = 0; t < 60 * 60; t++) {
  cars.forEach((c) => { city.driveAlong(c, cars, DT); city.crash(c, map.boxes); if (!onRoad(c.x, c.y)) off++; });
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) city.bump(cars[i], cars[j]);
}
is('city, traffic stays on the road', off < 60 * 60 * 30 * 0.01, true);
let never = 0;
for (let n = 0; n < 40; n++) {
  const me = city.newCar(city.PITCH * (1 + (n % 5)), city.PITCH * (1 + (((n / 5) | 0) % 5)) + 200, 0);
  const cop = city.newCar(city.PITCH * ((n * 3) % 8), city.PITCH * ((n * 5) % 8), 0);
  let t = 0;
  for (; t < 60 * 60 && Math.hypot(me.x - cop.x, me.y - cop.y) > 70; t++) { city.chase(cop, me, DT); city.crash(cop, map.boxes); }
  if (t === 60 * 60) never++;
}
is('city, police who got lost', never, 0);

/* An original game gets its texts from the language file beside it */
const joined = texts(withWords(program({ 7: 'its own', 40: 'old' }), program({ 40: 'new', 182: 'Select Difficulty', 183: 'What level?' }), [182]));
is('texts, the program keeps its own', joined[7], 'its own');
is('texts, the language file wins', joined[40], 'new');
is('texts, a title is closed', JSON.stringify(joined[182]), JSON.stringify('Select Difficulty\0'));
is('texts, the next one is whole', joined[183], 'What level?');

bad.forEach((x) => console.log('FAIL', x));
console.log(`Rules: ${good} good, ${bad.length} bad`);
process.exit(bad.length ? 1 : 0);
