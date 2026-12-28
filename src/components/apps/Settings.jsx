// Control Panel, Personalization, Sound, Volume Mixer, System, About Windows and Windows Update
import { Fader, MuteKey } from '../shared/Fader';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import useConfigStore, { GLASS_COLOURS } from '../../store/useConfigStore';
import useWindowStore from '../../store/useWindowStore';
import { WALLPAPERS } from '../../data/files';
import { portfolioData } from '../../data/portfolioData';
import { launch, message, openWeb } from '../../lib/launch';
import { SOUND_EVENTS, play } from '../../lib/sounds';
import { MAY_BE_SILENT, forget, loadOwn, ownNames, setFile, setFolder, watchOwn } from '../../lib/ownSounds';
import { POWER, shutDown } from '../../lib/power';
import { SAVERS } from '../../lib/savers';
import useFx from '../../store/useFx';
import { Flag } from '../shared/Power';

const W = '/assets/icons/w7/';
const close = (w) => useWindowStore.getState().closeWindow(w.id);
const Link = ({ to, children, ...rest }) => <button type="button" className="linky" onClick={to} {...rest}>{children}</button>;

/* The glass strip with the round arrows and the address, shared by the panel pages */
const Row = ({ k, children }) => <div className="row" style={{ alignItems: 'flex-start', padding: '3px 0 3px 14px' }}><span style={{ width: 176, flex: 'none' }}>{k}</span><span className="text">{children}</span></div>;

const Top = ({ trail }) => (
  <div className="nav">
    <button type="button" className="nav-round" aria-label="Back" onClick={() => launch('control-panel')}><svg width="13" height="12"><path d="M6 1L1 6l5 5V7.700h6V4.300H6z" fill="#fff" stroke="#1b3a66" strokeWidth=".7" /></svg></button>
    <button type="button" className="nav-round fwd" aria-label="Forward" disabled><svg width="13" height="12" style={{ transform: 'scaleX(-1)' }}><path d="M6 1L1 6l5 5V7.700h6V4.300H6z" fill="#fff" stroke="#1b3a66" strokeWidth=".7" /></svg></button>
    <div className="address"><img src="/assets/icons/control-panel.png" alt="" />{['Control Panel', ...trail].map((t, i) => <span key={t} className="crumb"><button type="button" className="tri" tabIndex={-1} aria-hidden="true">▶</button><button type="button" onClick={() => i === 0 && launch('control-panel')}>{t}</button></span>)}</div>
  </div>
);

