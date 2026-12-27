import { useState, useLayoutEffect, useRef } from 'react';

const Check = () => <svg width="10" height="9" viewBox="0 0 10 9"><path d="M1 4.500l2.700 3L9 1" fill="none" stroke="#1d3287" strokeWidth="1.700" /></svg>;
const Dot = () => <svg width="6" height="6"><circle cx="3" cy="3" r="3" fill="#1d3287" /></svg>;

/** A classic menu. `items`: { label, action, icon, short, off, bold, mark, sub } or '-' for a line. */
export const Items = ({ items, onDone }) => {
  const [open, setOpen] = useState(null);
  return items.filter(Boolean).map((item, i) => (item === '-'
    ? <div key={i} className="sep" />
    : (
      <div
        key={i} role="menuitem" aria-disabled={item.off || undefined}
        className={`mi${item.off ? ' off' : ''}${item.bold ? ' bold' : ''}${open === i ? ' open' : ''}`}
        onPointerEnter={() => setOpen(item.sub ? i : null)}
        onClick={(e) => { e.stopPropagation(); if (item.off || item.sub) return; onDone?.(); item.action?.(); }}
      >
        {item.icon && <img src={item.icon} alt="" />}
        {item.mark && <span className="mark">{item.mark === 'dot' ? <Dot /> : <Check />}</span>}
        {item.label}
        {item.short && <span className="short">{item.short}</span>}
        {item.sub && <i className="more" />}
        {item.sub && open === i && <Fly items={item.sub} onDone={onDone} />}
      </div>
    )));
};

const Fly = ({ items, onDone }) => {
  const ref = useRef(null);
  const [left, setLeft] = useState(false);
  useLayoutEffect(() => { if (ref.current.getBoundingClientRect().right > window.innerWidth) setLeft(true); }, []);
  return <div ref={ref} className="menu" role="menu" style={left ? { left: 'auto', right: 'calc(100% - 3px)' } : undefined}><Items items={items} onDone={onDone} /></div>;
};

/** A menu at a point on the screen, kept inside it. */
export const PopupMenu = ({ x, y, items, onDone, up }) => {
  const ref = useRef(null);
  const [at, setAt] = useState({ left: x, top: y, visibility: 'hidden' });
  useLayoutEffect(() => {
    const { width, height } = ref.current.getBoundingClientRect();
    setAt({
      left: Math.max(0, x + width > window.innerWidth ? x - width : x),
      top: Math.max(0, up || y + height > window.innerHeight ? y - height : y),
    });
  }, [x, y, up, items]);
  return (
    <div ref={ref} className="menu" role="menu" style={at} onPointerDown={(e) => e.stopPropagation()} onContextMenu={(e) => e.preventDefault()}>
      <Items items={items} onDone={onDone} />
    </div>
  );
};

/** File, Edit, View... `menus`: [[label, items], ...] */
export const MenuBar = ({ menus }) => {
  const [open, setOpen] = useState(null);
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (open === null) return undefined;
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(null); };
    window.addEventListener('pointerdown', away, true);
    return () => window.removeEventListener('pointerdown', away, true);
  }, [open]);
  return (
    <div className="menubar" role="menubar" ref={ref}>
      {menus.map(([label, items], i) => (
        <div key={label} className={open === i ? 'open' : ''} onPointerEnter={() => open !== null && setOpen(i)}>
          <button type="button" onClick={() => setOpen(open === i ? null : i)}>{label}</button>
          {open === i && <div className="menu" role="menu"><Items items={items} onDone={() => setOpen(null)} /></div>}
        </div>
      ))}
    </div>
  );
};
