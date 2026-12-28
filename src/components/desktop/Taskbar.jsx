import { useEffect, useMemo, useRef, useState } from 'react';
import useWindowStore from '../../store/useWindowStore';
import useDesktopStore from '../../store/useDesktopStore';
import { APPS, PINNED_TASKBAR, iconOf } from '../../data/apps';
import { portfolioData } from '../../data/portfolioData';
import { launch } from '../../lib/launch';
import { Items } from '../shared/Menu';
import { isMove, neighbour } from '../../lib/spatial';
import Thumb from './Thumb';
import Tray from './Tray';

const web = (url) => () => window.open(url, '_blank', 'noopener,noreferrer');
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

const Task = ({ app, wins, panel, setPanel }) => {
  const def = APPS[app];
  const { activeWindowId, focusWindow, minimizeWindow, restoreWindow, closeWindow, setPeek } = useWindowStore.getState();
  const active = useWindowStore((s) => wins.some((w) => w.id === s.activeWindowId));
  const ref = useRef(null);
  const timer = useRef(null);
  const icon = wins.length === 1 && ['project', 'gta'].includes(app) ? iconOf(wins[0]) : def.icon;

  const spot = (width) => {
    const r = ref.current.getBoundingClientRect();
    return Math.max(4, Math.min(window.innerWidth - width - 4, r.left + r.width / 2 - width / 2));
  };
  const click = () => {
    clearTimeout(timer.current);
    if (!wins.length) { setPanel(null); launch(app); return; }
    if (wins.length > 1) { setPanel({ app, kind: 'thumbs', left: spot(188 * wins.length + 14) }); return; }
    const [w] = wins;
    setPanel(null);
    if (w.isMinimized) restoreWindow(w.id);
    else if (activeWindowId === w.id || useWindowStore.getState().activeWindowId === w.id) minimizeWindow(w.id);
    else focusWindow(w.id);
  };
  const enter = () => {
    clearTimeout(timer.current);
    if (!wins.length) { if (panel) setPanel(null); return; }
    timer.current = setTimeout(() => setPanel((p) => (p?.kind === 'jump' ? p : { app, kind: 'thumbs', left: spot(188 * wins.length + 14) })), panel?.kind === 'thumbs' ? 60 : 420);
  };
  const jump = (e) => {
    e.preventDefault();
    e.stopPropagation();
    clearTimeout(timer.current);
    setPeek(null);
    useDesktopStore.getState().dismiss();
    setPanel({ app, kind: 'jump', left: spot(236) });
  };
  const [head, list] = JUMPS[app] || [];
  const working = wins.find((w) => w.progress > 0 && w.progress < 100);

  return (
    <>
      <button
        ref={ref} type="button" data-app={app} aria-label={wins[0]?.title || def.title} title={wins.length ? undefined : def.title}
        className={`task${wins.length ? ' open' : ''}${active ? ' active' : ''}${wins.length > 1 ? ' many' : ''}${wins.some((w) => w.flash) ? ' flash' : ''}${PINNED_TASKBAR.includes(app) ? '' : ' guest'}`}
        style={{ '--hue': def.hue || '150 200 255' }}
        onPointerDown={(e) => e.stopPropagation()} onClick={click} onContextMenu={jump} onPointerEnter={enter} onPointerLeave={() => clearTimeout(timer.current)}
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`); }}
      >
        {working && <i className="task-bar" style={{ width: `${working.progress}%` }} />}
        <img src={icon} alt="" />
      </button>
      {panel?.app === app && panel.kind === 'thumbs' && wins.length > 0 && (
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
      {panel?.app === app && panel.kind === 'jump' && (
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
  const bar = useRef(null);
  const leave = useRef(null);

  useEffect(() => {
    const away = (e) => { if (!bar.current?.contains(e.target)) { setPanel(null); setPeek(null); } };
    window.addEventListener('pointerdown', away, true);
    return () => window.removeEventListener('pointerdown', away, true);
  }, [setPeek]);

  const groups = useMemo(() => {
    const open = windows.filter((w) => !w.closing && !['dialog', 'shutdown'].includes(w.app) && APPS[w.app]);
    const order = [...PINNED_TASKBAR, ...open.map((w) => w.app)];
    return [...new Set(order)].map((app) => [app, open.filter((w) => w.app === app)]);
  }, [windows]);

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
      { label: 'Properties', action: () => launch('personalize') },
    ] });
  };

  return (
    <footer
      ref={bar} className="taskbar" aria-label="Taskbar"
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
      <div className="tasks">
        {groups.map(([app, wins]) => <Task key={app} app={app} wins={wins} panel={panel} setPanel={setPanel} />)}
      </div>
      <Tray />
      <button
        type="button" className="peek-strip" aria-label="Show desktop" title="Show desktop"
        onPointerEnter={() => setPeek('desktop')} onPointerLeave={() => setPeek(null)} onClick={toggleDesktop}
      />
    </footer>
  );
};
export default Taskbar;
