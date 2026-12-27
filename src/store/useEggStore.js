import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { EGGS } from '../data/eggs';
import useDesktopStore from './useDesktopStore';
import { play } from '../lib/sounds';

const useEggStore = create(persist((set, get) => ({
  found: {},
  find: (id) => {
    const egg = EGGS.find((e) => e.id === id);
    if (!egg || get().found[id]) return;
    set((s) => ({ found: { ...s.found, [id]: Date.now() } }));
    const n = Object.keys(get().found).length;
    setTimeout(() => {
      play('achievement');
      useDesktopStore.getState().notify({
        title: egg.name, icon: '/assets/icons/w7/trophy.png', app: 'achievements',
        text: n === EGGS.length ? 'That was the last one. You found every hidden thing on this PC.' : `Hidden thing ${n} of ${EGGS.length}. Click to see the list.`,
      });
    }, 900);
  },
  reset: () => set({ found: {} }),
}), { name: 'spicyfalcon-found' }));

export const find = (id) => useEggStore.getState().find(id);
export default useEggStore;
