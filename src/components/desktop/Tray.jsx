import { useEffect, useMemo, useState } from 'react';
import useDesktopStore from '../../store/useDesktopStore';
import useConfigStore from '../../store/useConfigStore';
import useEggStore, { find } from '../../store/useEggStore';
import useFx from '../../store/useFx';
import { EGGS } from '../../data/eggs';
import { launch } from '../../lib/launch';
import { play } from '../../lib/sounds';

const useNow = (ms = 1000) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), ms); return () => clearInterval(t); }, [ms]);
  return now;
};

const Battery = ({ level, charging }) => (
  <svg width="17" height="16" viewBox="0 0 17 16">
    <rect x="5.500" y="2.500" width="7" height="12" rx="1" fill="rgba(0,0,0,.25)" stroke="#fff" /><rect x="7.500" y=".5" width="3" height="2" fill="#fff" />
    <rect x="7" y={13 - (level / 100) * 9} width="4" height={(level / 100) * 9} fill={level > 20 ? '#fff' : '#ff7a5c'} />
    {charging && <path d="M1.500 9.500h3.500M1.500 12.500h3.500M3.200 7.500v7" stroke="#fff" strokeWidth="1.300" fill="none" />}
  </svg>
);
const Bars = ({ n = 5, dark }) => (
  <svg width="17" height="15" viewBox="0 0 17 15">
    {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={i * 3.300 + 0.5} y={11 - i * 2.400} width="2.300" height={3.500 + i * 2.400} fill={dark ? (i < n ? '#3fa53b' : '#cfd6dd') : `rgba(255,255,255,${i < n ? 1 : 0.35})`} />)}
  </svg>
);
const Speaker = ({ volume, muted }) => (
  <svg width="17" height="15" viewBox="0 0 17 15" fill="none" stroke="#fff" strokeWidth="1.200" strokeLinecap="round">
    <path d="M1.500 5h2.500l3.500-3.200v11.400L4 10H1.500z" fill="#fff" stroke="none" />
    {muted ? <path d="M10 5l4.500 5M14.500 5L10 10" stroke="#ff6a5c" strokeWidth="1.700" /> : (
      <>
        {volume > 0 && <path d="M9.500 5.500q1.300 2 0 4" />}
        {volume > 33 && <path d="M11.700 3.800q2.500 3.700 0 7.400" />}
        {volume > 66 && <path d="M13.900 2.200q3.700 5.300 0 10.600" />}
      </>
    )}
  </svg>
);
const Flag = ({ news }) => (
  <svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 15V1.500" stroke="#fff" strokeWidth="1.500" /><path d="M3.500 2q3-1.500 5 0t5 0v6.500q-3 1.500-5 0t-5 0z" fill="#fff" />{news && <circle cx="11.500" cy="11.500" r="4" fill="#e23b25" stroke="#fff" />}</svg>
);

