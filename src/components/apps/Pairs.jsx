import { useEffect, useRef, useState } from 'react';
import { MenuBar } from '../shared/Menu';
import { useGameKeys } from '../shared/Cards';
import { message } from '../../lib/launch';
import { missionPassed } from '../../lib/eggs';
import { play } from '../../lib/sounds';
import { best, count, keepBest } from '../../lib/scores';
import { shuffle } from '../../games/spider';

// The pictures are the ones everybody already knows
const PICS = ['computer', 'recycle-bin', 'ie', 'paint', 'calculator', 'notepad', 'minesweeper', 'solitaire', 'network', 'w7/folder', 'w7/messenger', 'w7/player', 'w7/usb', 'w7/shield', 'w7/trophy', 'w7/cube', 'control-panel', 'photo-viewer'];
const LEVELS = { Beginner: [5, 4], Intermediate: [6, 5], Advanced: [6, 6] };
const deal = (l) => { const [w, h] = LEVELS[l]; const set = shuffle(PICS).slice(0, (w * h) / 2); return shuffle([...set, ...set]); };

const Pairs = ({ windowData }) => {
  const [level, setLevel] = useState('Beginner');
  const [cards, setCards] = useState(() => deal('Beginner'));
  const [open, setOpen] = useState([]);
  const [done, setDone] = useState([]);
  const [tries, setTries] = useState(0);
  const t = useRef(null);
  const start = (l = level) => { clearTimeout(t.current); setLevel(l); setCards(deal(l)); setOpen([]); setDone([]); setTries(0); play('card'); };
  useGameKeys(windowData, { f2: () => start() });
  useEffect(() => () => clearTimeout(t.current), []);
  const click = (i) => {
    if (done.includes(i) || (open.length === 1 && open[0] === i)) return;
    clearTimeout(t.current);
    play('card');
    if (open.length !== 1) { setOpen([i]); return; }
    const [a] = open; const n = tries + 1; setTries(n);
    if (cards[a] !== cards[i]) { setOpen([a, i]); t.current = setTimeout(() => setOpen([]), 900); return; }
    const all = [...done, a, i]; setDone(all); setOpen([]); setTimeout(() => play('coin'), 120);
    if (all.length === cards.length) { count('pairs', true); keepBest(`pairs-${level}`, n, true); missionPassed(`${n} tries`); setTimeout(() => message({ title: 'Pairs', icon: 'info', main: 'You found them all', text: `Tries: ${n}\nBest: ${best(`pairs-${level}`)}`, buttons: ['Play again', 'Close'] }).then((x) => x === 'Play again' && start()), 2600); }
  };
  return (
    <div className="col" style={{ height: '100%' }}>
      <MenuBar menus={[['Game', [{ label: 'New game', short: 'F2', action: () => start() }, '-', ...Object.keys(LEVELS).map((l) => ({ label: l, mark: l === level && 'dot', action: () => start(l) }))]], ['Help', [{ label: 'How to play', action: () => message({ title: 'Pairs', text: 'Turn over two cards. If the icons match, they stay. If not, remember where they were.' }) }]]]} />
      <div className="pairs grow"><div style={{ gridTemplateColumns: `repeat(${LEVELS[level][0]}, 78px)` }}>
        {cards.map((c, i) => { const up = open.includes(i) || done.includes(i); return <button key={`${i}${c}`} type="button" aria-label={up ? c.replace(/^w7\//, '').replace(/-/g, ' ') : `Card ${i + 1}, face down`} className={`pair${up ? ' up' : ''}${done.includes(i) ? ' done' : ''}`} onClick={() => click(i)}><span><i /><b><img src={`/assets/icons/${c}.png`} alt="" width="46" height="46" draggable="false" /></b></span></button>; })}
      </div></div>
      <div className="mine-foot card-foot" style={{ background: '#1c4f8f' }}><span>Tries: {tries}</span><span>Best: {best(`pairs-${level}`) || 'none yet'}</span></div>
    </div>
  );
};
export default Pairs;
