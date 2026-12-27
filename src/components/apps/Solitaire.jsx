import { useCallback, useEffect, useRef, useState } from 'react';
import { MenuBar } from '../shared/Menu';
import { message } from '../../lib/launch';
import { missionPassed } from '../../lib/eggs';
import { play } from '../../lib/sounds';

const RANK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const PIP = [
  'M12 21C5 15 2 12 2 7.700A5.200 5.200 0 0 1 12 5.500 5.200 5.200 0 0 1 22 7.700C22 12 19 15 12 21z', 'M12 1.500L20.500 12 12 22.500 3.500 12z',
  'M12 2C15 8 22 10.500 22 15a4.700 4.700 0 0 1-8.600 2.600L15.500 22h-7l2.100-4.400A4.700 4.700 0 0 1 2 15C2 10.500 9 8 12 2z', 'M12 2a4.800 4.800 0 0 1 4.300 7A4.800 4.800 0 1 1 13.500 16.500L15.500 22h-7l2-5.500A4.800 4.800 0 1 1 7.700 9 4.800 4.800 0 0 1 12 2z',
]; // hearts, diamonds, spades, clubs
const red = (c) => c.s < 2;
const Pip = ({ s, size }) => <svg width={size} height={size} viewBox="0 0 24 24"><path d={PIP[s]} fill={s < 2 ? '#c8161d' : '#16181d'} /></svg>;

