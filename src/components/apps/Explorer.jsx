import { useEffect, useMemo, useRef, useState } from 'react';
import useWindowStore from '../../store/useWindowStore';
import useDesktopStore from '../../store/useDesktopStore';
import { PLACES, TRASH } from '../../data/files';
import { useDesktopItems } from '../../lib/desktopItems';
import { launch, message, openItem } from '../../lib/launch';
import { emptyBin, runEgg } from '../../lib/eggs';
import { play } from '../../lib/sounds';
import { copyFiles, deny, pasteFiles } from '../../lib/files';
import { used } from '../../lib/keys';
import { isMove, makeFinder, neighbour } from '../../lib/spatial';
import { typingIn } from '../../lib/typing';
import { Magnifier } from '../desktop/StartMenu';

const W = '/assets/icons/w7/';
const TREE = [
  ['Favorites', '/assets/icons/w7/folder.png', null, [['desktop', 'Desktop', `${W}desktop.png`], ['downloads', 'Downloads', `${W}downloads.png`], ['projects', 'My Projects', `${W}folder-open.png`]]],
  ['Libraries', '/assets/icons/explorer.png', 'libraries', [['documents', 'Documents', `${W}documents.png`], ['music', 'Music', `${W}music-folder.png`], ['pictures', 'Pictures', `${W}pictures.png`], ['videos', 'Videos', `${W}videos.png`]]],
  ['Computer', '/assets/icons/computer.png', 'computer', [['c', 'Local Disk (C:)', '/assets/icons/drive-windows.png'], ['projects', 'Projects (P:)', '/assets/icons/drive-windows.png'], ['pendrive', 'PENDRIVE (F:)', '/assets/icons/drive-windows.png']]],
  ['Network', '/assets/icons/network.png', 'network', []],
];
const VIEWS = ['large', 'tiles', 'list', 'details'];
const Arrow = ({ flip }) => <svg width="13" height="12" style={flip ? { transform: 'scaleX(-1)' } : undefined}><path d="M6 1L1 6l5 5V7.700h6V4.300H6z" fill="#fff" stroke="#1b3a66" strokeWidth=".7" /></svg>;
const Drop = () => <span className="drop">▼</span>;

