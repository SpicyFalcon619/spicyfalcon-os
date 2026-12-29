import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { PINNED_TASKBAR } from '../data/apps';

export const DEFAULT_WALLPAPER = '/assets/wallpapers/windows7-bg.jpg';

// The sixteen window colours of the Personalization panel. "Sky" is the one Windows 7 starts with.
export const GLASS_COLOURS = [
  ['Sky', '116 184 252'], ['Twilight', '0 70 173'], ['Sea', '50 205 205'], ['Leaf', '20 166 0'],
  ['Lime', '151 217 55'], ['Sun', '250 220 14'], ['Pumpkin', '255 156 0'], ['Ruby', '206 15 15'],
  ['Fuchsia', '255 0 153'], ['Blush', '252 199 248'], ['Violet', '110 59 161'], ['Lavender', '141 90 148'],
  ['Taupe', '152 132 75'], ['Chocolate', '79 27 27'], ['Slate', '85 85 85'], ['Frost', '252 252 252'],
];

const useConfigStore = create(
  persist(
    (set) => ({
      username: 'SpicyFalcon',
      osName: 'SpicyFalcon OS',
      wallpaper: DEFAULT_WALLPAPER,
      glass: '116 184 252',
      glassStrength: 55,
      transparency: true,
      volume: 60,
      muted: false,
      systemSounds: true,
      soundSource: 'made', // 'own': the visitor's files, from lib/ownSounds.js
      originals: true,   // the visitor's own copies of the Windows 7 games, once there are any: lib/ownGames.js
      mix: {},           // Volume Mixer: { player: { volume, muted } }
      stickyKeys: false,
      pins: PINNED_TASKBAR, // programs that stay on the taskbar, and the order everything is dragged into
      barOrder: [],
      barHides: false, barSmall: false, barLabels: 'never', // when the buttons show names: never | room | always
      peek: true,
      powerButton: 'off',  // what the button in the Start menu does
      saver: 'bubbles',
      saverWait: 10,     // minutes
      deck: 'classic',   // the back of the cards, and the table under them
      felt: 'green', chessSet: 'porcelain', chessBoard: 'wood',
      gadgets: [],
      note: null,

      set: (patch) => set(patch),
      setWallpaper: (wallpaper) => set({ wallpaper }),
      setVolume: (volume) => set({ volume, muted: volume === 0 }),
      toggleMute: () => set((s) => ({ muted: !s.muted, volume: s.muted && s.volume === 0 ? 40 : s.volume })),
      setMix: (id, patch) => set((s) => ({ mix: { ...s.mix, [id]: { volume: 100, muted: false, ...s.mix[id], ...patch } } })),
      pin: (app) => set((s) => (s.pins.includes(app) ? s : { pins: [...s.pins, app] })),
      unpin: (app) => set((s) => ({ pins: s.pins.filter((p) => p !== app) })),
      addGadget: (kind) => set((s) => (s.gadgets.some((g) => g.kind === kind) ? s : { gadgets: [...s.gadgets, { kind }] })),
      moveGadget: (kind, x, y) => set((s) => ({ gadgets: s.gadgets.map((g) => (g.kind === kind ? { ...g, x, y } : g)) })),
      removeGadget: (kind) => set((s) => ({ gadgets: s.gadgets.filter((g) => g.kind !== kind) })),
    }),
    { name: 'spicyfalcon-config', version: 2, migrate: (old) => ({ wallpaper: old?.wallpaper || DEFAULT_WALLPAPER }) },
  ),
);

/** How much of the screen the taskbar keeps for itself. A hidden one leaves only its edge. */
export const barRoom = ({ barHides, barSmall } = useConfigStore.getState()) => (barHides ? 2 : barSmall ? 30 : 40);

export default useConfigStore;
