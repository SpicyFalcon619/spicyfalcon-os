import { useEffect, useMemo, useRef, useState } from 'react';
import useWindowStore from '../../store/useWindowStore';
import useDesktopStore from '../../store/useDesktopStore';
import { find } from '../../store/useEggStore';
import { message, openItem } from '../../lib/launch';
import { play } from '../../lib/sounds';

/* ---------- The setup everybody was waiting for ---------- */
const STEPS = {
  gta: ['Extracting Leonida...', 'Copying Vice City (1 of 4,096 neon signs)', 'Installing alligators', 'Installing the radio, skipping the songs you know', 'Teaching the traffic to be worse than Dhaka', 'Waiting for a trailer about a trailer', 'Waiting for a PC release date', 'Still waiting for a PC release date'],
  ram: ['Contacting download-more-ram server...', 'Downloading DDR3 (it is 2010)', 'Unzipping 4 GB', 'Pushing it into the slot, gently', 'Blowing on the contacts'],
};
export const Gta = ({ windowData }) => {
  const ram = windowData.appData?.kind === 'ram';
  const [page, setPage] = useState(ram ? 2 : 0);
  const [yes, setYes] = useState(false);
  const [pct, setPct] = useState(0);
  const cap = ram ? 100 : 99;
  const list = STEPS[ram ? 'ram' : 'gta'];
  useEffect(() => { if (page !== 2) return undefined; const t = setInterval(() => setPct((p) => Math.min(cap, p + (ram ? 2 : p > 90 ? 0.4 : 1.1))), 110); return () => clearInterval(t); }, [page, cap, ram]);
  const full = pct >= cap;
  useEffect(() => { if (full && page === 2) { if (!ram) find('gta'); play(ram ? 'ding' : 'error'); if (ram) setPage(3); } }, [full, page, ram]);
  const close = () => useWindowStore.getState().closeWindow(windowData.id);
  const cancel = async () => { if (await message({ title: 'Exit Setup', icon: 'question', text: 'Setup is not complete. You have waited thirteen years.\n\nStop now?', buttons: ['Yes', 'No'] }) === 'Yes') close(); };
  return (
    <div className="col" style={{ height: '100%', background: '#f0f0f0' }}>
      <div className="row grow" style={{ alignItems: 'stretch', background: '#fff' }}>
        <div className={`setup-art${ram ? ' ram' : ''}`}>{ram ? <svg viewBox="0 0 60 150" width="70"><rect x="14" y="8" width="32" height="134" rx="2" fill="#1f7a3d" stroke="#0d4420" />{[16, 46, 76, 106].map((y) => <rect key={y} x="20" y={y} width="20" height="22" fill="#1b1d22" />)}<path d="M46 12h5v126h-5" fill="#e6c34a" /></svg> : <svg viewBox="0 0 150 300" preserveAspectRatio="xMidYMax slice"><circle cx="75" cy="150" r="46" fill="#ffd36e" /><g fill="#5b1d6e"><path d="M0 200h150v100H0z" /><path d="M18 200v-44h20v44M46 200v-70h16v70M96 200v-58h22v58M124 200v-30h16v30" /></g><path d="M30 300q8-90-4-150" stroke="#2a0d3d" strokeWidth="7" fill="none" /><path d="M26 150q-30-14-40 12 22-14 40-12zM26 150q4-34 36-30-26 8-36 30zM26 150q30-8 38 20-16-18-38-20zM26 150q-16-28-38-20 26 2 38 20z" fill="#2a0d3d" />{[214, 228, 246, 268].map((y, i) => <path key={y} d={`M${30 + i * 5} ${y}h${70 - i * 12}`} stroke="#ff7ab8" strokeWidth="3" opacity=".7" />)}</svg>}{!ram && <b>VI</b>}</div>
        <div className="grow" style={{ padding: '18px 20px', overflow: 'auto', lineHeight: 1.5 }}>
          {page === 0 && <><h1 style={{ fontSize: 18, color: '#039', marginBottom: 12 }}>Welcome to the GTA VI (PC) Setup</h1><p>This will install a game that came out on consoles on 19 November 2026 and has not been announced for PC.</p><br /><p>File size: 2 KB. Publisher: unknown. Everything looks fine.</p><br /><p>It is recommended that you close all other applications, and lower all your expectations.</p></>}
          {page === 1 && <><h1 style={{ fontSize: 16, color: '#039', marginBottom: 8 }}>License Agreement</h1><div className="text field" style={{ height: 150, overflow: 'auto', padding: 8, whiteSpace: 'pre-line' }}>{`1. You agree that nobody has ever read one of these.\n\n2. You will not drive on the pavement. In the game you will.\n\n3. You accept that you will ignore the story for 60 hours and play tennis.\n\n4. If this file claims to be a PC version before the makers say there is one, it is not a PC version. That goes for the real internet too.\n\n5. This is a joke on a portfolio. It has nothing to do with Rockstar Games or Take-Two, and it installs nothing.`}</div><label className="check" style={{ marginTop: 10 }}><input type="checkbox" checked={yes} onChange={(e) => setYes(e.target.checked)} />I accept the terms, unread</label></>}
          {page === 2 && <><h1 style={{ fontSize: 16, color: '#039', marginBottom: 14 }}>{ram ? 'Downloading more RAM' : 'Installing'}</h1><p>{list[Math.min(list.length - 1, Math.floor((pct / cap) * (list.length - 0.01)))]}</p><div className="progress" style={{ margin: '8px 0 10px' }}><i style={{ width: `${pct}%` }} /></div><p style={{ color: '#555' }}>{Math.floor(pct)}% complete. Time remaining: {full ? 'nobody knows' : ram ? 'a few seconds' : `${Math.ceil(100 - pct)} minutes, then ${Math.ceil(pct * 7)} minutes, then 5 seconds`}</p>{full && !ram && <p style={{ marginTop: 14 }}><b>99%.</b> It will stay here until there is a PC version. This is the most accurate progress bar on this computer.</p>}</>}
          {page === 3 && <><h1 style={{ fontSize: 16, color: '#039', marginBottom: 14 }}>16 GB of RAM installed</h1><p>Your computer now has 32 GB of RAM, of which 16 GB are imaginary.</p><br /><p>Three browser tabs have already taken it.</p></>}
        </div>
      </div>
      <div className="row" style={{ gap: 7, padding: 10, justifyContent: 'flex-end', borderTop: '1px solid #dfdfdf' }}>
        {page < 2 && <><button type="button" className="btn" disabled={!page} onClick={() => setPage(0)}>&lt; Back</button><button type="button" className="btn default" disabled={page === 1 && !yes} onClick={() => setPage(page + 1)}>{page ? 'Install' : 'Next >'}</button></>}
        <button type="button" className="btn" onClick={page === 3 ? close : cancel}>{page === 3 ? 'Finish' : 'Cancel'}</button>
      </div>
    </div>
  );
};

