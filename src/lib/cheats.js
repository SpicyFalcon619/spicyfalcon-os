import { useEffect } from 'react';
import { runEgg } from './eggs';

const WORDS = {
  hesoyam: 'cheat-health', baguvix: 'cheat-health', aezakmi: 'cheat-wanted', osrblhh: 'cheat-stars', jumpjet: 'cheat-jet',
  aspirine: 'cheat-health', preciousprotection: 'cheat-health', leavemealone: 'cheat-wanted', youwonttakemealive: 'cheat-stars', comeflywithme: 'cheat-jet',
  doge: 'doge', wow: 'doge', harlemshake: 'shake', gangnam: 'gangnam', creeper: 'creeper', herobrine: 'creeper', thecakeisalie: 'cake', nostalgia: 'nostalgia', arch: 'archhint',
};
const KONAMI = 'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a'.split(' ');

/** Words typed on the desktop, outside any text box. */
export const useCheats = () => {
  useEffect(() => {
    let word = '';
    let moves = [];
    const keys = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
      moves = [...moves, e.key.length === 1 ? e.key.toLowerCase() : e.key].slice(-KONAMI.length);
      if (moves.join() === KONAMI.join()) { moves = []; runEgg('konami'); return; }
      if (!/^[a-z]$/i.test(e.key)) return;
      word = (word + e.key.toLowerCase()).slice(-20);
      const hit = Object.keys(WORDS).find((w) => word.endsWith(w));
      if (hit) { word = ''; runEgg(WORDS[hit]); }
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, []);
};
