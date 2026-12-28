import { memo, useEffect, useMemo, useState } from 'react';
import { MenuBar } from '../shared/Menu';
import { useGameKeys } from '../shared/Cards';
import { launch, message } from '../../lib/launch';
import { missionPassed } from '../../lib/eggs';
import { play } from '../../lib/sounds';
import { count, keepBest } from '../../lib/scores';
import { LAYOUTS, dealMahjong, isFree, kind, movesLeft, remix } from '../../games/mahjong';

const W = 44; const H = 58; const D = 6; // a tile, and how thick it is
const NUM = '一二三四五六七八九';
const WINDS = [['東', 'East'], ['南', 'South'], ['西', 'West'], ['北', 'North']];
const FLOWERS = [['梅', 'Plum', 'spring'], ['蘭', 'Orchid', 'spring'], ['菊', 'Chrysanthemum', 'autumn'], ['竹', 'Bamboo', 'summer']];
const SEASONS = [['春', 'Spring'], ['夏', 'Summer'], ['秋', 'Autumn'], ['冬', 'Winter']];
const DOTS = [[[20, 26]], [[20, 14], [20, 38]], [[10, 12], [20, 26], [30, 40]], [[12, 15], [28, 15], [12, 37], [28, 37]], [[11, 13], [29, 13], [20, 26], [11, 39], [29, 39]], [[12, 11], [28, 11], [12, 26], [28, 26], [12, 41], [28, 41]], [[9, 8], [20, 13], [31, 18], [12, 30], [28, 30], [12, 43], [28, 43]], [[12, 8], [28, 8], [12, 20], [28, 20], [12, 32], [28, 32], [12, 44], [28, 44]], [[9, 11], [20, 11], [31, 11], [9, 26], [20, 26], [31, 26], [9, 41], [20, 41], [31, 41]]];
const faceName = (f) => (f < 9 ? `${f + 1} of circles` : f < 18 ? `${f - 8} of bamboo` : f < 27 ? `${f - 17} of characters` : f < 31 ? `${WINDS[f - 27][1]} wind` : f < 34 ? ['Red', 'Green', 'White'][f - 31] + ' dragon' : f < 38 ? `Flower: ${FLOWERS[f - 34][1]}` : `Season: ${SEASONS[f - 38][1]}`);

const Art = memo(({ f }) => {
  const word = (t, y, size, fill) => <text x="20" y={y} textAnchor="middle" fontSize={size} fontWeight="700" fill={fill} fontFamily="'Yu Mincho', 'Songti SC', 'Noto Serif CJK SC', SimSun, serif">{t}</text>;
  let art;
  if (f < 9) art = DOTS[f].map(([x, y], i) => { const r = f ? (f > 5 ? 5 : 6.4) : 14; const c = f ? ['#1f5fa8', '#c0392b', '#2b7a3d'][(i + f) % 3] : '#c0392b'; return <g key={i}><circle cx={x} cy={y} r={r} fill={c} /><circle cx={x} cy={y} r={r * 0.62} fill="none" stroke="#fff8e6" strokeWidth={r / 6} /><circle cx={x} cy={y} r={r * 0.22} fill="#fff8e6" /></g>; });
  else if (f < 18) art = DOTS[f - 9].map(([x, y], i) => { const h = f === 9 ? 15 : f > 14 ? 5.2 : 7; const c = (f === 13 && i === 2) || (f === 15 && i === 1) || f === 9 || (f === 17 && i % 3 === 1) ? '#c0392b' : '#2b7a3d'; return <g key={i} stroke={c} strokeLinecap="round"><path d={`M${x} ${y - h}V${y + h}`} strokeWidth="4.600" /><path d={`M${x} ${y - h + 1.5}V${y + h - 1.5}`} strokeWidth="1" stroke="#e8f3d8" /><path d={`M${x - 3} ${y}h6`} strokeWidth="1.800" /></g>; });
  else if (f < 27) art = <>{word(NUM[f - 18], 22, 19, '#1a2c52')}{word('萬', 45, 21, '#b5281e')}</>;
  else if (f < 31) art = word(WINDS[f - 27][0], 37, 30, '#1a2c52');
  else if (f === 31) art = word('中', 38, 32, '#c0241a'); else if (f === 32) art = word('發', 37, 30, '#1f7a38');
  else if (f === 33) art = <rect x="8" y="9" width="24" height="34" rx="2" fill="none" stroke="#2f65b0" strokeWidth="3.400" />;
  else { const flower = f < 38; art = <>{word(flower ? FLOWERS[f - 34][0] : SEASONS[f - 38][0], 40, 27, flower ? '#8a2f7a' : '#c26a12')}<text x="6" y="11" fontSize="10" fontWeight="700" fill="#777">{((f - 34) % 4) + 1}</text><path d={flower ? 'M29 5c4-3 6 2 2 4 4 0 3 6-1 4 0 4-6 3-4-1-4 1-5-5-1-5-2-4 4-5 4-2z' : 'M30 4v10M25 9h10M26.500 5.500l7 7M33.500 5.500l-7 7'} fill={flower ? '#e46aa8' : 'none'} stroke={flower ? 'none' : '#e6a23c'} strokeWidth="1.500" /></>; }
  return <svg viewBox="0 0 40 52" width={W - 6} height={H - 8} aria-hidden="true">{art}</svg>;
});

