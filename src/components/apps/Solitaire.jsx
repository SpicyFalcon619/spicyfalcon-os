import { useEffect, useRef, useState } from 'react';
import { MenuBar } from '../shared/Menu';
import { launch, message } from '../../lib/launch';
import { missionPassed } from '../../lib/eggs';
import { play } from '../../lib/sounds';
import { count } from '../../lib/scores';
import { Face, Party, cardMenu, isRed as red, useDrag, useGameKeys } from '../shared/Cards';

const deal = () => {
  const deck = Array.from({ length: 52 }, (_, i) => ({ id: i, s: (i / 13) | 0, r: i % 13, up: false }));
  for (let i = 51; i; i--) { const j = (Math.random() * (i + 1)) | 0; [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const tab = Array.from({ length: 7 }, (_, i) => deck.splice(0, i + 1).map((c, k) => ({ ...c, up: k === i })));
  return { tab, stock: deck, waste: [], home: [[], [], [], []], score: 0 };
};
const Solitaire = ({ windowData }) => {
  const [g, setG] = useState(deal);
  const [past, setPast] = useState([]);
  const [secs, setSecs] = useState(0);
  const [won, setWon] = useState(false);
  const table = useRef(null);
  useEffect(() => { if (won) return undefined; const t = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(t); }, [won]);
  const fresh = () => { setG(deal()); setPast([]); setSecs(0); setWon(false); [0, 1, 2, 3, 4].forEach((i) => setTimeout(() => play('card'), i * 60)); };
  const commit = (next) => { setPast((p) => [...p.slice(-60), g]); setG(next); play('card'); if (next.home.every((h) => h.length === 13)) { setWon(true); count('solitaire', true); missionPassed('52 cards, 0 regrets'); } };

  const take = (state, from) => {
    const n = structuredClone(state);
    let cards;
    if (from.pile === 'waste') cards = [n.waste.pop()];
    else if (from.pile === 'home') cards = [n.home[from.i].pop()];
    else { cards = n.tab[from.i].splice(from.k); const top = n.tab[from.i].at(-1); if (top && !top.up) { top.up = true; n.score += 5; } }
    return [n, cards];
  };
  const fits = (cards, to) => {
    const c = cards[0];
    if (to.pile === 'home') { const h = g.home[to.i]; return cards.length === 1 && (h.length ? h[0].s === c.s && c.r === h.length : c.r === 0); }
    const top = g.tab[to.i].at(-1);
    return top ? top.up && red(top) !== red(c) && top.r === c.r + 1 : c.r === 12;
  };
  const put = (from, cards, to) => {
    if (!fits(cards, to) || (from.pile === to.pile && from.i === to.i)) return false;
    const [n, moved] = take(g, from);
    if (to.pile === 'home') { n.home[to.i].push(...moved); if (from.pile !== 'home') n.score += 10; } else n.tab[to.i].push(...moved);
    commit(n);
    return true;
  };
  const send = (from, card) => { for (let i = 0; i < 4; i++) if (put(from, [card], { pile: 'home', i })) return; for (let i = 0; i < 7; i++) if (from.pile !== 'tab' && put(from, [card], { pile: 'tab', i })) return; };
  const draw = () => {
    const n = structuredClone(g);
    if (n.stock.length) n.waste.push({ ...n.stock.pop(), up: true }); else if (n.waste.length) { n.stock = n.waste.reverse().map((c) => ({ ...c, up: false })); n.waste = []; n.score = Math.max(0, n.score - 20); } else return;
    commit(n);
  };
  const undo = () => { if (!past.length || won) return; setG(past.at(-1)); setPast(past.slice(0, -1)); play('card'); };
  const { on, down, held, layer, busy } = useDrag(table, put);
  useGameKeys(windowData, { f2: fresh, f7: () => launch('appearance'), 'ctrl+z': undo });

  const canFinish = !won && !g.stock.length && !g.waste.length && g.tab.every((t) => t.every((c) => c.up));
  useEffect(() => { if (!canFinish || busy) return undefined; const t = setTimeout(() => { for (let i = 0; i < 7; i++) { const c = g.tab[i].at(-1); if (!c) continue; for (let h = 0; h < 4; h++) if (put({ pile: 'tab', i, k: g.tab[i].length - 1 }, [c], { pile: 'home', i: h })) return; } }, 90); return () => clearTimeout(t); });  

  return (
    <div className="col" style={{ height: '100%' }}>
      <MenuBar menus={[['Game', [{ label: 'New game', short: 'F2', action: fresh }, { label: 'Undo', short: 'Ctrl+Z', off: !past.length, action: undo }, ...cardMenu]], ['Help', [{ label: 'How to play', action: () => message({ title: 'Solitaire', text: 'Build the four piles at the top right from ace to king. Double-click a card to send it there. In the columns, go down and change colour.' }) }]]]} />
      <div className="felt grow" ref={table} {...on}>
        <div className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
          <button type="button" className="slot" aria-label="Draw a card" onClick={draw}>{g.stock.length ? <div className="card back" /> : <svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="rgba(255,255,255,.5)" strokeWidth="4"><circle cx="17" cy="17" r="12" /></svg>}</button>
          <div className="slot">{g.waste.slice(-2).map((c, i, a) => <Face key={c.id} c={c} style={{ opacity: held(c.id) ? 0 : 1 }} onPointerDown={(e) => i === a.length - 1 && down(e, { pile: 'waste' }, [c])} onDoubleClick={() => send({ pile: 'waste' }, c)} />)}</div>
          <div style={{ width: 72 }} />
          {g.home.map((h, i) => <div key={i} className="slot" data-to={`home:${i}`}>{h.slice(-2).map((c, k, a) => <Face key={c.id} c={c} style={{ opacity: held(c.id) ? 0 : 1 }} onPointerDown={(e) => k === a.length - 1 && down(e, { pile: 'home', i }, [c])} />)}</div>)}
        </div>
        <div className="row" style={{ gap: 10, alignItems: 'flex-start', marginTop: 20 }}>
          {g.tab.map((t, i) => { let y = 0; return <div key={i} className="slot tall" data-to={`tab:${i}`}>{t.map((c, k) => { const top = y; y += c.up ? 21 : 8; return <Face key={c.id} c={c} style={{ top, opacity: held(c.id) ? 0 : 1 }} onPointerDown={(e) => down(e, { pile: 'tab', i, k }, t.slice(k))} onDoubleClick={() => k === t.length - 1 && send({ pile: 'tab', i, k }, c)} />; })}</div>; })}
        </div>
        {layer()}
        {won && <Party table={table} from={(suit, r) => [r.width - 330 + suit * 82, 16]} onClick={fresh} />}
      </div>
      <div className="mine-foot" style={{ background: 'var(--felt-c)' }}><span>Time: {secs}</span><span>Score: {g.score}</span></div>
    </div>
  );
};
export default Solitaire;
