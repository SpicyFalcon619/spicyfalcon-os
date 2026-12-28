import { useEffect, useRef, useState } from 'react';
import useDesktopStore from '../../store/useDesktopStore';
import { openItem } from '../../lib/launch';

const DesktopIcon = ({ item, x, y, size, onMenu }) => {
  const on = useDesktopStore((s) => s.selected.includes(item.id));
  const renaming = useDesktopStore((s) => s.renaming === item.id);
  const { select, setSpot, setRenaming, rename, dismiss, throwAway } = useDesktopStore.getState();
  const [ghost, setGhost] = useState(null);
  const drag = useRef(null);
  const field = useRef(null);
  useEffect(() => { if (renaming) { const n = field.current; n.focus(); const dot = item.name.lastIndexOf('.'); n.setSelectionRange(0, dot > 0 ? dot : item.name.length); } }, [renaming, item.name]);

  const down = (e) => {
    e.stopPropagation();
    dismiss();
    if (renaming) return;
    const { selected } = useDesktopStore.getState();
    if (e.ctrlKey) select(on ? selected.filter((s) => s !== item.id) : [...selected, item.id]);
    else if (!on) select([item.id]);
    if (e.button !== 0) return;
    drag.current = { sx: e.clientX, sy: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.sx;
    const dy = e.clientY - drag.current.sy;
    if (ghost || Math.hypot(dx, dy) > 5) setGhost({ dx, dy });
  };
  const up = (e) => {
    drag.current = null;
    if (!ghost) return;
    setGhost(null);
    e.currentTarget.style.pointerEvents = 'none';
    const under = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-icon]');
    e.currentTarget.style.pointerEvents = '';
    if (under?.dataset.icon === 'recycle-bin' && item.id !== 'recycle-bin') { throwAway([item.id]); return; }
    // Icons settle on the same invisible grid Windows uses
    const cx = Math.max(0, Math.round((x + ghost.dx) / 76));
    const cy = Math.max(0, Math.round((y + ghost.dy) / 96));
    setSpot(item.id, Math.min(cx * 76, window.innerWidth - 78) + 2, Math.min(cy * 96, window.innerHeight - 140) + 4);
  };
  return (
    <div
      className={`icon desktop-icon-container${on ? ' on' : ''}`} data-icon={item.id} tabIndex={0} role="button" aria-label={item.name}
      style={{ left: x + (ghost?.dx || 0), top: y + (ghost?.dy || 0), opacity: ghost ? 0.65 : 1, zIndex: ghost ? 50 : undefined }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; setGhost(null); }}
      onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) select([item.id]); }}
      onKeyDown={(e) => { if (e.key === 'Enter' && !renaming) { e.preventDefault(); openItem(item); } }}
      onDoubleClick={() => openItem(item)} onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); onMenu(e, item); }}
    >
      <img src={item.icon} alt="" width={size} height={size} />
      {item.shortcut && <svg className="arrow" style={{ top: size - 8 }} viewBox="0 0 12 12"><path d="M3 10q-.5-5 4-5.500V2l3.500 3.700L7 9V6.700Q4.500 6.700 3 10z" fill="#2a6bc4" /></svg>}
      {renaming ? (
        <input
          ref={field} defaultValue={item.name} aria-label="New name" className="text"
          onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}
          onBlur={(e) => rename(item.id, e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') rename(item.id, e.target.value); if (e.key === 'Escape') setRenaming(null); }}
        />
      ) : <span>{item.name}</span>}
    </div>
  );
};
export default DesktopIcon;
