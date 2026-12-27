import { useEffect, useRef, useState } from 'react';
import useWindowStore from '../../store/useWindowStore';
import useConfigStore from '../../store/useConfigStore';
import { WALLPAPERS } from '../../data/files';
import { message } from '../../lib/launch';

const Key = ({ label, onClick, children, big }) => <button type="button" className={big ? 'pv-play' : 'pv-key'} aria-label={label} title={label} onClick={onClick}><svg width={big ? 22 : 17} height={big ? 22 : 17} viewBox="0 0 18 18" fill="none" stroke={big ? '#fff' : '#2f5f9e'} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">{children}</svg></button>;
const PhotoViewer = ({ windowData }) => {
  const [i, setI] = useState(windowData.appData?.index ?? 0);
  const [zoom, setZoom] = useState(1);
  const [turn, setTurn] = useState(0);
  const [at, setAt] = useState([0, 0]);
  const [show, setShow] = useState(!!windowData.appData?.slideshow);
  const drag = useRef(null);
  const [name, file] = WALLPAPERS[i];
  const go = (d) => { setI((n) => (n + d + WALLPAPERS.length) % WALLPAPERS.length); setZoom(1); setTurn(0); setAt([0, 0]); };
  const front = useWindowStore((s) => s.activeWindowId === windowData.id);
  useEffect(() => { useWindowStore.getState().updateWindowTitle(windowData.id, `${name} - Windows Photo Viewer`); }, [name, windowData.id]);
  useEffect(() => { if (!front && !show) return undefined; const k = (e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); if (e.key === 'Escape') setShow(false); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [front, show]);
  useEffect(() => { if (!show) return undefined; const t = setInterval(() => go(1), 4500); return () => clearInterval(t); }, [show]);
  const src = `/assets/wallpapers/${file}.jpg`;
  if (show) return <div className="pv-show" onClick={() => setShow(false)} title="Click to stop"><img key={i} src={src} alt={name} /></div>;
  return (
    <div className="pv">
      <div className="cmdbar"><button type="button" onClick={() => useConfigStore.getState().setWallpaper(src)}>Set as desktop background</button><button type="button" onClick={() => message({ title: 'Print Pictures', icon: 'error', text: 'The printer is out of cyan. You are printing in black and white. It does not care.' })}>Print</button><button type="button" onClick={() => message({ title: 'Burn', text: 'Please insert a blank disc into drive D:.\n\nYou have one, in a drawer, with "songs 2009 FINAL" written on it.' })}>Burn</button></div>
      <div className="pv-stage" onWheel={(e) => setZoom((z) => Math.min(6, Math.max(1, z * (e.deltaY < 0 ? 1.15 : 0.87))))} onPointerDown={(e) => { drag.current = [e.clientX - at[0], e.clientY - at[1]]; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { if (drag.current && zoom > 1) setAt([e.clientX - drag.current[0], e.clientY - drag.current[1]]); }} onPointerUp={() => { drag.current = null; }}>
        <img src={src} alt={name} draggable="false" style={{ transform: `translate(${zoom > 1 ? at[0] : 0}px,${zoom > 1 ? at[1] : 0}px) scale(${zoom}) rotate(${turn}deg)`, cursor: zoom > 1 ? 'grab' : 'default' }} />
      </div>
      <div className="pv-foot"><div className="pv-bar">
        <Key label="Zoom in" onClick={() => setZoom((z) => Math.min(6, z * 1.4))}><circle cx="7.500" cy="7.500" r="5" /><path d="M11.500 11.500L16 16M5.500 7.500h4M7.500 5.500v4" /></Key><Key label="Actual size" onClick={() => { setZoom(1); setAt([0, 0]); setTurn(0); }}><path d="M2 6V2h4M12 2h4v4M16 12v4h-4M6 16H2v-4" /></Key><i />
        <Key label="Previous" onClick={() => go(-1)}><path d="M9 3v12L2 9zM16 3v12L9 9z" fill="#2f5f9e" strokeWidth="1" /></Key><Key big label="Play slide show" onClick={() => setShow(true)}><path d="M3 4h12v9H3zM7 16h4" /></Key><Key label="Next" onClick={() => go(1)}><path d="M9 3v12l7-6zM2 3v12l7-6z" fill="#2f5f9e" strokeWidth="1" /></Key><i />
        <Key label="Rotate left" onClick={() => setTurn((t) => t - 90)}><path d="M4 9a6 6 0 1 1 2 4M4 4v5h5" /></Key><Key label="Rotate right" onClick={() => setTurn((t) => t + 90)}><path d="M14 9a6 6 0 1 0-2 4M14 4v5H9" /></Key><Key label="Delete" onClick={() => message({ title: 'Delete File', icon: 'shield', text: 'This picture has been in every Windows folder since 2009. It cannot be deleted. It can only be ignored.' })}><path d="M4 4l10 10M14 4L4 14" stroke="#c0392b" strokeWidth="2.600" /></Key>
      </div></div>
    </div>
  );
};
export default PhotoViewer;
