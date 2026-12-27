import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import useDesktopStore from '../../store/useDesktopStore';
import useConfigStore, { DEFAULT_WALLPAPER } from '../../store/useConfigStore';
import useWindowStore, { TASKBAR } from '../../store/useWindowStore';
import { useDesktopItems } from '../../lib/desktopItems';
import { launch, message, openItem } from '../../lib/launch';
import { play } from '../../lib/sounds';
import { useCheats } from '../../lib/cheats';
import DesktopIcon from './DesktopIcon';
import Taskbar from './Taskbar';
import StartMenu from './StartMenu';
import PhoneHome from './PhoneHome';
import Gadgets from './Gadgets';
import Flip3D from './Flip3D';
import { PopupMenu } from '../shared/Menu';
import Power from '../shared/Power';
import Effects from '../shared/Effects';

const CELL = { w: 76, h: 96 };

const Shell = ({ children }) => {
  const { spots, iconSize, showIcons, start, menu, selected } = useDesktopStore();
  const desk = useDesktopStore.getState();
  const { wallpaper, glass, glassStrength, transparency } = useConfigStore();
  const snapPreview = useWindowStore((s) => s.snapPreview);
  const flip3d = useWindowStore((s) => s.flip3d);
  const { desktop } = useDesktopItems();
  const [lasso, setLasso] = useState(null);
  const [high, setHigh] = useState(() => window.innerHeight);
  const [blink, setBlink] = useState(false);
  const root = useRef(null);
  useCheats();

  useEffect(() => { const f = () => setHigh(window.innerHeight); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);

  // New icons fill the columns from the top left, like "Auto arrange"
  const placed = useMemo(() => {
    const rows = Math.max(1, Math.floor((high - TASKBAR - 4) / CELL.h));
    let n = 0;
    return desktop.map((item) => {
      const s = spots[item.id];
      if (s) return { item, x: Math.min(s.x, window.innerWidth - 78), y: Math.min(s.y, high - TASKBAR - 90) };
      const i = n++;
      return { item, x: 2 + Math.floor(i / rows) * CELL.w, y: 4 + (i % rows) * CELL.h };
    });
  }, [desktop, spots, high]);

  const remove = useCallback(async (ids) => {
    const list = ids.filter((i) => i !== 'recycle-bin');
    if (!list.length) return;
    const answer = await message({ title: list.length > 1 ? 'Delete Multiple Items' : 'Delete File', icon: 'question', text: `Are you sure you want to move ${list.length > 1 ? `these ${list.length} items` : 'this item'} to the Recycle Bin?`, buttons: ['Yes', 'No'] });
    if (answer === 'Yes') { play('recycle'); useDesktopStore.getState().throwAway(list); }
  }, []);

  useEffect(() => {
    const keys = (e) => {
      const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName);
      const s = useDesktopStore.getState();
      const w = useWindowStore.getState();
      if (e.key === 'Escape') { s.dismiss(); w.setFlip3d(false); }
      if (e.ctrlKey && e.key === '`' && !w.flip3d && w.windows.length) { e.preventDefault(); s.dismiss(); w.setFlip3d(true); return; }
      if (e.ctrlKey && e.key === 'Escape') { e.preventDefault(); s.toggleStart(); }
      if (e.ctrlKey && e.shiftKey && e.key === 'Escape') { e.preventDefault(); launch('task-manager'); }
      if (typing || w.activeWindowId) return;
      if (e.key === 'Delete' && s.selected.length) remove(s.selected);
      if (e.key === 'F2' && s.selected.length === 1) { e.preventDefault(); s.setRenaming(s.selected[0]); }
      if (e.key === 'a' && e.ctrlKey) { e.preventDefault(); s.select(desktop.map((i) => i.id)); }
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [desktop, remove]);

  const down = (e) => {
    if (e.target !== root.current) return;
    desk.dismiss();
    desk.select([]);
    useWindowStore.getState().blurAll();
    document.activeElement?.blur?.();
    if (e.button !== 0) return;
    setLasso({ sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, w: 0, h: 0 });
    root.current.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    if (!lasso) return;
    const box = { x: Math.min(lasso.sx, e.clientX), y: Math.min(lasso.sy, e.clientY), w: Math.abs(e.clientX - lasso.sx), h: Math.abs(e.clientY - lasso.sy) };
    setLasso({ ...lasso, ...box });
    desk.select(placed.filter(({ x, y }) => x < box.x + box.w && x + 74 > box.x && y < box.y + box.h && y + 84 > box.y).map(({ item }) => item.id));
  };

  const make = (type) => {
    const id = desk.addFile(type, type === 'folder' ? 'New folder' : 'New Text Document.txt');
    desk.select([id]);
    setTimeout(() => desk.setRenaming(id), 40);
  };
  const refresh = () => { setBlink(true); setTimeout(() => setBlink(false), 90); };
  const deskMenu = (e) => {
    e.preventDefault();
    if (e.target !== root.current) return;
    desk.openMenu({ x: e.clientX, y: e.clientY, items: [
      { label: 'View', sub: [
        ...[['Large icons', 72], ['Medium icons', 48], ['Small icons', 32]].map(([label, n]) => ({ label, mark: iconSize === n && 'dot', action: () => desk.setIconSize(n) })), '-',
        { label: 'Align icons to grid', mark: 'check', action: desk.resetSpots },
        { label: 'Show desktop icons', mark: showIcons && 'check', action: desk.toggleIcons },
        { label: 'Show desktop gadgets', action: () => launch('gadgets') },
      ] },
      { label: 'Sort by', sub: ['Name', 'Size', 'Item type', 'Date modified'].map((label) => ({ label, action: desk.resetSpots })) },
      { label: 'Refresh', action: refresh }, '-',
      { label: 'Paste', off: true }, { label: 'Paste shortcut', off: true }, '-',
      { label: 'New', sub: [{ label: 'Folder', icon: '/assets/icons/w7/folder.svg', action: () => make('folder') }, '-', { label: 'Text Document', icon: '/assets/icons/w7/txt.svg', action: () => make('text') }, { label: 'Sticky Note', icon: '/assets/icons/w7/sticky.svg', action: () => launch('sticky') }] }, '-',
      { label: 'Screen resolution', icon: '/assets/icons/w7/desktop.svg', action: () => message({ title: 'Screen Resolution', text: `This desktop is ${window.innerWidth} × ${window.innerHeight}.\nIn 2009 it would have been 1366 × 768, and you would have liked it.` }) },
      { label: 'Gadgets', icon: '/assets/icons/w7/gadgets.svg', action: () => launch('gadgets') },
      { label: 'Personalize', icon: '/assets/icons/w7/personalize.svg', action: () => launch('personalize') },
    ] });
  };
  const iconMenu = (e, item) => {
    const ids = selected.includes(item.id) && selected.length > 1 ? selected : [item.id];
    const bin = item.id === 'recycle-bin';
    const { trash, binned } = useDesktopStore.getState();
    desk.openMenu({ x: e.clientX, y: e.clientY, items: [
      { label: 'Open', bold: true, action: () => openItem(item) }, '-',
      bin && { label: 'Empty Recycle Bin', off: !trash.length && !binned.length, action: () => import('../../lib/eggs').then((m) => m.emptyBin()) },
      !bin && { label: 'Run as administrator', icon: '/assets/icons/w7/shield.svg', off: !item.app, action: () => import('../../lib/eggs').then((m) => m.asAdmin(item)) }, '-',
      !bin && { label: 'Delete', action: () => remove(ids) },
      { label: 'Rename', action: () => desk.setRenaming(item.id) }, '-',
      { label: 'Properties', action: () => message({ title: `${item.name} Properties`, icon: 'info', main: item.name, text: `Type of file:  ${item.type}\nLocation:  C:\\Users\\SpicyFalcon\\Desktop${item.url ? `\nTarget:  ${item.url}` : ''}` }) },
    ] });
  };

  const paint = wallpaper.startsWith('#') ? { backgroundColor: wallpaper, backgroundImage: 'none' } : { backgroundImage: `url("${wallpaper || DEFAULT_WALLPAPER}")` };
  const ghost = { max: { inset: `8px 8px ${TASKBAR + 8}px 8px` }, left: { inset: `8px 50% ${TASKBAR + 8}px 8px` }, right: { inset: `8px 8px ${TASKBAR + 8}px 50%` } }[snapPreview];
  return (
    <main
      id="desktop-bg" ref={root} className={`desk${transparency ? '' : ' no-glass'}`} style={{ ...paint, '--glass': glass, '--glass-a': (0.18 + glassStrength * 0.0068).toFixed(3) }}
      onPointerDown={down} onPointerMove={move} onPointerUp={() => setLasso(null)} onPointerCancel={() => setLasso(null)} onContextMenu={deskMenu}
    >
      <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>SpicyFalcon OS: the desktop portfolio of Ahmad Maruf Hossain</h1>
      {showIcons && !blink && placed.map(({ item, x, y }) => <DesktopIcon key={item.id} item={item} x={x} y={y} size={iconSize} onMenu={iconMenu} />)}
      {lasso && lasso.w + lasso.h > 3 && <div className="lasso" style={{ left: lasso.x, top: lasso.y, width: lasso.w, height: lasso.h }} />}
      <Gadgets />
      {ghost && <div className="snap-ghost glass" style={ghost} />}
      {children}
      {flip3d && <Flip3D />}
      {start && <StartMenu />}
      <Taskbar />
      {menu && <PopupMenu {...menu} onDone={desk.closeMenu} />}
      <Effects />
      <Power />
    </main>
  );
};

const Desktop = ({ children }) => {
  const [phone, setPhone] = useState(() => window.innerWidth < 768);
  useEffect(() => { const f = () => setPhone(window.innerWidth < 768); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  return phone ? <PhoneHome /> : <Shell>{children}</Shell>;
};
export default Desktop;
