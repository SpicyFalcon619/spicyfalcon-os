import { create } from 'zustand';
// Full-screen effects: cheat codes, screens from games, the tape, a power cut...
const useFx = create((set) => ({ fx: null, data: null, show: (fx, data = null) => set({ fx, data, key: Date.now() }), hide: () => set({ fx: null, data: null }) }));
export default useFx;
