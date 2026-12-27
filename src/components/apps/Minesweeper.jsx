import { useEffect, useMemo, useRef, useState } from 'react';
import { MenuBar } from '../shared/Menu';
import useWindowStore from '../../store/useWindowStore';
import { message } from '../../lib/launch';
import { missionPassed } from '../../lib/eggs';
import { play } from '../../lib/sounds';

const LEVELS = { Beginner: [9, 9, 10], Intermediate: [16, 16, 40], Advanced: [30, 16, 99] };
const INK = ['', '#1b46c9', '#1f7a1f', '#c01c1c', '#1a1a8c', '#8a1a1a', '#127f86', '#111', '#666'];
const near = (i, w, h) => { const x = i % w; const y = (i / w) | 0; const out = []; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) if ((dx || dy) && x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) out.push(i + dy * w + dx); return out; };

const Minesweeper = ({ windowData }) => {
  const [level, setLevel] = useState('Beginner');
  const [w, h, mines] = LEVELS[level];
  const [round, setRound] = useState(0);
  const blank = () => ({ mine: null, open: new Set(), flag: new Set(), over: null, hit: -1 });
  const [g, setG] = useState(blank);
  const [secs, setSecs] = useState(0);
  const start = (l = level) => { setLevel(l); setG(blank()); setSecs(0); setRound((r) => r + 1); };
  const S = level === 'Advanced' ? 24 : 32;
  useEffect(() => { useWindowStore.getState().patchWindow(windowData.id, { width: w * S + 78, height: h * S + 150 }); }, [level, w, h, S, windowData.id]);
  useEffect(() => { if (!g.mine || g.over) return undefined; const t = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(t); }, [g.mine, g.over]);
  const count = useMemo(() => (g.mine ? Array.from({ length: w * h }, (_, i) => near(i, w, h).filter((j) => g.mine.has(j)).length) : []), [g.mine, w, h]);

  const dig = (i) => {
    if (g.over || g.flag.has(i)) return;
    let { mine } = g;
    if (!mine) {
      // The first click is always safe, and always opens something
      const safe = new Set([i, ...near(i, w, h)]);
      const spots = Array.from({ length: w * h }, (_, k) => k).filter((k) => !safe.has(k));
      mine = new Set();
      while (mine.size < mines) mine.add(spots.splice((Math.random() * spots.length) | 0, 1)[0]);
    }
    const n = (k) => near(k, w, h).filter((j) => mine.has(j)).length;
    let todo = [i];
    // Clicking an open number with enough flags opens the rest around it
    if (g.open.has(i)) { const ring = near(i, w, h); if (ring.filter((j) => g.flag.has(j)).length !== n(i)) return; todo = ring.filter((j) => !g.flag.has(j)); }
    const boom = todo.find((j) => mine.has(j));
    if (boom !== undefined) {
      play('boom');
      setG({ ...g, mine, over: 'lost', hit: boom });
      setTimeout(async () => { if (await message({ title: 'Game Lost', icon: 'info', main: 'Sorry, you lost this game. Better luck next time!', text: `Time: ${secs} seconds`, buttons: ['Play again', 'Close'] }) === 'Play again') start(); }, 1300);
      return;
    }
    const open = new Set(g.open);
    while (todo.length) { const k = todo.pop(); if (open.has(k) || g.flag.has(k)) continue; open.add(k); if (!n(k)) todo.push(...near(k, w, h)); }
    play('click');
    const won = open.size === w * h - mines;
    setG({ ...g, mine, open, over: won ? 'won' : null });
    if (won) {
      const key = `sf-mines-${level}`; const best = Number(localStorage.getItem(key) || Infinity); if (secs < best) localStorage.setItem(key, secs);
      missionPassed(`${secs} seconds`);
      setTimeout(async () => { if (await message({ title: 'Game Won', icon: 'info', main: 'Congratulations, you won the game!', text: `Time: ${secs} seconds\nBest time: ${Math.min(best, secs)} seconds`, buttons: ['Play again', 'Close'] }) === 'Play again') start(); }, 5400);
    }
  };
  const flag = (e, i) => { e.preventDefault(); e.stopPropagation(); if (g.over || g.open.has(i)) return; const f = new Set(g.flag); if (!f.delete(i)) f.add(i); play('card'); setG({ ...g, flag: f }); };
  const hold = useRef(null);
  return (
    <div className="mines col" style={{ height: '100%' }}>
      <MenuBar menus={[['Game', [{ label: 'New game', short: 'F2', action: () => start() }, '-', ...Object.keys(LEVELS).map((l) => ({ label: l, mark: l === level && 'dot', action: () => start(l) }))]], ['Help', [{ label: 'How to play', action: () => message({ title: 'Minesweeper', main: 'Nobody told you either', text: 'A number says how many mines touch it. Right-click (or press and hold) to plant a flag. Click a number that has all its flags to open the rest.' }) }]]]} />
      <div className="grow" style={{ display: 'grid', placeItems: 'center' }}>
        <div className="mine-grid" key={round} style={{ gridTemplateColumns: `repeat(${w}, ${S}px)`, fontSize: S * 0.62 }}>
          {Array.from({ length: w * h }, (_, i) => {
            const open = g.open.has(i); const mine = g.over && g.mine?.has(i);
            return (
              <button key={i} type="button" style={{ width: S, height: S, color: INK[count[i]] }} className={`mc${open ? ' open' : ''}${g.hit === i ? ' hit' : ''}`} aria-label={open ? `Open, ${count[i]}` : g.flag.has(i) ? 'Flagged' : 'Covered'}
                onClick={() => dig(i)} onContextMenu={(e) => flag(e, i)} onTouchStart={(e) => { hold.current = setTimeout(() => flag(e, i), 450); }} onTouchEnd={() => clearTimeout(hold.current)}>
                {mine && !g.flag.has(i) ? <svg width={S * 0.7} height={S * 0.7} viewBox="-10 -10 20 20"><path d="M0-9V9M-9 0H9M-6-6L6 6M6-6L-6 6" stroke="#222" strokeWidth="1.800" /><circle r="6" fill="#333" /><circle cx="-2" cy="-2" r="1.700" fill="#fff" /></svg>
                  : g.flag.has(i) ? <svg width={S * 0.6} height={S * 0.65} viewBox="0 0 16 18"><path d="M3 1v16" stroke="#444" strokeWidth="2" /><path d="M4 1.500l11 4.200L4 10z" fill="#e33a25" stroke="#8c1609" strokeWidth=".7" /></svg> : open && count[i] ? count[i] : null}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mine-foot"><span><img src="/assets/icons/w7/exe.png" alt="" hidden /><svg width="24" height="24" viewBox="-12 -12 24 24"><circle r="10" fill="#f8f8f2" stroke="#556" strokeWidth="2" /><path d="M0-6V0L4 3" stroke="#223" strokeWidth="1.800" fill="none" /></svg><b>{secs}</b></span><span><b>{mines - g.flag.size}</b><svg width="24" height="24" viewBox="-10 -10 20 20"><path d="M0-9V9M-9 0H9M-6-6L6 6M6-6L-6 6" stroke="#dfe6ee" strokeWidth="1.800" /><circle r="6" fill="#222" stroke="#99a" /></svg></span></div>
    </div>
  );
};
export default Minesweeper;