/** A table seen from high up, for the first screen */
const Small = ({ map }) => <svg viewBox="-0.6 -1 16 10.6" width="190" height="126" aria-hidden="true">{map.spots.map(({ x, y, z }, i) => <rect key={i} x={x + z * 0.12} y={(y - z * 0.09) * 1.08} width=".95" height="1.02" rx=".12" fill={['#e9dcb8', '#f1e6c8', '#f7eed6', '#fcf6e6', '#fffdf6'][z]} stroke="#7d6a3e" strokeWidth=".07" />)}</svg>;

const Mahjong = ({ windowData }) => {
  const [map, setMap] = useState(null); // which table, null while choosing
  const [faces, setFaces] = useState([]);
  const [past, setPast] = useState([]);
  const [pick, setPick] = useState(null);
  const [glow, setGlow] = useState([]);
  const [secs, setSecs] = useState(0);
  const here = useMemo(() => faces.map((f) => f !== null), [faces]);
  const left = here.filter(Boolean).length;
  const options = useMemo(() => (map ? movesLeft(faces, map) : []), [faces, map]);
  const front = useGameKeys(windowData, { f2: () => start(), 'ctrl+z': () => undo(), h: () => hint(), f7: () => launch('appearance'), escape: () => setPick(null) });
  useEffect(() => { if (!front || !left || !past.length) return undefined; const t = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(t); }, [front, left, past.length]);
  useEffect(() => { if (!glow.length) return undefined; const t = setTimeout(() => setGlow([]), 1600); return () => clearTimeout(t); }, [glow]);

  const start = (m = map) => { if (!m) return; setMap(m); setFaces(dealMahjong(m)); setPast([]); setPick(null); setGlow([]); setSecs(0); play('card'); };
  const undo = () => { if (!past.length || !left) return; setFaces(past.at(-1)); setPast(past.slice(0, -1)); setPick(null); play('card'); };
  const hint = () => { if (options.length) { setGlow(options[(Math.random() * options.length) | 0]); play('click'); } };
  const mix = () => { const n = remix(faces, map); if (!n) { message({ title: 'Mahjong Titans', icon: 'info', text: 'Even mixed again, these last tiles cannot be solved. Undo a few first.' }); return; } setPast([...past, faces]); setFaces(n); setPick(null); play('recycle'); };
  const stuck = left > 0 && !options.length;
  useEffect(() => { if (!stuck || !map) return undefined; const t = setTimeout(() => message({ title: 'Mahjong Titans', icon: 'info', main: 'No more free pairs', text: `${left} tiles are left.`, buttons: ['Mix them', 'Undo', 'New game'] }).then((a) => { if (a === 'Mix them') mix(); else if (a === 'Undo') undo(); else if (a) { count('mahjong', false); start(); } }), 500); return () => clearTimeout(t); }, [stuck]); // eslint-disable-line react-hooks/exhaustive-deps

  const click = (i) => {
    if (!isFree(here, i, map)) { play('ding'); return; }
    if (pick === i) { setPick(null); return; }
    if (pick === null || kind(faces[pick]) !== kind(faces[i])) { setPick(i); play('click'); return; }
    const n = faces.map((f, k) => (k === i || k === pick ? null : f));
    setPast([...past, faces]); setFaces(n); setPick(null); setGlow([]); play('coin');
    if (n.every((f) => f === null)) { count('mahjong', true); keepBest('mahjong', secs, true); missionPassed(`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}, 144 tiles`); }
  };
  return (
    <div className="col" style={{ height: '100%' }}>
      <MenuBar menus={[
        ['Game', [{ label: 'New game', short: 'F2', off: !map, action: () => start() }, { label: 'Choose a layout...', off: !map, action: () => setMap(null) }, '-', { label: 'Undo', short: 'Ctrl+Z', off: !past.length || !left, action: undo }, { label: 'Hint', short: 'H', off: !options.length, action: hint }, { label: 'Mix the tiles', off: !left, action: mix }, '-', { label: 'Statistics', short: 'F4', action: () => launch('scores') }, { label: 'Change appearance', short: 'F7', action: () => launch('appearance') }]],
        ['Help', [{ label: 'How to play', action: () => message({ title: 'Mahjong Titans', text: 'Take tiles away two by two. Both have to look the same, except that any flower goes with any flower and any season with any season.\n\nA tile is free when nothing lies on it and its left or right side is open.\n\nEvery game that is dealt here can be solved.' }) }]],
      ]} />
      {!map ? <div className="mj mj-pick grow"><h1>Select a layout</h1><div>{LAYOUTS.map((m) => <button key={m.name} type="button" onClick={() => start(m)}><Small map={m} />{m.name}</button>)}</div></div> : <div className="mj grow"><div className="mj-table" style={{ width: 15 * W + 30, height: 8 * H + 40 }}>
        {map.spots.map(({ x, y, z }, i) => faces[i] !== null && (
          <button key={i} type="button" aria-label={faceName(faces[i])} aria-pressed={pick === i} className={`mj-tile${pick === i ? ' on' : ''}${glow.includes(i) ? ' glow' : ''}${isFree(here, i, map) ? '' : ' shut'}`} style={{ left: x * W + z * D + 4, top: y * H - z * D + 28, width: W, height: H, zIndex: z * 1000 + Math.round(y * 2) * 20 + (15 - Math.round(x)) }} onClick={() => click(i)}><Art f={faces[i]} /></button>
        ))}
        {!left && <button type="button" className="mj-won" onClick={() => start()}>The table is empty<small>Click for a new game</small></button>}
      </div></div>}
      <div className="mine-foot card-foot"><span>{map ? map.name : 'Six layouts, 144 tiles each'}</span><span>Tiles: {left}</span><span>Free pairs: {options.length}</span><span>Time: {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}</span></div>
    </div>
  );
};
export default Mahjong;