const Explorer = ({ windowData }) => {
  const [hist, setHist] = useState([windowData.appData?.path || 'computer']);
  const [at, setAt] = useState(0);
  const [view, setView] = useState(null);
  const [on, setOn] = useState(null);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState(null);
  const [typing, setTyping] = useState(null);
  const root = useRef(null);
  const search = useRef(null);
  const [finder] = useState(makeFinder);
  const path = hist[at];
  const place = PLACES[path] || PLACES.computer;
  const { desktop, binned } = useDesktopItems();
  const { trash } = useDesktopStore();
  const desk = useDesktopStore.getState();
  const inBin = place.live === 'recycle';

  const go = (to) => { setHist([...hist.slice(0, at + 1), to]); setAt(at + 1); setView(null); setOn(null); setQuery(''); setSort(null); setTyping(null); };
  const step = (d) => { play('click'); setAt(at + d); setOn(null); setQuery(''); setView(null); };
  const open = (item) => {
    if (inBin) { launch('notepad', { text: item.text ?? `${item.name} is in the Recycle Bin.\n\nRestore it to use it again.` }, { title: `${item.name} - Notepad` }); return; }
    if (item.egg) { play('click'); runEgg(item.egg, item, go); return; }
    openItem(item, go);
  };

  // A second click on "Documents" anywhere reuses this window's title
  useEffect(() => { useWindowStore.getState().updateWindowTitle(windowData.id, place.title); useWindowStore.getState().patchWindow(windowData.id, { icon: place.icon || `${W}folder.png` }); }, [windowData.id, place]);
  const wanted = windowData.appData?.path;
  useEffect(() => { if (wanted && wanted !== hist[0]) { setHist([wanted]); setAt(0); } }, [wanted]); // eslint-disable-line react-hooks/exhaustive-deps

  const groups = useMemo(() => {
    const base = place.groups || [{ items: place.live === 'desktop' ? desktop : inBin ? [...TRASH.filter((t) => trash.includes(t.id)), ...binned.map((b) => ({ ...b, inBin: true }))] : place.items }];
    const q = query.trim().toLowerCase();
    return base.map((g) => {
      let items = q ? g.items.filter((i) => i.name.toLowerCase().includes(q) || i.about?.toLowerCase().includes(q)) : g.items;
      if (sort) items = [...items].sort((a, b) => String(a[sort.by] || '').localeCompare(String(b[sort.by] || ''), 'en', { numeric: true }) * (sort.down ? -1 : 1));
      return { ...g, items };
    }).filter((g) => g.items.length);
  }, [place, desktop, binned, trash, inBin, query, sort]);
  const count = groups.reduce((n, g) => n + g.items.length, 0);
  const item = groups.flatMap((g) => g.items).find((i) => i.id === on);
  const shown = view || place.view || (path === 'user' ? 'tiles' : 'details');

  const crumbs = [];
  for (let p = path; p; p = PLACES[p]?.parent) crumbs.unshift(p);

  const restore = (i) => { play('restore'); desk.restoreFile(i.id); setOn(null); };
  const itemMenu = (e, i) => {
    e.preventDefault(); e.stopPropagation(); setOn(i.id);
    desk.openMenu({ x: e.clientX, y: e.clientY, items: inBin
      ? [{ label: 'Restore', bold: true, action: () => restore(i) }, '-', { label: 'Open', action: () => open(i) }]
      : [{ label: 'Open', bold: true, action: () => open(i) }, i.to && { label: 'Open in new window', action: () => launch('explorer', { path: i.to }) }, '-',
        { label: 'Copy', short: 'Ctrl+C', off: i.id === 'recycle-bin', action: () => copyFiles([i]) }, '-',
        { label: 'Delete', short: 'Del', action: () => remove(i) }, '-',
        { label: 'Properties', short: 'Alt+Enter', action: () => about(i) }] });
  };
  const spaceMenu = (e) => {
    e.preventDefault(); e.stopPropagation();
    desk.openMenu({ x: e.clientX, y: e.clientY, items: [
      { label: 'View', sub: [['Large icons', 'large'], ['List', 'list'], ['Details', 'details'], ['Tiles', 'tiles']].map(([label, v]) => ({ label, mark: shown === v && 'dot', action: () => setView(v) })) },
      { label: 'Sort by', sub: [['Name', 'name'], ['Date modified', 'date'], ['Type', 'type'], ['Size', 'size']].map(([label, by]) => ({ label, mark: sort?.by === by && 'dot', action: () => setSort({ by }) })) },
      { label: 'Refresh', action: () => setQuery('') }, '-', { label: 'Paste', short: 'Ctrl+V', off: !useDesktopStore.getState().clip || inBin, action: paste }, inBin && { label: 'Empty Recycle Bin', off: !count, action: emptyBin },
    ] });
  };
  const remove = (i) => (path === 'desktop' && i.id !== 'recycle-bin' ? (play('recycle'), desk.throwAway([i.id]))
    : path === 'system32' ? runEgg('sysfile', i) : message({ title: 'File Access Denied', icon: 'shield', main: 'You need permission to perform this action', text: `You require permission from SpicyFalcon to make changes to:\n${i.name}`, buttons: ['Try Again', 'Cancel'] }));
  const about = (i) => message({ title: `${i.name} Properties`, icon: 'info', main: i.name, text: `Type of file:  ${i.type}${i.size ? `\nSize:  ${i.size}` : ''}\nLocation:  ${place.path}${i.date ? `\nModified:  ${i.date}` : ''}` });
  const paste = () => (path === 'desktop' ? pasteFiles() : deny(place.title));

  const keys = (e) => {
    // Every folder window hears the keys; only the one in front answers
    const win = root.current?.closest('.win:not(.idle):not(.min)');
    if (!win || e.defaultPrevented || !(win.contains(e.target) || e.target === document.body)) return;
    if (e.ctrlKey && !e.altKey && ['e', 'f'].includes(e.key.toLowerCase())) { e.preventDefault(); used('find'); search.current.focus(); return; }
    if ((e.altKey && e.key === 'd') || (e.ctrlKey && e.key === 'l') || e.key === 'F4') { e.preventDefault(); setTyping(place.path); return; }
    if (e.altKey && !e.ctrlKey && /^Arrow(Left|Right|Up)$/.test(e.key)) {
      e.preventDefault();
      used(e.key === 'ArrowUp' ? 'up' : 'back');
      if (e.key === 'ArrowLeft' && at) step(-1);
      if (e.key === 'ArrowRight' && at < hist.length - 1) step(1);
      if (e.key === 'ArrowUp' && place.parent) go(place.parent);
      return;
    }
    const list = [...root.current.querySelectorAll('.files [data-item]')];
    const pick = (n) => { if (!n) return; n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' }); setOn(n.dataset.item); };
    if (typingIn()) { if (e.target === search.current && e.key === 'ArrowDown') { e.preventDefault(); pick(list[0]); } return; }
    if (e.altKey && e.key === 'Enter' && item) { e.preventDefault(); used('props'); about(item); return; }
    if (e.key === 'Backspace') { e.preventDefault(); used('back'); if (at) step(-1); return; }
    if (e.key === 'Delete' && item && !inBin) { used('delete'); remove(item); return; }
    if (e.ctrlKey && !e.altKey && e.key === 'c') { if (item && !window.getSelection().toString()) { copyFiles([item]); used('copy'); } return; }
    if (e.ctrlKey && !e.altKey && e.key === 'v') { e.preventDefault(); used('paste'); paste(); return; }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (isMove(e.key)) {
      if (e.target.closest('.tree, .nav, .cmdbar') && !/Up|Down/.test(e.key)) return;
      e.preventDefault();
      used('arrows');
      const inTree = e.target.closest('.tree');
      if (inTree) neighbour([...inTree.querySelectorAll('button')], e.target, e.key)?.focus();
      else pick(neighbour(list, list.find((n) => n.dataset.item === on), e.key));
    } else if (/^[\p{L}\p{N}]$/u.test(e.key)) {
      const i = finder(e.key, list.map((n) => n.dataset.name), list.findIndex((n) => n.dataset.item === on));
      if (i >= 0) { used('letter'); pick(list[i]); }
    }
  };
  const heard = useRef(keys);
  useEffect(() => { heard.current = keys; });
  useEffect(() => { const f = (e) => heard.current(e); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, []);
  const typed = (text) => {
    const t = text.trim().toLowerCase().replace(/\\+$/, '');
    const hit = Object.entries(PLACES).find(([id, p]) => p.path.toLowerCase().replace(/\\+$/, '') === t || p.title.toLowerCase() === t || id === t);
    setTyping(null);
    if (hit) go(hit[0]);
    else if (/^https?:|\.\w{2,}$/.test(t)) launch('ie', { url: text.trim() });
    else message({ title: 'Windows Explorer', icon: 'error', text: `Windows can't find '${text.trim()}'. Check the spelling and try again.` });
  };
  const head = (label, by) => <button type="button" onClick={() => setSort({ by, down: sort?.by === by && !sort.down })}>{label}{sort?.by === by && <span className="drop">{sort.down ? '▼' : '▲'}</span>}</button>;

  return (
    <div className="explorer" ref={root}>
      <div className="nav">
        <button type="button" className="nav-round" aria-label="Back" disabled={!at} onClick={() => step(-1)}><Arrow /></button>
        <button type="button" className="nav-round fwd" aria-label="Forward" disabled={at >= hist.length - 1} onClick={() => step(1)}><Arrow flip /></button>
        <div className="address" onClick={(e) => e.target === e.currentTarget && setTyping(place.path)}>
          <i key={`${path}${at}`} className="addr-load" /><img src={place.icon || `${W}folder.png`} alt="" />
          {typing === null ? crumbs.map((c) => (
            <span key={c} className="crumb"><button type="button" className="tri" tabIndex={-1} aria-hidden="true">▶</button><button type="button" onClick={() => c !== path && go(c)}>{PLACES[c].title}</button></span>
          )) : <input autoFocus value={typing} aria-label="Address" onChange={(e) => setTyping(e.target.value)} onBlur={() => setTyping(null)} onFocus={(e) => e.target.select()} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); typed(typing); } if (e.key === 'Escape') setTyping(null); }} />}
          <span className="grow" style={{ height: '100%' }} onClick={() => setTyping(place.path)} />
          <button type="button" className="addr-btn" aria-label="Refresh" title="Refresh" onClick={() => { setQuery(''); play('click'); }}><svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="#2f7d32" strokeWidth="1.800"><path d="M11 5A4.800 4.800 0 0 0 2 4.500M2 8a4.800 4.800 0 0 0 9 .5" /><path d="M1.500 1.500v3.300h3.300M11.500 11.500V8.200H8.200" /></svg></button>
        </div>
        <div className="search"><input ref={search} value={query} placeholder={`Search ${place.title}`} aria-label={`Search ${place.title}`} onChange={(e) => setQuery(e.target.value)} /><Magnifier /></div>
      </div>
      <div className="pane">
        <div className="cmdbar">
          <button type="button" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); desk.openMenu({ x: r.left, y: r.bottom, items: [{ label: 'Cut', off: true }, { label: 'Copy', short: 'Ctrl+C', off: !item || inBin, action: () => copyFiles([item]) }, { label: 'Paste', short: 'Ctrl+V', off: !useDesktopStore.getState().clip || inBin, action: paste }, '-', { label: 'Select all', off: true }, '-', { label: 'Folder and search options', action: () => launch('control-panel') }, { label: 'Close', action: () => useWindowStore.getState().closeWindow(windowData.id) }] }); }}>Organize<Drop /></button>
          {inBin ? (
            <>
              <button type="button" disabled={!count} onClick={emptyBin}>Empty the Recycle Bin</button>
              {item ? <button type="button" onClick={() => restore(item)}>Restore this item</button> : <button type="button" disabled={!count} onClick={() => { play('restore'); [...trash, ...binned.map((b) => b.id)].forEach((i) => desk.restoreFile(i)); }}>Restore all items</button>}
            </>
          ) : path === 'computer' ? (
            <><button type="button" onClick={() => launch('system')}>System properties</button><button type="button" onClick={() => launch('control-panel')}>Open Control Panel</button></>
          ) : path === 'samplepics' ? <button type="button" onClick={() => launch('photo-viewer', { slideshow: true })}>Slide show</button>
            : path === 'samplemusic' ? <button type="button" onClick={() => launch('media-player', { track: 0 })}>Play all</button>
              : item ? <button type="button" onClick={() => open(item)}>Open<Drop /></button> : <button type="button" onClick={() => message({ title: 'File Sharing', text: 'Nobody on this network wants your files. But thank you.' })}>Share with<Drop /></button>}
          <div className="end">
            <button type="button" title="Change your view" aria-label="Change your view" onClick={() => setView(VIEWS[(VIEWS.indexOf(shown) + 1) % VIEWS.length])}><svg width="16" height="14" fill="#4d7fc0"><path d="M0 0h5v5H0zM7 0h9v2H7zM7 3h7v1.500H7zM0 8h5v5H0zM7 8h9v2H7zM7 11h7v1.500H7z" /></svg></button>
            <button type="button" aria-label="Get help" title="Get help" onClick={() => launch('ie', { url: 'spicy://help' })}><img src={`${W}help.png`} alt="" width="16" height="16" /></button>
          </div>
        </div>
        <div className="row grow" style={{ alignItems: 'stretch' }}>
          <div className="tree">
            {TREE.map(([label, icon, to, kids]) => (
              <section key={label}>
                <button type="button" className={`tnode${to === path ? ' on' : ''}`} onClick={() => to && go(to)}><img src={label === 'Favorites' ? `${W}trophy.png` : icon} alt="" />{label}</button>
                {kids.map(([id, name, ic]) => <button key={id} type="button" className={`tnode sub${id === path ? ' on' : ''}`} onClick={() => go(id)}><img src={ic} alt="" />{name}</button>)}
              </section>
            ))}
          </div>
          <div className={`files v-${shown}`} onClick={(e) => { if (!e.target.closest('.cell,.drow,button')) setOn(null); }} onContextMenu={spaceMenu}>
            {place.library && !query && <div style={{ margin: '-2px 0 12px' }}><div style={{ fontSize: 16, color: '#039' }}>{place.title} library</div><div style={{ color: '#666', marginTop: 2 }}>Includes: 2 locations</div></div>}
            {shown === 'details' && count > 0 && <div className="dhead">{head('Name', 'name')}{head(inBin ? 'Date deleted' : 'Date modified', 'date')}{head('Type', 'type')}{head('Size', 'size')}</div>}
            {groups.map((g) => (
              <div key={g.label || 'all'}>
                {g.label && <div className="ghead">{g.label} ({g.items.length})</div>}
                {shown === 'details' ? <div style={{ marginBottom: g.label ? 16 : 0 }}>{g.items.map((i) => (
                  <div key={i.id} data-item={i.id} data-name={i.name} className={`drow${on === i.id ? ' on' : ''}`} tabIndex={0} role="button" onClick={() => setOn(i.id)} onDoubleClick={() => open(i)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.altKey) { e.preventDefault(); open(i); } }} onContextMenu={(e) => itemMenu(e, i)}>
                    <span><img src={i.icon} alt="" /><span className="clip">{i.name}</span></span><span>{i.date}</span><span>{i.type}</span><span>{i.size}</span>
                  </div>
                ))}</div> : (
                  <div className="grid">{g.items.map((i) => (
                    <div key={i.id} data-item={i.id} data-name={i.name} className={`cell${on === i.id ? ' on' : ''}`} tabIndex={0} role="button" title={i.about ? `${i.type}\n${i.about.slice(0, 180)}...` : undefined} onClick={() => setOn(i.id)} onDoubleClick={() => open(i)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.altKey) { e.preventDefault(); open(i); } }} onContextMenu={(e) => itemMenu(e, i)}>
                      <img src={i.thumb || i.icon} alt="" className={i.thumb ? 'thumbed' : ''} />
                      <span className="grow">
                        <span>{i.name}</span>
                        {i.total ? <><span className={`space${i.free / i.total < 0.1 ? ' full' : ''}`} style={{ display: 'block' }}><i style={{ width: `${100 - (i.free / i.total) * 100}%` }} /></span><small>{i.free} {i.unit || 'GB'} free of {i.total} {i.unit || 'GB'}</small></> : <small>{i.type}</small>}
                      </span>
                    </div>
                  ))}</div>
                )}
              </div>
            ))}
            {!count && <div className="empty">{query ? 'No items match your search.' : inBin ? 'The Recycle Bin is empty.' : 'This folder is empty.'}</div>}
          </div>
        </div>
        <div className="detail">
          <img src={item?.icon || place.icon || `${W}folder.png`} alt="" />
          {item ? <div className="grow"><div className="clip">{item.name}</div><small>{item.type}</small>{item.about && <small className="clip" style={{ display: 'block' }}>{item.about}</small>}</div>
            : path === 'computer' ? <div><div>SPICYFALCON-PC</div><small>Workgroup:</small> WORKGROUP &nbsp; <small>Processor:</small> 13th Gen Intel Core i7<br /><small>Memory:</small> 16.0 GB</div>
              : <div>{count} {count === 1 ? 'item' : 'items'}</div>}
        </div>
      </div>
    </div>
  );
};
export default Explorer;
