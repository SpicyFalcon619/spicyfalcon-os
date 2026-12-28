import { useEffect, useRef, useState } from 'react';
import useConfigStore from '../../store/useConfigStore';
import { TUNES, makeDeck } from '../../lib/tunes';

const time = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const LOOKS = ['Bars and Waves: Ocean Mist', 'Battery: my tornado is resting', 'Alchemy: Random'];

const visual = (c, W, H, look, data, wave, hue, t) => {
  if (look === 0) {
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    const n = 48; const w = W / n;
    for (let i = 0; i < n; i++) { const v = (data[Math.floor(1.6 * 1.105 ** i)] || 0) / 255; const h = v * H * 0.62; const g = c.createLinearGradient(0, H * 0.72 - h, 0, H * 0.72); g.addColorStop(0, `hsl(${hue + 20} 95% 78%)`); g.addColorStop(1, `hsl(${hue} 90% 35%)`); c.fillStyle = g; c.fillRect(i * w + 1, H * 0.72 - h, w - 2, h); c.fillStyle = `hsl(${hue} 90% 60% / .16)`; c.fillRect(i * w + 1, H * 0.72 + 3, w - 2, h * 0.35); c.fillStyle = '#e8f6ff'; c.fillRect(i * w + 1, H * 0.72 - h - 4, w - 2, 1.5); }
    return;
  }
  const bass = (data[1] + data[2] + data[3]) / 765;
  c.globalCompositeOperation = 'source-over';
  // Draw the last picture a little larger, which is the whole secret of 2009
  c.save(); c.translate(W / 2, H / 2); c.rotate(look === 1 ? 0.022 : Math.sin(t / 3) * 0.02); const z = 1.022 + bass * 0.03; c.scale(z, z); c.translate(-W / 2, -H / 2); c.globalAlpha = 0.94; c.drawImage(c.canvas, 0, 0, W, H); c.restore();
  c.globalAlpha = 1; c.fillStyle = 'rgba(0,0,0,.045)'; c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'lighter'; c.lineWidth = 2 + bass * 3; c.strokeStyle = `hsl(${(hue + t * 26) % 360} 95% ${45 + bass * 25}%)`;
  c.beginPath();
  if (look === 1) for (let i = 0; i <= 128; i++) { const a = (i / 128) * Math.PI * 2 + t * 0.4; const r = H * (0.13 + bass * 0.14) + (wave[(i % 128) * 3] - 128) * 0.7; c[i ? 'lineTo' : 'moveTo'](W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); }
  else { for (let i = 0; i < 128; i++) c[i ? 'lineTo' : 'moveTo']((i / 127) * W, H / 2 + Math.sin(i / 14 + t * 1.4) * H * 0.13 + (wave[i * 3] - 128) * 1.1); }
  c.stroke(); c.globalCompositeOperation = 'source-over';
};

const Round = ({ label, onClick, big, d, active }) => <button type="button" className={`wmp-key${big ? ' big' : ''}${active ? ' on' : ''}`} aria-label={label} title={label} onClick={onClick}><svg width={big ? 20 : 14} height={big ? 20 : 14} viewBox="0 0 14 14"><path d={d} fill="currentColor" /></svg></button>;

