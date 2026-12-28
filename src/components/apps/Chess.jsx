import { useEffect, useMemo, useRef, useState } from 'react';
import { MenuBar } from '../shared/Menu';
import { useGameKeys } from '../shared/Cards';
import { message } from '../../lib/launch';
import { missionPassed } from '../../lib/eggs';
import { play } from '../../lib/sounds';
import { count } from '../../lib/scores';
import { ending, fresh, inCheck, isWhite, key, make, moves } from '../../games/chess';

const LEVELS = { Beginner: { depth: 1, ms: 300, slack: 90 }, Intermediate: { depth: 2, ms: 900, slack: 18 }, Advanced: { depth: 5, ms: 1800, slack: 0 } };
const GLYPH = { k: '\u265A', q: '\u265B', r: '\u265C', b: '\u265D', n: '\u265E', p: '\u265F' };
const NAME = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
const at = (i) => 'abcdefgh'[i % 8] + (8 - (i >> 3));
const setup = () => { const s = fresh(); return { s, men: s.b.flatMap((p, i) => (p === '.' ? [] : [{ id: i, p, i }])), past: [key(s)], log: [], lost: [], last: null }; };

const step = (g, m) => {
  const s = make(g.s, m);
  const hit = m.ep ? m.to + (g.s.white ? 8 : -8) : m.to;
  const dead = g.men.find((x) => x.i === hit);
  const rook = m.castle && (m.to > m.from ? [m.to + 1, m.to - 1] : [m.to - 2, m.to + 1]);
  const men = g.men.filter((x) => x !== dead).map((x) => (x.i === m.from ? { ...x, i: m.to, p: s.b[m.to] } : rook && x.i === rook[0] ? { ...x, i: rook[1] } : x));
  const p = g.s.b[m.from];
  const text = m.castle ? (m.to > m.from ? 'O-O' : 'O-O-O') : `${p.toLowerCase() === 'p' ? '' : p.toUpperCase()}${at(m.from)}${dead ? 'x' : '-'}${at(m.to)}${m.promo ? `=${m.promo.toUpperCase()}` : ''}`;
  return { s, men, past: [...g.past, key(s)], log: [...g.log, text + (inCheck(s) ? '+' : '')], lost: dead ? [...g.lost, dead.p] : g.lost, last: m };
};