/* ---------- Clock and calendar ---------- */
const Calendar = () => {
  const now = useNow();
  const [view, setView] = useState({ y: now.getFullYear(), m: now.getMonth(), zoom: 0 }); // zoom: 0 days, 1 months, 2 years
  const [picked, setPicked] = useState(null);
  const days = useMemo(() => {
    const first = new Date(view.y, view.m, 1).getDay();
    return Array.from({ length: 42 }, (_, i) => new Date(view.y, view.m, i - first + 1));
  }, [view.y, view.m]);
  const go = (d) => setView((v) => {
    if (v.zoom === 0) { const n = new Date(v.y, v.m + d, 1); return { ...v, y: n.getFullYear(), m: n.getMonth() }; }
    return { ...v, y: v.y + d * (v.zoom === 1 ? 1 : 10) };
  });
  const pick = (d) => {
    setPicked(d.toDateString());
    if (d.getFullYear() === 2012 && d.getMonth() === 11 && d.getDate() === 21) useFx.getState().show('apocalypse');
  };
  const h = now.getHours() % 12 + now.getMinutes() / 60;
  const hand = (deg, len, w, c) => <line x1="0" y1="7" x2="0" y2={-len} stroke={c} strokeWidth={w} strokeLinecap="round" transform={`rotate(${deg})`} />;
  const decade = Math.floor(view.y / 10) * 10;
  return (
    <div className="flyout" onPointerDown={(e) => e.stopPropagation()}>
      <div className="fly-body" style={{ width: 372 }}>
        <div style={{ textAlign: 'center', padding: '11px 0 2px' }}>{now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</div>
        <div className="row" style={{ justifyContent: 'space-between', padding: '8px 16px 12px' }}>
          <div className="cal">
            <div className="cal-head">
              <button type="button" aria-label="Earlier" onClick={() => go(-1)}>◂</button>
              <button type="button" disabled={view.zoom === 2} onClick={() => setView((v) => ({ ...v, zoom: v.zoom + 1 }))}>
                {view.zoom === 0 ? new Date(view.y, view.m).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : view.zoom === 1 ? view.y : `${decade}-${decade + 9}`}
              </button>
              <button type="button" aria-label="Later" onClick={() => go(1)}>▸</button>
            </div>
            {view.zoom === 0 && (
              <div className="cal-grid">
                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => <span key={d}>{d}</span>)}
                {days.map((d) => (
                  <button key={d.getTime()} type="button" onClick={() => pick(d)} className={`${d.getMonth() !== view.m ? 'out ' : ''}${d.toDateString() === now.toDateString() ? 'today ' : ''}${picked === d.toDateString() ? 'on' : ''}`}>{d.getDate()}</button>
                ))}
              </div>
            )}
            {view.zoom === 1 && <div className="cal-grid big">{Array.from({ length: 12 }, (_, i) => <button key={i} type="button" onClick={() => setView((v) => ({ ...v, m: i, zoom: 0 }))}>{new Date(2000, i).toLocaleDateString('en-US', { month: 'short' })}</button>)}</div>}
            {view.zoom === 2 && <div className="cal-grid big">{Array.from({ length: 12 }, (_, i) => decade - 1 + i).map((yr) => <button key={yr} type="button" className={yr < decade || yr > decade + 9 ? 'out' : ''} onClick={() => setView((v) => ({ ...v, y: yr, zoom: 1 }))}>{yr}</button>)}</div>}
          </div>
          <div style={{ textAlign: 'center' }}>
            <svg width="126" height="126" viewBox="-63 -63 126 126">
              <defs><radialGradient id="face" cx=".4" cy=".3"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#d5e1ee" /></radialGradient></defs>
              <circle r="59" fill="url(#face)" stroke="#8b9cb3" strokeWidth="3" /><circle r="55" fill="none" stroke="#fff" />
              {Array.from({ length: 60 }, (_, i) => <line key={i} y1={-52} y2={i % 5 ? -50 : -46} stroke="#4a5b73" strokeWidth={i % 5 ? 0.8 : 1.800} transform={`rotate(${i * 6})`} />)}
              {hand(h * 30, 28, 3.400, '#24344a')}{hand(now.getMinutes() * 6 + now.getSeconds() / 10, 42, 2.400, '#24344a')}{hand(now.getSeconds() * 6, 46, 1, '#3b8fd6')}
              <circle r="3" fill="#24344a" />
            </svg>
            <div style={{ marginTop: 6 }}>{now.toLocaleTimeString('en-US')}</div>
          </div>
        </div>
        <div className="fly-foot"><button type="button" className="linky" onClick={() => launch('gadgets')}>Add a clock to the desktop...</button></div>
      </div>
    </div>
  );
};

/* ---------- Volume ---------- */
const Volume = () => {
  const { volume, muted, setVolume, toggleMute } = useConfigStore();
  return (
    <div className="flyout" style={{ right: 78 }} onPointerDown={(e) => e.stopPropagation()}>
      <div className="fly-body col" style={{ width: 78, alignItems: 'center' }}>
        <img src="/assets/icons/volume.png" alt="" width="32" height="32" style={{ margin: '12px 0 8px' }} />
        <div style={{ height: 142, width: 30, position: 'relative' }}>
          <input
            type="range" className="slider" min="0" max="100" value={muted ? 0 : volume} aria-label="Volume"
            style={{ position: 'absolute', width: 140, left: -55, top: 60, transform: 'rotate(-90deg)' }}
            onChange={(e) => setVolume(Number(e.target.value))} onPointerUp={() => play('ding')}
          />
        </div>
        <button type="button" onClick={toggleMute} aria-label={muted ? 'Unmute' : 'Mute'} title={muted ? 'Unmute' : 'Mute'} style={{ margin: '8px 0 10px', width: 28, height: 26, border: '1px solid #b8c7d9', borderRadius: 3, background: 'linear-gradient(#fff,#dfe9f5)', display: 'grid', placeItems: 'center' }}>
          <svg width="17" height="15" viewBox="0 0 17 15" fill="none" stroke="#2f6fb5" strokeWidth="1.300"><path d="M1.500 5h2.500l3.500-3.200v11.400L4 10H1.500z" fill="#2f6fb5" stroke="none" />{muted ? <path d="M10 5l4.500 5M14.500 5L10 10" stroke="#d22" strokeWidth="1.700" /> : <path d="M9.500 5.500q1.300 2 0 4M11.700 3.800q2.500 3.700 0 7.400" />}</svg>
        </button>
        <div className="fly-foot" style={{ width: '100%', padding: '9px 0' }}><button type="button" className="linky" onClick={() => launch('mixer')}>Mixer</button></div>
      </div>
    </div>
  );
};

