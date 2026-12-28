import { useEffect, useRef, useState } from 'react';
import useWindowStore from '../../store/useWindowStore';
import useConfigStore from '../../store/useConfigStore';
import { launch } from '../../lib/launch';

/* What every card game here shares: the cards, dragging them, and the party at the end.
   Suits: 0 hearts, 1 diamonds, 2 spades, 3 clubs. Ranks: 0 is the ace, 12 the king. */
export const RANK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const PIP = [
  'M12 21C5 15 2 12 2 7.700A5.200 5.200 0 0 1 12 5.500 5.200 5.200 0 0 1 22 7.700C22 12 19 15 12 21z', 'M12 1.500L20.500 12 12 22.500 3.500 12z',
  'M12 2C15 8 22 10.500 22 15a4.700 4.700 0 0 1-8.600 2.600L15.500 22h-7l2.100-4.400A4.700 4.700 0 0 1 2 15C2 10.500 9 8 12 2z', 'M12 2a4.800 4.800 0 0 1 4.300 7A4.800 4.800 0 1 1 13.500 16.500L15.500 22h-7l2-5.500A4.800 4.800 0 1 1 7.700 9 4.800 4.800 0 0 1 12 2z',
];
export const SUITS = ['hearts', 'diamonds', 'spades', 'clubs'];
export const isRed = (c) => c.s < 2;
export const Pip = ({ s, size, fill }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={PIP[s]} fill={fill || (s < 2 ? '#c8161d' : '#16181d')} /></svg>;
export const cardName = (c) => `${{ A: 'Ace', J: 'Jack', Q: 'Queen', K: 'King' }[RANK[c.r]] || RANK[c.r]} of ${SUITS[c.s]}`;

// Where the suit marks sit on a number card, the way they have for two hundred years. Lower half: upside down
const L = 27; const R = 73;
const MARKS = [[], [[50, 15], [50, 85]], [[50, 15], [50, 50], [50, 85]], [[L, 15], [R, 15], [L, 85], [R, 85]], [[L, 15], [R, 15], [50, 50], [L, 85], [R, 85]], [[L, 15], [R, 15], [L, 50], [R, 50], [L, 85], [R, 85]], [[L, 15], [R, 15], [50, 32], [L, 50], [R, 50], [L, 85], [R, 85]], [[L, 15], [R, 15], [50, 32], [L, 50], [R, 50], [50, 68], [L, 85], [R, 85]], [[L, 14], [R, 14], [L, 38], [R, 38], [50, 50], [L, 62], [R, 62], [L, 86], [R, 86]], [[L, 14], [R, 14], [50, 26], [L, 38], [R, 38], [L, 62], [R, 62], [50, 74], [L, 86], [R, 86]]];
const Middle = ({ c }) => {
  if (c.r > 9) return <img className="court" src={`/assets/cards/${SUITS[c.s]}-${'jqk'[c.r - 10]}.webp`} alt="" draggable="false" />;
  if (!c.r) return <span className="cpip"><Pip s={c.s} size={c.s === 2 ? 46 : 34} /></span>;
  return <span className="marks">{MARKS[c.r].map(([x, y], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, transform: `translate(-50%, -50%)${y > 50 ? ' rotate(180deg)' : ''}` }}><Pip s={c.s} size={c.r > 7 ? 13 : 15} /></i>)}</span>;
};

/* Change Appearance, the same for every card game */
export const DECKS = { classic: 'Classic', crimson: 'Crimson', leaves: 'Leaves', night: 'Night' };
export const FELTS = { green: 'Green', blue: 'Blue', wood: 'Wood', violet: 'Violet' };
const dress = ({ deck, felt }) => Object.assign(document.documentElement.dataset, { deck: deck || 'classic', felt: felt || 'green' });
dress(useConfigStore.getState()); useConfigStore.subscribe(dress);
export const cardMenu = ['-', { label: 'Statistics', short: 'F4', action: () => launch('scores') }, { label: 'Change appearance', short: 'F7', action: () => launch('appearance') }];

