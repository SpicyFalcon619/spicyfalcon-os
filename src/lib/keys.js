import { useEffect } from 'react';
import useDesktopStore from '../store/useDesktopStore';
import useWindowStore from '../store/useWindowStore';
import useConfigStore from '../store/useConfigStore';
import { find } from '../store/useEggStore';
import { launch, message } from './launch';
import { insert, typingIn } from './typing';
import { menuIsOpen } from './menuKeys';
import { play } from './sounds';

const desk = () => useDesktopStore.getState();
const wins = () => useWindowStore.getState();

/** Tick a shortcut off in the list. Eight different ones and you do not need the mouse any more. */
export const used = (id) => {
  const { usedKeys } = desk();
  if (usedKeys.includes(id)) return;
  const next = [...usedKeys, id];
  useDesktopStore.setState({ usedKeys: next });
  if (next.length >= 8) find('nomouse');
};

/* ---------- The whole keyboard: in full screen the browser may hand over the Windows key and Alt + Tab ---------- */
export const wholeKeyboard = async () => {
  if (document.fullscreenElement) { await document.exitFullscreen(); return; }
  try {
    await document.documentElement.requestFullscreen();
    if (!navigator.keyboard?.lock) throw new Error('no lock');
    await navigator.keyboard.lock();
    useDesktopStore.setState({ fullKeys: true });
    desk().notify({ title: 'The whole keyboard is yours', text: 'The Windows key and Alt + Tab now work in here. Hold Esc to leave.', icon: '/assets/icons/w7/info.png' });
  } catch {
    message({ title: 'Keyboard', icon: 'warning', main: 'This browser keeps some keys for itself', text: 'Chrome and Edge can hand over the Windows key and Alt + Tab. Here, use Ctrl + Alt instead of the Windows key, and Alt + Q to switch windows.' });
  }
};

/** Alt+F4: close the window in front. With none left, the question about shutting down. */
export const closeFront = () => {
  const { activeWindowId, dismissWindow } = wins();
  if (activeWindowId) dismissWindow(activeWindowId);
  else launch('shutdown');
};
export const showDesktopPeek = (on) => wins().setPeek(on ? 'desktop' : null);

const moveFront = (key) => {
  const s = wins();
  const w = s.windows.find((x) => x.id === s.activeWindowId);
  if (!w) return;
  if (key === 'ArrowUp') { if (!w.isMaximized) s.snapWindow(w.id, 'max'); return; }
  if (key === 'ArrowDown') { if (w.isMaximized || w.snap) s.toggleMaximize(w.id); else if (!['dialog', 'shutdown'].includes(w.app)) s.minimizeWindow(w.id); return; }
  if (!w.resizable) return;
  // Left, then the other half, then back to where it was, the way Windows 7 walks around
  const want = key === 'ArrowLeft' ? 'left' : 'right';
  if (w.snap && w.snap !== want) s.toggleMaximize(w.id);
  else s.snapWindow(w.id, w.snap === want ? (want === 'left' ? 'right' : 'left') : want);
};
const focusFirst = (selector) => { const n = document.querySelector(selector); n?.focus(); };

const press = (id, fn) => () => { used(id); fn(); };
const WIN = {
  KeyD: press('desktop', () => wins().toggleDesktop()),
  KeyM: press('min-all', () => { if (wins().windows.some((w) => !w.isMinimized)) wins().toggleDesktop(); }),
  KeyE: press('explorer', () => launch('explorer', { path: 'computer' })),
  KeyR: press('run', () => launch('run')),
  KeyL: press('lock', () => desk().setPower('locked')),
  KeyF: press('search', () => { if (!desk().start) desk().toggleStart(); }),
  KeyG: press('gadgets', () => launch('gadgets')),
  KeyX: press('mobility', () => launch('mobility')),
  KeyU: press('ease', () => useDesktopStore.setState((s) => ({ osk: !s.osk }))),
  KeyP: press('projector', () => useDesktopStore.setState((s) => ({ projector: s.projector === null ? 0 : (s.projector + 1) % 4 }))),
  KeyT: press('taskbar', () => {
    const list = [...document.querySelectorAll('.task')];
    list[(list.indexOf(document.activeElement) + 1) % list.length]?.focus();
  }),
  KeyB: press('tray', () => focusFirst('.tray-btn')),
  Home: press('home', () => { const { activeWindowId, shake } = wins(); if (activeWindowId) shake(activeWindowId); }),
  Pause: press('system', () => launch('system')),
  ArrowLeft: press('snap-left', () => moveFront('ArrowLeft')),
  ArrowRight: press('snap-left', () => moveFront('ArrowRight')),
  ArrowUp: press('max', () => moveFront('ArrowUp')),
  ArrowDown: press('down', () => moveFront('ArrowDown')),
  F4: press('close', closeFront),
};