/* ---------- PhytoCast, honest edition ---------- */
const LEAVES = [
  ['Lab photo', 'Clean, one leaf, grey background', '#5fae3a', 'spots', true], ['Lab photo', 'Clean, one leaf, grey background', '#8fbf3a', 'yellow', true],
  ['Field photo', 'Sun, shade, a finger, another plant', '#4e8f35', 'spots', false], ['Field photo', 'Blurry, windy, photographed by a friend', '#7da04a', 'yellow', false],
];
const GUESS = ['Tomato: late blight', 'Apple: black rot', 'Grape: healthy', 'Corn: common rust', 'Potato: early blight', 'Tomato: leaf mould', 'Pepper: healthy'];
const Leaf = ({ c, kind, field, size = 84 }) => <svg width={size} height={size} viewBox="0 0 80 80" style={{ background: field ? 'linear-gradient(140deg,#7b9b4e,#3f5e2a 50%,#a98f5b)' : '#c9ccd0', borderRadius: 2 }}>{field && <><path d="M-5 60Q20 30 50 90z" fill="#2f5a22" /><path d="M85 10Q50 20 60 50z" fill="#4d7a30" /></>}<path d="M14 66Q8 22 66 12 70 62 24 62l-9 8z" fill={c} stroke="#2f5a1c" strokeWidth="1.500" transform={field ? 'rotate(14 40 40)' : undefined} /><path d="M18 64Q36 40 60 18M30 50l-6-14M40 38l-4-14M34 47l16 2M45 35l14 0" stroke="#dff0c0" strokeWidth="1.300" fill="none" />{(kind === 'spots' ? [[34, 34], [48, 28], [44, 48], [28, 52], [56, 40]] : [[50, 24], [36, 40]]).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={kind === 'spots' ? 3 + (i % 3) : 9} fill={kind === 'spots' ? '#5b3a1c' : '#d9c545'} opacity={kind === 'spots' ? 0.9 : 0.6} />)}</svg>;
export const PlantDoctor = () => {
  const [at, setAt] = useState(null);
  const [out, setOut] = useState(null);
  const [busy, setBusy] = useState(false);
  const t = useRef(null);
  useEffect(() => () => clearTimeout(t.current), []);
  const look = (i) => { setAt(i); setOut(null); setBusy(true); clearTimeout(t.current); t.current = setTimeout(() => { setBusy(false); const lab = LEAVES[i][4]; setOut({ lab, text: lab ? GUESS[i ? 5 : 0] : GUESS[(Math.random() * GUESS.length) | 0] }); play(lab ? 'ding' : 'question'); find('plant'); }, 1700); };
  return (
    <div className="col" style={{ height: '100%', background: '#fff' }}>
      <div className="grow" style={{ padding: '16px 18px', overflow: 'auto' }}>
        <h1 style={{ fontSize: 16, color: '#039', marginBottom: 4 }}>Which patient is next?</h1><p style={{ color: '#555', marginBottom: 12 }}>Pick a leaf. The doctor is always sure.</p>
        <div className="row" style={{ gap: 6 }}>{LEAVES.map(([name, about, c, kind, lab], i) => <button key={i} type="button" title={about} className={`cell${at === i ? ' on' : ''}`} style={{ flexDirection: 'column', alignItems: 'center', gap: 5, padding: 7, background: 'none' }} onClick={() => look(i)}><Leaf c={c} kind={kind} field={!lab} />{name}</button>)}</div>
        <div className="group-box" style={{ marginTop: 14, minHeight: 142, lineHeight: 1.5 }}>
          {busy ? <><p>Looking at the leaf, thoughtfully...</p><div className="progress marquee" style={{ marginTop: 8 }}><i /></div></> : out ? <><h2 style={{ fontSize: 15, color: '#039' }}>{out.text}</h2><p>Confidence: <b>94.7%</b></p><p style={{ marginTop: 8 }}>{out.lab ? 'And it is probably right. On photos like the ones it trained on, the model reached 94.7%.' : 'It is probably wrong. On new photos taken outside, the same model was right only 20% of the time.'}</p></> : <p style={{ color: '#666' }}>This is a joke about a real result. The leaves are drawings and the diagnosis is acted, but both numbers are real.</p>}
          {out && <button type="button" className="linky" style={{ marginTop: 8 }} onClick={() => openItem({ name: 'PhytoCast', icon: '/assets/icons/device-manager.png', project: 'phytocast' })}>That gap is why PhytoCast trusts its sensors first. See the project</button>}
        </div>
      </div>
    </div>
  );
};

