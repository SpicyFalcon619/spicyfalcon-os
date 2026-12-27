import { useEffect, useMemo, useRef, useState } from 'react';
import useFx from '../../store/useFx';
import useDesktopStore from '../../store/useDesktopStore';
import useWindowStore from '../../store/useWindowStore';
import { play, note, kick, noise } from '../../lib/sounds';
import { launch, openItem } from '../../lib/launch';
import '../../styles/effects.css';

const useTimer = (ms, fn) => useEffect(() => { const t = setTimeout(fn, ms); return () => clearTimeout(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
const useSteps = (times) => {
  const [n, setN] = useState(0);
  useEffect(() => { const t = times.map((ms, i) => setTimeout(() => setN(i + 1), ms)); return () => t.forEach(clearTimeout); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return n;
};

const Star = ({ on }) => <svg width="24" height="24" viewBox="0 0 24 24"><path d="M12 1.500l3.200 7 7.600.8-5.700 5.100 1.600 7.500-6.700-3.900-6.700 3.900 1.600-7.500L1.200 9.300l7.600-.8z" fill={on ? '#e8b923' : 'rgba(0,0,0,.4)'} stroke="#000" strokeWidth="1.500" /></svg>;

/* A heads-up display, the way a certain 2004 game drew it */
const Cheat = ({ data, done }) => {
  const [money, setMoney] = useState(350);
  useEffect(() => {
    play('coin');
    const t = setInterval(() => setMoney((m) => (m >= data.money ? data.money : Math.min(data.money, m + 9111))), 40);
    return () => clearInterval(t);
  }, [data.money]);
  useTimer(6500, done);
  return (
    <div className="fx pass">
      <div className="cheat-box">{data.text}</div>
      <div className="hud">
        <div className="hud-time">{new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</div>
        <div className="hud-bar"><i style={{ width: data.health ? '100%' : '30%', background: '#cfcfcf' }} /></div>
        <div className="hud-bar"><i style={{ width: data.health ? '100%' : '55%', background: '#b4191d' }} /></div>
        <div className="hud-money">${String(money).padStart(8, '0')}</div>
        <div>{Array.from({ length: 6 }, (_, i) => <Star key={i} on={i >= 6 - (data.stars || 0)} />)}</div>
      </div>
    </div>
  );
};
const Wasted = ({ done }) => {
  useEffect(() => play('wasted'), []);
  useTimer(5200, () => { done(); useDesktopStore.getState().setPower('boot'); });
  return <div className="fx wasted"><div>wasted</div></div>;
};
const Mission = ({ data, done }) => {
  useEffect(() => play('mission'), []);
  useTimer(5200, done);
  return <div className="fx pass mission"><div>mission passed!<small>{data?.reward || 'Respect +'}</small></div></div>;
};
const Konami = ({ done }) => {
  useEffect(() => { play('achievement'); }, []);
  useTimer(5000, done);
  return <div className="fx pass konami"><div>+30 LIVES</div><small>For this portfolio you only need one.</small></div>;
};

const WORDS = ['wow', 'such portfolio', 'much window', 'very glass', 'so 2013', 'many project', 'hire pls', 'amaze', 'such taskbar', 'very aero', 'no virus', 'much nostalgia'];
const Doge = ({ done }) => {
  const at = useMemo(() => WORDS.map((w, i) => ({ w, x: 6 + ((i * 37) % 78), y: 8 + ((i * 53) % 74), r: -9 + ((i * 7) % 18), c: ['#ff3b3b', '#27c24c', '#3b7bff', '#ff9d00', '#e23bd8', '#16c7c0'][i % 6], s: 22 + ((i * 11) % 22) })), []);
  useEffect(() => { const t = WORDS.map((_, i) => setTimeout(() => note(72 + (i % 5) * 2, 0, { len: 0.25, gain: 0.08, kind: 'pluck' }), i * 480)); return () => t.forEach(clearTimeout); }, []);
  useTimer(9500, done);
  return (
    <div className="fx pass doge">
      {at.map((p, i) => <span key={p.w} style={{ left: `${p.x}%`, top: `${p.y}%`, color: p.c, fontSize: p.s, rotate: `${p.r}deg`, animationDelay: `${i * 0.48}s` }}>{p.w}</span>)}
      <svg viewBox="0 0 200 190" className="shiba" aria-hidden="true">
        <path d="M36 70L30 14q22 6 38 30 32-10 64 0 16-24 38-30l-6 56q22 40 2 78-24 36-66 36t-66-36q-20-38 2-78z" fill="#e0a458" /><path d="M34 60l-1-36q14 8 24 24zM166 60l1-36q-14 8-24 24z" fill="#8a5a2b" />
        <path d="M100 100q-44-6-58 24 4 50 58 54 54-4 58-54-14-30-58-24z" fill="#fff3dc" /><path d="M58 82q12-12 26 0M116 82q14-12 26 0" stroke="#fff3dc" strokeWidth="9" fill="none" strokeLinecap="round" />
        <ellipse cx="74" cy="98" rx="8" ry="7" fill="#2a1a10" /><ellipse cx="128" cy="98" rx="8" ry="7" fill="#2a1a10" /><circle cx="78" cy="96" r="2.500" fill="#fff" /><circle cx="132" cy="96" r="2.500" fill="#fff" />
        <path d="M88 122q12-8 26 0-4 12-13 13-9-1-13-13z" fill="#2a1a10" /><path d="M101 135v10q-12 12-26 4M101 145q12 12 28 2" stroke="#2a1a10" strokeWidth="4" fill="none" strokeLinecap="round" />
      </svg>
    </div>
  );
};

/* February 2013: one dances alone, then everybody does */
const Shake = ({ done }) => {
  const step = useSteps([7400]);
  useEffect(() => {
    const beat = 60 / 138;
    for (let i = 0; i < 17; i++) { noise(i * beat, { len: 0.05, gain: 0.05, from: 7000, to: 5000 }); if (i % 4 === 0) kick(i * beat, 0.35); note([57, 57, 60, 55][Math.floor(i / 4) % 4], i * beat, { len: 0.16, gain: 0.05, kind: 'square' }); }
    noise(5.6, { len: 1.8, gain: 0.12, from: 300, to: 7000, q: 0.7 });
    for (let i = 0; i < 38; i++) { const t = 7.4 + i * beat / 2; if (i % 4 === 0) { kick(t, 0.75); note(33, t, { len: 0.4, gain: 0.3, kind: 'pad', to: 26 }); } if (i % 8 === 4) noise(t, { len: 0.18, gain: 0.25, from: 1800, to: 900, q: 0.5 }); note([69, 72, 69, 76][i % 4], t, { len: 0.1, gain: 0.05, kind: 'square' }); }
  }, []);
  useEffect(() => {
    const root = document.querySelector('.desk');
    const solo = root.querySelector('.win:not(.min)') || root.querySelector('.icon');
    if (!step) { solo?.classList.add('dance-solo'); return () => solo?.classList.remove('dance-solo'); }
    root.classList.add('dance');
    return () => root.classList.remove('dance');
  }, [step]);
  useTimer(15600, done);
  return null;
};

const LoadShedding = ({ done }) => {
  const [left, setLeft] = useState(60);
  useEffect(() => { play('powercut'); const t = setInterval(() => setLeft((n) => n - 1), 190); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (left > 0) return;
    play('connect');
    import('../../store/useEggStore').then((m) => m.find('loadshedding'));
    done();
  }, [left, done]);
  return (
    <div className="fx dark" role="dialog" aria-label="Power cut">
      <svg viewBox="0 0 100 160" width="110" className="candle" aria-hidden="true"><path className="flame" d="M50 14q17 22 9 36-8 9-18 0-7-14 9-36z" fill="#ffb52e" /><path className="flame" d="M50 32q8 10 4 17-4 4-8 0-4-7 4-17z" fill="#fff6d0" /><path d="M50 52v12" stroke="#333" strokeWidth="2" /><path d="M36 64h28v82H36z" fill="#f1ead9" /><path d="M36 64q6 9 9 0 4 22 8 0 5 12 11 0v10H36z" fill="#fffaf0" /><ellipse cx="50" cy="148" rx="34" ry="7" fill="#5b4632" /></svg>
      <h2>Load shedding</h2>
      <p>Back in {left} minutes. Go to the roof, everyone is there already.</p>
      <button type="button" onClick={done}>I have an IPS</button>
    </div>
  );
};

const Apocalypse = ({ done }) => {
  const step = useSteps([2600, 5400]);
  useEffect(() => { play('boom'); const t = [900, 1700, 2500, 3200, 4100, 4900].map((ms) => setTimeout(() => play('boom'), ms)); import('../../store/useEggStore').then((m) => m.find('apocalypse')); return () => t.forEach(clearTimeout); }, []);
  useTimer(10500, done);
  return (
    <div className={`fx pass doom${step === 2 ? ' over' : ''}`}>
      {step < 2 && Array.from({ length: 14 }, (_, i) => <i key={i} style={{ left: `${(i * 41) % 110}%`, animationDelay: `${(i * 0.37) % 4.200}s`, animationDuration: `${1.1 + (i % 4) * 0.25}s` }} />)}
      <h2>{['21 December 2012', 'As predicted by a calendar and one film', 'Nothing happened. You still have class tomorrow.'][step]}</h2>
    </div>
  );
};

const Creeper = ({ done }) => {
  useEffect(() => { play('creeper'); const t = setTimeout(() => play('boom'), 1500); return () => clearTimeout(t); }, []);
  useTimer(2600, () => { done(); useDesktopStore.getState().notify({ title: 'Creeper', text: 'That is a very nice desktop you have there. It would be a shame if something happened to it.', icon: '/assets/icons/w7/warning.svg' }); });
  const face = ['........', '........', '.XX..XX.', '.XX..XX.', '...XX...', '..XXXX..', '..XXXX..', '..X..X..'];
  return <div className="fx pass creeper"><svg viewBox="0 0 8 8" width="300" height="300" shapeRendering="crispEdges">{face.flatMap((row, y) => [...row].map((c, x) => <rect key={`${x}${y}`} x={x} y={y} width="1.020" height="1.020" fill={c === 'X' ? '#0b130b' : ['#5bab43', '#4b9636', '#6fbf55', '#3f842d'][(x * 7 + y * 13) % 4]} />))}</svg></div>;
};

/* Analog horror in the spirit of the Mandela Catalogue guide. Every line here is original. */
const LINES = [['PLAY', ''], ['PUBLIC NOTICE 04', 'This tape is property of the county.\nIf you found it, rewind it.'], ['IF SOMEONE KNOCKS', 'and they have your voice\ndo not answer.'], ['COUNT THE WINDOWS', 'on your desktop.\n\nCount them again.'], ['THERE WAS ONE MORE', ''], ['THANK YOU FOR WATCHING', 'It was a pleasure to be watched.']];
const Tape = ({ done }) => {
  const step = useSteps([1600, 5200, 8600, 12000, 14300, 17800]);
  const ref = useRef(null);
  useEffect(() => {
    play('static');
    [38, 39].forEach((n) => note(n, 0, { len: 18, gain: 0.09, kind: 'pad' }));
    note(86, 12, { len: 2.4, gain: 0.05, kind: 'soft', to: 80 });
    const c = ref.current.getContext('2d');
    let raf;
    const draw = () => {
      const img = c.createImageData(160, 100);
      for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 90; img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v * 1.1; img.data[i + 3] = 255; }
      c.putImageData(img, 0, 0);
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => { if (step === 6) { done(); play('ding'); useDesktopStore.getState().notify({ title: 'tape_04 has ended', text: 'I built a whole guide to this kind of horror: the Mandela Catalogue Field Guide.', icon: '/assets/icons/w7/tape.svg', stay: 14000, onClick: () => openItem({ name: 'Mandela Catalogue Field Guide', icon: '/assets/icons/w7/tape.svg', project: 'mandela-catalogue' }) }); } }, [step, done]);
  const [head, body] = LINES[Math.min(step, 5)];
  return <div className="fx tape"><canvas ref={ref} width="160" height="100" /><div className="tape-text"><b>{head}</b><p>{body}</p></div><span className="tape-osd">{step ? 'SP 0:00:' : 'PLAY 0:00:'}{String(step * 3 + 4).padStart(2, '0')}</span><small>Esc to stop the tape</small></div>;
};

const Updating = ({ done }) => {
  const [pct, setPct] = useState(0);
  useEffect(() => { const t = setInterval(() => setPct((p) => (p === 35 ? (Math.random() < 0.035 ? 36 : 35) : p + 1)), 95); return () => clearInterval(t); }, []);
  useEffect(() => { if (pct >= 100) { done(); useDesktopStore.getState().setPower('boot'); } }, [pct, done]);
  return <div className="power logon" style={{ position: 'absolute' }}><div className="logon-wait"><span className="ring" />Configuring Windows updates</div><div style={{ fontSize: 19, textAlign: 'center', lineHeight: 1.5 }}>{pct}% complete<br />Do not turn off your computer.</div></div>;
};

const FX = { cheat: Cheat, wasted: Wasted, mission: Mission, konami: Konami, doge: Doge, shake: Shake, loadshedding: LoadShedding, apocalypse: Apocalypse, creeper: Creeper, tape: Tape, updating: Updating };
const Effects = () => {
  const { fx, data, key, hide } = useFx();
  useEffect(() => {
    if (!fx) return undefined;
    const esc = (e) => { if (e.key === 'Escape') hide(); };
    window.addEventListener('keydown', esc);
    if (fx === 'apocalypse' || fx === 'shake') useDesktopStore.getState().dismiss();
    if (fx === 'shake' && !useWindowStore.getState().windows.length) launch('notepad', { text: 'do the shake' });
    return () => window.removeEventListener('keydown', esc);
  }, [fx, hide]);
  const Show = FX[fx];
  return Show ? <Show key={key} data={data} done={hide} /> : null;
};
export default Effects;
