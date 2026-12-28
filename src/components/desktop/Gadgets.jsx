import { EGGS } from '../../data/eggs';
import { useEffect, useRef, useState } from 'react';
import useConfigStore from '../../store/useConfigStore';
import useWindowStore from '../../store/useWindowStore';
import { WALLPAPERS } from '../../data/files';
import { launch } from '../../lib/launch';

const useTick = (ms) => { const [n, set] = useState(0); useEffect(() => { const t = setInterval(() => set((x) => x + 1), ms); return () => clearInterval(t); }, [ms]); return n; };

const Clock = () => {
  useTick(1000);
  const now = new Date();
  const hand = (deg, len, w, c) => <line y1="9" y2={-len} stroke={c} strokeWidth={w} strokeLinecap="round" transform={`rotate(${deg})`} />;
  return (
    <svg width="130" height="130" viewBox="-65 -65 130 130" role="img" aria-label="Clock">
      <circle r="62" fill="#2b2f36" /><circle r="62" fill="none" stroke="#b9c1cb" strokeWidth="3" /><circle r="55" fill="#fbfbf6" />
      {Array.from({ length: 12 }, (_, i) => <text key={i} x={43 * Math.sin((i + 1) * Math.PI / 6)} y={-43 * Math.cos((i + 1) * Math.PI / 6) + 5} fontSize="13" textAnchor="middle" fill="#222" fontFamily="Segoe UI">{i + 1}</text>)}
      {hand((now.getHours() % 12) * 30 + now.getMinutes() / 2, 25, 4, '#222')}{hand(now.getMinutes() * 6, 39, 3, '#222')}{hand(now.getSeconds() * 6, 44, 1.2, '#c22')}
      <circle r="4" fill="#c22" /><path d="M-50-18Q0-74 50-18 0-32-50-18z" fill="#fff" opacity=".4" />
    </svg>
  );
};
const Meter = () => {
  useTick(1200);
  const open = useWindowStore((s) => s.windows.length);
  const cpu = Math.min(99, 6 + open * 7 + Math.random() * 9);
  const ram = Math.min(99, 31 + open * 4 + Math.random() * 2);
  const dial = (v, r, x, y, label) => (
    <g transform={`translate(${x} ${y})`}><circle r={r} fill="#15181d" stroke="#aeb7c2" strokeWidth="3" />
      {Array.from({ length: 11 }, (_, i) => <line key={i} y1={-r + 6} y2={-r + 11} stroke={i > 7 ? '#ff5540' : '#fff'} strokeWidth="2" transform={`rotate(${-130 + i * 26})`} />)}
      <line y1="6" y2={-r + 13} stroke="#ff8a2a" strokeWidth="2.500" transform={`rotate(${-130 + v * 2.6})`} style={{ transition: 'transform .5s' }} /><circle r="4" fill="#d9dee5" />
      <text y={r * 0.62} fontSize="12" fill="#fff" textAnchor="middle" fontFamily="Segoe UI">{Math.round(v)}%</text><text y={r * 0.62 - 12} fontSize="8" fill="#9aa5b2" textAnchor="middle" fontFamily="Segoe UI">{label}</text></g>
  );
  return <svg width="140" height="120" viewBox="0 0 140 120" role="img" aria-label="CPU meter">{dial(cpu, 44, 50, 66, 'CPU')}{dial(ram, 30, 106, 34, 'RAM')}</svg>;
};
const Slides = () => {
  const n = useTick(6000);
  const [name, f] = WALLPAPERS[(n + 1) % WALLPAPERS.length];
  return <img src={`/assets/wallpapers/thumbs/${f}.jpg`} alt={name} width="136" height="94" style={{ objectFit: 'cover', border: '4px solid #fff', boxShadow: '0 2px 8px rgba(0,0,0,.5)', display: 'block' }} />;
};
/* A plant that needs you, from PhytoCast */
const Plant = () => {
  const [wet, setWet] = useState(() => Number(localStorage.getItem('sf-plant') || Date.now()));
  useTick(5000);
  const mood = Math.max(0, 1 - (Date.now() - wet) / 240000);
  const water = () => { const t = Date.now(); localStorage.setItem('sf-plant', t); setWet(t); };
  return (
    <button type="button" onClick={water} title="Water the plant" style={{ border: 0, background: 'none', color: '#fff', textShadow: '0 1px 3px #000', width: 120 }}>
      <svg width="104" height="118" viewBox="0 0 48 52" style={{ filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.45))' }}>
        <g style={{ transform: `rotate(${(1 - mood) * 38}deg)`, transformOrigin: '24px 33px', transition: 'transform 1s' }}><path d="M24 33Q24 20 24 11" stroke="#3b8f2a" strokeWidth="2" /><path d="M24 24Q9 24 8 9q15 0 16 15zM24 19Q25 4 40 4q0 15-16 15z" fill={`hsl(${70 + mood * 40} 50% ${46 - mood * 6}%)`} stroke="#2f7a21" /></g>
        <path d="M14 33h20l-2.500 16h-15z" fill="#c9693a" stroke="#8a3f1c" /><path d="M13 31h22v5H13z" fill="#dd8250" stroke="#8a3f1c" />
      </svg>
      <div>{mood > 0.6 ? 'Happy' : mood > 0.2 ? 'A bit dry' : 'Click to water me'}</div>
    </button>
  );
};
export const GADGETS = {
  clock: ['Clock', Clock, 'Watch the clock in your own time zone.'], meter: ['CPU Meter', Meter, 'See the load of this desktop. Open more windows to move it.'],
  slides: ['Slide Show', Slides, 'Show a continuous slide show of your pictures.'], plant: ['Plant', Plant, 'It wilts in four minutes. From the people behind PhytoCast.'],
};

