import { useState, useLayoutEffect, useEffect, useRef } from 'react';
import { useMenuKeys } from '../../lib/menuKeys';

const Check = () => <svg width="10" height="9" viewBox="0 0 10 9"><path d="M1 4.500l2.700 3L9 1" fill="none" stroke="#1d3287" strokeWidth="1.700" /></svg>;
const Dot = () => <svg width="6" height="6"><circle cx="3" cy="3" r="3" fill="#1d3287" /></svg>;

/**
 * A classic menu. `items`: { label, action, icon, short, off, bold, mark, sub } or '-' for a line.
 * With `keys` it answers to the arrow keys and first letters. `first` starts on the first item,
 * `onSide` is told about Left and Right when there is nothing here for them to do.
 */
export const Items = ({ items, onDone, keys, first, onClose, onSide }) => {
  const list = items.filter(Boolean);
  const usable = list.map((item, i) => (item === '-' || item.off ? -1 : i)).filter((i) => i >= 0);
  const [open, setOpen] = useState(null);
  const [byKey, setByKey] = useState(false); // the submenu was opened from the keyboard
  const [hot, setHot] = useState(first ? usable[0] ?? -1 : -1);

  const run = (item) => { onDone?.(); item.action?.(); };
  const enter = (i) => { const item = list[i]; if (!item || item === '-' || item.off) return; if (item.sub) { setByKey(true); setOpen(i); } else run(item); };
  useMenuKeys((e) => {
    const at = usable.indexOf(hot);
    const to = (n) => { setOpen(null); setHot(usable[(n + usable.length) % usable.length]); };
    if (e.key === 'ArrowDown') to(at + 1);
    else if (e.key === 'ArrowUp') to(at < 0 ? -1 : at - 1);
    else if (e.key === 'Home') to(0);
    else if (e.key === 'End') to(-1);
    else if (e.key === 'ArrowRight') { if (list[hot]?.sub) enter(hot); else onSide?.(1); }
    else if (e.key === 'ArrowLeft') { if (onClose) onClose(); else onSide?.(-1); }
    else if (e.key === 'Enter' || e.key === ' ') enter(hot);
    else if (e.key === 'Escape') (onClose || onDone)?.();
    else if (e.key === 'Tab') return;
    else if (e.key.length === 1) {
      const hits = usable.filter((i) => list[i].label.toLowerCase().startsWith(e.key.toLowerCase()));
      if (hits.length === 1) { setHot(hits[0]); enter(hits[0]); } else if (hits.length) { setOpen(null); setHot(hits.find((i) => i > hot) ?? hits[0]); }
    } else return false;
  }, !!keys);

  return list.map((item, i) => (item === '-'
    ? <div key={i} className="sep" />
    : (
      <div
        key={i} role="menuitem" aria-disabled={item.off || undefined}
        className={`mi${item.off ? ' off' : ''}${item.bold ? ' bold' : ''}${open === i ? ' open' : ''}${hot === i ? ' hot' : ''}`}
        onPointerEnter={() => { setByKey(false); setOpen(item.sub ? i : null); setHot(-1); }}
        onClick={(e) => { e.stopPropagation(); if (item.off || item.sub) return; run(item); }}
      >
        {item.icon && <img src={item.icon} alt="" />}
        {item.mark && <span className="mark">{item.mark === 'dot' ? <Dot /> : <Check />}</span>}
        {item.label}
        {item.short && <span className="short">{item.short}</span>}
        {item.sub && <i className="more" />}
        {item.sub && open === i && <Fly items={item.sub} onDone={onDone} first={byKey} onClose={() => { setOpen(null); setHot(i); }} />}
      </div>
    )));
};

const Fly = ({ items, onDone, first, onClose }) => {
  const ref = useRef(null);
  const [left, setLeft] = useState(false);
  useLayoutEffect(() => { if (ref.current.getBoundingClientRect().right > window.innerWidth) setLeft(true); }, []);
  return <div ref={ref} className="menu" role="menu" style={left ? { left: 'auto', right: 'calc(100% - 3px)' } : undefined}><Items items={items} onDone={onDone} keys first={first} onClose={onClose} /></div>;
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
      <Items items={items} onDone={onDone} keys />
    </div>
  );
};

/** File, Edit, View... `menus`: [[label, items], ...]. F10 or Alt with the first letter opens it. */
export const MenuBar = ({ menus }) => {
  const [open, setOpen] = useState(null);
  const [byKey, setByKey] = useState(false);
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (open === null) return undefined;
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(null); };
    window.addEventListener('pointerdown', away, true);
    return () => window.removeEventListener('pointerdown', away, true);
  }, [open]);
  const labels = menus.map(([label]) => label).join();
  useEffect(() => {
    const keys = (e) => {
      if (!ref.current?.closest('.win:not(.idle):not(.min)') || e.ctrlKey || e.metaKey) return;
      const i = e.key === 'F10' && !e.shiftKey ? 0 : e.altKey && e.key.length === 1 ? labels.split(',').findIndex((l) => l[0].toLowerCase() === e.key.toLowerCase()) : -1;
      if (i < 0) return;
      e.preventDefault();
      setByKey(true);
      setOpen(i);
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [labels]);
  return (
    <div className="menubar" role="menubar" ref={ref}>
      {menus.map(([label, items], i) => (
        <div key={label} className={open === i ? 'open' : ''} onPointerEnter={() => open !== null && setOpen(i)}>
          <button type="button" onClick={() => { setByKey(false); setOpen(open === i ? null : i); }}>{label}</button>
          {open === i && <div className="menu" role="menu"><Items items={items} onDone={() => setOpen(null)} keys first={byKey} onSide={(d) => { setByKey(true); setOpen((i + d + menus.length) % menus.length); }} /></div>}
        </div>
      ))}
    </div>
  );
};
