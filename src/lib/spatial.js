const mid = (n) => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

/** The element an arrow key leads to: the nearest one in that direction, straight ahead before off to the side. */
export const neighbour = (list, from, key) => {
  if (key === 'Home') return list[0];
  if (key === 'End') return list.at(-1);
  if (!from) return list[0];
  const [x, y] = mid(from);
  const side = key === 'ArrowLeft' || key === 'ArrowRight';
  const sign = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1;
  let best = from;
  let least = Infinity;
  for (const n of list) {
    if (n === from) continue;
    const [a, b] = mid(n);
    const ahead = (side ? a - x : b - y) * sign;
    const off = Math.abs(side ? b - y : a - x);
    if (ahead < 5) continue;
    const cost = ahead + off * 3;
    if (cost < least) { least = cost; best = n; }
  }
  return best;
};
export const isMove = (key) => /^(Arrow(Up|Down|Left|Right)|Home|End)$/.test(key);

/** Type the first letters of a name and the selection jumps to it. Returns the item, or nothing. */
export const makeFinder = () => {
  let text = '';
  let last = 0;
  return (key, names, at) => {
    const now = performance.now();
    text = now - last > 900 ? key : text + key;
    last = now;
    const same = [...text].every((c) => c === text[0]);
    const want = (same ? text[0] : text).toLowerCase();
    const start = same ? at + 1 : Math.max(0, at);
    for (let i = 0; i < names.length; i++) {
      const j = (start + i + names.length) % names.length;
      if (names[j].toLowerCase().startsWith(want)) return j;
    }
    return -1;
  };
};
