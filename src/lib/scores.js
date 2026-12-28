// Best scores and wins, kept in this browser only.
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };

export const best = (id) => read(`sf-${id}`) || 0;
/** Keeps the better one of two results. `low`: smaller is better, like a time. */
export const keepBest = (id, value, low) => {
  const old = best(id);
  if (!old || (low ? value < old : value > old)) localStorage.setItem(`sf-${id}`, value);
  return best(id);
};
export const tally = () => read('sf-tally') || {};
/** One more game played, and maybe won */
export const count = (game, won) => {
  const all = tally();
  const [w, n] = all[game] || [0, 0];
  localStorage.setItem('sf-tally', JSON.stringify({ ...all, [game]: [w + (won ? 1 : 0), n + 1] }));
};
export const forgetScores = () => Object.keys(localStorage).filter((k) => /^sf-(tally|flappy|cube|mines-|pin|brick|ski|drive|pairs|cakes|shop|mahjong)/.test(k)).forEach((k) => localStorage.removeItem(k));
