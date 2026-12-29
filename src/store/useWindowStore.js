import { create } from 'zustand';
import { play } from '../lib/sounds';
import { barRoom } from './useConfigStore';

const topmost = (windows) => windows.filter((w) => !w.isMinimized && !w.closing).sort((a, b) => b.zIndex - a.zIndex)[0]?.id ?? null;


// Where a window goes when it is put away: its own button on the taskbar, seen from its middle
const dock = (w) => {
  const task = document.querySelector(`.task[data-wins~="${w.id}"]`);
  if (!task) return { dock: null };
  const W = window.innerWidth;
  const H = window.innerHeight - barRoom();
  const [x, y, width, height] = w.isMaximized ? [0, 0, W, H] : w.snap ? [w.snap === 'left' ? 0 : W / 2, 0, W / 2, H] : [w.x, w.y, w.width, w.height];
  const t = task.getBoundingClientRect();
  return { dock: { x: Math.round(t.left + t.width / 2 - x - width / 2), y: Math.round(t.top + t.height / 2 - y - height / 2), k: Math.min(0.4, Math.max(0.06, 50 / width)) } };
};
const away = (w) => ({ ...w, ...dock(w), isMinimized: true });

const useWindowStore = create((set, get) => ({
  windows: [], // { id, app, component, title, icon, x, y, width, height, isMinimized, isMaximized, snap, closing, zIndex, appData }
  activeWindowId: null,
  zIndexCounter: 100,
  spawn: 0,
  peekId: null,      // Aero Peek: every window but this one turns to glass ('desktop' = all of them)
  snapPreview: null, // 'max' | 'left' | 'right' while a window is dragged to an edge
  flip3d: false,
  minimizedByDesktop: [],

  showBSOD: false,
  showMatrix: false,
  saver: null, // the screen saver that is on now
  triggerBSOD: () => { play('error'); set({ showBSOD: true }); },
  hideBSOD: () => set({ showBSOD: false }),
  triggerMatrix: () => set({ showMatrix: true }),
  hideMatrix: () => set({ showMatrix: false }),

  setPeek: (peekId) => set((s) => (s.peekId === peekId ? s : { peekId })),
  setSnapPreview: (snapPreview) => set((s) => (s.snapPreview === snapPreview ? s : { snapPreview })),
  setFlip3d: (flip3d) => set({ flip3d, peekId: null }),
  patchWindow: (id, patch) => set((s) => ({ windows: s.windows.map((w) => (w.id === id ? { ...w, ...patch } : w)) })),
  setProgress: (id, progress) => { if (get().windows.find((w) => w.id === id)?.progress !== progress) get().patchWindow(id, { progress }); },
  updateWindowTitle: (id, title) => get().patchWindow(id, { title }),

  openWindow: (data) => set((s) => {
    const z = s.zIndexCounter + 1;
    const existing = s.windows.find((w) => w.id === data.id && !w.closing);
    if (existing) {
      return {
        windows: s.windows.map((w) => (w.id === data.id ? { ...w, appData: data.appData ?? w.appData, isMinimized: false, zIndex: z } : w)),
        activeWindowId: data.id,
        zIndexCounter: z,
      };
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight - barRoom();
    const width = Math.min(data.width ?? 640, vw - 20);
    const height = Math.min(data.height ?? 460, vh - 20);
    const step = s.spawn % 7;
    const centred = data.centre;
    const x = Math.max(4, Math.min(vw - width - 4, (vw - width) / 2 + (centred ? 0 : (step - 2) * 26)));
    const y = Math.max(4, Math.min(vh - height - 4, (vh - height) * 0.42 + (centred ? 0 : (step - 2) * 24)));
    return {
      windows: [...s.windows.filter((w) => w.id !== data.id), {
        resizable: true, minWidth: 260, minHeight: 140, ...data, x: Math.round(x), y: Math.round(y), width, height,
        isMinimized: false, isMaximized: false, snap: null, zIndex: z,
      }],
      activeWindowId: data.id,
      zIndexCounter: z,
      spawn: centred ? s.spawn : s.spawn + 1,
    };
  }),

  /** A program that has something to ask first puts `ask` on its window; it closes the window itself afterwards */
  closeWindow: (id) => {
    if (get().windows.find((w) => w.id === id)?.ask?.()) return;
    set((s) => {
      const windows = s.windows.map((w) => (w.id === id ? { ...w, closing: true } : w));
      return { windows, activeWindowId: s.activeWindowId === id ? topmost(windows) : s.activeWindowId, peekId: null };
    });
    setTimeout(() => set((s) => ({ windows: s.windows.filter((w) => !(w.id === id && w.closing)) })), 170);
  },
  /** Closed without an answer: the X, Escape, Alt+F4. A message box still has to tell whoever asked. */
  dismissWindow: (id) => { get().windows.find((w) => w.id === id)?.appData?.resolve?.(null); get().closeWindow(id); },
  closeAll: () => set({ windows: [], activeWindowId: null, peekId: null }),

  minimizeWindow: (id) => {
    play('minimize');
    set((s) => {
      const windows = s.windows.map((w) => (w.id === id ? away(w) : w));
      return { windows, activeWindowId: s.activeWindowId === id ? topmost(windows) : s.activeWindowId };
    });
  },
  restoreWindow: (id) => { play('restore'); get().focusWindow(id, true); },
  focusWindow: (id, force = false) => set((s) => {
    if (s.activeWindowId === id && !force) return s;
    const z = s.zIndexCounter + 1;
    return {
      windows: s.windows.map((w) => (w.id === id ? { ...w, isMinimized: false, zIndex: z } : w)),
      activeWindowId: id, zIndexCounter: z, minimizedByDesktop: [],
    };
  }),
  blurAll: () => set((s) => (s.activeWindowId === null ? s : { activeWindowId: null })),

  toggleMaximize: (id) => {
    const w = get().windows.find((x) => x.id === id);
    if (!w || !w.resizable) return;
    play('restore');
    get().patchWindow(id, w.isMaximized || w.snap ? { isMaximized: false, snap: null } : { isMaximized: true, snap: null });
    get().focusWindow(id);
  },
  snapWindow: (id, where) => {
    const w = get().windows.find((x) => x.id === id);
    if (!w || !w.resizable) return;
    play('restore');
    get().patchWindow(id, where === 'max' ? { isMaximized: true, snap: null } : { isMaximized: false, snap: where });
  },
  updateWindowPosition: (id, x, y) => get().patchWindow(id, { x, y }),
  updateWindowSize: (id, width, height) => get().patchWindow(id, { width, height }),

  toggleDesktop: () => {
    const s = get();
    const open = s.windows.filter((w) => !w.isMinimized);
    if (open.length) {
      play('minimize');
      set({ windows: s.windows.map((w) => (w.isMinimized ? w : away(w))), activeWindowId: null, minimizedByDesktop: open.map((w) => w.id), peekId: null });
    } else if (s.minimizedByDesktop.length) {
      play('restore');
      const windows = s.windows.map((w) => (s.minimizedByDesktop.includes(w.id) ? { ...w, isMinimized: false } : w));
      set({ windows, activeWindowId: topmost(windows), minimizedByDesktop: [], peekId: null });
    }
  },
  // Aero Shake: shake one window and the others get out of the way, shake again and they come back
  shake: (id) => {
    const s = get();
    const others = s.windows.filter((w) => w.id !== id && !w.isMinimized).map((w) => w.id);
    play(others.length ? 'minimize' : 'restore');
    if (others.length) set({ windows: s.windows.map((w) => (others.includes(w.id) ? away(w) : w)), minimizedByDesktop: others });
    else set({ windows: s.windows.map((w) => (s.minimizedByDesktop.includes(w.id) ? { ...w, isMinimized: false } : w)), minimizedByDesktop: [] });
  },
  // The taskbar's "Cascade", "Stacked" and "Side by side", and the tiling a Hyprland user expects
  arrange: (how) => set((s) => {
    const list = s.windows.filter((w) => !w.isMinimized && w.resizable).sort((a, b) => a.zIndex - b.zIndex);
    if (!list.length) return s;
    const W = window.innerWidth;
    const H = window.innerHeight - barRoom();
    const spots = {};
    if (how === 'cascade') list.forEach((w, i) => { spots[w.id] = { x: 30 + i * 28, y: 20 + i * 28, width: Math.min(760, W * 0.6), height: Math.min(520, H * 0.7) }; });
    if (how === 'stacked') list.forEach((w, i) => { spots[w.id] = { x: 0, y: (H / list.length) * i, width: W, height: H / list.length }; });
    if (how === 'side') list.forEach((w, i) => { spots[w.id] = { x: (W / list.length) * i, y: 0, width: W / list.length, height: H }; });
    if (how === 'dwindle') {
      const gap = 12;
      let box = { x: gap, y: gap, w: W - gap * 2, h: H - gap * 2 };
      list.forEach((w, i) => {
        const last = i === list.length - 1;
        if (last) { spots[w.id] = { x: box.x, y: box.y, width: box.w, height: box.h }; return; }
        if (box.w >= box.h) {
          const half = (box.w - gap) / 2;
          spots[w.id] = { x: box.x, y: box.y, width: half, height: box.h };
          box = { ...box, x: box.x + half + gap, w: half };
        } else {
          const half = (box.h - gap) / 2;
          spots[w.id] = { x: box.x, y: box.y, width: box.w, height: half };
          box = { ...box, y: box.y + half + gap, h: half };
        }
      });
    }
    return { windows: s.windows.map((w) => (spots[w.id] ? { ...w, ...spots[w.id], isMaximized: false, snap: null } : w)) };
  }),
}));

export default useWindowStore;
