import { useEffect, useState } from 'react';
import useWindowStore from '../../store/useWindowStore';
import Thumb from './Thumb';

/** Windows key + Tab. The browser cannot have that key, so it lives in the taskbar's menu and on Ctrl+`. */
const Flip3D = () => {
  const windows = useWindowStore((s) => s.windows).filter((w) => !w.closing);
  const { setFlip3d, restoreWindow, focusWindow } = useWindowStore.getState();
  const [at, setAt] = useState(0);
  const order = [...windows].sort((a, b) => b.zIndex - a.zIndex);
  const n = order.length;
  useEffect(() => {
    if (!n) setFlip3d(false);
    const pick = () => { const w = order[at % n]; setFlip3d(false); if (w) { if (w.isMinimized) restoreWindow(w.id); else focusWindow(w.id, true); } };
    const keys = (e) => {
      if (['Tab', 'ArrowDown', 'ArrowRight', '`'].includes(e.key)) { e.preventDefault(); setAt((i) => (i + 1) % n); }
      if (['ArrowUp', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); setAt((i) => (i - 1 + n) % n); }
      if (e.key === 'Enter') pick();
    };
    const wheel = (e) => setAt((i) => (i + (e.deltaY > 0 ? 1 : -1) + n) % n);
    window.addEventListener('keydown', keys);
    window.addEventListener('wheel', wheel);
    return () => { window.removeEventListener('keydown', keys); window.removeEventListener('wheel', wheel); };
  });
  return (
    <div className="flip" role="dialog" aria-label="Switch between windows" onPointerDown={(e) => { e.stopPropagation(); setFlip3d(false); }}>
      {order.map((w, i) => {
        const d = (i - at + n) % n;
        const width = Math.min(820, window.innerWidth * 0.56);
        const height = width * 0.64;
        return (
          <div
            key={w.id} className="flip-card" title={w.title} onPointerDown={(e) => { e.stopPropagation(); setFlip3d(false); if (w.isMinimized) restoreWindow(w.id); else focusWindow(w.id, true); }}
            style={{ width, height, margin: `${-height / 2}px 0 0 ${-width / 2}px`, zIndex: 50 - d, opacity: d > 6 ? 0 : 1, transform: `translate3d(${-d * 120}px, ${-d * 46 + 10}px, ${-d * 190}px) rotateY(34deg)` }}
          >
            <Thumb id={w.id} width={width} height={height} />
          </div>
        );
      })}
      <div style={{ position: 'absolute', bottom: 26, width: '100%', textAlign: 'center', color: '#fff', fontSize: 15, textShadow: '0 1px 4px #000' }}>{order[at % n]?.title}</div>
    </div>
  );
};
export default Flip3D;
