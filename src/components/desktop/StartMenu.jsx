import { useEffect, useMemo, useRef, useState } from 'react';
import useDesktopStore from '../../store/useDesktopStore';
import useConfigStore from '../../store/useConfigStore';
import useWindowStore from '../../store/useWindowStore';
import { APPS, PINNED_START, canPin } from '../../data/apps';
import { PLACES } from '../../data/files';
import { portfolioData } from '../../data/portfolioData';
import { launch, openItem, openWeb } from '../../lib/launch';
import { POWER } from '../../lib/power';
import { isMove, neighbour } from '../../lib/spatial';
import { Items } from '../shared/Menu';

const FOLDER = '/assets/icons/w7/folder.png';
const all = Object.entries(APPS).filter(([, a]) => a.menu);
const TREE = [
  ...all.filter(([, a]) => a.menu === 'root').map(([id]) => id).sort((a, b) => APPS[a].title.localeCompare(APPS[b].title)),
  ...['Accessories', 'Games', 'SpicyFalcon Games'].map((name) => ({ name, items: all.filter(([, a]) => a.menu === name).map(([id]) => id).sort((a, b) => APPS[a].title.localeCompare(APPS[b].title)) })),
];
// Search looks through programs, control panel pages, projects and every file on the disk
const INDEX = [
  ...all.map(([id, a]) => ({ group: 'Programs', name: a.title, icon: a.icon, go: () => launch(id) })),
  ...[['Personalization', 'personalize', 'wallpaper background theme colour'], ['System', 'system', 'computer specs'], ['Device Manager', 'device-manager', 'hardware drivers'], ['Sound', 'sounds', 'volume audio'], ['Volume Mixer', 'mixer', 'volume'], ['Taskbar and Start Menu', 'taskbar', 'auto hide small icons combine labels pin properties'], ['Windows Mobility Center', 'mobility', 'brightness battery volume wireless display'], ['Keyboard Shortcuts', 'keys', 'keyboard keys help windows key alt tab'], ['Control Panel', 'control-panel', 'settings'], ['About Windows', 'winver', 'version']].map(([name, app, words]) => ({ group: 'Control Panel', name, words, icon: APPS[app].icon, go: () => launch(app) })),
  { group: 'Programs', name: 'On-Screen Keyboard', words: 'osk type ease of access', icon: '/assets/icons/w7/config.png', go: () => useDesktopStore.setState({ osk: true }) },
  ...portfolioData.projects.map((p) => ({ group: 'Projects', name: p.name, words: `${p.type} ${p.tags.join(' ')}`, icon: p.icon, go: () => openItem({ name: p.name, icon: p.icon, project: p.id }) })),
  ...Object.entries(PLACES).filter(([id]) => !['projects', 'games', 'mygames', 'libraries'].includes(id)).flatMap(([, place]) => (place.items || []).filter((i) => i.type !== 'File folder' && !(i.app && i.type === 'Application' && !i.egg)).map((i) => ({ group: 'Files', name: i.name, icon: i.icon, go: () => openItem(i) }))),
].filter((x, i, list) => list.findIndex((y) => y.group === x.group && y.name === x.name) === i);

