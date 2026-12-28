import { useEffect, useState } from 'react';
import { MenuBar } from '../shared/Menu';
import { useGameKeys } from '../shared/Cards';
import { launch, message } from '../../lib/launch';
import { missionPassed } from '../../lib/eggs';
import { play } from '../../lib/sounds';
import { best, count, keepBest } from '../../lib/scores';
import { shuffle } from '../../games/spider';

// The pictures are the ones everybody already knows
const PICS = ['computer', 'recycle-bin', 'ie', 'paint', 'calculator', 'notepad', 'minesweeper', 'solitaire', 'network', 'w7/folder', 'w7/messenger', 'w7/player', 'w7/usb', 'w7/shield', 'w7/trophy', 'w7/cube', 'control-panel', 'photo-viewer'];
const LEVELS = { Beginner: [5, 4], Intermediate: [6, 5], Advanced: [6, 6] };
const deal = (l) => { const [w, h] = LEVELS[l]; const set = shuffle(PICS).slice(0, (w * h) / 2); return shuffle([...set, ...set]); };

const Pairs = ({ windowData, home }) => {
  const [level, setLevel] = useState('Beginner');
  const [cards, setCards] = useState(() => deal('Beginner'));
  const [open, setOpen] = useState([]);
  const [done, setDone] = useState([]);
  const [tries, setTries] = useState(0);
  const start = (l = level) => { setLevel(l); setCards(deal(l)); setOpen([]); setDone([]); setTries(0); play('card'); };
  useGameKeys(windowData, { f2: () => start(), escape: home });
  // Two that do not match turn back after a moment, or as soon as the next card is clicked
  useEffect(() => { if (open.length !== 2) return undefined; const t = setTimeout(() => setOpen([]), 900); return () => clearTimeout(t); }, [open]);
  const click = (i) => {
    if (done.includes(i) || (open.length === 1 && open[0] === i)) return;
    play('card');
    if (open.length !== 1) { setOpen([i]); return; }
    const [a] = open; const n = tries + 1; setTries(n);
    if (cards[a] !== cards[i]) { setOpen([a, i]); return; }
    const all = [...done, a, i]; setDone(all); setOpen([]); setTimeout(() => play('coin'), 120);
    if (all.length === cards.length) { count('purble', true); keepBest(`pairs-${level}`, n, true); missionPassed(`${n} tries`); setTimeout(() => message({ title: 'Purble Pairs', icon: 'info', main: 'You found them all', text: `Tries: ${n}\nBest: ${best(`pairs-${level}`)}`, buttons: ['Play again', 'Close'] }).then((x) => x === 'Play again' && start()), 2600); }
  };
  return (
    <>
      <MenuBar menus={[['Game', [{ label: 'New game', short: 'F2', action: () => start() }, '-', ...Object.keys(LEVELS).map((l) => ({ label: l, mark: l === level && 'dot', action: () => start(l) })), '-', { label: 'Statistics', short: 'F4', action: () => launch('scores') }, { label: 'Back to Purble Place', short: 'Esc', action: home }]], ['Help', [{ label: 'How to play', action: () => message({ title: 'Purble Pairs', text: 'Turn over two cards. If the icons match, they stay. If not, remember where they were.' }) }]]]} />
      <div className="pairs grow"><div style={{ gridTemplateColumns: `repeat(${LEVELS[level][0]}, 78px)` }}>
        {cards.map((c, i) => { const up = open.includes(i) || done.includes(i); return <button key={`${i}${c}`} type="button" aria-label={up ? c.replace(/^w7\//, '').replace(/-/g, ' ') : `Card ${i + 1}, face down`} className={`pair${up ? ' up' : ''}${done.includes(i) ? ' done' : ''}`} onClick={() => click(i)}><span><i /><b><img src={`/assets/icons/${c}.png`} alt="" width="46" height="46" draggable="false" /></b></span></button>; })}
      </div></div>
      <div className="mine-foot card-foot p-foot"><span>{level}</span><span>Tries: {tries}</span><span>Best: {best(`pairs-${level}`) || 'none yet'}</span></div>
    </>
  );
};
export default Pairs;