export const Face = ({ c, style, cls = '', ...on }) => (
  <div className={`card${c.up ? '' : ' back'} ${cls}`} style={style} aria-label={c.up ? cardName(c) : 'Card, face down'} {...on}>
    {c.up && <><span className="ci" style={{ color: isRed(c) ? '#c8161d' : '#16181d' }}>{RANK[c.r]}<Pip s={c.s} size={12} /></span><Middle c={c} /></>}
  </div>
);

/** Pick cards up and drop them on anything with data-to="pile:number". `drop(from, cards, to)` says whether it was allowed. */
export const useDrag = (table, drop) => {
  const [drag, setDrag] = useState(null);
  const grab = useRef(null);
  const down = (e, from, cards) => {
    if (e.button || !cards[0].up) return;
    const r = e.currentTarget.getBoundingClientRect(); const t = table.current.getBoundingClientRect();
    grab.current = { from, cards, dx: e.clientX - r.left, dy: e.clientY - r.top, sx: e.clientX, sy: e.clientY, t };
  };
  const onPointerMove = (e) => {
    const d = grab.current;
    if (!d || (!drag && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4)) return;
    // Only now: a table that holds the mouse from the first press would swallow every double-click on a card
    if (!drag) table.current.setPointerCapture(e.pointerId);
    setDrag({ ...d, x: e.clientX - d.t.left - d.dx, y: e.clientY - d.t.top - d.dy });
  };
  const stop = () => { grab.current = null; setDrag(null); };
  const onPointerUp = (e) => {
    const d = grab.current;
    if (d && drag) {
      const x = e.clientX - d.dx + 36;
      const spots = [...table.current.querySelectorAll('[data-to]')].map((el) => { const r = el.getBoundingClientRect(); return { to: el.dataset.to, off: Math.abs(r.left + r.width / 2 - x), ok: e.clientY > r.top - 30 && e.clientY - d.dy < r.bottom + 40 }; }).filter((s) => s.ok && s.off < 62).sort((a, b) => a.off - b.off);
      spots.some((s) => { const [pile, i] = s.to.split(':'); return drop(d.from, d.cards, { pile, i: Number(i) }); });
    }
    stop();
  };
  const held = (id) => drag?.cards.some((c) => c.id === id);
  const layer = (gap = 21) => drag && <div style={{ position: 'absolute', left: drag.x, top: drag.y, zIndex: 99, pointerEvents: 'none' }}>{drag.cards.map((c, k) => <Face key={c.id} c={c} cls="lift" style={{ top: k * gap }} />)}</div>;
  return { on: { onPointerMove, onPointerUp, onPointerCancel: stop }, down, held, layer, busy: !!drag };
};

/** F2 for a new game, Ctrl+Z to take a move back, while the window is in front */
export const useGameKeys = (windowData, keys) => {
  const front = useWindowStore((s) => s.activeWindowId === windowData.id);
  const live = useRef(keys);
  useEffect(() => { live.current = keys; });
  useEffect(() => {
    if (!front) return undefined;
    const on = (e) => {
      if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName) && e.key !== 'F2') return;
      const f = { f4: () => launch('scores'), ...live.current }[`${e.ctrlKey ? 'ctrl+' : ''}${e.key.toLowerCase()}`];
      if (f) { e.preventDefault(); f(); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [front]);
  return front;
};

/** The bouncing cards, the only reason anybody finished a game. `from(suit, table)` says where each pile is. */
export const Party = ({ table, from, onClick }) => {
  const ref = useRef(null);
  const place = useRef(from);
  useEffect(() => {
    const cv = ref.current; const c = cv.getContext('2d'); const r = table.current.getBoundingClientRect();
    cv.width = r.width; cv.height = r.height;
    let n = 0; let card = null; let raf;
    const next = () => { if (n >= 52) return null; const s = n % 4; const rank = 12 - ((n / 4) | 0); n++; const [x, y] = place.current(s, r); return { s, rank, x, y, vx: (Math.random() < 0.8 ? -1 : 1) * (2 + Math.random() * 5), vy: -Math.random() * 4 }; };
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
  }, [table]);
  return <canvas ref={ref} className="party" onClick={onClick} title="Click for a new game" />;
};