const Holder = ({ g, i }) => {
  const beside = useConfigStore((s) => s.note?.open !== false && s.note?.x === undefined);
  const { moveGadget, removeGadget } = useConfigStore.getState();
  const Body = GADGETS[g.kind][1];
  const drag = useRef(null);
  const [off, setOff] = useState(null);
  const x = g.x ?? window.innerWidth - (beside ? 440 : 176);
  const y = g.y ?? 24 + i * 152;
  return (
    <div
      className="gadget" style={{ left: Math.min(x, window.innerWidth - 60) + (off?.x || 0), top: Math.min(y, window.innerHeight - 100) + (off?.y || 0) }}
      onPointerDown={(e) => { e.stopPropagation(); if (e.target.closest('.gx')) return; drag.current = { x: e.clientX, y: e.clientY, el: e.currentTarget }; }}
      onPointerMove={(e) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x; const dy = e.clientY - d.y; if (off || Math.hypot(dx, dy) > 4) { if (!off) d.el.setPointerCapture(e.pointerId); setOff({ x: dx, y: dy }); } }}
      onPointerUp={() => { drag.current = null; if (off) { moveGadget(g.kind, x + off.x, Math.max(0, y + off.y)); setOff(null); } }}
    >
      <Body /><button type="button" className="gx" aria-label={`Close ${GADGETS[g.kind][0]}`} onClick={() => removeGadget(g.kind)}><svg width="8" height="8"><path d="M1 1l6 6M7 1L1 7" stroke="#fff" strokeWidth="1.500" /></svg></button>
    </div>
  );
};

/* Sticky Notes */
const FIRST = `To do:\n- update the resume\n- sleep before 3 AM\n- find the ${EGGS.length} hidden things on this PC\n- stop saying "one last bug"`;
const Note = () => {
  const { note, set } = useConfigStore();
  const n = note || { text: FIRST, open: true };
  const drag = useRef(null);
  const x = n.x ?? window.innerWidth - 268;
  const y = n.y ?? 26;
  if (!n.open) return null;
  const save = (patch) => set({ note: { ...n, ...patch } });
  return (
    <div className="note" style={{ left: Math.min(x, window.innerWidth - 60), top: Math.min(y, window.innerHeight - 90), width: 226, height: 214 }} onPointerDown={(e) => e.stopPropagation()} onContextMenu={(e) => e.stopPropagation()}>
      <div
        className="note-bar"
        onPointerDown={(e) => { if (e.target.tagName === 'BUTTON') return; drag.current = { sx: e.clientX, sy: e.clientY, x, y }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const d = drag.current; if (d) save({ x: d.x + e.clientX - d.sx, y: Math.max(0, d.y + e.clientY - d.sy) }); }} onPointerUp={() => { drag.current = null; }}
      >
        <button type="button" aria-label="New note" title="New Note" onClick={() => save({ text: '' })}>+</button><button type="button" aria-label="Delete note" title="Delete Note" onClick={() => save({ open: false })}>×</button>
      </div>
      <textarea value={n.text} aria-label="Sticky note" spellCheck="false" onChange={(e) => save({ text: e.target.value })} />
    </div>
  );
};

const Gadgets = () => {
  const gadgets = useConfigStore((s) => s.gadgets);
  return <>{gadgets.filter((g) => GADGETS[g.kind]).map((g, i) => <Holder key={g.kind} g={g} i={i} />)}<Note /></>;
};

export const Gallery = () => {
  const { gadgets, addGadget, removeGadget } = useConfigStore();
  const [on, setOn] = useState('clock');
  return (
    <div className="col" style={{ height: '100%', background: 'linear-gradient(#f7fbff,#dbe7f5)' }}>
      <div className="row grow" style={{ flexWrap: 'wrap', gap: 10, padding: 18, alignContent: 'flex-start' }}>
        {Object.entries(GADGETS).map(([id, [name, Body]]) => {
          const added = gadgets.some((g) => g.kind === id);
          return (
            <button key={id} type="button" className={`cell${on === id ? ' on' : ''}`} style={{ width: 122, height: 128, flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: 4, padding: 6, background: 'none' }} onClick={() => setOn(id)} onDoubleClick={() => (added ? removeGadget(id) : addGadget(id))}>
              <span style={{ height: 88, display: 'grid', placeItems: 'center', transform: 'scale(.66)', pointerEvents: 'none' }} inert><Body /></span>{name}
            </button>
          );
        })}
      </div>
      <div className="row" style={{ gap: 14, padding: '12px 16px', borderTop: '1px solid #b9c9dc', background: '#f1f5fb' }}>
        <div className="grow"><b>{GADGETS[on][0]}</b><div style={{ color: '#444' }}>{GADGETS[on][2]}</div></div>
        <button type="button" className="btn" onClick={() => launch('sticky')}>Sticky note</button>
        <button type="button" className="btn default" onClick={() => (gadgets.some((g) => g.kind === on) ? removeGadget(on) : addGadget(on))}>{gadgets.some((g) => g.kind === on) ? 'Remove' : 'Add'}</button>
      </div>
    </div>
  );
};
export default Gadgets;