const MediaPlayer = ({ windowData }) => {
  const [n, setN] = useState(windowData.appData?.track ?? 0);
  const [on, setOn] = useState(false);
  const [secs, setSecs] = useState(0);
  const [look, setLook] = useState(0);
  const [loop, setLoop] = useState(true);
  const [mix, setMix] = useState(false);
  // Its slider is its own lane in the Volume Mixer, not the speakers
  const { volume = 100, muted = false } = useConfigStore((s) => s.mix.player) || {};
  const setLane = (patch) => useConfigStore.getState().setMix('player', patch);
  const deck = useRef(null);
  const cv = useRef(null);
  const state = useRef({});
  useEffect(() => { state.current = { n, look, loop, mix, on }; }, [n, look, loop, mix, on]);
  const choose = (k) => { setN(k); deck.current.load(k); deck.current.play(); setOn(true); };
  const jump = (d) => { const s = state.current; choose(s.mix ? (s.n + 1 + ((Math.random() * (TUNES.length - 1)) | 0)) % TUNES.length : (s.n + d + TUNES.length) % TUNES.length); };
  const jumpRef = useRef(jump);
  useEffect(() => { jumpRef.current = jump; });
  useEffect(() => {
    const d = makeDeck((s) => setSecs(s), () => { if (state.current.loop || state.current.n < TUNES.length - 1) jumpRef.current(1); else { setOn(false); setSecs(0); d.load(state.current.n); } });
    deck.current = d;
    return () => d.pause();
  }, []);
  // Opened from a file: play that tune
  useEffect(() => { const k = windowData.appData?.track ?? 0; setN(k); deck.current.load(k); deck.current.play(); setOn(true); }, [windowData.appData]);
  useEffect(() => {
    let raf; const t0 = performance.now(); const quiet = new Uint8Array(512); const flat = new Uint8Array(512).fill(128); const data = new Uint8Array(512); const wave = new Uint8Array(512);
    const c = cv.current.getContext('2d');
    const frame = (t) => {
      raf = requestAnimationFrame(frame);
      const el = cv.current; const W = el.clientWidth; const H = el.clientHeight;
      if (el.width !== W || el.height !== H) { el.width = W || 1; el.height = H || 1; }
      const s = deck.current?.scope();
      if (s && state.current.on) { s.getByteFrequencyData(data); s.getByteTimeDomainData(wave); }
      visual(c, W, H, state.current.look, state.current.on ? data : quiet, state.current.on ? wave : flat, TUNES[state.current.n].hue, (t - t0) / 1000);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);
  const tune = TUNES[n];
  const toggle = () => { if (on) { deck.current.pause(); setOn(false); } else { deck.current.play(); setOn(true); } };
  return (
    <div className="wmp">
      <div className="wmp-top"><span>Library</span><span className="drop">▶</span><span>Music</span><span className="drop">▶</span><b>Now Playing</b><button type="button" className="linky" onClick={() => setLook((look + 1) % LOOKS.length)}>Visualization: {LOOKS[look]}</button></div>
      <div className="wmp-mid">
        <div className="wmp-screen" onDoubleClick={() => setLook((look + 1) % LOOKS.length)}><canvas ref={cv} /><div className="wmp-now"><b>{tune.name}</b>{tune.artist}</div></div>
        <div className="wmp-list"><h3>Unsaved list</h3>{TUNES.map((t, i) => <button key={t.name} type="button" className={i === n ? 'on' : ''} onDoubleClick={() => choose(i)} onClick={() => i !== n && choose(i)}><span className="clip">{t.name}</span><span>{time(t.secs)}</span></button>)}<p>{TUNES.length} items, {time(TUNES.reduce((a, t) => a + t.secs, 0))}<br /><br />Written for this desktop and played live by your browser. Nothing here is a recording.</p></div>
      </div>
      <input type="range" className="wmp-seek" aria-label="Seek" min="0" max={tune.secs} value={Math.min(secs, tune.secs)} style={{ '--v': `${(secs / tune.secs) * 100}%` }} onChange={(e) => deck.current.seek(Number(e.target.value))} />
      <div className="wmp-bar">
        <div className="wmp-side clip"><span>{time(secs)}</span>{on ? ' Playing' : ' Paused'}</div>
        <Round label="Shuffle" active={mix} onClick={() => setMix(!mix)} d="M0 3h3l6 7h2V8l3 3-3 3v-2H8L2 5H0zM8 3h3V1l3 3-3 3V5H9L8 6 7 4z" /><Round label="Repeat" active={loop} onClick={() => setLoop(!loop)} d="M3 4h7V2l4 3-4 3V6H4v3H2V5zM11 10H4v2L0 9l4-3v2h6V6h2v3z" /><i />
        <Round label="Stop" onClick={() => { deck.current.load(n); setOn(false); }} d="M2 2h10v10H2z" /><Round label="Previous" onClick={() => (secs > 4 ? deck.current.seek(0) : jump(-1))} d="M1 2h2v4l5-4v4l5-4v10L8 8v4L3 8v4H1z" />
        <Round big label={on ? 'Pause' : 'Play'} onClick={toggle} d={on ? 'M2 1h4v12H2zM8 1h4v12H8z' : 'M3 1l10 6-10 6z'} />
        <Round label="Next" onClick={() => jump(1)} d="M13 2h-2v4L6 2v4L1 2v10l5-4v4l5-4v4h2z" /><i /><Round label={muted ? 'Unmute' : 'Mute'} active={muted} onClick={() => setLane({ muted: !muted })} d="M0 5h3l4-4v12L3 9H0zM9 4q3 3 0 6v-2q1-1 0-2zM10 1q6 6 0 12v-2q4-4 0-8z" />
        <input type="range" className="wmp-vol" aria-label="Volume" min="0" max="100" value={muted ? 0 : volume} style={{ '--v': `${muted ? 0 : volume}%` }} onChange={(e) => setLane({ volume: Number(e.target.value), muted: false })} /><div className="wmp-side" />
      </div>
    </div>
  );
};
export default MediaPlayer;