/* ---------- The most relaxing program ever written ---------- */
const N = 40 * 17;
export const Defrag = () => {
  const first = useMemo(() => Array.from({ length: N }, (_, i) => { const r = Math.sin(i * 12.9898) * 43758.5453; const f = r - Math.floor(r); return f < 0.3 ? 0 : f < 0.56 ? 1 : f < 0.88 ? 2 : 3; }), []);
  const [map, setMap] = useState(first);
  const [on, setOn] = useState(false);
  const [pos, setPos] = useState(0);
  const cur = useRef(0);
  useEffect(() => {
    if (!on) return undefined;
    const t = setInterval(() => {
      const i = cur.current;
      if (i >= N) { setOn(false); play('ding'); useDesktopStore.getState().notify({ title: 'Disk Defragmenter', text: 'Finished. Nothing is faster, but you feel better.', icon: '/assets/icons/w7/defrag.svg' }); return; }
      setMap((m) => { const n = [...m]; for (let k = i; k < i + 3 && k < N; k++) { if (n[k] === 3) continue; let j = n.length - 1; while (j > k && (n[j] === 0 || n[j] === 3)) j--; if (n[k] === 0 && j > k) { n[k] = 4; n[j] = 0; } else if (n[k]) n[k] = 4; } return n; });
      if (i % 9 === 0) play('card');
      cur.current = i + 3; setPos(i + 3);
    }, 55);
    return () => clearInterval(t);
  }, [on]);
  const COL = ['#fff', '#e0403a', '#3b78d8', '#4fb848', '#2b5fc0'];
  return (
    <div className="col" style={{ height: '100%', background: '#f0f0f0', padding: 12, gap: 9 }}>
      <p>Volume (C:) &nbsp; 465 GB &nbsp; NTFS &nbsp; {on ? `Defragmenting... ${Math.floor((pos / N) * 100)}%` : pos >= N ? '0% fragmented' : '31% fragmented'}</p>
      <div className="defrag">{map.map((v, i) => <i key={i} style={{ background: on && i >= pos && i < pos + 3 ? '#ffe03a' : COL[v] }} />)}</div>
      <div className="row" style={{ gap: 14, flexWrap: 'wrap' }}>{[['Fragmented', 1], ['Contiguous', 2], ['Cannot be moved, like you on a Sunday', 3], ['Free space', 0]].map(([l, c]) => <span key={l} className="row" style={{ gap: 5 }}><i style={{ width: 11, height: 11, background: COL[c], border: '1px solid #888' }} />{l}</span>)}</div>
      <div className="row grow" style={{ alignItems: 'flex-end', gap: 7 }}><span className="grow" style={{ color: '#666' }}>The blocks were gone by Windows 7. Some things should not have been removed.</span><button type="button" className="btn" onClick={() => message({ title: 'Disk Defragmenter', main: 'You do not need to defragment this disk.', text: 'You want to watch the little blocks. That is a different thing, and it is fine.' })}>Analyze</button><button type="button" className="btn default" onClick={() => { if (pos >= N) { cur.current = 0; setPos(0); setMap(first); } setOn(!on); }}>{on ? 'Pause' : 'Defragment'}</button></div>
    </div>
  );
};
