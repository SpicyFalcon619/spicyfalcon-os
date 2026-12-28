import { useEffect, useRef } from 'react';
import useWindowStore from '../store/useWindowStore';

/**
 * A canvas that runs a game sixty times a second while its window is in front.
 * `make({ held, size })` returns { update, draw(c, w, h), key?(name, event), end?, peek? }. With `box` the drawing is always box[0] by box[1] and gets scaled to fit.
 */
export const useStage = (windowData, make, box) => {
  const ref = useRef(null);
  const front = useRef(true);
  const active = useWindowStore((s) => s.activeWindowId === windowData.id);
  const small = useWindowStore((s) => s.windows.find((w) => w.id === windowData.id)?.isMinimized);
  useEffect(() => { front.current = active && !small; }, [active, small]);
  useEffect(() => {
    const canvas = ref.current;
    const c = canvas.getContext('2d');
    const held = new Set();
    const size = { w: 0, h: 0, k: 1, dx: 0, dy: 0 };
    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, canvas.clientWidth * dpr); canvas.height = Math.max(1, canvas.clientHeight * dpr);
      const [w, h] = box || [canvas.clientWidth, canvas.clientHeight];
      const k = Math.min(canvas.width / w, canvas.height / h);
      Object.assign(size, { w, h, k, dx: (canvas.width - w * k) / 2, dy: (canvas.height - h * k) / 2, dpr });
    };
    fit();
    const watch = new ResizeObserver(fit); watch.observe(canvas);
    const game = make({ held, size });
    if (navigator.webdriver) window.stage = game.peek; // the tests look into the game through this
    let raf; let last = performance.now(); let left = 0;
    const loop = (now) => {
      left += Math.min(80, Math.max(0, now - last)); last = now;
      while (left >= 16.6) { if (front.current) game.update(); left -= 16.6; }
      c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, canvas.width, canvas.height);
      c.setTransform(size.k, 0, 0, size.k, size.dx, size.dy);
      c.save(); if (box) { c.beginPath(); c.rect(0, 0, size.w, size.h); c.clip(); } game.draw(c, size.w, size.h); c.restore();
      if (!front.current) { c.fillStyle = 'rgba(0,8,20,.55)'; c.fillRect(0, 0, size.w, size.h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '600 22px "Segoe UI", sans-serif'; c.fillText('Paused', size.w / 2, size.h / 2); c.textAlign = 'left'; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const name = (e) => (e.key === ' ' ? 'space' : e.key.toLowerCase());
    const down = (e) => {
      if (!front.current || e.ctrlKey || e.altKey || e.metaKey || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
      if (/^(arrow|space|pagedown|pageup)/.test(name(e)) || e.key === '/' || e.key === "'") e.preventDefault();
      held.add(name(e)); if (!e.repeat) game.key?.(name(e), e);
    };
    const up = (e) => held.delete(name(e));
    const drop = () => held.clear();
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', drop);
    return () => { cancelAnimationFrame(raf); watch.disconnect(); game.end?.(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', drop); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return ref;
};
/** Where on the drawing the mouse is */
export const spot = (e, [w, h]) => { const r = e.currentTarget.getBoundingClientRect(); const k = Math.min(r.width / w, r.height / h); return [(e.clientX - r.left - (r.width - w * k) / 2) / k, (e.clientY - r.top - (r.height - h * k) / 2) / k]; };
