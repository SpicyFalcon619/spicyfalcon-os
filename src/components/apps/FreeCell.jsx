import { useEffect, useRef, useState } from 'react';
import { MenuBar } from '../shared/Menu';
import { Face, Party, cardMenu, Pip, useDrag, useGameKeys } from '../shared/Cards';
import { launch, message } from '../../lib/launch';
import { missionPassed } from '../../lib/eggs';
import { find } from '../../store/useEggStore';
import { play } from '../../lib/sounds';
import { count } from '../../lib/scores';
import { canPut, dealNumber, isRun, isStuck, isWon, move, reach, safeHome } from '../../games/freecell';

const any = () => 1 + ((Math.random() * 32000) | 0);
const IMPOSSIBLE = 11982; // the one deal of the first 32,000 that nobody has ever solved

const FreeCell = ({ windowData }) => {
  const [number, setNumber] = useState(() => windowData.appData?.deal || any());
  const [typed, setTyped] = useState(String(number));
  const [g, setG] = useState(() => dealNumber(number));
  const [past, setPast] = useState([]);
  const table = useRef(null);
  const told = useRef(false);
  const won = isWon(g);

  const start = (n) => {
    const deal = Math.min(1000000, Math.max(1, n | 0));
    setNumber(deal); setTyped(String(deal)); setG(dealNumber(deal)); setPast([]); told.current = false;
    [0, 1, 2, 3, 4].forEach((i) => setTimeout(() => play('card'), i * 60));
    if (deal === IMPOSSIBLE) { find('deal11982'); message({ title: 'FreeCell', icon: 'warning', main: 'Game #11982', text: 'Of the first 32,000 games, this is the one that nobody has ever solved. No person, no program.\n\nBut you have a free evening.' }); }
  };
  const commit = (next) => {
    setPast((p) => [...p.slice(-200), g]); setG(next); play('card');
    if (isWon(next)) { count('freecell', true); missionPassed(`Game #${number}`); }
  };
  const put = (from, cards, to) => { if ((from.pile === to.pile && from.i === to.i) || !canPut(g, cards, to)) return false; commit(move(g, from, cards, to)); return true; };
  // Double-click: home if it can, else the best column, else a free cell
  const send = (from, c) => {
    if (put(from, [c], { pile: 'home', i: c.s })) return;
    const full = g.cols.findIndex((col, i) => col.length && !(from.pile === 'col' && from.i === i) && canPut(g, [c], { pile: 'col', i }));
    if (full >= 0 && put(from, [c], { pile: 'col', i: full })) return;
    if (from.pile === 'col') put(from, [c], { pile: 'cell', i: g.cells.indexOf(null) });
  };
  const undo = () => { if (!past.length || won) return; setG(past.at(-1)); setPast(past.slice(0, -1)); play('card'); };
  const { on, down, held, layer, busy } = useDrag(table, put);
  useGameKeys(windowData, { f2: () => start(any()), f7: () => launch('appearance'), 'ctrl+z': undo });

  // Cards nobody needs any more go home by themselves. Not right after an undo, or it could never be undone.
  const last = useRef(0);
  useEffect(() => {
    const went = past.length > last.current; last.current = past.length;
    if (busy || won || !went) return undefined;
    const next = safeHome(g);
    if (next) { const t = setTimeout(() => put(next[0], [next[1]], { pile: 'home', i: next[1].s }), 150); return () => { last.current = past.length - 1; clearTimeout(t); }; }
    if (isStuck(g) && !told.current) { told.current = true; message({ title: 'Game over', icon: 'info', main: 'There are no more legal moves', text: 'Undo a few, or try the same number again.', buttons: ['Undo', 'Same game', 'New game'] }).then((a) => { if (a === 'Undo') undo(); else if (a) start(a === 'New game' ? any() : number); }); }
    return undefined;
  }); 

  const slot = (c, from, to, empty) => <div key={to} className="slot" data-to={to}>{empty}{c && <Face c={c} style={{ opacity: held(c.id) ? 0 : 1 }} onPointerDown={(e) => !won && down(e, from, [c])} onDoubleClick={() => send(from, c)} />}</div>;
  return (
    <div className="col" style={{ height: '100%' }}>
      <MenuBar menus={[
        ['Game', [{ label: 'New game', short: 'F2', action: () => start(any()) }, { label: 'Restart this game', action: () => start(number) }, '-', { label: 'Undo', short: 'Ctrl+Z', off: !past.length, action: undo }, ...cardMenu]],
        ['Help', [{ label: 'How to play', action: () => message({ title: 'FreeCell', text: 'Every card is face up, so it is only you against you.\n\nThe four places on the left hold one card each. Build the four piles on the right from ace to king. In the columns, go down and change colour.\n\nDouble-click sends a card where it fits.' }) }]],
      ]} />
      <div className="felt grow" ref={table} {...on}>
        <div className="row" style={{ gap: 8, alignItems: 'flex-start' }}>
          {g.cells.map((c, i) => slot(c, { pile: 'cell', i }, `cell:${i}`))}
          <div style={{ width: 22 }} />
          {g.home.map((n, s) => slot(n ? { id: `h${s}`, s, r: n - 1, up: true } : null, null, `home:${s}`, <Pip s={s} size={38} fill="rgba(255,255,255,.25)" />)).map((x, i) => <div key={i} style={{ pointerEvents: 'none' }}>{x}</div>)}
        </div>
        <div className="row" style={{ gap: 11, alignItems: 'flex-start', marginTop: 18 }}>
          {g.cols.map((col, i) => {
            const gap = Math.min(25, 330 / Math.max(1, col.length));
            return <div key={i} className="slot tall" style={{ minHeight: 420 }} data-to={`col:${i}`}>{col.map((c, k) => { const run = col.slice(k); const loose = isRun(run) && run.length <= reach(g); return <Face key={c.id} c={c} style={{ top: k * gap, opacity: held(c.id) ? 0 : 1 }} onPointerDown={(e) => !won && loose && down(e, { pile: 'col', i }, run)} onDoubleClick={() => k === col.length - 1 && send({ pile: 'col', i }, c)} />; })}</div>;
          })}
        </div>
        {layer(25)}
        {won && <Party table={table} from={(s, r) => [r.width / 2 + 20 + s * 80, 16]} onClick={() => start(any())} />}
      </div>
      <form className="mine-foot card-foot" onSubmit={(e) => { e.preventDefault(); start(Number(typed) || any()); e.currentTarget.querySelector('button').focus(); }}>
        <label>Game # <input className="field" inputMode="numeric" value={typed} onChange={(e) => setTyped(e.target.value.replace(/\D/g, '').slice(0, 7))} /></label><button type="submit" className="btn">Deal</button>
        <span className="grow" /><span>Cards left: {52 - g.home.reduce((a, b) => a + b, 0)}</span>
      </form>
    </div>
  );
};
export default FreeCell;
