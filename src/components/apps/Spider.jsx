import { useEffect, useRef, useState } from 'react';
import { MenuBar } from '../shared/Menu';
import { Face, Party, cardMenu, useDrag, useGameKeys } from '../shared/Cards';
import { launch, message } from '../../lib/launch';
import { missionPassed } from '../../lib/eggs';
import { play } from '../../lib/sounds';
import { count } from '../../lib/scores';
import { canPut, dealRow, dealSpider, hint, isRun, move } from '../../games/spider';

const LEVELS = [['Beginner: one suit', 1], ['Intermediate: two suits', 2], ['Advanced: four suits', 4]];

const Spider = ({ windowData }) => {
  const [suits, setSuits] = useState(1);
  const [g, setG] = useState(() => dealSpider(1));
  const [past, setPast] = useState([]);
  const [glow, setGlow] = useState(null);
  const table = useRef(null);
  const won = g.done.length === 8;
  const start = (n = suits) => { setSuits(n); setG(dealSpider(n)); setPast([]); setGlow(null); [0, 1, 2, 3, 4].forEach((i) => setTimeout(() => play('card'), i * 60)); };
  const commit = (next) => {
    setPast((p) => [...p.slice(-200), g]); setG(next); setGlow(null); play(next.done.length > g.done.length ? 'ding' : 'card');
    if (next.done.length === 8) { count('spider', true); missionPassed(`${next.score} points`); }
  };
  const put = (from, cards, to) => { if (from.i === to.i || !canPut(g, cards, to.i)) return false; commit(move(g, from.i, cards.length, to.i)); return true; };
  const undo = () => { if (!past.length || won) return; setG(past.at(-1)); setPast(past.slice(0, -1)); setGlow(null); play('card'); };
  const deal = () => {
    if (!g.stock.length || won) return;
    if (g.cols.some((c) => !c.length)) { message({ title: 'Spider Solitaire', icon: 'info', text: 'You cannot deal new cards while a column is empty. Put something in it first.' }); return; }
    commit(dealRow(g)); [1, 2, 3].forEach((i) => setTimeout(() => play('card'), i * 60));
  };
  const show = () => { const h = hint(g); if (h) { setGlow(h); play('click'); } else if (g.stock.length) setGlow({ stock: true }); else play('ding'); };
  useEffect(() => { if (!glow) return undefined; const t = setTimeout(() => setGlow(null), 1500); return () => clearTimeout(t); }, [glow]);
  const send = (i, k) => { const run = g.cols[i].slice(k); if (!isRun(run)) return; const spots = g.cols.map((c, j) => [c, j]).filter(([, j]) => j !== i && canPut(g, run, j)).sort(([a], [b]) => (b.at(-1)?.s === run[0].s) - (a.at(-1)?.s === run[0].s) || b.length - a.length); if (spots.length) put({ i }, run, { i: spots[0][1] }); };
  const { on, down, held, layer } = useDrag(table, put);
  useGameKeys(windowData, { f2: () => start(), f7: () => launch('appearance'), 'ctrl+z': undo, h: show, d: deal });

  return (
    <div className="col" style={{ height: '100%' }}>
      <MenuBar menus={[
        ['Game', [{ label: 'New game', short: 'F2', action: () => start() }, '-', { label: 'Undo', short: 'Ctrl+Z', off: !past.length, action: undo }, { label: 'Hint', short: 'H', action: show }, { label: 'Deal a new row', short: 'D', off: !g.stock.length, action: deal }, ...cardMenu, '-', ...LEVELS.map(([label, n]) => ({ label, mark: suits === n && 'dot', action: () => start(n) }))]],
        ['Help', [{ label: 'How to play', action: () => message({ title: 'Spider Solitaire', text: 'Build runs from king down to ace in one suit. A finished run leaves the table; eight of them and you are free.\n\nAny card may sit on the next higher one, but only runs of one suit move together. Click the pile at the bottom right for ten more cards.' }) }]],
      ]} />
      <div className="felt grow" ref={table} {...on}>
        <div className="row" style={{ gap: 9, alignItems: 'flex-start' }}>
          {g.cols.map((col, i) => {
            let y = 0;
            const need = col.reduce((sum, c) => sum + (c.up ? 25 : 9), 0);
            const tight = Math.min(1, 370 / Math.max(1, need));
            return <div key={i} className={`slot tall${glow?.to === i && !col.length ? ' glow' : ''}`} style={{ minHeight: 480 }} data-to={`col:${i}`}>{!col.length && <div className="slot" style={{ position: 'absolute', inset: '-1px auto auto -1px' }} />}{col.map((c, k) => { const top = y; y += (c.up ? 25 : 9) * tight; const run = col.slice(k); return <Face key={c.id} c={c} cls={(glow?.from === i && k >= glow.k) || (glow?.to === i && k === col.length - 1) ? 'glow' : ''} style={{ top, opacity: held(c.id) ? 0 : 1 }} onPointerDown={(e) => !won && c.up && isRun(run) && down(e, { i }, run)} onDoubleClick={() => send(i, k)} />; })}</div>;
          })}
        </div>
        <div className="spider-done">{g.done.map((s, i) => <div key={i} style={{ position: 'absolute', left: i * 22 }}><Face c={{ s, r: 12, up: true }} /></div>)}</div>
        {g.stock.length > 0 && <button type="button" className={`spider-stock${glow?.stock ? ' glow' : ''}`} aria-label={`Deal ten cards, ${g.stock.length / 10} rows left`} onClick={deal}>{Array.from({ length: g.stock.length / 10 }, (_, i) => <span key={i} style={{ right: i * 13 }}><Face c={{}} /></span>)}</button>}
        {layer(25)}
        {won && <Party table={table} from={(s, r) => [30 + s * 44, r.height - 120]} onClick={() => start()} />}
      </div>
      <div className="mine-foot card-foot"><span>Score: {g.score}</span><span>Moves: {g.moves}</span><span>Runs: {g.done.length} of 8</span></div>
    </div>
  );
};
export default Spider;