/** The order Alt+Tab goes through: the front window first, the desktop at the end. */
export const switchOrder = () => [...wins().windows.filter((w) => !w.closing)].sort((a, b) => (a.isMinimized - b.isMinimized) || b.zIndex - a.zIndex).map((w) => w.id);
export const choose = (id) => {
  useDesktopStore.setState({ switcher: null });
  const s = wins();
  s.setPeek(null);
  if (id === 'desktop') { if (s.windows.some((w) => !w.isMinimized)) s.toggleDesktop(); return; }
  const w = s.windows.find((x) => x.id === id);
  if (!w) return;
  if (w.isMinimized) s.restoreWindow(id); else s.focusWindow(id, true);
};
const switchTo = (back, stay) => {
  const now = desk().switcher;
  if (now) { useDesktopStore.setState({ switcher: { ...now, at: (now.at + (back ? -1 : 1) + now.list.length) % now.list.length } }); return; }
  used('switch');
  const list = [...switchOrder(), 'desktop'];
  desk().dismiss();
  // From the desktop itself the first window is the one you came from
  const first = wins().activeWindowId ? 1 : 0;
  useDesktopStore.setState({ switcher: { list, at: back ? list.length - 1 : Math.min(first, list.length - 1), stay } });
};

const ESCAPABLE = new Set(['dialog', 'run', 'winver', 'sounds', 'shutdown', 'copying']);

