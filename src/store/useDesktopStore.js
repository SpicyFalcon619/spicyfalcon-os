import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DESKTOP_ITEMS, TRASH } from '../data/files';

// A return within the same browser tab skips the boot, like waking from sleep.
const booted = () => { try { return sessionStorage.getItem('sf-booted') === '1'; } catch { return false; } };

const useDesktopStore = create(persist((set, get) => ({
  // Saved on this computer
  spots: {},                       // where the visitor dragged an icon: { id: { x, y } }
  extra: [],                       // files and folders the visitor made: { id, name, type, text }
  names: {},                       // renamed icons
  binned: [],                      // desktop icons in the Recycle Bin
  trash: TRASH.map((t) => t.id),   // what is still in the bin from the start
  iconSize: 48,
  showIcons: true,

  // This visit only
  power: booted() ? 'on' : 'boot', // boot | logon | welcome | on | locked | off | sleep | shutting
  powerText: '',
  selected: [],
  renaming: null,
  menu: null,                      // { x, y, items, up }
  start: false,
  flyout: null,                    // calendar | volume | network | battery | action | tray
  balloon: null,                   // { title, text, icon, onClick }

  setPower: (power, powerText = '') => { if (power === 'on') { try { sessionStorage.setItem('sf-booted', '1'); } catch { /* private mode */ } } set({ power, powerText, start: false, flyout: null, menu: null }); },
  select: (selected) => set({ selected }),
  setRenaming: (renaming) => set({ renaming }),
  setSpot: (id, x, y) => set((s) => ({ spots: { ...s.spots, [id]: { x, y } } })),
  resetSpots: () => set({ spots: {} }),
  setIconSize: (iconSize) => set({ iconSize }),
  toggleIcons: () => set((s) => ({ showIcons: !s.showIcons })),
  rename: (id, name) => set((s) => (name.trim()
    ? { names: { ...s.names, [id]: name.trim() }, renaming: null }
    : { renaming: null })),
  addFile: (type, name, text = '') => {
    const id = `my-${Date.now().toString(36)}`;
    const taken = new Set(get().extra.map((e) => get().names[e.id] || e.name));
    const [, stem, ext = ''] = name.match(/^(.*?)(\.[^.]+)?$/);
    let final = name;
    for (let i = 2; taken.has(final); i++) final = `${stem} (${i})${ext}`;
    set((s) => ({ extra: [...s.extra, { id, name: final, type, text }] }));
    return id;
  },
  saveFile: (id, text) => set((s) => ({ extra: s.extra.map((e) => (e.id === id ? { ...e, text } : e)) })),
  throwAway: (ids) => set((s) => ({ binned: [...new Set([...s.binned, ...ids.filter((i) => i !== 'recycle-bin')])], selected: [] })),
  restoreFile: (id) => set((s) => (s.binned.includes(id)
    ? { binned: s.binned.filter((b) => b !== id) }
    : { trash: s.trash.filter((t) => t !== id), extra: s.extra.some((e) => e.id === id) ? s.extra : [...s.extra, { id, ...pick(id) }] })),
  emptyBin: () => set((s) => ({ trash: [], binned: s.binned.filter((b) => DESKTOP_ITEMS.some((d) => d.id === b)), extra: s.extra.filter((e) => !s.binned.includes(e.id)) })),
  refillBin: () => set({ trash: TRASH.map((t) => t.id) }),

  openMenu: (menu) => set({ menu, start: false, flyout: null }),
  closeMenu: () => set((s) => (s.menu ? { menu: null } : s)),
  toggleStart: () => set((s) => ({ start: !s.start, flyout: null, menu: null })),
  closeStart: () => set((s) => (s.start ? { start: false } : s)),
  toggleFlyout: (name) => set((s) => ({ flyout: s.flyout === name ? null : name, start: false, menu: null })),
  dismiss: () => set((s) => (s.start || s.flyout || s.menu ? { start: false, flyout: null, menu: null } : s)),
  notify: (balloon) => set({ balloon: balloon && { ...balloon, key: Date.now() } }),
}), {
  name: 'spicyfalcon-desktop',
  version: 1,
  partialize: ({ spots, extra, names, binned, trash, iconSize, showIcons }) => ({ spots, extra, names, binned, trash, iconSize, showIcons }),
}));

const pick = (id) => { const t = TRASH.find((x) => x.id === id); return { name: t.name, type: 'text', text: t.text }; };

export default useDesktopStore;