const Chess = ({ windowData }) => {
  const [level, setLevel] = useState('Beginner');
  const [white, setWhite] = useState(true); // which side the visitor plays
  const [flat, setFlat] = useState(false);
  const [steps, setSteps] = useState(() => [setup()]);
  const [from, setFrom] = useState(null);
  const worker = useRef(null);
  const turn = useRef(0);
  const g = steps.at(-1);
  const legal = useMemo(() => moves(g.s), [g]);
  const over = useMemo(() => ending(g.s, g.past), [g]);
  const mine = g.s.white === white;

  const start = (side = white, lv = level) => { turn.current++; setWhite(side); setLevel(lv); setSteps([setup()]); setFrom(null); play('card'); };
  const go = (m) => { const n = step(g, m); setSteps((x) => [...x, n]); setFrom(null); play(inCheck(n.s) ? 'question' : n.lost.length > g.lost.length ? 'hit' : 'card'); };
  const undo = () => { if (steps.length < 2) return; turn.current++; setSteps((x) => x.slice(0, mine && x.length > 2 ? -2 : -1)); setFrom(null); play('card'); };
  useGameKeys(windowData, { f2: () => start(), 'ctrl+z': undo, escape: () => setFrom(null) });

  // The opponent thinks in a worker, so the desktop never stops
  useEffect(() => { worker.current = new Worker(new URL('../../games/chessWorker.js', import.meta.url), { type: 'module' }); return () => worker.current.terminate(); }, []);
  useEffect(() => {
    if (mine || over) return undefined;
    const id = ++turn.current; const began = Date.now();
    let t;
    worker.current.onmessage = ({ data }) => { if (data.id === turn.current && data.move) t = setTimeout(() => data.id === turn.current && go(data.move), Math.max(0, 550 - (Date.now() - began))); };
    worker.current.postMessage({ id, state: g.s, options: { ...LEVELS[level], past: g.past } });
    return () => clearTimeout(t);
  }, [g, mine, over, level]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!over) return undefined;
    const won = over === 'checkmate' && !mine;
    count('chess', won);
    if (won) missionPassed(`Checkmate in ${Math.ceil(g.log.length / 2)}`);
    const t = setTimeout(() => message({ title: 'Chess', icon: 'info', main: over === 'checkmate' ? (won ? 'Checkmate. You win!' : 'Checkmate. The computer wins.') : 'A draw', text: over === 'checkmate' ? (won ? `Level: ${level}` : 'It does not celebrate. That makes it worse.') : `Reason: ${over}.`, buttons: ['Play again', 'Close'] }).then((a) => a === 'Play again' && start()), won ? 3200 : 900);
    return () => clearTimeout(t);
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  const click = async (i) => {
    if (!mine || over) return;
    const p = g.s.b[i];
    if (p !== '.' && isWhite(p) === white) { setFrom(i === from ? null : i); play('click'); return; }
    const options = legal.filter((m) => m.from === from && m.to === i);
    if (!options.length) { setFrom(null); return; }
    if (options[0].promo) {
      const a = await message({ title: 'Promotion', icon: 'question', main: 'What should your pawn become?', buttons: ['Queen', 'Rook', 'Bishop', 'Knight'], width: 440 });
      if (a) go(options.find((m) => NAME[m.promo] === a.toLowerCase()));
    } else go(options[0]);
  };
  const seat = (i) => (white ? i : 63 - i);
  const checked = inCheck(g.s) ? g.s.b.indexOf(g.s.white ? 'K' : 'k') : -1;
  const lost = (side) => g.lost.filter((p) => isWhite(p) === side).sort((a, b) => 'qrbnp'.indexOf(a.toLowerCase()) - 'qrbnp'.indexOf(b.toLowerCase()));
  return (
    <div className="col" style={{ height: '100%' }}>
      <MenuBar menus={[
        ['Game', [{ label: 'New game as White', short: 'F2', action: () => start(true) }, { label: 'New game as Black', action: () => start(false) }, '-', { label: 'Undo', short: 'Ctrl+Z', off: steps.length < 2, action: undo }, '-', ...Object.keys(LEVELS).map((l) => ({ label: l, mark: l === level && 'dot', action: () => start(white, l) }))]],
        ['View', [{ label: 'Seen from your chair', mark: !flat && 'dot', action: () => setFlat(false) }, { label: 'Seen from above', mark: flat && 'dot', action: () => setFlat(true) }]],
        ['Help', [{ label: 'How to play', action: () => message({ title: 'Chess', text: 'Click a piece, then one of the marked squares.\n\nAll the rules are in: castling, en passant, promotion, and every kind of draw. The computer looks between one and five moves ahead, depending on the level.' }) }]],
      ]} />
      <div className="chess grow">
        <div className="chess-room">
          <div className={`chess-board${flat ? ' flat' : ''}`}>
            {Array.from({ length: 64 }, (_, k) => {
              const i = seat(k); const p = g.s.b[i];
              const goal = from !== null && legal.some((m) => m.from === from && m.to === i);
              return <button key={i} type="button" onClick={() => click(i)} aria-label={`${at(i)}${p === '.' ? '' : `, ${isWhite(p) ? 'white' : 'black'} ${NAME[p.toLowerCase()]}`}`} className={`sq${((i % 8) + (i >> 3)) % 2 ? ' dark' : ''}${from === i ? ' from' : ''}${goal ? (p === '.' ? ' goal' : ' goal hit') : ''}${g.last && (g.last.from === i || g.last.to === i) ? ' last' : ''}${checked === i ? ' check' : ''}`} />;
            })}
            {g.men.map(({ id, p, i }) => { const k = seat(i); return <span key={id} className={`man ${isWhite(p) ? 'w' : 'b'}`} style={{ left: `${(k % 8) * 12.5}%`, top: `${(k >> 3) * 12.5}%`, zIndex: 10 + (k >> 3) }}><i className={from === i ? 'up' : ''}>{GLYPH[p.toLowerCase()]}{'\uFE0E'}</i></span>; })}
          </div>
        </div>
        <aside className="chess-side">
          <p role="status">{over ? 'The game is over' : mine ? (inCheck(g.s) ? 'You are in check' : 'Your move') : 'The computer is thinking...'}</p>
          <small>{level}</small>
          <div className="chess-lost">{lost(!white).map((p, i) => <span key={i} className={`man ${isWhite(p) ? 'w' : 'b'}`}>{GLYPH[p.toLowerCase()]}{'\uFE0E'}</span>)}</div>
          <ol>{Array.from({ length: Math.ceil(g.log.length / 2) }, (_, i) => <li key={i}><span>{g.log[i * 2]}</span><span>{g.log[i * 2 + 1] || ''}</span></li>).slice(-12)}</ol>
          <div className="chess-lost">{lost(white).map((p, i) => <span key={i} className={`man ${isWhite(p) ? 'w' : 'b'}`}>{GLYPH[p.toLowerCase()]}{'\uFE0E'}</span>)}</div>
        </aside>
      </div>
    </div>
  );
};
export default Chess;
