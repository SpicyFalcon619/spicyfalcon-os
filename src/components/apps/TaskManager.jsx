import { useEffect, useRef, useState } from 'react';
import useWindowStore from '../../store/useWindowStore';
import { iconOf } from '../../data/apps';
import { portfolioData } from '../../data/portfolioData';
import { MenuBar } from '../shared/Menu';
import { launch, message } from '../../lib/launch';

const USER = 'SpicyFalcon619';
const EXE = { ie: 'iexplore', cmd: 'cmd', 'media-player': 'wmplayer', calculator: 'calc', paint: 'mspaint', messenger: 'msnmsgr', 'task-manager': 'taskmgr', minesweeper: 'minesweeper', gta: 'gta_vi_setup', dialog: 'csrss' };
const exe = (app) => `${EXE[app] || app.replace(/-/g, '')}.exe`;
const mem = (s) => ([...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 61000) + 6100;
const FIXED = [['explorer.exe', 48212, 'Windows Explorer'], ['dwm.exe', 41904, 'Desktop Window Manager, does all the glass'], ['svchost.exe', 21388, 'Nobody knows'], ['procrastination.exe', 619000, 'Starts with Windows'], ['motivation.exe', 12, 'Not responding'], ['lofi_beats.exe', 33120, 'Runs until 3 AM']];
let cache = null;

const Graph = ({ data }) => <div className="tm-graph"><svg viewBox="0 0 120 60" preserveAspectRatio="none"><polyline points={data.map((v, i) => `${(i / (data.length - 1)) * 120},${60 - v * 0.6}`).join(' ')} fill="none" stroke="#0f0" strokeWidth="1.200" vectorEffect="non-scaling-stroke" /></svg></div>;
const Dial = ({ v, text }) => <div className="tm-dial"><div style={{ '--v': `${v}%` }} /><span>{text}</span></div>;

const TaskManager = () => {
  const [tab, setTab] = useState('Applications');
  const [on, setOn] = useState(null);
  const [cpu, setCpu] = useState(() => Array(60).fill(4));
  const [ram, setRam] = useState(() => Array(60).fill(38));
  const [hub, setHub] = useState(cache);
  const [fail, setFail] = useState(false);
  const windows = useWindowStore((s) => s.windows);
  const win = useWindowStore.getState();
  const n = useRef(windows.length);
  useEffect(() => { n.current = windows.length; }, [windows.length]);
  useEffect(() => { const t = setInterval(() => { setCpu((h) => [...h.slice(1), Math.min(98, 3 + n.current * 5 + Math.random() * 14)]); setRam((h) => [...h.slice(1), Math.min(96, 34 + n.current * 3 + Math.random())]); }, 1000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (tab !== 'GitHub' || hub) return;
    const get = (u) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))));
    Promise.all([get(`https://api.github.com/users/${USER}`), get(`https://api.github.com/users/${USER}/repos?sort=updated&per_page=30`), get(`https://github-contributions-api.jogruber.de/v4/${USER}?y=last`).catch(() => null)])
      .then(([profile, repos, days]) => { cache = { profile, repos: repos.filter((r) => !r.fork), days }; setHub(cache); }).catch(() => setFail(true));
  }, [tab, hub]);
  const nowCpu = Math.round(cpu.at(-1)); const nowRam = Math.round(ram.at(-1));
  const apps = windows.filter((w) => w.app !== 'dialog' && !w.closing);
  const end = async () => {
    if (!on) return;
    if (on.startsWith('p:')) { const name = on.slice(2); await message({ title: 'Windows Task Manager', icon: 'warning', main: `Do you want to end "${name}"?`, text: name === 'procrastination.exe' ? 'You can do that later.' : name === 'motivation.exe' ? 'It ended in week 3 of the semester.' : 'The desktop needs this one. It will pretend it did not hear you.', buttons: ['End process', 'Cancel'] }); return; }
    win.closeWindow(on); setOn(null);
  };
  const weeks = hub?.days?.contributions?.reduce((a, d, i) => { if (i % 7 === 0) a.push([]); a.at(-1).push(d); return a; }, []) || [];
  return (
    <div className="col" style={{ height: '100%', background: '#f0f0f0' }}>
      <MenuBar menus={[['File', [{ label: 'New Task (Run...)', action: () => launch('run') }, '-', { label: 'Exit', action: () => win.closeWindow('task-manager') }]], ['Windows', [['Cascade', 'cascade'], ['Tile Horizontally', 'stacked'], ['Tile Vertically', 'side']].map(([label, how]) => ({ label, action: () => win.arrange(how) }))], ['Help', [{ label: 'About Task Manager', action: () => launch('winver') }]]]} />
      <div className="col grow" style={{ padding: '6px 7px 0' }}>
        <div className="tabs">{['Applications', 'Processes', 'Services', 'Performance', 'GitHub'].map((t) => <button key={t} type="button" className={tab === t ? 'on' : ''} onClick={() => { setTab(t); setOn(null); }}>{t}</button>)}</div>
        <div className="tab-page col" style={{ padding: 9 }}>
          {(tab === 'Applications' || tab === 'Processes') && (
            <>
              <div className="tm-list grow">
                {tab === 'Applications' ? <><div className="tm-row head"><span>Task</span><span>Status</span></div>{apps.map((w) => <button key={w.id} type="button" className={`tm-row${on === w.id ? ' on' : ''}`} onClick={() => setOn(w.id)} onDoubleClick={() => win.restoreWindow(w.id)}><span><img src={iconOf(w)} alt="" />{w.title}</span><span>Running</span></button>)}</>
                  : <><div className="tm-row head p"><span>Image Name</span><span>CPU</span><span>Memory</span><span>Description</span></div>
                    {[...apps.map((w) => [w.id, exe(w.app), mem(w.id), w.title]), ...FIXED.map(([f, m, d]) => [`p:${f}`, f, m, d])].sort((a, b) => a[1].localeCompare(b[1])).map(([id, f, m, d]) => <button key={id} type="button" className={`tm-row p${on === id ? ' on' : ''}`} onClick={() => setOn(id)}><span>{f}</span><span>{f.startsWith('procr') ? '50' : '00'}</span><span>{m.toLocaleString('en-US')} K</span><span className="clip">{d}</span></button>)}</>}
              </div>
              <div className="row" style={{ justifyContent: 'flex-end', gap: 7, paddingTop: 9 }}>
                <button type="button" className="btn" disabled={!on} onClick={end}>{tab === 'Applications' ? 'End Task' : 'End Process'}</button>
                {tab === 'Applications' && <><button type="button" className="btn" disabled={!on} onClick={() => win.restoreWindow(on)}>Switch To</button><button type="button" className="btn" onClick={() => launch('run')}>New Task...</button></>}
              </div>
            </>
          )}
          {tab === 'Services' && <div className="tm-list grow"><div className="tm-row head"><span>Name</span><span>Status</span></div>{[...portfolioData.skills.languages, ...portfolioData.skills.technologies].map((s) => <div key={s} className="tm-row"><span><img src="/assets/icons/w7/config.svg" alt="" />{s}</span><span>Running</span></div>)}<div className="tm-row"><span><img src="/assets/icons/w7/config.svg" alt="" />Going to bed on time</span><span style={{ color: '#a00' }}>Stopped</span></div></div>}
          {tab === 'Performance' && <>
            <div className="tm-perf"><fieldset className="group-box"><legend>CPU Usage</legend><Dial v={nowCpu} text={`${nowCpu} %`} /></fieldset><fieldset className="group-box"><legend>CPU Usage History</legend><Graph data={cpu} /></fieldset>
              <fieldset className="group-box"><legend>Memory</legend><Dial v={nowRam} text={`${(nowRam * 0.16).toFixed(2)} GB`} /></fieldset><fieldset className="group-box"><legend>Physical Memory Usage History</legend><Graph data={ram} /></fieldset></div>
            <div className="row" style={{ gap: 9, marginTop: 9, alignItems: 'stretch' }}><fieldset className="group-box grow"><legend>Physical Memory (MB)</legend>{[['Total', 16234], ['Available', Math.round(162.34 * (100 - nowRam))], ['Used by glass', 'worth it']].map(([a, b]) => <div key={a} className="row" style={{ justifyContent: 'space-between' }}><span>{a}</span><span>{b}</span></div>)}</fieldset><fieldset className="group-box grow"><legend>System</legend>{[['Windows open', apps.length], ['Up Time', `0:${String(Math.floor(performance.now() / 60000)).padStart(2, '0')}:${String(Math.floor(performance.now() / 1000) % 60).padStart(2, '0')}`], ['Year', 'about 2010']].map(([a, b]) => <div key={a} className="row" style={{ justifyContent: 'space-between' }}><span>{a}</span><span>{b}</span></div>)}</fieldset></div></>}
          {tab === 'GitHub' && (hub ? <>
            <div className="row" style={{ gap: 11 }}><img src={hub.profile.avatar_url} alt="" width="48" height="48" style={{ border: '1px solid #999' }} /><div className="grow"><b>{hub.profile.name || USER}</b><br />{hub.profile.public_repos} public repositories{hub.days?.total ? `, ${Object.values(hub.days.total)[0]} contributions in the last year` : ''}</div><button type="button" className="btn" onClick={() => window.open(portfolioData.personal.github, '_blank', 'noopener,noreferrer')}>Open profile</button></div>
            {weeks.length > 0 && <div className="tm-year">{weeks.map((w, i) => <div key={i}>{w.map((d) => <i key={d.date} title={`${d.date}: ${d.count}`} style={{ background: ['#141d14', '#0b5a0b', '#0a8a0a', '#0cc20c', '#5cff5c'][d.level] }} />)}</div>)}</div>}
            <div className="tm-list grow"><div className="tm-row head"><span>Repository</span><span>Language</span></div>{hub.repos.map((r) => <button key={r.id} type="button" className="tm-row" title={r.description || ''} onDoubleClick={() => window.open(r.html_url, '_blank', 'noopener,noreferrer')}><span>{r.name}</span><span>{r.language || ''}</span></button>)}</div></>
            : <div className="empty">{fail ? 'GitHub did not answer. It allows only a few questions per hour from one address.' : 'Asking GitHub...'}</div>)}
        </div>
      </div>
      <div className="statusbar" style={{ marginTop: 6 }}><span>Processes: {apps.length + FIXED.length}</span><span>CPU Usage: {nowCpu}%</span><span style={{ border: 0, boxShadow: 'none' }}>Physical Memory: {nowRam}%</span></div>
    </div>
  );
};
export default TaskManager;