const NETS = [['Portfolio_5G', 5, 'Connected'], ['Neighbour (locked, obviously)', 4], ['Pretty Fly for a Wi-Fi', 3], ['FBI_Surveillance_Van_3', 2], ['uni_wifi_that_never_works', 1], ['Nokia 5233 hotspot', 1]];
const Network = () => {
  const [open, setOpen] = useState(0);
  const [tried, setTried] = useState(null);
  return (
    <div className="flyout" style={{ right: 100 }} onPointerDown={(e) => e.stopPropagation()}>
      <div className="fly-body" style={{ width: 292 }}>
        <div className="row" style={{ gap: 12, padding: '13px 14px', borderBottom: '1px solid #dfe5ee' }}>
          <img src="/assets/icons/network.png" alt="" width="34" height="34" />
          <div>Currently connected to:<br /><b>Portfolio_5G</b><br /><span style={{ color: '#666' }}>Internet access</span></div>
        </div>
        <div style={{ padding: '7px 0' }}>
          <div className="ghead" style={{ margin: '0 14px 4px', fontSize: 12 }}>Wireless Network Connection</div>
          {NETS.map(([name, n, state], i) => (
            <div key={name} className={`cell${open === i ? ' on' : ''}`} style={{ margin: '0 6px', padding: '4px 8px', flexWrap: 'wrap' }} onClick={() => { setOpen(i); setTried(null); }}>
              <span className="grow clip">{name}</span>{state && <b style={{ marginRight: 8 }}>{state}</b>}<Bars n={n} dark />
              {open === i && !state && <div style={{ width: '100%', textAlign: 'right', marginTop: 5 }}>{tried === name ? <span style={{ color: '#a33' }}>Windows was unable to connect. Try moving closer to the window.</span> : <button type="button" className="btn" onClick={() => { play('error'); setTried(name); }}>Connect</button>}</div>}
            </div>
          ))}
        </div>
        <div className="fly-foot"><button type="button" className="linky" onClick={() => launch('explorer', { path: 'network' })}>Open Network and Sharing Center</button></div>
      </div>
    </div>
  );
};

const Power = ({ level, charging }) => {
  const { transparency, set } = useConfigStore();
  const plans = [
    ['Balanced (recommended)', transparency, () => set({ transparency: true })],
    ['Power saver (turns glass off)', !transparency, () => set({ transparency: false })],
    ['National grid, summer edition', false, () => { useDesktopStore.getState().dismiss(); useFx.getState().show('loadshedding'); }],
  ];
  return (
    <div className="flyout" style={{ right: 118 }} onPointerDown={(e) => e.stopPropagation()}>
      <div className="fly-body" style={{ width: 268 }}>
        <div className="row" style={{ gap: 14, padding: '14px 14px 10px' }}><img src="/assets/icons/battery-windows.png" alt="" width="34" height="34" /><div>{level}% available{charging ? <><br />(plugged in, charging)</> : ''}</div></div>
        <div style={{ padding: '0 14px 12px' }}>
          <div style={{ margin: '4px 0 7px', color: '#444' }}>Select a power plan:</div>
          {plans.map(([label, on, act]) => <label key={label} className="check" style={{ padding: '3px 0' }}><input type="radio" name="plan" checked={on} onChange={act} />{label}</label>)}
        </div>
        <div className="fly-foot"><button type="button" className="linky" onClick={() => launch('personalize')}>More power options</button></div>
      </div>
    </div>
  );
};

const Action = () => {
  const n = Object.keys(useEggStore((s) => s.found)).length;
  return (
    <div className="flyout" style={{ right: 130 }} onPointerDown={(e) => e.stopPropagation()}>
      <div className="fly-body" style={{ width: 286 }}>
        <div style={{ padding: '14px 16px 12px', lineHeight: 1.5 }}>
          <div style={{ fontSize: 13, color: '#039', marginBottom: 6 }}>{n === EGGS.length ? 'No current issues detected' : 'Action Center: 1 message'}</div>
          {n === EGGS.length ? 'Every hidden thing on this PC has been found.' : <>There are {EGGS.length} hidden things on this PC. You have found <b>{n}</b>.</>}
          <div style={{ marginTop: 8 }}><button type="button" className="linky" onClick={() => launch('achievements')}>Show the list</button></div>
        </div>
        <div className="fly-foot"><button type="button" className="linky" onClick={() => launch('control-panel')}>Open Control Panel</button></div>
      </div>
    </div>
  );
};

