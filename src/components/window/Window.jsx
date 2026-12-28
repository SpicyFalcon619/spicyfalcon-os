import { memo, useEffect, useRef, useState, Component } from 'react';
import useWindowStore from '../../store/useWindowStore';
import useConfigStore, { barRoom } from '../../store/useConfigStore';
import useDesktopStore from '../../store/useDesktopStore';
import { iconOf } from '../../data/apps';
import { message } from '../../lib/launch';
import { find } from '../../store/useEggStore';
import AppRouter from '../apps/AppRouter';

const EDGES = [
  ['n', { top: -4, left: 10, right: 10, height: 8 }], ['s', { bottom: -4, left: 10, right: 10, height: 8 }],
  ['e', { right: -4, top: 10, bottom: 10, width: 8 }], ['w', { left: -4, top: 10, bottom: 10, width: 8 }],
  ['ne', { top: -5, right: -5, width: 15, height: 15 }], ['nw', { top: -5, left: -5, width: 15, height: 15 }],
  ['se', { bottom: -5, right: -5, width: 15, height: 15 }], ['sw', { bottom: -5, left: -5, width: 15, height: 15 }],
];

// "Paint has stopped working", for real: a crash in one program must not take the desktop down.
class Guard extends Component {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(error) {
    console.error(error);
    const { win } = this.props;
    useWindowStore.getState().closeWindow(win.id);
    message({ title: win.title, icon: 'error', main: `${win.title} has stopped working`, text: 'A problem caused the program to stop working correctly. The rest of the desktop is fine.', buttons: ['Close the program'] });
  }
  render() { return this.state.broken ? null : this.props.children; }
}
const App = memo(({ win }) => <Guard win={win}><AppRouter windowData={win} /></Guard>,
  (a, b) => a.win.id === b.win.id && a.win.appData === b.win.appData && a.win.isMinimized === b.win.isMinimized && a.win.title === b.win.title);

