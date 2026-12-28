import { useEffect, useRef, useState } from 'react';
import { MenuBar } from '../shared/Menu';
import { useGameKeys } from '../shared/Cards';
import { launch, message } from '../../lib/launch';
import { missionPassed } from '../../lib/eggs';
import { play } from '../../lib/sounds';
import { best, count, keepBest } from '../../lib/scores';
import { KITCHEN, PARTS, SHOP, STEPS, deliver, judge, newShift, newVisitor, pour, roll, stations } from '../../games/purble';
import Pairs from './Pairs';

const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const COLOURS = [['Red', '#e5383b'], ['Yellow', '#ffc531'], ['Green', '#43b04a'], ['Blue', '#2f86e0'], ['Pink', '#f47fc0']];
const levels = (level, start) => LEVELS.map((l) => ({ label: l, mark: l === level && 'dot', action: () => start(l) }));

/** One of the furry people of Purble Place. `wear` holds a colour number for every part, null for not chosen yet */
const Purble = ({ wear = [], size = 220, fur = '#8a5fd0' }) => {
  const c = (i) => COLOURS[wear[i]]?.[1];
  const tufts = Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * Math.PI * 2; const r = i % 2 ? 1 : 1.09; return `${100 + Math.cos(a) * 66 * r},${122 + Math.sin(a) * 74 * r}`; }).join(' ');
  return (
    <svg viewBox="0 0 200 220" width={size} height={size * 1.1} role="img" aria-label={PARTS.map((p, i) => wear[i] !== undefined && wear[i] !== null && `${COLOURS[wear[i]][0]} ${p.toLowerCase()}`).filter(Boolean).join(', ') || 'A Purble with nothing on'}>
      <defs><radialGradient id={`fur${fur.slice(1)}`} cx=".38" cy=".28" r=".85"><stop offset="0" stopColor="#fff" stopOpacity=".6" /><stop offset=".45" stopColor="#fff" stopOpacity=".08" /><stop offset="1" stopColor="#1c0a3c" stopOpacity=".5" /></radialGradient></defs>
      <ellipse cx="100" cy="207" rx="62" ry="9" fill="#000" opacity=".22" />
      <g fill={fur} stroke={fur} strokeWidth="5" strokeLinejoin="round"><ellipse cx="72" cy="198" rx="20" ry="10" /><ellipse cx="128" cy="198" rx="20" ry="10" /><path d="M38 118Q14 128 18 152M162 118Q186 128 182 152" fill="none" strokeWidth="17" strokeLinecap="round" /><polygon points={tufts} /></g>
      <polygon points={tufts} fill={`url(#fur${fur.slice(1)})`} />
      <g><ellipse cx="80" cy="96" rx="15" ry="17" fill="#fff" /><ellipse cx="120" cy="96" rx="15" ry="17" fill="#fff" /><circle cx="83" cy="99" r="7" fill="#22143c" /><circle cx="117" cy="99" r="7" fill="#22143c" /><circle cx="85.500" cy="96" r="2.400" fill="#fff" /><circle cx="119.500" cy="96" r="2.400" fill="#fff" /></g>
      {c(0) && <g fill={c(0)} stroke="#0005" strokeWidth="2"><path d="M64 60Q66 18 100 15 134 18 136 60z" /><ellipse cx="100" cy="60" rx="54" ry="9" /><path d="M65 50q35 9 70 0v7q-35 9-70 0z" fill="#fff" fillOpacity=".55" stroke="none" /></g>}
      {c(1) && <g fill="none" stroke={c(1)} strokeWidth="6"><circle cx="79" cy="97" r="20" /><circle cx="121" cy="97" r="20" /><path d="M99 95h2M59 93l-17-6M141 93l17-6" /></g>}
      {c(2) ? <g><ellipse cx="100" cy="120" rx="15" ry="12" fill={c(2)} stroke="#0004" strokeWidth="2" /><ellipse cx="95" cy="115" rx="5" ry="3" fill="#fff" opacity=".65" /></g> : <ellipse cx="100" cy="119" rx="7" ry="5" fill="#3a2168" />}
      {c(3) ? <g fill={c(3)} stroke="#0004" strokeWidth="2"><path d="M76 143Q88 132 100 140 112 132 124 143 112 162 100 161 88 162 76 143z" /><path d="M79 144q21 7 42 0" fill="none" stroke="#0007" /></g> : <path d="M82 141q18 14 36 0" fill="none" stroke="#3a2168" strokeWidth="4" strokeLinecap="round" />}
      {c(4) && <g fill={c(4)} stroke="#0004" strokeWidth="2"><path d="M96 178L66 164v28zM104 178l30-14v28z" /><rect x="92" y="170" width="16" height="16" rx="4" /></g>}
    </svg>
  );
};

