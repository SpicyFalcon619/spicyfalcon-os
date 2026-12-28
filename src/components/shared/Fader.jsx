import { useEffect, useRef, useState } from 'react';
import { loudness } from '../../lib/sounds';
import { sampleVolume } from '../../lib/volume';

const THUMB = 11;

/**
 * A volume slider with the level meter in its track. Green is what you hear.
 * Grey is how loud the program would be with every slider at the top, as in Windows 7.
 */
export const Fader = ({ channel, label, value, onChange, height = 116, autoFocus }) => {
  const root = useRef(null);
  const green = useRef(null);
  const grey = useRef(null);
  const [held, setHeld] = useState(false);

  useEffect(() => { if (autoFocus) root.current.focus({ preventScroll: true }); }, [autoFocus]);
  useEffect(() => {
    let raf;
    let heard = 0;
    let full = 0;
    let last = performance.now();
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const fall = Math.max(0, Math.min(0.1, (now - last) / 1000)) * 1.5; // up at once, down slowly
      last = now;
      const level = loudness(channel);
      heard = Math.max(level.heard, heard - fall);
      full = Math.max(level.full, full - fall);
      if (green.current) green.current.style.transform = `scaleY(${heard.toFixed(3)})`;
      if (grey.current) grey.current.style.transform = `scaleY(${full.toFixed(3)})`;
      root.current?.setAttribute('data-level', heard.toFixed(2));
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [channel]);

  const set = (v) => {
    const next = Math.max(0, Math.min(100, Math.round(v)));
    if (next !== value) { onChange(next); sampleVolume(); }
  };
  const point = (e) => {
    const box = root.current.getBoundingClientRect();
    set(100 - ((e.clientY - box.top - THUMB / 2) / (box.height - THUMB)) * 100);
  };
  const keys = (e) => {
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 20, PageDown: -20 }[e.key];
    const to = { Home: 100, End: 0 }[e.key];
    if (step === undefined && to === undefined) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    e.preventDefault();
    e.stopPropagation();
    set(to ?? value + step * (Math.abs(step) === 1 ? 2 : 1));
  };
  const spot = ((100 - value) / 100) * (height - THUMB);

  return (
    <div
      ref={root} className={`fader${held ? ' held' : ''}`} role="slider" tabIndex={0} aria-label={label} aria-orientation="vertical"
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} style={{ height }}
      onKeyDown={keys} onWheel={(e) => set(value + (e.deltaY < 0 ? 2 : -2))}
      onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); setHeld(true); point(e); }}
      onPointerMove={(e) => held && point(e)}
      onPointerUp={() => { if (held) { setHeld(false); sampleVolume(0); } }} onPointerCancel={() => setHeld(false)}
    >
      <div className="fader-track"><i ref={grey} className="full" /><i ref={green} className="heard" /></div>
      <div className="fader-thumb" style={{ top: spot }}>{held && <span className="tip">{value}</span>}</div>
    </div>
  );
};

export const MuteKey = ({ muted, onClick, name }) => (
  <button type="button" className="mute" onClick={onClick} aria-pressed={!!muted} aria-label={`${muted ? 'Unmute' : 'Mute'} ${name}`} title={`${muted ? 'Unmute' : 'Mute'} ${name}`}>
    <svg width="17" height="15" viewBox="0 0 17 15" fill="none" stroke="#2f6fb5" strokeWidth="1.300"><path d="M1.500 5h2.500l3.500-3.200v11.400L4 10H1.500z" fill="#2f6fb5" stroke="none" />{muted ? <path d="M10 5l4.500 5M14.500 5L10 10" stroke="#d22" strokeWidth="1.700" /> : <path d="M9.500 5.500q1.300 2 0 4M11.700 3.800q2.500 3.700 0 7.400" />}</svg>
  </button>
);