export const ControlPanel = () => {
  const groups = [
    ['System and Security', `${W}shield.png`, [['Review your computer’s status', () => launch('system')], ['Find hidden things', () => launch('achievements')], ['Check for updates', () => launch('update')]]],
    ['Appearance and Personalization', `${W}personalize.png`, [['Change the theme', () => launch('personalize')], ['Change desktop background', () => launch('personalize', { tab: 'wall' })], ['Add gadgets to the desktop', () => launch('gadgets')], ['Customize the taskbar', () => launch('taskbar')]]],
    ['Network and Internet', '/assets/icons/network.png', [['Connect to the Internet', () => launch('ie')], ['View network computers and devices', () => launch('explorer', { path: 'network' })]]],
    ['User Accounts', `${W}user.png`, [['Who is SpicyFalcon?', () => launch('portfolio')], ['Read the resume', () => launch('pdf')]]],
    ['Hardware and Sound', '/assets/icons/device-manager.png', [['View devices', () => launch('device-manager')], ['Adjust system volume', () => launch('mixer')], ['Change system sounds', () => launch('sounds')]]],
    ['Programs', `${W}exe.png`, [['Uninstall a program', () => message({ title: 'Programs and Features', icon: 'question', text: 'Uninstall "Homework"?', buttons: ['Yes', 'Yes, twice', 'Cancel'] })], ['See everything I built', () => launch('explorer', { path: 'projects' })]]],
  ];
  return (
    <div className="cp" style={{ height: '100%' }}>
      <div className="cp-main" style={{ padding: '22px 34px' }}>
        <h1>Adjust your computer&apos;s settings</h1>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px 30px' }}>
          {groups.map(([name, icon, links]) => (
            <div key={name} className="row" style={{ gap: 14, alignItems: 'flex-start' }}>
              <img src={icon} alt="" width="48" height="48" style={{ objectFit: 'contain' }} />
              <div className="col" style={{ gap: 4, alignItems: 'flex-start' }}><button type="button" className="linky" style={{ fontSize: 15, color: '#1e7a1e' }} onClick={links[0][1]}><span style={{ color: '#1a7a2a' }}>{name}</span></button>{links.map(([t, f]) => <Link key={t} to={f}>{t}</Link>)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const Personalize = ({ windowData }) => {
  const { wallpaper, glass, glassStrength, transparency, saver, systemSounds, soundSource, set } = useConfigStore();
  const [tab, setTab] = useState(windowData.appData?.tab || 'themes');
  const now = WALLPAPERS.find(([, f]) => wallpaper.includes(f));
  const themes = [
    ...WALLPAPERS.map(([name, f], i) => ({ name: i ? name : 'Windows 7', wall: `/assets/wallpapers/${f}.jpg`, thumb: f, colour: ['116 184 252', '255 156 0', '110 59 161', '152 132 75', '0 70 173', '20 166 0'][i], strength: i ? 48 : 55 })),
    { name: 'Classic teal', wall: '#008080', colour: '85 85 85', strength: 70 }, { name: 'Just black', wall: '#101010', colour: '85 85 85', strength: 80 },
  ];
  const strip = [['wall', 'Desktop Background', now?.[0] || 'Solid colour', `${W}pictures.png`], ['colour', 'Window Color', GLASS_COLOURS.find(([, c]) => c === glass)?.[0] || 'Custom', `${W}personalize.png`], ['sound', 'Sounds', !systemSounds ? 'No Sounds' : soundSource === 'own' ? 'From this PC' : 'Default', `${W}sounds.png`], ['saver', 'Screen Saver', saver === 'none' ? 'None' : SAVERS[saver]?.[0] || 'The Matrix', `${W}desktop.png`]];
  return (
    <>
      <Top trail={['Personalization']} />
      <div className="pane"><div className="cp">
        <div className="cp-side">
          <Link to={() => setTab('themes')}>Control Panel Home</Link>
          <Link to={() => launch('gadgets')}>Change desktop gadgets</Link><Link to={() => launch('sounds')}>Change sound effects</Link>
          <div style={{ marginTop: 'auto' }}>See also</div><Link to={() => launch('taskbar')}>Taskbar and Start Menu</Link><Link to={() => launch('system')}>System</Link><Link to={() => launch('control-panel')}>All settings</Link>
        </div>
        <div className="col grow">
          <div className="cp-main">
            {tab === 'themes' && (
              <>
                <h1>Change the visuals and sounds on your computer</h1>
                <h2>Aero Themes ({themes.length})</h2>
                <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>{themes.map((t) => (
                  <button key={t.name} type="button" className={`cell${wallpaper === t.wall ? ' on' : ''}`} style={{ background: 'none', flexDirection: 'column', alignItems: 'center', gap: 6, padding: 8, width: 140 }} onClick={() => { play('ding'); set({ wallpaper: t.wall, glass: t.colour, glassStrength: t.strength }); }}>
                    <span className="theme" style={t.thumb ? { backgroundImage: `url(/assets/wallpapers/thumbs/${t.thumb}.jpg)` } : { background: t.wall }}><i style={{ background: `rgb(${t.colour} / .72)` }} /></span>{t.name}
                  </button>
                ))}</div>
              </>
            )}
            {tab === 'wall' && (
              <>
                <h1>Choose your desktop background</h1>
                <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
                  {WALLPAPERS.map(([name, f]) => <button key={f} type="button" title={name} className={`cell${wallpaper.includes(f) ? ' on' : ''}`} style={{ padding: 5, background: 'none' }} onClick={() => set({ wallpaper: `/assets/wallpapers/${f}.jpg` })}><img src={`/assets/wallpapers/thumbs/${f}.jpg`} alt={name} width="150" height="94" style={{ objectFit: 'cover' }} /></button>)}
                  {['#008080', '#004e98', '#3a6ea5', '#5c2d91', '#1e1e1e'].map((c) => <button key={c} type="button" aria-label={c} className={`cell${wallpaper === c ? ' on' : ''}`} style={{ padding: 5, background: 'none' }} onClick={() => set({ wallpaper: c })}><span style={{ width: 56, height: 94, background: c }} /></button>)}
                </div>
              </>
            )}
            {tab === 'colour' && (
              <>
                <h1>Change the color of your window borders, Start menu, and taskbar</h1>
                <div className="row" style={{ flexWrap: 'wrap', gap: 7, maxWidth: 500 }}>{GLASS_COLOURS.map(([name, c]) => (
                  <button key={name} type="button" title={name} aria-label={name} onClick={() => set({ glass: c })} className={`cell${c === glass ? ' on' : ''}`} style={{ padding: 3, background: 'none' }}><span className="swatch" style={{ background: `linear-gradient(135deg, rgba(255,255,255,.75), rgba(255,255,255,.1) 50%, rgba(255,255,255,.35)), rgb(${c})` }} /></button>
                ))}</div>
                <div style={{ margin: '14px 0 10px' }}>Current color: {GLASS_COLOURS.find(([, c]) => c === glass)?.[0]}</div>
                <label className="check"><input type="checkbox" checked={transparency} onChange={(e) => set({ transparency: e.target.checked })} />Enable transparency</label>
                <label className="row" style={{ gap: 10, marginTop: 10 }}>Color intensity:<input type="range" className="slider" min="5" max="100" value={glassStrength} onChange={(e) => set({ glassStrength: Number(e.target.value) })} /></label>
              </>
            )}
            {tab !== 'themes' && <div style={{ marginTop: 20 }}><button type="button" className="btn default" onClick={() => setTab('themes')}>Save changes</button></div>}
          </div>
          <div className="row" style={{ justifyContent: 'space-around', padding: '12px 10px', borderTop: '1px solid #d5dfe9', background: '#f7fafd' }}>
            {strip.map(([id, name, value, icon]) => (
              <button key={id} type="button" className={`cell${tab === id ? ' on' : ''}`} style={{ flexDirection: 'column', alignItems: 'center', gap: 3, padding: '6px 10px', background: 'none' }} onClick={() => (id === 'sound' ? launch('sounds') : id === 'saver' ? launch('saver') : setTab(id))}>
                <img src={icon} alt="" width="38" height="38" /><span style={{ color: '#06c' }}>{name}</span><span style={{ color: '#555' }}>{value}</span>
              </button>
            ))}
          </div>
        </div>
      </div></div>
      <style>{`.theme { position: relative; width: 116px; height: 74px; background: center/cover; border: 1px solid #fff; box-shadow: 0 0 0 1px #8b98a8, 0 1px 4px rgba(0,0,0,.35); }
        .theme i { position: absolute; right: 7px; bottom: 6px; width: 40px; height: 30px; border: 1px solid rgba(255,255,255,.8); box-shadow: 0 0 0 1px rgba(0,0,0,.5); border-radius: 3px; }
        .swatch { width: 52px; height: 50px; border: 1px solid rgba(0,0,0,.45); border-radius: 3px; box-shadow: inset 0 0 0 1px rgba(255,255,255,.6); }`}</style>
    </>
  );
};

const MEDIA = 'C:\\Windows\\Media';
export const Sounds = ({ windowData }) => {
  const { systemSounds, soundSource, set } = useConfigStore();
  const own = useSyncExternalStore(watchOwn, ownNames);
  const [on, setOn] = useState('startup');
  const [said, setSaid] = useState('');
  const mine = soundSource === 'own';
  const many = useRef(null);
  const one = useRef(null);
  useEffect(() => { loadOwn(); }, []);
  const scheme = (v) => { if (v !== 'off') set({ systemSounds: true, soundSource: v }); else set({ systemSounds: false }); };
  const folder = async (e) => {
    const n = await setFolder(e.target.files);
    e.target.value = '';
    setSaid(n ? `${n} sounds are in place.` : 'None of those files has a name that Windows uses.');
    if (n) play('ding');
  };
  const file = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (await setFile(on, f)) { set({ systemSounds: true, soundSource: 'own' }); setSaid(''); play(on); } else message({ title: 'Sound', icon: 'error', text: `${f.name} is not a sound this browser can play, or it is larger than 12 MB.` });
  };
  const copy = () => navigator.clipboard?.writeText(MEDIA).then(() => setSaid('Copied.')).catch(() => setSaid('Select the path and press Ctrl + C.'));
  return (
    <div className="sheet">
      <div className="tabs"><button type="button" className="on">Sounds</button></div>
      <div className="tab-page col" style={{ gap: 9 }}>
        <p style={{ lineHeight: 1.45 }}>A sound theme is a set of sounds applied to events in Windows and programs.</p>
        <label className="row" style={{ gap: 8 }}>Sound Scheme:<select className="field grow" value={systemSounds ? soundSource : 'off'} onChange={(e) => scheme(e.target.value)}><option value="made">SpicyFalcon Default</option><option value="own">Original sounds, from this PC</option><option value="off">No Sounds</option></select></label>
        {systemSounds && mine && (
          <div className="own-sounds">
            <p>This site may not hand out Microsoft&apos;s recordings, but a PC with Windows has its own. Choose the files here. They stay in this browser.</p>
            <p>1. Copy the folder: <span className="text">{MEDIA}</span> <button type="button" className="linky" onClick={copy}>Copy</button></p>
            <p>2. <button type="button" className="btn" onClick={() => many.current.click()}>Choose sound files...</button> Paste the path, press Enter, select everything with Ctrl + A, then Open.</p>
            <input ref={many} type="file" accept="audio/*,.wav" multiple hidden aria-label="Sound files" onChange={folder} />
            <div role="status">{said}</div>
          </div>
        )}
        <div>Program Events:</div>
        <div className="grow" style={{ border: '1px solid #abadb3', overflow: 'auto', padding: 2, minHeight: 110 }}>
          {SOUND_EVENTS.map(([id, name]) => <button key={id} type="button" className={`tnode${on === id ? ' on' : ''}`} onClick={() => setOn(id)} onDoubleClick={() => play(id)}><img src={`${W}sounds.png`} alt="" style={{ visibility: mine && !own[id] && MAY_BE_SILENT.has(id) ? 'hidden' : undefined }} />{name}</button>)}
        </div>
        <div>Sounds:</div>
        <div className="row" style={{ gap: 6 }}>
          <div className="field grow clip" style={{ lineHeight: '19px' }}>{mine ? own[on] || (MAY_BE_SILENT.has(on) ? '(None)' : 'Made for this site') : 'Made for this site'}</div>
          <button type="button" className="btn" disabled={!systemSounds} onClick={() => play(on)}>Test</button>
          <button type="button" className="btn" onClick={() => one.current.click()}>Browse...</button>
          <input ref={one} type="file" accept="audio/*,.wav" hidden aria-label="Sound for this event" onChange={file} />
        </div>
        {mine && Object.keys(own).length > 0 && <div><button type="button" className="linky" onClick={() => { forget(); setSaid(''); }}>Remove my files from this browser</button></div>}
      </div>
      <div className="sheet-foot"><button type="button" className="btn default" onClick={() => close(windowData)}>OK</button></div>
    </div>
  );
};

/* ---------- Taskbar and Start Menu Properties ---------- */
export const TaskbarProperties = ({ windowData }) => {
  const { barHides, barSmall, barLabels, peek, powerButton, set } = useConfigStore();
  const saved = { barHides, barSmall, barLabels, peek, powerButton };
  const [draft, setDraft] = useState(saved);
  const [tab, setTab] = useState('Taskbar');
  const change = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const same = Object.keys(saved).every((k) => saved[k] === draft[k]);
  const box = (key, label) => <label className="check"><input type="checkbox" checked={draft[key]} onChange={(e) => change({ [key]: e.target.checked })} />{label}</label>;
  return (
    <div className="sheet">
      <div className="tabs">{['Taskbar', 'Start Menu'].map((t) => <button key={t} type="button" className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>
      <div className="tab-page col" style={{ gap: 14 }}>
        {tab === 'Taskbar' ? (
          <>
            <fieldset className="group-box col" style={{ gap: 9 }}><legend>Taskbar appearance</legend>
              {box('barHides', 'Auto-hide the taskbar')}{box('barSmall', 'Use small icons')}
              <label className="row" style={{ gap: 8 }}>Taskbar buttons:<select className="field grow" value={draft.barLabels} onChange={(e) => change({ barLabels: e.target.value })}><option value="never">Always combine, hide labels</option><option value="room">Combine when taskbar is full</option><option value="always">Never combine</option></select></label>
            </fieldset>
            <fieldset className="group-box"><legend>Notification area</legend><div className="row" style={{ gap: 10 }}><span className="grow">Set the volume of each program.</span><button type="button" className="btn" onClick={() => launch('mixer')}>Mixer...</button></div></fieldset>
            <fieldset className="group-box"><legend>Preview desktop with Aero Peek</legend><p style={{ marginBottom: 8, lineHeight: 1.4 }}>See the desktop for a moment when you rest the mouse on the Show desktop button at the end of the taskbar.</p>{box('peek', 'Use Aero Peek to preview the desktop')}</fieldset>
            <p style={{ color: '#555', lineHeight: 1.45 }}>Drag a button to move it. Right-click a program to pin it here or take it away.</p>
          </>
        ) : (
          <>
            <p style={{ lineHeight: 1.45 }}>Choose what happens when you press the button at the bottom of the Start menu.</p>
            <label className="row" style={{ gap: 8 }}>Power button action:<select className="field grow" value={draft.powerButton} onChange={(e) => change({ powerButton: e.target.value })}>{Object.entries(POWER).map(([id, [label]]) => <option key={id} value={id}>{label}</option>)}</select></label>
          </>
        )}
      </div>
      <div className="sheet-foot"><button type="button" className="btn default" onClick={() => { set(draft); close(windowData); }}>OK</button><button type="button" className="btn" onClick={() => close(windowData)}>Cancel</button><button type="button" className="btn" disabled={same} onClick={() => set(draft)}>Apply</button></div>
    </div>
  );
};

const PROGRAMS = [['system', 'System Sounds', `${W}sounds.png`], ['player', 'Windows Media Player', `${W}player.png`], ['games', 'Games and Messenger', '/assets/icons/games.png']];
export const Mixer = () => {
  const { volume, muted, mix, setVolume, toggleMute, setMix } = useConfigStore();
  const device = muted ? 0 : volume;
  return (
    <div className="mixer">
      <fieldset className="group-box">
        <legend>Device</legend>
        <div className="lane"><img src="/assets/icons/volume.png" alt="" /><span>Speakers</span><Fader channel="device" label="Speakers" value={device} onChange={setVolume} height={136} /><MuteKey name="the speakers" muted={muted} onClick={toggleMute} /></div>
      </fieldset>
      <fieldset className="group-box grow">
        <legend>Applications</legend>
        {/* A program can never be louder than the speakers, so its slider moves with theirs */}
        {PROGRAMS.map(([id, name, icon]) => {
          const own = mix[id]?.volume ?? 100;
          const off = muted || mix[id]?.muted;
          return (
            <div key={id} className="lane">
              <img src={icon} alt="" /><span>{name}</span>
              <Fader
                channel={id} label={name} height={136} value={off ? 0 : Math.round((device * own) / 100)}
                onChange={(v) => { if (v > device) setVolume(v); setMix(id, { volume: v >= device ? 100 : Math.round((v / device) * 100), muted: false }); }}
              />
              <MuteKey name={name} muted={off} onClick={() => setMix(id, { muted: !mix[id]?.muted })} />
            </div>
          );
        })}
      </fieldset>
    </div>
  );
};

export const System = () => {
  const { personal } = portfolioData;
  return (
    <>
      <Top trail={['System and Security', 'System']} />
      <div className="pane"><div className="cp">
        <div className="cp-side">
          <Link to={() => launch('control-panel')}>Control Panel Home</Link>
          {[['Device Manager', () => launch('device-manager')], ['Remote settings', () => message({ title: 'Remote Desktop', text: 'You are already using this PC remotely.' })], ['System protection', () => message({ title: 'System Protection', icon: 'shield', main: 'Restore point found', text: 'October 2009. Everything was fine.\n\nUnfortunately, only the look can be restored.' })], ['Advanced system settings', () => launch('task-manager')]].map(([t, f]) => <span key={t} className="row" style={{ gap: 6 }}><img src={`${W}shield.png`} alt="" width="14" height="14" /><Link to={f}>{t}</Link></span>)}
          <div style={{ marginTop: 'auto' }}>See also</div><Link to={() => launch('achievements')}>Hidden Things</Link><Link to={() => launch('update')}>Windows Update</Link>
        </div>
        <div className="cp-main">
          <h1>View basic information about your computer</h1>
          <h2>Windows edition</h2>
          <div className="row" style={{ justifyContent: 'space-between' }}><div style={{ paddingLeft: 14, lineHeight: 1.6 }}>SpicyFalcon OS Ultimate<br />Made by {personal.name}<br />Service Pack 1</div><Flag size={92} /></div>
          <h2>System</h2>
          <Row k="Rating:"><button type="button" className="linky" onClick={() => message({ title: 'Windows Experience Index', main: 'Your score is 7.9', text: 'Processor 7.6, Memory 7.8, Graphics 7.9.\n\n7.9 was the highest score Windows 7 could give. People posted screenshots of it.' })}><span style={{ display: 'inline-block', marginRight: 7, padding: '1px 7px', background: 'linear-gradient(#5aa5e6,#1b5aa8)', color: '#fff', borderRadius: 2, fontWeight: 700 }}>7.9</span>Windows Experience Index</button></Row>
          <Row k="Processor:">13th Gen Intel(R) Core(TM) i7-13650HX 2.60 GHz</Row>
          <Row k="Installed memory (RAM):">16.0 GB (15.8 GB usable, the rest is Chrome)</Row>
          <Row k="System type:">64-bit Operating System, running in a browser</Row>
          <Row k="Pen and Touch:">No Pen or Touch Input is available for this Display</Row>
          <h2>Computer name, domain, and workgroup settings</h2>
          <Row k="Computer name:">SPICYFALCON-PC</Row><Row k="Computer description:">{personal.name}&apos;s portfolio</Row><Row k="Workgroup:">WORKGROUP</Row>
          <h2>Windows activation</h2>
          <Row k="Windows is activated">Product ID: 00619-OEM-2009-VIBES</Row>
          <div style={{ paddingLeft: 14, marginTop: 6 }}><button type="button" className="linky" onClick={() => launch('winver')}>About this copy of Windows</button></div>
        </div>
      </div></div>
    </>
  );
};

export const Winver = ({ windowData }) => (
  <div className="col" style={{ height: '100%', background: '#f0f0f0' }}>
    <div className="row" style={{ justifyContent: 'center', gap: 12, height: 84, background: 'linear-gradient(#fff,#e8f1fb)', borderBottom: '1px solid #cbd6e3', fontSize: 29, fontWeight: 300, color: '#333' }}><Flag size={48} /><span>SpicyFalcon OS<sup style={{ fontSize: 12 }}> 7</sup></span></div>
    <div className="grow" style={{ padding: '16px 20px 0 56px', lineHeight: 1.55, overflow: 'auto' }}>
      <p>SpicyFalcon OS</p><p>Version 6.1 (Build 7601: Service Pack 1)</p><p>Made by {portfolioData.personal.name}. A tribute to Windows 7 and to the years around it.</p>
      <p style={{ marginTop: 12 }}>Windows and its look belong to Microsoft Corporation. The code of this desktop, its own sounds and its small programs were written for this site with React.</p>
      <p style={{ marginTop: 12 }}>This product is licensed to:<br /><span style={{ paddingLeft: 16 }}>everyone who still remembers the startup sound</span></p>
    </div>
    <div className="sheet-foot" style={{ padding: 12 }}><button type="button" className="btn" onClick={() => openWeb('https://github.com/SpicyFalcon619/spicyfalcon-os')}>Source code</button><button type="button" className="btn default" onClick={() => close(windowData)}>OK</button></div>
  </div>
);

export const Update = ({ windowData }) => {
  const [state, setState] = useState('ready');
  const [pct, setPct] = useState(0);
  useEffect(() => {
    if (state !== 'install') return undefined;
    const t = setInterval(() => setPct((p) => { if (p >= 100) { clearInterval(t); setState('done'); return 100; } return Math.min(100, p + (p > 30 && p < 36 ? 0.4 : 3)); }), 110);
    return () => clearInterval(t);
  }, [state]);
  useEffect(() => { useWindowStore.getState().setProgress(windowData.id, state === 'install' ? pct : 0); }, [state, pct, windowData.id]);
  return (
    <div className="cp" style={{ height: '100%' }}>
      <div className="cp-side"><Link to={() => { setState('ready'); setPct(0); }}>Check for updates</Link><Link to={() => message({ title: 'Update history', text: '10/22/2009  Windows 7 .......... Successful\n7/29/2015   Windows 10 ......... Asked 41 times\n1/14/2020   End of support ..... Ignored' })}>View update history</Link></div>
      <div className="cp-main">
        <h1>Windows Update</h1>
        <div className="row" style={{ border: '1px solid #c9d6e6', borderLeft: `6px solid ${state === 'done' ? '#4aa53a' : '#f2b01e'}`, padding: '16px 18px', gap: 16, alignItems: 'flex-start' }}>
          <img src={`${W}${state === 'done' ? 'shield' : 'update'}.png`} alt="" width="38" height="38" />
          <div className="grow">
            <div style={{ fontSize: 14, color: '#039', marginBottom: 7 }}>{{ ready: 'Install updates for your computer', install: 'Installing updates...', done: 'The updates were successfully installed' }[state]}</div>
            {state === 'ready' && <><div style={{ lineHeight: 1.6 }}><b>3 important updates</b> are available<br />Nostalgia Definition Update (KB2009619)<br />Update for sleep schedule (failed 212 times)<br />Upgrade to Windows 10 (you know the one)</div><button type="button" className="btn" style={{ marginTop: 12 }} onClick={() => setState('install')}>Install updates</button></>}
            {state === 'install' && <><div className="progress"><i style={{ width: `${pct}%` }} /></div><div style={{ marginTop: 6 }}>Installing update 2 of 3... {Math.round(pct)}%{pct > 30 && pct < 36 && ' (it always stops here)'}</div></>}
            {state === 'done' && <><div style={{ lineHeight: 1.6 }}>Restart now to finish. Restart in the middle of something important, as tradition demands.</div><button type="button" className="btn" style={{ marginTop: 12 }} onClick={() => useFx.getState().show('updating')}>Restart now</button> <button type="button" className="btn" onClick={() => shutDown('Shutting down...', 'boot')}>Restart politely</button></>}
          </div>
        </div>
      </div>
    </div>
  );
};