const Balloon = () => {
  const balloon = useDesktopStore((s) => s.balloon);
  const { notify } = useDesktopStore.getState();
  useEffect(() => {
    if (!balloon) return undefined;
    const t = setTimeout(() => notify(null), balloon.stay || 8000);
    return () => clearTimeout(t);
  }, [balloon, notify]);
  if (!balloon) return null;
  const open = () => { notify(null); if (balloon.app) launch(balloon.app); balloon.onClick?.(); };
  return (
    <div className="balloon" key={balloon.key} role="status" onPointerDown={(e) => e.stopPropagation()} onClick={open}>
      <img src={balloon.icon || '/assets/icons/w7/info.png'} alt="" /><b>{balloon.title}</b><p>{balloon.text}</p>
      <button type="button" className="bx" aria-label="Close" onClick={(e) => { e.stopPropagation(); notify(null); }}>
        <svg width="8" height="8"><path d="M1 1l6 6M7 1L1 7" stroke="currentColor" strokeWidth="1.500" /></svg>
      </button>
    </div>
  );
};

const useBattery = () => {
  const [b, setB] = useState({ level: 100, charging: true });
  useEffect(() => {
    let battery; let gone = false;
    const read = () => setB({ level: Math.round((battery.level ?? 1) * 100), charging: battery.charging });
    navigator.getBattery?.().then((x) => { if (gone) return; battery = x; read(); x.addEventListener('levelchange', read); x.addEventListener('chargingchange', read); }).catch(() => {});
    return () => { gone = true; battery?.removeEventListener('levelchange', read); battery?.removeEventListener('chargingchange', read); };
  }, []);
  return b;
};

const Tray = () => {
  const flyout = useDesktopStore((s) => s.flyout);
  const { toggleFlyout } = useDesktopStore.getState();
  const { volume, muted } = useConfigStore();
  const found = Object.keys(useEggStore((s) => s.found)).length;
  const battery = useBattery();
  const now = useNow(1000);
  const icon = (name, title, child) => <button type="button" className={`tray-btn${flyout === name ? ' on' : ''}`} aria-label={title} title={title} onClick={() => toggleFlyout(name)}>{child}</button>;

  // Up between three and four? The clock noticed.
  useEffect(() => { if (now.getHours() === 3) { const t = setTimeout(() => find('threeam'), 20000); return () => clearTimeout(t); } return undefined; }, [now.getHours()]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="tray" onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); }}>
      {icon('tray', 'Show hidden icons', <svg width="9" height="6" style={{ transform: flyout === 'tray' ? 'rotate(180deg)' : 'none' }}><path d="M0 5.500L4.500 0 9 5.500z" fill="#fff" /></svg>)}
      {icon('action', 'Action Center', <Flag news={found < EGGS.length} />)}
      {icon('battery', `${battery.level}% available${battery.charging ? ' (plugged in)' : ''}`, <Battery {...battery} />)}
      {icon('network', 'Portfolio_5G: Internet access', <Bars />)}
      {icon('volume', `Speakers: ${muted ? 'Muted' : `${volume}%`}`, <Speaker volume={volume} muted={muted} />)}
      <button type="button" className={`clock${flyout === 'calendar' ? ' on' : ''}`} title={now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} onClick={() => toggleFlyout('calendar')}>
        {now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}<br />{now.toLocaleDateString('en-US')}
      </button>
      {flyout === 'tray' && (
        <div className="flyout" style={{ right: 176 }} onPointerDown={(e) => e.stopPropagation()}>
          <div className="fly-body" style={{ width: 132 }}>
            <div className="row" style={{ justifyContent: 'space-evenly', padding: '12px 8px' }}>
              {[['messenger', '/assets/icons/w7/messenger.png', 'Messenger: Online'], ['media-player', '/assets/icons/w7/music.png', 'Media Player'], ['update', '/assets/icons/w7/update.png', 'Updates are available']].map(([app, src, t]) => (
                <button key={app} type="button" title={t} aria-label={t} className="cell" style={{ padding: 5, background: 'none' }} onClick={() => launch(app)}><img src={src} alt="" width="18" height="18" /></button>
              ))}
            </div>
            <div className="fly-foot" style={{ padding: '8px 0' }}><button type="button" className="linky" onClick={() => launch('control-panel')}>Customize...</button></div>
          </div>
        </div>
      )}
      {flyout === 'calendar' && <Calendar />}
      {flyout === 'volume' && <Volume />}
      {flyout === 'network' && <Network />}
      {flyout === 'battery' && <Power {...battery} />}
      {flyout === 'action' && <Action />}
      <Balloon />
    </div>
  );
};
export default Tray;