/* ---------- Purble Shop ---------- */
const Shop = ({ windowData, home }) => {
  const fresh = (level) => ({ level, secret: newVisitor(SHOP[level]), guesses: [], wear: Array(SHOP[level].parts).fill(null), end: null });
  const [g, setG] = useState(() => fresh('Beginner'));
  const { parts, colours, tries } = SHOP[g.level];
  const start = (l = g.level) => { setG(fresh(l)); play('card'); };
  const ready = !g.end && g.wear.every((c) => c !== null);
  const ask = () => {
    if (!ready) return;
    const score = judge(g.secret, g.wear); const guesses = [...g.guesses, { wear: g.wear, score }];
    const end = score[0] === parts ? 'won' : guesses.length === tries ? 'lost' : null;
    setG({ ...g, guesses, end }); play(end === 'lost' ? 'error' : score[0] ? 'coin' : 'click');
    if (!end) return;
    count('purble', end === 'won');
    if (end === 'won') { keepBest(`shop-${g.level}`, guesses.length, true); missionPassed(`${guesses.length} ${guesses.length === 1 ? 'guess' : 'guesses'}`); }
  };
  useGameKeys(windowData, { f2: () => start(), enter: ask, escape: home });
  return (
    <>
      <MenuBar menus={[['Game', [{ label: 'New game', short: 'F2', action: () => start() }, '-', ...levels(g.level, start), '-', { label: 'Statistics', short: 'F4', action: () => launch('scores') }, { label: 'Back to Purble Place', short: 'Esc', action: home }]], ['Help', [{ label: 'How to play', action: () => message({ title: 'Purble Shop', text: 'Somebody is behind the curtain. Dress your Purble the same way, then click Ask.\n\nEvery guess is answered with two numbers: how many colours are on the right part, and how many are right but on another part. A colour can be used more than once.' }) }]]]} />
      <div className="p-shop grow">
        <section className="p-behind"><div className={g.end ? 'open' : ''}>{g.end && <Purble wear={g.secret} size={176} fur="#4f9fd8" />}<i /><i /></div><p role="status">{g.end === 'won' ? 'That is the one!' : g.end ? 'The curtain opens. Not quite.' : `Guess ${g.guesses.length + 1} of ${tries}`}</p>
          <ol>{g.guesses.map((x, i) => <li key={i}><span>{x.wear.map((c, k) => <b key={k} title={`${COLOURS[c][0]} ${PARTS[k].toLowerCase()}`} style={{ background: COLOURS[c][1] }} />)}</span><span><strong>{x.score[0]}</strong> right, <strong>{x.score[1]}</strong> elsewhere</span></li>)}</ol></section>
        <section className="p-dress"><Purble wear={g.wear} size={210} />
          {g.wear.map((on, i) => <div key={i} className="p-shelf" role="group" aria-label={PARTS[i]}><span>{PARTS[i]}</span>{COLOURS.slice(0, colours).map(([name, hex], c) => <button key={name} type="button" disabled={!!g.end} aria-label={`${name} ${PARTS[i].toLowerCase()}`} aria-pressed={on === c} style={{ '--c': hex }} onClick={() => { setG({ ...g, wear: g.wear.map((x, k) => (k === i ? c : x)) }); play('click'); }} />)}</div>)}
          {g.end ? <button type="button" className="btn default" onClick={() => start()}>Next visitor</button> : <button type="button" className="btn default" disabled={!ready} onClick={ask}>Ask</button>}</section>
      </div>
      <div className="mine-foot card-foot p-foot"><span>{g.level}</span><span>Fewest guesses: {best(`shop-${g.level}`) || 'none yet'}</span></div>
    </>
  );
};

