import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import useWindowStore from '../../store/useWindowStore';
import useDesktopStore from '../../store/useDesktopStore';
import useConfigStore from '../../store/useConfigStore';
import { APPS, canPin, iconOf } from '../../data/apps';
import { portfolioData } from '../../data/portfolioData';
import { launch, openWeb } from '../../lib/launch';
import { Items } from '../shared/Menu';
import { isMove, neighbour } from '../../lib/spatial';
import Thumb from './Thumb';
import Tray from './Tray';

const web = (url) => () => openWeb(url);
// What each program offers when its button is right-clicked
const JUMPS = {
  ie: ['Frequent', () => [
    ['Classic portfolio', web('https://spicyfalcon619.github.io')], ['Nestly', web('https://nestly-core.vercel.app')], ['Otium', web('https://otium-library.vercel.app')],
    ['The retro web', () => launch('ie', { url: 'spicy://home' })],
  ]],
  explorer: ['Frequent', () => ['projects', 'documents', 'downloads', 'recycle'].map((p) => [{ projects: 'My Projects', documents: 'Documents', downloads: 'Downloads', recycle: 'Recycle Bin' }[p], () => launch('explorer', { path: p })])],
  portfolio: ['Sections', () => ['about', 'projects', 'skills', 'education'].map((s) => [s[0].toUpperCase() + s.slice(1), () => launch('portfolio', { section: s })])],
  'media-player': ['Tracks', () => ['Not Kalimba', 'Monsoon on a Tin Roof', 'Startup, Extended', 'Boss Level (8-bit)'].map((t, i) => [t, () => launch('media-player', { track: i })])],
  spicetify: ['Tasks', () => [['Open the playlist in Spotify', web('https://open.spotify.com/playlist/0ySxXCcrWyvr4ZLiPDR5JD')]]],
  pdf: ['Links', () => [['GitHub', web(portfolioData.personal.github)], ['LinkedIn', web(portfolioData.personal.linkedin)]]],
};