/** Everything the keyboard can do wherever you are. Programs handle their own keys. */
export const useKeys = () => {
  useEffect(() => {
    let alone = false;     // the Windows key went down and nothing else since
    let shifts = [];
    let latched = false;   // Sticky Keys: the next letter is a capital
    const busy = () => desk().power !== 'on' || wins().showBSOD || wins().showMatrix || wins().saver;

    const down = (e) => {
      if (busy()) return;
      const s = desk();
      const w = wins();
      const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
      const altGr = e.getModifierState?.('AltGraph');
      const win = (e.metaKey && (s.fullKeys || !e.isTrusted)) || (e.ctrlKey && e.altKey && !altGr);

      if (e.key === 'Meta') { alone = s.fullKeys; if (s.fullKeys) e.preventDefault(); return; }
      alone = false;

      /* Sticky Keys */
      if (e.key === 'Shift' && !e.repeat) {
        const now = Date.now();
        shifts = [...shifts.filter((t) => now - t < 1600), now];
        if (useConfigStore.getState().stickyKeys) latched = true;
        else if (shifts.length >= 4) { shifts = []; stickyQuestion(); }
        return;
      }
      if (e.key !== 'Shift') shifts = [];
      if (latched && e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        latched = false;
        if (typingIn() && e.key !== e.key.toUpperCase()) { stop(); insert(e.key.toUpperCase()); return; }
      }

      /* Switching windows */
      if (s.switcher) {
        if (e.key === 'Escape') { stop(); useDesktopStore.setState({ switcher: null }); w.setPeek(null); return; }
        if (e.key === 'Enter' || e.key === ' ') { stop(); choose(s.switcher.list[s.switcher.at]); return; }
        if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) { stop(); switchTo(/Left|Up/.test(e.key)); return; }
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'Tab' || e.code === 'KeyQ')) { stop(); switchTo(e.shiftKey, !e.isTrusted); return; }

      /* The projector panel takes the arrows while it is open */
      if (s.projector !== null) {
        if (e.key === 'Escape') { stop(); useDesktopStore.setState({ projector: null }); return; }
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { stop(); useDesktopStore.setState({ projector: (s.projector + (e.key === 'ArrowRight' ? 1 : 3)) % 4 }); return; }
        if (e.key === 'Enter') { stop(); window.dispatchEvent(new Event('project')); return; }
      }

      if (win) {
        if (e.code === 'Tab') { stop(); used('flip'); if (!w.flip3d && w.windows.length) { s.dismiss(); w.setFlip3d('hold'); } return; }
        if (e.code === 'Space') { stop(); used('peek'); w.setPeek('desktop'); return; }
        if (/^Digit[1-9]$/.test(e.code)) {
          stop(); used('number');
          document.querySelectorAll('.task')[e.code.slice(5) - 1]?.click();
          return;
        }
        if (e.code === 'KeyM' && e.shiftKey) { stop(); if (w.minimizedByDesktop.length) w.toggleDesktop(); return; }
        if (WIN[e.code]) { stop(); if (!e.repeat || /Arrow/.test(e.code)) WIN[e.code](); }
        return;
      }

      if (e.key === 'F1') { stop(); used('help'); launch('keys'); return; }
      if (e.altKey && e.key === 'F4') { stop(); used('close'); closeFront(); return; }
      if (e.ctrlKey && e.shiftKey && e.key === 'Escape') { stop(); used('tasks'); launch('task-manager'); return; }
      if (e.ctrlKey && e.key === 'Escape') { stop(); used('start'); s.toggleStart(); return; }
      if (e.ctrlKey && e.key === '`' && !w.flip3d) { if (w.windows.length) { stop(); used('flip'); s.dismiss(); w.setFlip3d(true); } return; }
      if (e.key === 'Escape' && !menuIsOpen()) {
        if (w.flip3d) { stop(); w.setFlip3d(false); return; }
        if (s.start || s.flyout || s.menu) { s.dismiss(); return; }
        const front = w.windows.find((x) => x.id === w.activeWindowId);
        if (front && ESCAPABLE.has(front.app) && !e.defaultPrevented) { stop(); w.dismissWindow(front.id); }
      }
    };
    const up = (e) => {
      const s = desk();
      if (e.key === 'Meta') {
        if (alone && s.fullKeys && !busy()) { used('start'); s.toggleStart(); }
        alone = false;
      }
      if (['Meta', 'Alt', 'Control', ' '].includes(e.key) && wins().peekId === 'desktop' && !s.switcher) wins().setPeek(null);
      if (e.key === 'Alt' && s.switcher && !s.switcher.stay) { e.preventDefault(); choose(s.switcher.list[s.switcher.at]); }
    };
    const blur = () => { if (desk().switcher) useDesktopStore.setState({ switcher: null }); wins().setPeek(null); alone = false; };
    const full = () => { if (!document.fullscreenElement) { navigator.keyboard?.unlock?.(); useDesktopStore.setState({ fullKeys: false }); } };
    window.addEventListener('keydown', down, true);
    window.addEventListener('keyup', up, true);
    window.addEventListener('blur', blur);
    document.addEventListener('fullscreenchange', full);
    return () => { window.removeEventListener('keydown', down, true); window.removeEventListener('keyup', up, true); window.removeEventListener('blur', blur); document.removeEventListener('fullscreenchange', full); };
  }, []);
};

const stickyQuestion = async () => {
  play('sticky');
  find('sticky');
  if (wins().windows.some((w) => w.title === 'Sticky Keys' && !w.closing)) return;
  const answer = await message({
    title: 'Sticky Keys', icon: 'question', sound: 'none', width: 430, main: 'Do you want to turn on Sticky Keys?',
    text: 'Sticky Keys lets you use SHIFT by pressing it once instead of holding it. To turn it on, press SHIFT many times, or lean on the keyboard during a game, exactly when it matters.', buttons: ['Yes', 'No'],
  });
  if (answer) useConfigStore.getState().set({ stickyKeys: answer === 'Yes' });
  if (answer === 'Yes') desk().notify({ title: 'Sticky Keys is on', text: 'Tap Shift once, and the next letter is a capital. Click here to turn it off.', icon: '/assets/icons/w7/info.png', onClick: () => useConfigStore.getState().set({ stickyKeys: false }) });
};