const deal = () => {
  const deck = Array.from({ length: 52 }, (_, i) => ({ id: i, s: (i / 13) | 0, r: i % 13, up: false }));
  for (let i = 51; i; i--) { const j = (Math.random() * (i + 1)) | 0; [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const tab = Array.from({ length: 7 }, (_, i) => deck.splice(0, i + 1).map((c, k) => ({ ...c, up: k === i })));
  return { tab, stock: deck, waste: [], home: [[], [], [], []], score: 0 };
};
const Face = ({ c, style, cls = '', ...on }) => (
  <div className={`card${c.up ? '' : ' back'} ${cls}`} style={style} {...on}>
    {c.up && <><span className="ci" style={{ color: red(c) ? '#c8161d' : '#16181d' }}>{RANK[c.r]}<Pip s={c.s} size={12} /></span>{c.r > 9 ? <span className="cf" style={{ color: red(c) ? '#c8161d' : '#16181d' }}>{RANK[c.r]}<Pip s={c.s} size={20} /></span> : <span className="cpip"><Pip s={c.s} size={c.r ? 32 : 42} /></span>}</>}
  </div>
);

const Solitaire = () => {
  const [g, setG] = useState(deal);
  const [past, setPast] = useState([]);
  const [drag, setDrag] = useState(null);
  const [secs, setSecs] = useState(0);
  const [won, setWon] = useState(false);
  const table = useRef(null);
  const party = useRef(null);
  const grab = useRef(null);
  useEffect(() => { if (won) return undefined; const t = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(t); }, [won]);
  const fresh = () => { setG(deal()); setPast([]); setSecs(0); setWon(false); [0, 1, 2, 3, 4].forEach((i) => setTimeout(() => play('card'), i * 60)); };
  const commit = (next) => { setPast((p) => [...p.slice(-60), g]); setG(next); play('card'); if (next.home.every((h) => h.length === 13)) { setWon(true); missionPassed('52 cards, 0 regrets'); } };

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
  const undo = useCallback(() => { if (!past.length || won) return; setG(past.at(-1)); setPast(past.slice(0, -1)); play('card'); }, [past, won]);
  useEffect(() => { const k = (e) => { if (e.ctrlKey && e.key === 'z' && table.current?.closest('.win:not(.idle)')) { e.preventDefault(); undo(); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [undo]);

  const down = (e, from, cards) => {
    if (e.button || !cards[0].up || won) return;
    const r = e.currentTarget.getBoundingClientRect(); const t = table.current.getBoundingClientRect();
    grab.current = { from, cards, dx: e.clientX - r.left, dy: e.clientY - r.top, sx: e.clientX, sy: e.clientY, t };
    table.current.setPointerCapture(e.pointerId);
  };
  const move = (e) => { const d = grab.current; if (!d) return; if (!drag && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4) return; setDrag({ ...d, x: e.clientX - d.t.left - d.dx, y: e.clientY - d.t.top - d.dy }); };
  const up = (e) => {
    const d = grab.current; grab.current = null;
    if (!d || !drag) return;
    setDrag(null);
    const spots = [...table.current.querySelectorAll('[data-to]')].map((el) => { const r = el.getBoundingClientRect(); const x = e.clientX - d.dx + 36; return { to: el.dataset.to, off: Math.abs(r.left + r.width / 2 - x), ok: e.clientY > r.top - 30 && e.clientY - d.dy < r.bottom + 40 }; }).filter((s) => s.ok && s.off < 62).sort((a, b) => a.off - b.off);
    for (const s of spots) { const [pile, i] = s.to.split(':'); if (put(d.from, d.cards, { pile, i: Number(i) })) return; }
  };
  const held = (id) => drag?.cards.some((c) => c.id === id);

  // The bouncing cards, the only reason anybody finished a game
  useEffect(() => {
    if (!won) return undefined;
    const cv = party.current; const c = cv.getContext('2d'); const r = table.current.getBoundingClientRect();
    cv.width = r.width; cv.height = r.height;
    let n = 0; let card = null; let raf;
    const next = () => { if (n >= 52) return null; const s = n % 4; const rank = 12 - ((n / 4) | 0); n++; return { s, rank, x: r.width - 330 + s * 82, y: 16, vx: (Math.random() < 0.8 ? -1 : 1) * (2 + Math.random() * 5), vy: -Math.random() * 4 }; };
    const paths = PIP.map((p) => new Path2D(p));
    const step = () => {
      for (let k = 0; k < 2; k++) {
        card = card || next();
        if (!card) return;
        card.x += card.vx; card.vy += 0.42; card.y += card.vy;
        if (card.y > r.height - 98) { card.y = r.height - 98; card.vy *= -0.82; }
        c.fillStyle = '#fff'; c.strokeStyle = '#555'; c.beginPath(); c.roundRect(card.x, card.y, 72, 98, 5); c.fill(); c.stroke();
        c.fillStyle = card.s < 2 ? '#c8161d' : '#16181d'; c.font = '700 17px Segoe UI'; c.fillText(RANK[card.rank], card.x + 6, card.y + 19);
        c.save(); c.translate(card.x + 20, card.y + 34); c.scale(1.4, 1.4); c.fill(paths[card.s]); c.restore();
        if (card.x < -80 || card.x > r.width + 10) card = null;
      }
      raf = requestAnimationFrame(step);
    };
    const t = setTimeout(step, 1500);
    return () => { clearTimeout(t); cancelAnimationFrame(raf); };
  }, [won]);

  const canFinish = !won && !g.stock.length && !g.waste.length && g.tab.every((t) => t.every((c) => c.up));
  useEffect(() => { if (!canFinish || drag) return undefined; const t = setTimeout(() => { for (let i = 0; i < 7; i++) { const c = g.tab[i].at(-1); if (!c) continue; for (let h = 0; h < 4; h++) if (put({ pile: 'tab', i, k: g.tab[i].length - 1 }, [c], { pile: 'home', i: h })) return; } }, 90); return () => clearTimeout(t); });  

  return (
    <div className="col" style={{ height: '100%' }}>
      <MenuBar menus={[['Game', [{ label: 'New game', short: 'F2', action: fresh }, { label: 'Undo', short: 'Ctrl+Z', off: !past.length, action: undo }]], ['Help', [{ label: 'How to play', action: () => message({ title: 'Solitaire', text: 'Build the four piles at the top right from ace to king. Double-click a card to send it there. In the columns, go down and change colour.' }) }]]]} />
      <div className="felt grow" ref={table} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { grab.current = null; setDrag(null); }}>
        <div className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
          <button type="button" className="slot" aria-label="Draw a card" onClick={draw}>{g.stock.length ? <div className="card back" /> : <svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="rgba(255,255,255,.5)" strokeWidth="4"><circle cx="17" cy="17" r="12" /></svg>}</button>
          <div className="slot">{g.waste.slice(-2).map((c, i, a) => <Face key={c.id} c={c} style={{ opacity: held(c.id) ? 0 : 1 }} onPointerDown={(e) => i === a.length - 1 && down(e, { pile: 'waste' }, [c])} onDoubleClick={() => send({ pile: 'waste' }, c)} />)}</div>
          <div style={{ width: 72 }} />
          {g.home.map((h, i) => <div key={i} className="slot" data-to={`home:${i}`}>{h.slice(-2).map((c, k, a) => <Face key={c.id} c={c} style={{ opacity: held(c.id) ? 0 : 1 }} onPointerDown={(e) => k === a.length - 1 && down(e, { pile: 'home', i }, [c])} />)}</div>)}
        </div>
        <div className="row" style={{ gap: 10, alignItems: 'flex-start', marginTop: 20 }}>
          {g.tab.map((t, i) => { let y = 0; return <div key={i} className="slot tall" data-to={`tab:${i}`}>{t.map((c, k) => { const top = y; y += c.up ? 21 : 8; return <Face key={c.id} c={c} style={{ top, opacity: held(c.id) ? 0 : 1 }} onPointerDown={(e) => down(e, { pile: 'tab', i, k }, t.slice(k))} onDoubleClick={() => k === t.length - 1 && send({ pile: 'tab', i, k }, c)} />; })}</div>; })}
        </div>
        {drag && <div style={{ position: 'absolute', left: drag.x, top: drag.y, zIndex: 9, pointerEvents: 'none' }}>{drag.cards.map((c, k) => <Face key={c.id} c={c} cls="lift" style={{ top: k * 21 }} />)}</div>}
        {won && <canvas ref={party} className="party" onClick={fresh} title="Click for a new game" />}
      </div>
      <div className="mine-foot" style={{ background: '#0d4a26' }}><span>Time: {secs}</span><span>Score: {g.score}</span></div>
    </div>
  );
};
export default Solitaire;