const StartMenu = () => {
  const username = useConfigStore((s) => s.username);
  const powerButton = useConfigStore((s) => s.powerButton);
  const { closeStart } = useDesktopStore.getState();
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [open, setOpen] = useState(null);
  const [at, setAt] = useState(0);
  const [more, setMore] = useState(false);
  const [hover, setHover] = useState(null);
  const input = useRef(null);
  const menu = useRef(null);
  useEffect(() => { input.current?.focus({ preventScroll: true }); }, []);

  const hits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return INDEX.filter((x) => x.name.toLowerCase().includes(q) || x.words?.toLowerCase().includes(q))
      .sort((a, b) => ['Programs', 'Control Panel', 'Projects', 'Files'].indexOf(a.group) - ['Programs', 'Control Panel', 'Projects', 'Files'].indexOf(b.group)).slice(0, 14);
  }, [query]);
  const go = (fn) => { closeStart(); fn(); };
  const keys = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setAt((i) => Math.min(hits.length - 1, i + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setAt((i) => Math.max(0, i - 1)); }
    // Without this the same Enter lands in whatever opens and answers it
    if (e.key === 'Enter') { e.preventDefault(); if (hits[at]) go(hits[at].go); else if (query.trim()) go(() => launch('ie', { url: query })); }
    if (e.key === 'Escape') { if (query) setQuery(''); else closeStart(); }
  };
  // Right-click a program: keep it on the taskbar, or take it off
  const pinMenu = (id) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!canPin(id)) return;
    const { pins, pin, unpin } = useConfigStore.getState();
    const on = pins.includes(id);
    useDesktopStore.getState().openMenu({ x: e.clientX, y: e.clientY, over: true, items: [{ label: 'Open', bold: true, action: () => go(() => launch(id)) }, '-', { label: on ? 'Unpin from Taskbar' : 'Pin to Taskbar', action: () => (on ? unpin(id) : pin(id)) }] });
  };
  const small = (id, pad = 0) => <button key={id} type="button" onContextMenu={pinMenu(id)} className="sitem small" style={{ paddingLeft: 6 + pad }} onClick={() => go(() => launch(id))}><img src={APPS[id].icon} alt="" /><span className="clip">{APPS[id].title}</span></button>;
  const place = (path) => () => launch('explorer', { path });
  const right = [
    [username, place('user'), '/assets/icons/w7/user.png'], ['Documents', place('documents'), '/assets/icons/w7/documents.png'], ['Pictures', place('pictures'), '/assets/icons/w7/pictures.png'], ['Music', place('music'), '/assets/icons/w7/music-folder.png'], null,
    ['My Projects', place('projects'), '/assets/icons/w7/folder-open.png'], ['Games', place('games'), '/assets/icons/games.png'], ['Computer', place('computer'), '/assets/icons/computer.png'], null,
    ['Control Panel', () => launch('control-panel'), '/assets/icons/control-panel.png'], ['GitHub', () => openWeb(portfolioData.personal.github), '/assets/icons/network.png'], ['LinkedIn', () => openWeb(portfolioData.personal.linkedin), '/assets/icons/network.png'],
    ['Help and Support', () => launch('ie', { url: 'spicy://help' }), '/assets/icons/w7/help.png'],
  ];
  // Arrow keys walk through both columns; a letter goes straight back to the search box
  const walk = (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const inBox = e.target === input.current;
    if (isMove(e.key) && (!inBox || (!query && e.key !== 'Home' && e.key !== 'End'))) {
      e.preventDefault();
      const list = [...menu.current.querySelectorAll('.start-left button, .slink, .shut > button')];
      const next = neighbour(inBox ? list : [...list, input.current], document.activeElement, inBox && e.key === 'ArrowDown' ? 'Home' : e.key);
      next?.focus();
      next?.scrollIntoView({ block: 'nearest' });
    } else if (!inBox && e.key.length === 1 && e.key !== ' ') input.current.focus();
    else if (!inBox && e.key === 'Escape') closeStart();
  };
  let last = null;

  return (
    <nav ref={menu} className="start" aria-label="Start menu" onKeyDown={walk} onPointerDown={(e) => { e.stopPropagation(); useDesktopStore.getState().closeMenu(); if (!e.target.closest('.shut')) setMore(false); }} onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); }}>
      <div className="start-left">
        <div className="start-list">
          {query.trim() ? (
            hits.length ? hits.map((h, i) => {
              const head = h.group !== last; last = h.group;
              return (
                <div key={`${h.group}${h.name}`}>
                  {head && <div className="ghead" style={{ margin: '6px 4px 3px', fontSize: 12 }}>{h.group} ({hits.filter((x) => x.group === h.group).length})</div>}
                  <button type="button" className={`sitem small${i === at ? ' on' : ''}`} onPointerEnter={() => setAt(i)} onClick={() => go(h.go)}><img src={h.icon} alt="" /><span className="clip">{h.name}</span></button>
                </div>
              );
            }) : <div style={{ padding: '10px 6px', color: '#555' }}>No items match your search.<br /><button type="button" className="linky" style={{ marginTop: 8 }} onClick={() => go(() => launch('ie', { url: query }))}>Search the web for &quot;{query}&quot;</button></div>
          ) : showAll ? TREE.map((x) => (typeof x === 'string' ? small(x) : (
            <div key={x.name}>
              <button type="button" className="sitem small" onClick={() => setOpen(open === x.name ? null : x.name)}><img src={FOLDER} alt="" />{x.name}</button>
              {open === x.name && x.items.map((id) => small(id, 14))}
            </div>
          ))) : PINNED_START.map((id) => (
            <button key={id} type="button" className="sitem" onContextMenu={pinMenu(id)} onClick={() => go(() => launch(id))}><img src={APPS[id].icon} alt="" /><span>{APPS[id].title}</span></button>
          ))}
        </div>
        {!query.trim() && (
          <div className="start-all">
            <button type="button" className="sitem small" style={{ minHeight: 25 }} onClick={() => setShowAll(!showAll)}>
              <span style={{ width: 16, textAlign: 'center' }}>{showAll ? '◂' : '▸'}</span>{showAll ? 'Back' : 'All Programs'}
            </button>
          </div>
        )}
        <div className="start-search">
          <div className="search">
            <input ref={input} value={query} placeholder="Search programs and files" aria-label="Search programs and files" onChange={(e) => { setQuery(e.target.value); setAt(0); }} onKeyDown={keys} />
            <Magnifier />
          </div>
        </div>
      </div>
      <div className="start-right" onPointerLeave={() => setHover(null)}>
        <div className="start-user"><img src={hover || '/assets/my-logo.png'} alt="" style={hover ? { objectFit: 'contain', boxShadow: 'none' } : undefined} /></div>
        {right.map((r, i) => (r ? <button key={r[0]} type="button" className="slink" onPointerEnter={() => setHover(r[2])} onClick={() => go(r[1])}>{r[0]}</button> : <div key={i} className="slink-sep" />))}
        <div className="shut">
          <button type="button" onClick={() => go(POWER[powerButton][1])}>{POWER[powerButton][0]}</button>
          <button type="button" aria-label="More shut down options" onClick={() => setMore(!more)}><svg width="5" height="8"><path d="M0 0l5 4-5 4z" fill="#fff" /></svg></button>
          {more && (
            <div className="menu" role="menu">
              <Items onDone={closeStart} onClose={() => setMore(false)} keys first items={[
                { label: 'Switch user', action: POWER.lock[1] },
                ...['off', 'logoff', 'lock'].filter((id) => id !== powerButton).map((id) => ({ label: POWER[id][0], action: POWER[id][1] })), '-',
                ...['restart', 'sleep'].filter((id) => id !== powerButton).map((id) => ({ label: POWER[id][0], action: POWER[id][1] })), '-',
                { label: 'Close every window', off: !useWindowStore.getState().windows.length, action: () => useWindowStore.getState().closeAll() },
              ]} />
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export const Magnifier = () => <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="#4a7ebb" strokeWidth="1.700"><circle cx="8" cy="5" r="3.700" /><path d="M5.300 7.700L1 12" strokeLinecap="round" /></svg>;
export default StartMenu;
