import { useEffect, useRef, useState } from 'react';
import useDesktopStore from '../../store/useDesktopStore';
import useWindowStore from '../../store/useWindowStore';
import useConfigStore from '../../store/useConfigStore';
import { shutDown } from '../../lib/power';
import { launch } from '../../lib/launch';
import { play } from '../../lib/sounds';
import { sampleVolume } from '../../lib/volume';
import { Flag } from '../shared/Power';

const I = '/assets/icons/';
const close = (win) => useWindowStore.getState().closeWindow(win.id);

/* ---------- Windows key + X ---------- */
const Tile = ({ icon, name, children, foot }) => <div className="tile"><div className="row" style={{ gap: 10, alignItems: 'flex-start' }}><img src={icon} alt="" width="32" height="32" /><div className="grow">{children}</div></div><div className="tile-name">{name}</div>{foot}</div>;
export const Mobility = () => {
  const { bright, notify } = useDesktopStore();
  const { volume, muted, transparency, set, setVolume, toggleMute, stickyKeys } = useConfigStore();
  const [level, setLevel] = useState(null);
  useEffect(() => { let on = true; navigator.getBattery?.().then((b) => { if (on) setLevel(b); }).catch(() => {}); return () => { on = false; }; }, []);
  return (
    <div className="mobility">
      <Tile icon={`${I}w7/desktop.png`} name="Display brightness">
        <label>Brightness:<input type="range" className="slider" min="10" max="100" value={bright} aria-label="Brightness" onChange={(e) => useDesktopStore.setState({ bright: +e.target.value })} /></label>
      </Tile>
      <Tile icon={`${I}volume.png`} name="Volume">
        <label>{muted ? 'Muted' : 'Speakers:'}<input type="range" className="slider" min="0" max="100" value={muted ? 0 : volume} aria-label="Speakers" onChange={(e) => { setVolume(+e.target.value); sampleVolume(); }} /></label>
        <label className="check"><input type="checkbox" checked={muted} onChange={() => { toggleMute(); play('ding'); }} />Mute</label>
      </Tile>
      <Tile icon={`${I}battery-windows.png`} name="Battery status">
        <div>{level ? `${Math.round(level.level * 100)}%${level.charging ? ', plugged in' : ' remaining'}` : 'Fully charged'}</div>
        <select className="field" aria-label="Power plan" value={transparency ? 'balanced' : 'saver'} onChange={(e) => set({ transparency: e.target.value === 'balanced' })}><option value="balanced">Balanced</option><option value="saver">Power saver (no glass)</option></select>
      </Tile>
      <Tile icon={`${I}network.png`} name="Wireless network"><div>Connected</div><button type="button" className="btn" onClick={() => useDesktopStore.getState().toggleFlyout('network')}>Networks...</button></Tile>
      <Tile icon={`${I}w7/personalize.png`} name="External display"><div>No display connected</div><button type="button" className="btn" onClick={() => useDesktopStore.setState({ projector: 0 })}>Connect display</button></Tile>
      <Tile icon={`${I}w7/config.png`} name="Keyboard">
        <button type="button" className="btn" onClick={() => useDesktopStore.setState((s) => ({ osk: !s.osk }))}>On-Screen Keyboard</button>
        <label className="check"><input type="checkbox" checked={stickyKeys} onChange={(e) => { set({ stickyKeys: e.target.checked }); notify(null); }} />Sticky Keys</label>
      </Tile>
    </div>
  );
};

