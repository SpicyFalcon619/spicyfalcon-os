import { useEffect, useRef, useState } from 'react';
import { MenuBar } from '../shared/Menu';
import { Face, cardMenu, cardName, useGameKeys } from '../shared/Cards';
import useConfigStore from '../../store/useConfigStore';
import { launch, message } from '../../lib/launch';
import { missionPassed } from '../../lib/eggs';
import { find } from '../../store/useEggStore';
import { play } from '../../lib/sounds';
import { count } from '../../lib/scores';
import { PASS, botPlay, dealHearts, legal, passed, playCard, points, takeTrick } from '../../games/hearts';

const NAMES = ['You', 'Cousin', 'Grandma', 'Room 204']; // clockwise from you
const HERE = ['bottom', 'left', 'top', 'right'];

const Hearts = ({ windowData }) => {
  const me = useConfigStore((s) => s.username);
  const [g, setG] = useState(() => dealHearts(0));
  const [pick, setPick] = useState([]);
  const [note, setNote] = useState('');
  const busy = useRef(false);
  const name = (p) => (p ? NAMES[p] : me);
  const start = () => { setG(dealHearts(0)); setPick([]); setNote(''); play('card'); };
  useGameKeys(windowData, { f2: start, f7: () => launch('appearance') });
  const pass = PASS[g.round % 4];
  const can = g.phase === 'play' && g.turn === 0 ? legal(g, 0) : [];

  // The other three, and the hand that sweeps the trick away
  useEffect(() => {
    if (g.phase === 'play' && g.turn > 0) { const t = setTimeout(() => { setG(playCard(g, g.turn, botPlay(g, g.turn))); play('card'); }, 480); return () => clearTimeout(t); }
    if (g.phase === 'trick') { const t = setTimeout(() => { const n = takeTrick(g); if (g.trick.some((x) => points(x.card) === 13)) play('error'); setG(n); }, 1050); return () => clearTimeout(t); }
    if (g.phase === 'round' && !busy.current) {
      busy.current = true;
      const over = Math.max(...g.totals) >= 100;
      const low = Math.min(...g.totals);
      const first = over && g.totals[0] === low;
      if (g.moon === 0) find('moon');
      if (over) count('hearts', first);
      if (first) missionPassed(`${g.totals[0]} points`);
      const table = g.totals.map((t, p) => `${name(p)}:  +${g.gained[p]}   =   ${t}`).join('\n');
      const main = over ? (first ? 'You win. Fewest points, best friend of nobody.' : `${name(g.totals.indexOf(low))} wins the game`) : g.moon >= 0 ? `${name(g.moon)} shot the moon` : 'End of the round';
      setTimeout(() => message({ title: 'Hearts', icon: 'info', main, text: table, buttons: [over ? 'New game' : 'Next round'] }).then(() => { busy.current = false; setG(dealHearts(over ? 0 : g.round + 1, over ? undefined : g.totals)); setPick([]); setNote(''); }), first ? 2600 : 300);
    }
    return undefined;
  }, [g]); // eslint-disable-line react-hooks/exhaustive-deps

  const click = (c) => {
    if (g.phase === 'pass') { setPick(pick.includes(c.id) ? pick.filter((x) => x !== c.id) : pick.length < 3 ? [...pick, c.id] : pick); play('card'); return; }
    if (g.phase !== 'play' || g.turn !== 0) return;
    if (!can.some((x) => x.id === c.id)) { setNote(!g.trick.length ? (g.played ? 'Hearts have not been broken yet.' : 'The 2 of clubs starts.') : g.trick[0].card.s !== c.s && g.hands[0].some((x) => x.s === g.trick[0].card.s) ? 'You have to follow suit.' : 'No points in the first trick.'); play('ding'); return; }
    setNote(''); setG(playCard(g, 0, c)); play('card');
  };
  const go = () => { const n = passed(g, g.hands[0].filter((c) => pick.includes(c.id))); setG(n); setPick([]); setNote(`You got ${n.hands[0].filter((c) => n.got.includes(c.id)).map(cardName).join(', ')}.`); play('card'); };
  const taken = (p) => g.took[p].reduce((sum, c) => sum + points(c), 0);

  const mine = g.hands[0];
  const step = Math.min(44, 590 / Math.max(1, mine.length));
  return (
    <div className="col" style={{ height: '100%' }}>
      <MenuBar menus={[['Game', [{ label: 'New game', short: 'F2', action: start }, ...cardMenu]], ['Help', [{ label: 'How to play', action: () => message({ title: 'Hearts', text: 'Do not take points. Every heart is one, the queen of spades is thirteen.\n\nFollow the suit that was led; the highest card of it takes the trick. First to 100 ends the game, and the fewest points win.\n\nOr take all of them. Then everybody else gets 26. That is called shooting the moon.' }) }]]]} />
      <div className="felt hearts grow">
        {[1, 2, 3].map((p) => <div key={p} className={`h-seat ${HERE[p]}`}><div className="h-backs">{g.hands[p].map((c, i) => <span key={c.id} style={p === 2 ? { left: i * 15 } : { top: i * 13 }} className="h-back" />)}</div></div>)}
        {[0, 1, 2, 3].map((p) => <div key={p} className={`h-name ${HERE[p]}${g.turn === p ? ' on' : ''}`}><b>{name(p)}</b><span>{g.totals[p]}{taken(p) > 0 && ` + ${taken(p)}`}</span></div>)}
        <div className="h-trick">{g.trick.map(({ p, card }) => <div key={card.id} className={`h-played ${HERE[p]}`}><Face c={card} /></div>)}
          {g.phase === 'pass' && <div className="h-pass"><p>Choose three cards to pass to <b>{name(pass)}</b>.</p><button type="button" className="btn" disabled={pick.length !== 3} onClick={go}>Pass {{ 1: 'left', 2: 'across', 3: 'right' }[pass]}</button></div>}
        </div>
        <p className="h-note" role="status">{note || (g.turn === 0 && g.phase === 'play' ? 'Your turn' : '')}</p>
        <div className="h-hand" style={{ width: step * (mine.length - 1) + 72 }}>
          {mine.map((c, i) => <button type="button" key={c.id} aria-label={cardName(c)} aria-pressed={pick.includes(c.id)} className={`h-card${pick.includes(c.id) ? ' up' : ''}${g.phase === 'play' && g.turn === 0 && !can.some((x) => x.id === c.id) ? ' no' : ''}${g.got?.includes(c.id) && !g.played ? ' new' : ''}`} style={{ left: i * step }} onClick={() => click(c)}><Face c={c} /></button>)}
        </div>
      </div>
    </div>
  );
};
export default Hearts;
