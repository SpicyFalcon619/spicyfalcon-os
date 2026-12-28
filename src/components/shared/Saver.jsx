import { useEffect, useRef } from 'react';
import useWindowStore from '../../store/useWindowStore';
import useConfigStore from '../../store/useConfigStore';
import useDesktopStore from '../../store/useDesktopStore';
import { runSaver } from '../../lib/savers';

const start = (id) => (id === 'matrix' ? useWindowStore.getState().triggerMatrix() : useWindowStore.setState({ saver: id }));
export const showSaver = start;

const Screen = ({ id }) => {
  const ref = useRef(null);
  useEffect(() => {
    const stop = runSaver(ref.current, id);
    let from = null;
    const out = (e) => { if (e.type === 'keydown') { e.preventDefault(); e.stopImmediatePropagation(); } useWindowStore.setState({ saver: null }); };
    const move = (e) => { if (!from) from = [e.clientX, e.clientY]; else if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 12) out(e); };
    const arm = setTimeout(() => { window.addEventListener('pointermove', move); window.addEventListener('pointerdown', out); window.addEventListener('keydown', out, true); }, 500);
    return () => { stop(); clearTimeout(arm); window.removeEventListener('pointermove', move); window.removeEventListener('pointerdown', out); window.removeEventListener('keydown', out, true); };
  }, [id]);
  return <canvas ref={ref} data-saver={id} style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', zIndex: 99979, background: id === 'bubbles' ? 'transparent' : '#000', cursor: 'none' }} />;
};

/** Starts by itself when nobody has touched anything for a while */
const Saver = () => {
  const id = useWindowStore((s) => s.saver);
  const { saver, saverWait } = useConfigStore();
  useEffect(() => {
    if (saver === 'none') return undefined;
    let last = Date.now();
    const awake = () => { last = Date.now(); };
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel'];
    events.forEach((e) => window.addEventListener(e, awake, { passive: true, capture: true }));
    const t = setInterval(() => {
      const w = useWindowStore.getState();
      if (document.hidden || w.saver || w.showMatrix || w.showBSOD || useDesktopStore.getState().power !== 'on') { awake(); return; }
      if (Date.now() - last > saverWait * 60000) start(saver);
    }, 5000);
    return () => { clearInterval(t); events.forEach((e) => window.removeEventListener(e, awake, { capture: true })); };
  }, [saver, saverWait]);
  return id ? <Screen key={id} id={id} /> : null;
};
export default Saver;
