import { useEffect, useRef, useState } from 'react';
import useWindowStore from '../../store/useWindowStore';
import useConfigStore from '../../store/useConfigStore';
import { MenuBar } from '../shared/Menu';
import { message } from '../../lib/launch';

const PALETTE = '#000000 #7f7f7f #880015 #ed1c24 #ff7f27 #fff200 #22b14c #00a2e8 #3f48cc #a349a4 #ffffff #c3c3c3 #b97a57 #ffaec9 #ffc90e #efe4b0 #b5e61d #99d9ea #7092be #c8bfe7'.split(' ');
const ic = (d, fill = 'none') => <svg width="18" height="18" viewBox="0 0 18 18" fill={fill} stroke="#2b4a73" strokeWidth="1.300" strokeLinejoin="round" strokeLinecap="round">{d}</svg>;
const TOOLS = [
  ['pencil', 'Pencil', ic(<path d="M3 15l1-4L13 2l3 3-9 9z" fill="#f7d060" />)], ['fill', 'Fill with color', ic(<><path d="M3 9l6-6 6 6-6 6z" fill="#9fd0ff" /><path d="M16 11q2 3 0 4-2-1 0-4z" fill="#2b7fd0" /></>)], ['text', 'Text', ic(<path d="M4 4h10M9 4v11M7 15h4" strokeWidth="2" />)],
  ['eraser', 'Eraser', ic(<path d="M3 11l7-7 5 5-6 6H6z" fill="#ffb3c4" />)], ['pick', 'Color picker', ic(<path d="M3 15l1-3 6-6 2 2-6 6zM9 5l4 4M11 6l3-3 2 2-3 3z" fill="#cfe6ff" />)], ['brush', 'Brush', ic(<path d="M15 2L8 9l2 2zM8 9q-4 0-4 5l-2 1q6 2 8-4z" fill="#e88a3a" />)],
];
const SHAPES = [['line', <path key="l" d="M3 15L15 3" />], ['rect', <path key="r" d="M3 4h12v10H3z" />], ['oval', <ellipse key="o" cx="9" cy="9" rx="7" ry="5" />], ['tri', <path key="t" d="M9 3l7 12H2z" />], ['star', <path key="s" d="M9 2l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z" />], ['arrow', <path key="a" d="M2 7h7V3l7 6-7 6v-4H2z" />]];
const trace = (c, shape, a, b) => {
  const x = Math.min(a.x, b.x); const y = Math.min(a.y, b.y); const w = Math.abs(a.x - b.x); const h = Math.abs(a.y - b.y);
  const poly = (pts) => pts.forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](x + px * w, y + py * h));
  c.beginPath();
  if (shape === 'line') { c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); } else if (shape === 'rect') c.rect(x, y, w, h); else if (shape === 'oval') c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7);
  else { poly({ tri: [[0.5, 0], [1, 1], [0, 1]], star: [[0.5, 0], [0.62, 0.36], [1, 0.38], [0.7, 0.6], [0.81, 1], [0.5, 0.77], [0.19, 1], [0.3, 0.6], [0, 0.38], [0.38, 0.36]], arrow: [[0, 0.3], [0.5, 0.3], [0.5, 0], [1, 0.5], [0.5, 1], [0.5, 0.7], [0, 0.7]] }[shape]); c.closePath(); }
  c.stroke();
};
const flood = (c, x0, y0, hex) => {
  const { width: w, height: h } = c.canvas; const img = c.getImageData(0, 0, w, h); const px = new Uint32Array(img.data.buffer);
  const n = parseInt(hex.slice(1), 16); const want = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; const from = px[y0 * w + x0];
  if (from === want) return;
  const todo = [[x0, y0]];
  while (todo.length) { const [x, y] = todo.pop(); let l = x; const row = y * w; if (px[row + x] !== from) continue; while (l > 0 && px[row + l - 1] === from) l--; let up = false; let dn = false; for (let i = l; i < w && px[row + i] === from; i++) { px[row + i] = want; if (y > 0) { const u = px[row - w + i] === from; if (u && !up) todo.push([i, y - 1]); up = u; } if (y < h - 1) { const d = px[row + w + i] === from; if (d && !dn) todo.push([i, y + 1]); dn = d; } } }
  c.putImageData(img, 0, 0);
};

