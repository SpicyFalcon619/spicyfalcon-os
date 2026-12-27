import { useLayoutEffect, useRef } from 'react';

/** A picture of a live window: its DOM is copied and scaled down, canvases included. */
const Thumb = ({ id, width = 170, height = 118 }) => {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const holder = ref.current;
    const draw = () => {
      const source = document.querySelector(`[data-win="${id}"]`);
      if (!source || !holder) return;
      const w = source.offsetWidth;
      const h = source.offsetHeight;
      const k = Math.min(width / w, height / h, 1);
      const copy = source.cloneNode(true);
      const from = source.querySelectorAll('canvas');
      copy.querySelectorAll('canvas').forEach((c, i) => { try { c.getContext('2d').drawImage(from[i], 0, 0); } catch { /* not a 2d canvas */ } });
      copy.querySelectorAll('iframe').forEach((f) => { const d = document.createElement('div'); d.style.cssText = 'flex:1;width:100%;height:100%;background:#fff'; f.replaceWith(d); });
      copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
      copy.removeAttribute('data-win');
      copy.className = copy.className.replace(/\b(min|peeked|idle|closing|quake)\b/g, '');
      copy.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px;transform:scale(${k});transform-origin:0 0;animation:none;transition:none;pointer-events:none;backdrop-filter:none`;
      copy.inert = true;
      const frame = document.createElement('div');
      frame.style.cssText = `position:relative;width:${w * k}px;height:${h * k}px;overflow:hidden`;
      frame.append(copy);
      holder.replaceChildren(frame);
    };
    draw();
    const t = setInterval(draw, 900);
    return () => clearInterval(t);
  }, [id, width, height]);
  return <div className="thumb-view" ref={ref} aria-hidden="true" />;
};
export default Thumb;