const Window = ({ win }) => {
  const { id, title, x, y, width, height, isMinimized, isMaximized, snap, closing, zIndex, resizable, glass } = win;
  const store = useWindowStore.getState();
  const active = useWindowStore((s) => s.activeWindowId === id);
  const peeked = useWindowStore((s) => s.peekId !== null && s.peekId !== id);
  const room = useConfigStore(barRoom);
  const [busy, setBusy] = useState(false);
  const [hang, setHang] = useState(false);
  const drag = useRef(null);
  const clicks = useRef([]);

  const box7 = win.app === 'dialog' || win.app === 'shutdown'; // a plain question: only an X, no taskbar button
  const closeKey = () => store.dismissWindow(id);

  // The window in front has the keyboard, at the spot where you left it
  const frame = useRef(null);
  const last = useRef(null);
  useEffect(() => {
    if (!active || isMinimized || frame.current.contains(document.activeElement)) return;
    (last.current?.isConnected ? last.current : frame.current).focus({ preventScroll: true });
  }, [active, isMinimized]);

  /* ----- moving, with Aero Snap and Aero Shake ----- */
  const down = (e) => {
    if (e.button !== 0) return;
    drag.current = { sx: e.clientX, sy: e.clientY, x, y, turns: [], dir: 0, lastX: e.clientX, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
    // Click a title bar over and over and Windows gives up for a moment
    const now = Date.now();
    clicks.current = [...clicks.current.filter((t) => now - t < 2600), now];
    if (clicks.current.length >= 9 && !hang) {
      clicks.current = [];
      setHang(true);
      find('notresponding');
      setTimeout(() => setHang(false), 4200);
    }
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    if (!d.moved) { d.moved = true; setBusy(true); }
    if (isMaximized || snap) {
      if (!resizable) return;
      d.x = Math.round(e.clientX - width * (d.sx / window.innerWidth));
      d.y = Math.max(0, e.clientY - 14);
      d.sx = e.clientX; d.sy = e.clientY;
      store.patchWindow(id, { isMaximized: false, snap: null, x: d.x, y: d.y });
      return;
    }
    const step = e.clientX - d.lastX;
    if (Math.abs(step) > 5) {
      const dir = Math.sign(step);
      if (d.dir && dir !== d.dir) {
        const now = Date.now();
        d.turns = [...d.turns.filter((t) => now - t < 900), now];
        if (d.turns.length >= 5) { d.turns = []; store.shake(id); }
      }
      d.dir = dir; d.lastX = e.clientX;
    }
    store.patchWindow(id, {
      x: Math.min(window.innerWidth - 60, Math.max(70 - width, d.x + dx)),
      y: Math.min(window.innerHeight - barRoom() - 24, Math.max(0, d.y + dy)),
    });
    if (resizable) store.setSnapPreview(e.clientY <= 2 ? 'max' : e.clientX <= 2 ? 'left' : e.clientX >= window.innerWidth - 3 ? 'right' : null);
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    setBusy(false);
    const { snapPreview } = useWindowStore.getState();
    if (snapPreview) { store.snapWindow(id, snapPreview); store.setSnapPreview(null); }
  };

  /* ----- resizing ----- */
  const size = useRef(null);
  const grab = (e, dir) => {
    e.stopPropagation();
    store.focusWindow(id);
    e.currentTarget.setPointerCapture(e.pointerId);
    size.current = { dir, sx: e.clientX, sy: e.clientY, x, y, width, height };
    setBusy(true);
  };
  const stretch = (e) => {
    const s = size.current;
    if (!s) return;
    const { minWidth, minHeight } = win;
    const dx = e.clientX - s.sx;
    const dy = e.clientY - s.sy;
    const next = {};
    if (s.dir.includes('e')) next.width = Math.max(minWidth, s.width + dx);
    if (s.dir.includes('s')) next.height = Math.max(minHeight, s.height + dy);
    if (s.dir.includes('w')) { next.width = Math.max(minWidth, s.width - dx); next.x = s.x + s.width - next.width; }
    if (s.dir.includes('n')) { next.height = Math.max(minHeight, s.height - dy); next.y = Math.max(0, s.y + s.height - next.height); }
    store.patchWindow(id, next);
  };
  const letGo = () => { size.current = null; setBusy(false); };

  const half = 'calc(50% + 0px)';
  const tall = `calc(100% - ${room}px)`;
  const box = isMaximized ? { left: 0, top: 0, width: '100%', height: tall }
    : snap ? { left: snap === 'left' ? 0 : half, top: 0, width: '50%', height: tall }
      : { left: x, top: y, width, height };

  const systemMenu = (e) => {
    e.preventDefault();
    e.stopPropagation();
    store.focusWindow(id);
    useDesktopStore.getState().openMenu({ x: e.clientX, y: e.clientY, items: [
      { label: 'Restore', off: !(isMaximized || snap), action: () => store.toggleMaximize(id) },
      { label: 'Minimize', action: () => store.minimizeWindow(id) },
      { label: 'Maximize', off: isMaximized || !resizable, action: () => store.toggleMaximize(id) }, '-',
      { label: 'Close', short: 'Alt+F4', bold: true, action: closeKey },
    ] });
  };

  const cls = ['win', 'glass', !active && 'idle', !busy && 'move', isMaximized && 'max', snap && 'snap', isMinimized && 'min', closing && 'closing', peeked && 'peeked', hang && 'hang', win.quake && 'quake'].filter(Boolean).join(' ');

  return (
    <section
      ref={frame} className={cls} data-win={id} aria-label={title} tabIndex={-1} onFocus={(e) => { last.current = e.target; }}
      style={{ ...box, zIndex, ...(win.dock && { '--dx': `${win.dock.x}px`, '--dy': `${win.dock.y}px`, '--dk': win.dock.k }) }}
      onPointerDownCapture={() => { store.focusWindow(id); useDesktopStore.getState().dismiss(); }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {!isMaximized && !snap && resizable && EDGES.map(([dir, style]) => (
        <div key={dir} className="edge" style={{ ...style, cursor: `${dir}-resize` }} onPointerDown={(e) => grab(e, dir)} onPointerMove={stretch} onPointerUp={letGo} onPointerCancel={letGo} />
      ))}
      <header className="caption" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDoubleClick={() => store.toggleMaximize(id)} onContextMenu={systemMenu}>
        {!win.plain && (!glass || win.app === 'ie') && !box7 && <img src={iconOf(win)} alt="" />}
        {(!glass || win.app === 'ie') && <span className="caption-text clip">{title}{hang && ' (Not Responding)'}</span>}
        <div className="keys" onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
          {!box7 && (
            <>
              <button type="button" className="key" aria-label="Minimize" title="Minimize" onClick={() => store.minimizeWindow(id)}>
                <svg width="12" height="10"><rect x="1.500" y="5.500" width="9" height="3" rx=".6" fill="#fff" stroke="#3c4250" /></svg>
              </button>
              <button type="button" className="key" aria-label={isMaximized || snap ? 'Restore Down' : 'Maximize'} title={isMaximized || snap ? 'Restore Down' : 'Maximize'} disabled={!resizable} onClick={() => store.toggleMaximize(id)}>
                {isMaximized || snap
                  ? <svg width="13" height="11" fill="#fff" stroke="#3c4250"><path d="M4.500.5h8v6h-3v-2h-5z" /><path d="M.500 3.500h8v7h-8zM3 6h3v2H3z" fillRule="evenodd" /></svg>
                  : <svg width="12" height="10" fill="#fff" stroke="#3c4250"><path d="M.500.5h11v9H.500zM3 3h6v4H3z" fillRule="evenodd" /></svg>}
              </button>
            </>
          )}
          <button type="button" className={`key x${box7 ? ' only' : ''}`} aria-label="Close" title="Close" onClick={closeKey}>
            <svg width="13" height="11" viewBox="0 0 13 11"><path d="M1 .7h3L6.500 3.400 9 .7h3L8 5.400l4.200 4.900h-3L6.500 7.300 3.800 10.300h-3L5 5.400z" fill="#fff" stroke="#4a2a28" strokeWidth=".9" strokeLinejoin="round" /></svg>
          </button>
        </div>
      </header>
      <div className={`client${glass ? ' sheer col' : ''}`}><App win={win} /></div>
    </section>
  );
};

export default memo(Window);