/* ---------- Comfy Cakes ---------- */
const BATTER = ['#f3d38a', '#6d3b20', '#f29ab0']; const FILL = ['#fff8e4', '#a3204c', '#8fe0b4']; const ICING = ['#ffffff', '#8b5131', '#ff9fc9'];
const SHAPES = [
  (y, h) => <><path d={`M12 ${y}v${h}a48 15 0 0 0 96 0v-${h}z`} /><ellipse className="top" cx="60" cy={y} rx="48" ry="15" /></>,
  (y, h) => <><path d={`M10 ${y + 3}v${h}l50 13 50-13v-${h}z`} /><path className="top" d={`M10 ${y + 3}l50-14 50 14-50 13z`} /></>,
  (y, h) => <><path d={`M60 ${y - 7}Q38 ${y - 20} 18 ${y - 8} 4 ${y + 2} 24 ${y + 9}L60 ${y + 18} 96 ${y + 9}Q116 ${y + 2} 102 ${y - 8}V${y - 8 + h}L108 ${y + h}Q108 ${y + 5 + h} 96 ${y + 9 + h}L60 ${y + 18 + h} 24 ${y + 9 + h}Q10 ${y + 4 + h} 12 ${y + h}V${y}z`} /><path className="top" d={`M60 ${y - 7}Q38 ${y - 20} 18 ${y - 8} 4 ${y + 2} 24 ${y + 9}L60 ${y + 18} 96 ${y + 9}Q116 ${y + 2} 102 ${y - 8} 82 ${y - 20} 60 ${y - 7}z`} /></>,
];
const Cake = ({ cake, size = 96 }) => {
  const { pan, batter, filling, icing, topping } = cake; if (pan === undefined) return null;
  const layer = (y, h, fill) => <g className="layer" fill={fill}>{SHAPES[pan](y, h)}</g>;
  const spots = [[38, 27], [60, 22], [82, 27], [48, 33], [72, 33], [60, 29]];
  const top = icing === undefined ? 34 : 30;
  return (
    <svg className="cake" viewBox="0 0 120 92" width={size} height={size * 0.77} role="img" aria-label={STEPS.filter(([id]) => cake[id] !== undefined).map(([id, all]) => `${all[cake[id]]} ${id}`).join(', ')}>
      <g className="tin">{SHAPES[pan](batter === undefined ? 60 : 66, 8)}</g>
      {batter !== undefined && layer(filling === undefined ? 40 : 52, filling === undefined ? 25 : 13, BATTER[batter])}
      {filling !== undefined && <>{layer(46, 6, FILL[filling])}{layer(35, 11, BATTER[batter] || '#ddd')}</>}
      {icing !== undefined && layer(filling === undefined ? 32 : 28, 8, ICING[icing])}
      {topping === 0 && spots.map(([x, y], i) => <g key={i}><path d={`M${x} ${y + top - 33}q3-8 7-9`} stroke="#3c7a2a" strokeWidth="1.600" fill="none" /><circle cx={x} cy={y + top - 31} r="4.600" fill="#d3152c" /><circle cx={x - 1.4} cy={y + top - 32.6} r="1.300" fill="#fff" /></g>)}
      {topping === 1 && spots.map(([x, y], i) => <path key={i} transform={`translate(${x} ${y + top - 32}) scale(.62)`} d="M0-9L2.600-3 9-2.600 4 1.600 5.600 8 0 4.400-5.600 8-4 1.600-9-2.600-2.600-3z" fill="#ffcf2e" stroke="#c9920a" strokeWidth="1.500" />)}
      {topping === 2 && Array.from({ length: 22 }, (_, i) => <rect key={i} x={30 + ((i * 37) % 60)} y={top - 9 + ((i * 7) % 15)} width="5" height="2" rx="1" fill={['#e5383b', '#2f86e0', '#43b04a', '#ffc531', '#8a5fd0'][i % 5]} transform={`rotate(${i * 47} ${32 + ((i * 37) % 60)} ${top - 8 + ((i * 7) % 15)})`} />)}
    </svg>
  );
};
const SWATCH = { batter: BATTER, filling: FILL, icing: ICING };
const Cakes = ({ windowData, home }) => {
  const [g, setG] = useState(() => newShift('Beginner'));
  const [left, setLeft] = useState(1); // how much patience the customer has, from 1 to 0
  const [said, setSaid] = useState('Read the order on the screen, then start with the pan.');
  const line = stations(g.level); const { orders, secs } = KITCHEN[g.level]; const boxed = g.at === line.length;
  const live = useRef(null); useEffect(() => { live.current = { g, left }; });
  const start = (l = g.level) => { setG(newShift(l)); setLeft(1); setSaid('Read the order on the screen, then start with the pan.'); play('card'); };
  const close = (late) => {
    const { g: now, left: spare } = live.current; if (now.over) return;
    const n = deliver(now, secs ? spare : 0, late); setG(n); setLeft(1);
    setSaid(n.right ? `Thank you! That was $${n.cash - now.cash}.` : late ? 'Too slow. The customer left.' : 'That is not what was ordered.'); play(n.right ? 'coin' : 'error');
    if (!n.over) return;
    count('purble', n.over === 'won'); keepBest('cakes', n.cash);
    if (n.over === 'won') missionPassed(`${orders} cakes, $${n.cash}`);
  };
  const move = (by) => { if (g.over || (!g.at && by > 0 && g.cake.pan === undefined)) { play('ding'); return; } setG(roll(g, by)); play('click'); };
  const press = (id, value) => { const n = pour(g, id, value); if (n) { setG(n); play('card'); } else play('ding'); };
  const front = useGameKeys(windowData, { f2: () => start(), escape: home, arrowright: () => move(1), arrowleft: () => move(-1), enter: () => boxed && close(false), 1: () => line[g.at] && press(line[g.at][0], 0), 2: () => line[g.at] && press(line[g.at][0], 1), 3: () => line[g.at] && press(line[g.at][0], 2) });
  useEffect(() => { if (!front || !secs || g.over) return undefined; const t = setInterval(() => setLeft((x) => Math.max(0, x - 0.1 / secs)), 100); return () => clearInterval(t); }, [front, secs, g.over]);
  useEffect(() => { if (left === 0) close(true); }, [left]); // eslint-disable-line react-hooks/exhaustive-deps
  const wide = 100 / (line.length + 1);
  return (
    <>
      <MenuBar menus={[['Game', [{ label: 'New game', short: 'F2', action: () => start() }, '-', ...levels(g.level, start), '-', { label: 'Statistics', short: 'F4', action: () => launch('scores') }, { label: 'Back to Purble Place', short: 'Esc', action: home }]], ['Help', [{ label: 'How to play', action: () => message({ title: 'Comfy Cakes', width: 460, text: 'The screen shows the cake that was ordered. Pick the pan, move the belt with the green arrows, and press the right button on every machine. Then close the box.\n\nA machine works once per cake, and nothing can be scraped off again. Three wrong cakes and the kitchen closes.\n\nKeys: left and right move the belt, 1, 2 and 3 press the buttons, Enter closes the box.' }) }]]]} />
      <div className="p-kitchen grow">
        <header><div className="p-tv"><small>Order {Math.min(orders, g.done + g.strikes + 1)}</small><Cake cake={g.order} size={150} />{secs > 0 && <span className="p-time"><i style={{ width: `${left * 100}%` }} /></span>}</div>
          <div className="p-say"><Purble size={92} /><p role="status">{g.over === 'won' ? 'Every order is out. The kitchen is clean!' : g.over ? 'Three wrong cakes. The kitchen is closed.' : said}</p></div>
          <dl><dt>Earned</dt><dd>${g.cash}</dd><dt>Cakes</dt><dd>{g.done} of {orders}</dd><dt>Wrong</dt><dd>{g.strikes} of 3</dd></dl></header>
        <div className="p-line">
          {line.map(([id, all], i) => <div key={id} className={`p-machine${g.at === i ? ' on' : ''}`} style={{ width: `${wide}%` }}><b>{id[0].toUpperCase() + id.slice(1)}</b><div>{all.map((name, v) => <button key={name} type="button" title={name} aria-label={`${name} ${id}`} onClick={() => press(id, v)}>{id === 'pan' ? <svg viewBox="0 0 24 24" width="24" height="24" fill="#dbe2ea" stroke="#5d6875" strokeWidth="2.200" strokeLinejoin="round" aria-hidden="true">{[<circle key="0" cx="12" cy="12" r="9.500" />, <rect key="1" x="3" y="3" width="18" height="18" rx="1.500" />, <path key="2" d="M12 21.500C5 15.500 2.500 12.500 2.500 8.500a4.900 4.900 0 0 1 9.500-1.800 4.900 4.900 0 0 1 9.500 1.800c0 4-2.500 7-9.500 13z" />][v]}</svg> : id === 'topping' ? <Cake cake={{ pan: 0, batter: 0, icing: 0, topping: v }} size={34} /> : <i style={{ background: SWATCH[id][v] }} />}</button>)}</div><span /></div>)}
          <div className={`p-machine box${boxed ? ' on' : ''}`} style={{ width: `${wide}%` }}><b>Box</b><div><button type="button" className="wide" disabled={!boxed || !!g.over} onClick={() => close(false)}>Close the box</button></div></div>
          <div className="p-cake" style={{ left: `${wide * (g.at + 0.5)}%` }}><Cake cake={g.cake} size={136} /></div>
          <div className="p-belt" />
        </div>
        <div className="p-arrows">{g.over ? <button type="button" className="btn default" onClick={() => start()}>Open the kitchen again</button> : <><button type="button" aria-label="Move the belt left" disabled={!g.at} onClick={() => move(-1)}><svg viewBox="0 0 40 30" width="44" height="33" aria-hidden="true"><path d="M2 15L18 2v8h20v10H18v8z" /></svg></button><button type="button" aria-label="Move the belt right" disabled={boxed} onClick={() => move(1)}><svg viewBox="0 0 40 30" width="44" height="33" aria-hidden="true"><path d="M38 15L22 2v8H2v10h20v8z" /></svg></button></>}</div>
      </div>
      <div className="mine-foot card-foot p-foot"><span>{g.level}</span><span>Best: ${best('cakes')}</span></div>
    </>
  );
};