/* ---------- Alt + F4 on an empty desktop ---------- */
const WAYS = {
  Sleep: [() => useDesktopStore.getState().setPower('sleep'), 'Keeps the session in memory and puts the computer in a low-power state. Any key wakes it.'],
  'Shut down': [() => shutDown('Shutting down...', 'off'), 'Closes everything and turns the computer off. Nobody asked about updates this time.'],
  Restart: [() => shutDown('Shutting down...', 'boot'), 'Closes everything, turns the computer off, and turns it on again. This fixes most things.'],
  'Log off': [() => shutDown('Logging off...', 'logon'), 'Closes everything and logs you off.'],
  'Switch user': [() => useDesktopStore.getState().setPower('locked'), 'There is only one user. The windows stay open.'],
};
export const ShutDown = ({ windowData }) => {
  const [way, setWay] = useState('Shut down');
  return (
    <form className="col" style={{ height: '100%', background: '#f0f0f0' }} onSubmit={(e) => { e.preventDefault(); close(windowData); WAYS[way][0](); }}>
      <div className="row" style={{ justifyContent: 'center', gap: 10, height: 62, background: 'linear-gradient(#fff,#e8f1fb)', borderBottom: '1px solid #cbd6e3', fontSize: 23, fontWeight: 300, color: '#333' }}><Flag size={36} />SpicyFalcon OS</div>
      <div className="grow row" style={{ alignItems: 'flex-start', gap: 14, padding: '12px 16px 0' }}>
        <img src={`${I}winver.png`} alt="" width="32" height="32" />
        <div className="grow"><label>What do you want the computer to do?<select className="field" autoFocus style={{ display: 'block', width: '100%', margin: '6px 0 8px' }} value={way} onChange={(e) => setWay(e.target.value)}>{Object.keys(WAYS).map((w) => <option key={w}>{w}</option>)}</select></label><p style={{ color: '#444', lineHeight: 1.35 }}>{WAYS[way][1]}</p></div>
      </div>
      <div className="row" style={{ justifyContent: 'flex-end', gap: 7, padding: 11 }}><button type="submit" className="btn default">OK</button><button type="button" className="btn" onClick={() => close(windowData)}>Cancel</button><button type="button" className="btn" onClick={() => launch('keys')}>Help</button></div>
    </form>
  );
};

/* ---------- The most honest progress window ever made ---------- */
const LEFT = ['Calculating time remaining...', 'About 4 seconds', 'About 3 hours and 12 minutes', 'About 41 days', 'About 5 seconds', 'About 5 seconds', 'About 5 seconds (it has said that for a while)'];
export const Copying = ({ windowData }) => {
  const { names, resolve } = windowData.appData;
  const [pct, setPct] = useState(0);
  const [more, setMore] = useState(false);
  const done = useRef(false);
  const finish = (ok) => { if (done.current) return; done.current = true; close(windowData); resolve?.(ok); };
  const end = useRef(finish);
  useEffect(() => { end.current = finish; });
  useEffect(() => {
    // Quick at first, stuck at 88, then all at once
    const t = setInterval(() => setPct((p) => (p < 60 ? p + 3.4 : p < 87 ? p + 1.7 : p < 91 ? p + 0.35 : Math.min(100, p + 9))), 60);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { useWindowStore.getState().setProgress(windowData.id, pct); if (pct >= 100) end.current(true); }, [pct, windowData.id]);
  const n = names.length;
  return (
    <div className="col" style={{ height: '100%', background: '#fff' }}>
      <div className="grow" style={{ padding: '12px 16px', lineHeight: 1.55 }}>
        <div style={{ fontSize: 15, color: '#039', marginBottom: 6 }}>Copying {n} {n === 1 ? 'item' : 'items'} ({(n * 2.1).toFixed(1)} MB)</div>
        <div className="clip">from <b>here</b> to <b>Desktop</b> (C:\Users\SpicyFalcon\Desktop)</div>
        {more && <div className="clip">Name: {names[Math.min(n - 1, Math.floor((pct / 100) * n))]}</div>}
        <div>Time remaining: {LEFT[Math.min(LEFT.length - 1, Math.floor((pct / 92) * LEFT.length))]}</div>
        {more && <div>Speed: {(2 + Math.abs(Math.sin(pct)) * 9).toFixed(2)} MB/second</div>}
        <div className="progress" style={{ marginTop: 7 }}><i style={{ width: `${pct}%` }} /></div>
      </div>
      <div className="row" style={{ justifyContent: 'space-between', padding: '9px 12px', background: '#f0f0f0', borderTop: '1px solid #dfdfdf' }}>
        <button type="button" className="linky" onClick={() => setMore(!more)}>{more ? 'Fewer details' : 'More details'}</button><button type="button" className="btn" autoFocus onClick={() => finish(false)}>Cancel</button>
      </div>
    </div>
  );
};