const Group = ({ name, children }) => <div className="rib-g"><div>{children}</div><small>{name}</small></div>;

const Paint = ({ windowData }) => {
  const cv = useRef(null);
  const [tool, setTool] = useState('brush');
  const [ink, setInk] = useState('#000000');
  const [paper, setPaper] = useState('#ffffff');
  const [slot, setSlot] = useState(1);
  const [size, setSize] = useState(5);
  const [spot, setSpot] = useState(null);
  const [words, setWords] = useState(null);
  const [zoom, setZoom] = useState(1);
  const undo = useRef([]); const redo = useRef([]);
  const [, bump] = useState(0);
  const act = useRef(null);
  useEffect(() => { const c = cv.current.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#fff'; c.fillRect(0, 0, 760, 420); useWindowStore.getState().updateWindowTitle(windowData.id, 'Untitled - Paint'); }, [windowData.id]);
  const ctx = () => cv.current.getContext('2d', { willReadFrequently: true });
  const snap = () => ctx().getImageData(0, 0, cv.current.width, cv.current.height);
  const keep = () => { undo.current = [...undo.current.slice(-24), snap()]; redo.current = []; bump((n) => n + 1); };
  const travel = (from, to) => { if (!from.current.length) return; to.current.push(snap()); ctx().putImageData(from.current.pop(), 0, 0); bump((n) => n + 1); };
  const pos = (e) => { const r = cv.current.getBoundingClientRect(); return { x: Math.floor((e.clientX - r.left) / zoom), y: Math.floor((e.clientY - r.top) / zoom) }; };
  const down = (e) => {
    if (e.button > 1 && e.button !== 2) return;
    const p = pos(e); const c = ctx(); const colour = e.button === 2 ? paper : ink;
    if (tool === 'pick') { const d = c.getImageData(p.x, p.y, 1, 1).data; setInk(`#${[...d].slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join('')}`); setTool('pencil'); return; }
    if (tool === 'text') { setWords({ ...p, text: '' }); return; }
    keep();
    if (tool === 'fill') { flood(c, p.x, p.y, colour); return; }
    e.currentTarget.setPointerCapture(e.pointerId);
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = tool === 'eraser' ? paper : colour; c.lineWidth = tool === 'pencil' ? 1 : tool === 'eraser' ? size * 3 : size;
    act.current = { a: p, last: p, base: snap() };
    if (!SHAPES.some(([s]) => s === tool)) { c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + 0.1, p.y); c.stroke(); }
  };
  const move = (e) => {
    const p = pos(e); setSpot(p);
    const s = act.current; if (!s) return;
    const c = ctx();
    if (SHAPES.some(([x]) => x === tool)) { c.putImageData(s.base, 0, 0); trace(c, tool, s.a, p); } else { c.beginPath(); c.moveTo(s.last.x, s.last.y); c.lineTo(p.x, p.y); c.stroke(); s.last = p; }
  };
  const write = () => { if (words?.text) { keep(); const c = ctx(); c.fillStyle = ink; c.font = `${10 + size * 2}px "Comic Sans MS", "Segoe UI"`; c.textBaseline = 'top'; words.text.split('\n').forEach((t, i) => c.fillText(t, words.x + 3, words.y + 3 + i * (10 + size * 2) * 1.25)); } setWords(null); };
  const clear = () => { keep(); const c = ctx(); c.fillStyle = '#fff'; c.fillRect(0, 0, 760, 420); };
  const save = () => { const a = document.createElement('a'); a.download = 'untitled.png'; a.href = cv.current.toDataURL(); a.click(); };
  const wall = () => { const s = document.createElement('canvas'); s.width = 760; s.height = 420; s.getContext('2d').drawImage(cv.current, 0, 0); useConfigStore.getState().setWallpaper(s.toDataURL('image/jpeg', 0.85)); };
  useEffect(() => { const k = (e) => { if (!e.ctrlKey || !cv.current?.closest('.win:not(.idle)')) return; if (e.key === 'z') { e.preventDefault(); travel(undo, redo); } if (e.key === 'y') { e.preventDefault(); travel(redo, undo); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); });
  return (
    <div className="col" style={{ height: '100%', background: '#cdd9ea' }}>
      <MenuBar menus={[['Paint', [{ label: 'New', short: 'Ctrl+N', action: clear }, { label: 'Save as PNG', action: save }, { label: 'Set as desktop background', action: wall }, '-', { label: 'About Paint', action: () => message({ title: 'About Paint', main: 'Paint', text: 'Every person who can design today started here, with the spray can.' }) }]], ['Edit', [{ label: 'Undo', short: 'Ctrl+Z', off: !undo.current.length, action: () => travel(undo, redo) }, { label: 'Redo', short: 'Ctrl+Y', off: !redo.current.length, action: () => travel(redo, undo) }]], ['View', [1, 2, 4].map((z) => ({ label: `${z * 100}%`, mark: z === zoom && 'dot', action: () => setZoom(z) }))]]} />
      <div className="ribbon">
        <Group name="Tools"><div className="rib-tools">{TOOLS.map(([id, label, icon]) => <button key={id} type="button" className={tool === id ? 'on' : ''} aria-label={label} title={label} onClick={() => setTool(id)}>{icon}</button>)}</div></Group>
        <Group name="Shapes"><div className="rib-tools">{SHAPES.map(([id, d]) => <button key={id} type="button" className={tool === id ? 'on' : ''} aria-label={id} title={id} onClick={() => setTool(id)}>{ic(d)}</button>)}</div></Group>
        <Group name="Size"><div className="col" style={{ gap: 3 }}>{[2, 5, 10, 18].map((s) => <button key={s} type="button" aria-label={`Size ${s}`} className={`rib-size${size === s ? ' on' : ''}`} onClick={() => setSize(s)}><i style={{ height: Math.min(9, s / 1.6 + 0.5) }} /></button>)}</div></Group>
        <Group name="Colors"><button type="button" className={`rib-ink${slot === 1 ? ' on' : ''}`} onClick={() => setSlot(1)}><i style={{ background: ink }} />Color 1</button><button type="button" className={`rib-ink${slot === 2 ? ' on' : ''}`} onClick={() => setSlot(2)}><i style={{ background: paper, width: 20, height: 20, margin: '5px 0 10px' }} />Color 2</button>
          <div className="rib-pal">{PALETTE.map((p) => <button key={p} type="button" aria-label={p} style={{ background: p }} onClick={() => (slot === 1 ? setInk(p) : setPaper(p))} onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); setPaper(p); }} />)}</div>
          <label className="rib-ink" title="Edit colors"><input type="color" aria-label="Edit colors" value={slot === 1 ? ink : paper} onChange={(e) => (slot === 1 ? setInk : setPaper)(e.target.value)} />Edit</label></Group>
      </div>
      <div className="grow" style={{ overflow: 'auto', padding: 5 }}>
        <div style={{ position: 'relative', width: 760 * zoom, height: 420 * zoom, boxShadow: '3px 3px 5px rgba(60,80,110,.45)' }}>
          <canvas ref={cv} width={760} height={420} style={{ width: '100%', height: '100%', imageRendering: zoom > 1 ? 'pixelated' : 'auto', cursor: 'crosshair', touchAction: 'none', background: '#fff' }} onPointerDown={down} onPointerMove={move} onPointerUp={() => { act.current = null; }} onPointerLeave={() => setSpot(null)} onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); }} />
          {words && <textarea autoFocus aria-label="Text" value={words.text} onChange={(e) => setWords({ ...words, text: e.target.value })} onBlur={write} style={{ position: 'absolute', left: words.x * zoom, top: words.y * zoom, minWidth: 180, minHeight: 50, border: '1px dashed #39f', background: 'none', color: ink, font: `${(10 + size * 2) * zoom}px "Comic Sans MS", "Segoe UI"`, padding: 2, userSelect: 'text' }} />}
        </div>
      </div>
      <div className="statusbar"><span style={{ width: 130 }}>{spot ? `${spot.x}, ${spot.y}px` : '\u00a0'}</span><span>760 × 420px</span><span>{zoom * 100}%</span></div>
    </div>
  );
};
export default Paint;