/* ---------- The street with the three houses ---------- */
const GAMES = [['pairs', 'Purble Pairs', 'Find the pictures that belong together'], ['cakes', 'Comfy Cakes', 'Bake exactly what was ordered'], ['shop', 'Purble Shop', 'Guess who is behind the curtain']];
const shade = <linearGradient id="lit" x2="1" y2="1"><stop stopColor="#fff" stopOpacity=".5" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#30104a" stopOpacity=".35" /></linearGradient>;
const HOUSE = {
  pairs: <><rect x="20" y="66" width="130" height="94" rx="5" fill="#ffd257" /><path d="M8 70L85 14l77 56z" fill="#e5533b" /><rect x="70" y="106" width="32" height="54" rx="15" fill="#7b4a21" /><rect x="33" y="84" width="27" height="33" rx="4" fill="#4f9be6" stroke="#fff" strokeWidth="3" /><rect x="111" y="84" width="27" height="33" rx="4" fill="#4f9be6" stroke="#fff" strokeWidth="3" /></>,
  cakes: <><rect x="14" y="92" width="142" height="68" rx="7" fill="#f7b3cd" /><rect x="34" y="52" width="102" height="44" rx="7" fill="#fff0c9" /><path d="M14 96q12 15 24 0 12 15 24 0 12 15 24 0 12 15 24 0 12 15 24 0 11 14 22 0v-8H14zM34 56q10 13 20 0 10 13 20 0 11 13 21 0 10 13 21 0 10 13 20 0v-7H34z" fill="#fff" /><circle cx="85" cy="36" r="13" fill="#d3152c" /><path d="M85 24q5-16 18-17" stroke="#3c7a2a" strokeWidth="4" fill="none" /><rect x="69" y="117" width="32" height="43" rx="15" fill="#9b3f62" /></>,
  shop: <><rect x="16" y="54" width="138" height="106" rx="5" fill="#8cc6ef" /><path d="M10 54h150l-9 27H19z" fill="#8a5fd0" /><path d="M35 54h25l-3 27H31zM85 54h25l3 27H85zM135 54h25l-9 27h-13z" fill="#fff" fillOpacity=".75" /><rect x="29" y="92" width="58" height="46" rx="4" fill="#fff6d8" stroke="#fff" strokeWidth="4" /><rect x="103" y="98" width="33" height="62" rx="4" fill="#4a3079" /><path d="M42 125q1-20 16-21 15 1 16 21z" fill="#e5383b" /><ellipse cx="58" cy="126" rx="25" ry="4" fill="#e5383b" /></>,
};
const PurblePlace = ({ windowData }) => {
  const [game, setGame] = useState(null);
  const home = () => { setGame(null); play('click'); };
  const Game = { shop: Shop, cakes: Cakes, pairs: Pairs }[game];
  return (
    <div className="col" style={{ height: '100%' }}>
      {Game ? <Game windowData={windowData} home={home} /> : (
        <div className="p-street grow"><h1>Purble Place</h1>
          <span className="p-out"><Purble size={104} wear={[1, null, null, null, 0]} /><Purble size={84} fur="#4f9fd8" wear={[null, 0, null, null, 2]} /><Purble size={96} fur="#e58a3c" wear={[3, null, 0, null, null]} /></span>
          <div>{GAMES.map(([id, name, what]) => <button key={id} type="button" onClick={() => { setGame(id); play('click'); }}><svg viewBox="0 0 170 162" width="180" height="172" aria-hidden="true">{shade}{HOUSE[id]}<path d={{ pairs: 'M8 70L85 14l77 56h-12v85a5 5 0 0 1-5 5H25a5 5 0 0 1-5-5V70z', cakes: 'M34 59a7 7 0 0 1 7-7h88a7 7 0 0 1 7 7v33h13a7 7 0 0 1 7 7v54a7 7 0 0 1-7 7H21a7 7 0 0 1-7-7V99a7 7 0 0 1 7-7h13z', shop: 'M10 54h150l-6 18v83a5 5 0 0 1-5 5H21a5 5 0 0 1-5-5V72z' }[id]} fill="url(#lit)" /></svg><b>{name}</b><small>{what}</small></button>)}</div>
        </div>
      )}
    </div>
  );
};
export default PurblePlace;