// One button. `id` tells it from others of the same program when they are not combined.
const Task = ({ id, app, wins, panel, setPanel, label, grab, dragged }) => {
  const def = APPS[app];
  const { activeWindowId, focusWindow, minimizeWindow, restoreWindow, closeWindow, setPeek } = useWindowStore.getState();
  const pinned = useConfigStore((s) => s.pins.includes(app));
  const { pin, unpin } = useConfigStore.getState();
  const active = useWindowStore((s) => wins.some((w) => w.id === s.activeWindowId));
  const ref = useRef(null);
  const timer = useRef(null);
  const icon = wins.length === 1 && ['project', 'gta'].includes(app) ? iconOf(wins[0]) : def.icon;

  const spot = (width) => {
    const r = ref.current.getBoundingClientRect();
    return Math.max(4, Math.min(window.innerWidth - width - 4, r.left + r.width / 2 - width / 2));
  };
  const click = (e) => {
    clearTimeout(timer.current);
    if (dragged()) return;
    if (!wins.length || e.shiftKey) { setPanel(null); launch(app); return; }
    if (wins.length > 1) { setPanel({ id, kind: 'thumbs', left: spot(188 * wins.length + 14) }); return; }
    const [w] = wins;
    setPanel(null);
    if (w.isMinimized) restoreWindow(w.id);
    else if (activeWindowId === w.id || useWindowStore.getState().activeWindowId === w.id) minimizeWindow(w.id);
    else focusWindow(w.id);
  };
  const enter = () => {
    clearTimeout(timer.current);
    if (!wins.length) { if (panel) setPanel(null); return; }
    timer.current = setTimeout(() => setPanel((p) => (p?.kind === 'jump' ? p : { id, kind: 'thumbs', left: spot(188 * wins.length + 14) })), panel?.kind === 'thumbs' ? 60 : 420);
  };
  const jump = (e) => {
    e.preventDefault();
    e.stopPropagation();
    clearTimeout(timer.current);
    setPeek(null);
    useDesktopStore.getState().dismiss();
    setPanel({ id, kind: 'jump', left: spot(236) });
  };
  const [head, list] = JUMPS[app] || [];
  const working = wins.find((w) => w.progress > 0 && w.progress < 100);

  return (
    <>
      <button
        ref={ref} type="button" data-app={app} data-wins={wins.map((w) => w.id).join(' ')} aria-label={wins[0]?.title || def.title} title={wins.length ? undefined : def.title}
        className={`task${wins.length ? ' open' : ''}${active ? ' active' : ''}${wins.length > 1 ? ' many' : ''}${wins.some((w) => w.flash) ? ' flash' : ''}${pinned ? '' : ' guest'}${label && wins.length ? ' named' : ''}`}
        style={{ '--hue': def.hue || '150 200 255' }}
        onPointerDown={(e) => { e.stopPropagation(); grab(e, app, jump); }} onClick={click} onAuxClick={(e) => { if (e.button === 1) { setPanel(null); launch(app); } }} onContextMenu={jump} onPointerEnter={enter} onPointerLeave={() => clearTimeout(timer.current)}
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`); }}
      >
        {working && <i className="task-bar" style={{ width: `${working.progress}%` }} />}
        <img src={icon} alt="" />
        {label && wins.length > 0 && <span className="clip">{wins.length > 1 ? def.title : wins[0].title}</span>}
      </button>
      {panel?.id === id && panel.kind === 'thumbs' && wins.length > 0 && (
        <div className="thumbs" style={{ left: panel.left }} onPointerDown={(e) => e.stopPropagation()}>
          {wins.map((w) => (
            <div
              key={w.id} className="thumb" onPointerEnter={() => setPeek(w.id)} onPointerLeave={() => setPeek(null)}
              onClick={() => { setPeek(null); setPanel(null); if (w.isMinimized) restoreWindow(w.id); else focusWindow(w.id); }}
            >
              <div className="thumb-title"><img src={iconOf(w)} alt="" /><span className="clip">{w.title}</span></div>
              <Thumb id={w.id} />
              <button type="button" className="thumb-x" aria-label={`Close ${w.title}`} onClick={(e) => { e.stopPropagation(); setPeek(null); closeWindow(w.id); if (wins.length === 1) setPanel(null); }}>
                <svg width="9" height="9"><path d="M1 1l7 7M8 1L1 8" stroke="#fff" strokeWidth="1.800" /></svg>
              </button>
            </div>
          ))}
        </div>
      )}
      {panel?.id === id && panel.kind === 'jump' && (
        <div className="jump" style={{ left: panel.left }} onPointerDown={(e) => e.stopPropagation()} onContextMenu={(e) => e.preventDefault()}>
          {list && (
            <div className="jump-list">
              <h3>{head}</h3>
              <Items items={list().map(([label, action]) => ({ label, action, icon: def.icon }))} onDone={() => setPanel(null)} />
            </div>
          )}
          <div className="jump-foot">
            <Items
              onDone={() => setPanel(null)}
              items={[{ label: def.title, icon: def.icon, action: () => launch(app) },
                canPin(app) && { label: pinned ? 'Unpin this program from taskbar' : 'Pin this program to taskbar', icon: '/assets/icons/w7/run.png', action: () => { if (pinned) unpin(app); else { useConfigStore.setState({ barOrder: [...new Set([...document.querySelectorAll('.task')].map((n) => n.dataset.app))] }); pin(app); } } },
                wins.length > 0 && { label: wins.length > 1 ? 'Close all windows' : 'Close window', icon: '/assets/icons/w7/close.png', action: () => wins.forEach((w) => closeWindow(w.id)) }]}
            />
          </div>
        </div>
      )}
    </>
  );
};

const Taskbar = () => {
  const windows = useWindowStore((s) => s.windows);
  const start = useDesktopStore((s) => s.start);
  const { toggleStart, openMenu, dismiss } = useDesktopStore.getState();
  const { setPeek, toggleDesktop, arrange, setFlip3d } = useWindowStore.getState();
  const [panel, setPanel] = useState(null); // one preview or jump list at a time
  const [held, setHeld] = useState(false); // the keyboard is on the taskbar
  const bar = useRef(null);
  const leave = useRef(null);

  useEffect(() => {
    const away = (e) => { if (!bar.current?.contains(e.target)) { setPanel(null); setPeek(null); setHeld(false); } };
    window.addEventListener('pointerdown', away, true);
    return () => window.removeEventListener('pointerdown', away, true);
  }, [setPeek]);

  const { pins, barOrder, barLabels, barHides, barSmall, peek, set } = useConfigStore();
  const [wide, setWide] = useState(() => window.innerWidth);
  useEffect(() => { const f = () => setWide(window.innerWidth); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);

  const apps = useMemo(() => {
    const open = windows.filter((w) => !w.closing && !['dialog', 'shutdown'].includes(w.app) && APPS[w.app]);
    const all = [...new Set([...pins, ...open.map((w) => w.app)])].filter((app) => APPS[app]);
    const place = (app) => { const i = barOrder.indexOf(app); return i < 0 ? Infinity : i; };
    return all.map((app, i) => [app, i]).sort(([a, i], [b, j]) => (place(a) === place(b) ? i - j : place(a) - place(b))).map(([app]) => [app, open.filter((w) => w.app === app)]);
  }, [windows, pins, barOrder]);

  // A program that left the taskbar comes back at the end, not where it once was
  useEffect(() => { const here = barOrder.filter((a) => apps.some(([app]) => app === a)); if (here.length < barOrder.length) set({ barOrder: here }); }, [apps, barOrder, set]);

  // Windows with names on their buttons stand apart until the taskbar is full; then the largest group folds first
  const buttons = useMemo(() => {
    const fold = new Set();
    const list = () => apps.flatMap(([app, wins]) => (wins.length < 2 || fold.has(app) ? [[app, app, wins]] : wins.map((w) => [w.id, app, [w]])));
    if (barLabels === 'never') return apps.map(([app, wins]) => [app, app, wins]);
    if (barLabels === 'room') {
      const spare = wide - 330;
      const most = [...apps].filter(([, w]) => w.length > 1).sort((a, b) => b[1].length - a[1].length);
      while (most.length && list().reduce((n, [, , w]) => n + (w.length ? 164 : barSmall ? 38 : 62), 0) > spare) fold.add(most.shift()[0]);
    }
    return list();
  }, [apps, barLabels, wide, barSmall]);

  /* ----- drag a button along the bar; pull it up for its jump list ----- */
  const row = useRef(null);
  const drag = useRef(null);
  const spots = useRef(new Map());
  const follow = () => {
    const d = drag.current;
    if (d?.moved) d.el.style.transform = `translateX(${d.x - d.hold - bar.current.getBoundingClientRect().left - d.el.offsetLeft}px)`;
  };
  // The buttons that had to make room slide to their new place
  useLayoutEffect(() => {
    follow();
    for (const el of row.current.querySelectorAll('.task')) {
      const was = spots.current.get(el);
      if (drag.current?.moved && was !== undefined && was !== el.offsetLeft && el !== drag.current.el) el.animate([{ transform: `translateX(${was - el.offsetLeft}px)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
      spots.current.set(el, el.offsetLeft);
    }
  });
  const grab = (e, app, jump) => {
    if (e.button !== 0) return;
    const el = e.currentTarget;
    const d = { app, el, sx: e.clientX, sy: e.clientY, x: e.clientX, hold: e.clientX - el.getBoundingClientRect().left, moved: false };
    drag.current = d;
    const move = (m) => {
      const across = Math.abs(m.clientX - d.sx);
      if (!d.moved && d.sy - m.clientY > 24 && across < 20) { up(); d.moved = true; jump(m); setTimeout(() => { d.moved = false; }); return; }
      if (!d.moved && across < 7) return;
      if (!d.moved) { d.moved = true; el.classList.add('dragged'); setPanel(null); }
      d.x = m.clientX;
      follow();
      const box = el.getBoundingClientRect();
      const mid = box.left + box.width / 2;
      const left = bar.current.getBoundingClientRect().left;
      const others = [...row.current.querySelectorAll('.task')].filter((n) => n !== el);
      const order = [];
      let placed = false;
      for (const n of others) {
        if (!placed && mid < left + n.offsetLeft + n.offsetWidth / 2) { order.push(app); placed = true; }
        order.push(n.dataset.app);
      }
      if (!placed) order.push(app);
      const next = [...new Set(order.filter((a, i) => a !== app || order.indexOf(a) === i))];
      const now = [...new Set([...row.current.querySelectorAll('.task')].map((n) => n.dataset.app))];
      if (next.join() !== now.join()) set({ barOrder: next });
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (!d.moved) return;
      el.classList.remove('dragged');
      const from = el.style.transform;
      el.style.transform = '';
      el.animate([{ transform: from }, { transform: 'none' }], { duration: 140, easing: 'ease-out' });
      setTimeout(() => { d.moved = false; }); // after the click that ends the drag
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  const dragged = () => !!drag.current?.moved;

  /* ----- a hidden taskbar comes up when it is needed ----- */
  const { flyout, balloon, menu: anyMenu } = useDesktopStore();
  const calls = windows.some((w) => w.flash);
  const up = !barHides || held || start || flyout || balloon || panel || anyMenu?.up || calls;

  const menu = (e) => {
    e.preventDefault();
    setPanel(null);
    const any = windows.some((w) => !w.isMinimized);
    openMenu({ x: e.clientX, y: e.clientY, up: true, items: [
      { label: 'Cascade windows', off: !any, action: () => arrange('cascade') },
      { label: 'Show windows stacked', off: !any, action: () => arrange('stacked') },
      { label: 'Show windows side by side', off: !any, action: () => arrange('side') },
      { label: 'Show the desktop', action: toggleDesktop },
      { label: 'Switch between windows', off: !windows.length, action: () => setFlip3d(true) }, '-',
      { label: 'Start Task Manager', action: () => launch('task-manager') }, '-',
      { label: 'Properties', action: () => launch('taskbar') },
    ] });
  };

  return (
    <footer
      ref={bar} className={`taskbar${up ? '' : ' down'}`} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)} aria-label="Taskbar"
      onPointerDown={(e) => { if (e.target === e.currentTarget || e.target.classList.contains('tasks')) { dismiss(); setPanel(null); } e.stopPropagation(); }}
      onContextMenu={menu}
      onKeyDown={(e) => {
        if (!isMove(e.key) || e.ctrlKey || e.altKey || e.target.closest('.flyout, .thumbs, .jump, .menu')) return;
        e.preventDefault();
        const list = [...bar.current.querySelectorAll('.orb, .task, .tray-btn, .clock, .peek-strip')];
        neighbour(list, document.activeElement, e.key)?.focus();
      }}
      onPointerEnter={() => clearTimeout(leave.current)}
      onPointerLeave={() => { leave.current = setTimeout(() => { setPanel((p) => (p?.kind === 'jump' ? p : null)); setPeek(null); }, 260); }}
    >
      <button type="button" className={`orb${start ? ' on' : ''}`} aria-label="Start" title={start ? undefined : 'Start'} onPointerDown={(e) => e.stopPropagation()} onClick={() => { setPanel(null); toggleStart(); }}>
        <img src="/assets/start.png" alt="" />
      </button>
      <div className="tasks" ref={row}>
        {buttons.map(([id, app, wins]) => <Task key={id} id={id} app={app} wins={wins} panel={panel} setPanel={setPanel} label={barLabels !== 'never'} grab={grab} dragged={dragged} />)}
      </div>
      <Tray />
      <button
        type="button" className="peek-strip" aria-label="Show desktop" title="Show desktop"
        onPointerEnter={() => peek && setPeek('desktop')} onPointerLeave={() => setPeek(null)} onClick={toggleDesktop}
      />
    </footer>
  );
};
export default Taskbar;
