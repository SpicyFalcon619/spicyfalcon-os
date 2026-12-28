import { useEffect, useRef, useState } from 'react';
import useWindowStore from '../../store/useWindowStore';
import useConfigStore from '../../store/useConfigStore';
import { APPS } from '../../data/apps';
import { launch, message } from '../../lib/launch';
import { best, forgetScores, tally } from '../../lib/scores';
import { play } from '../../lib/sounds';
import { SAVERS, runSaver } from '../../lib/savers';
import { showSaver } from '../shared/Saver';
import { DECKS, FELTS } from '../shared/Cards';

const close = (win) => useWindowStore.getState().closeWindow(win.id);

/* ---------- Screen Saver Settings ---------- */
export const SaverSettings = ({ windowData }) => {
  const { saver, saverWait, set } = useConfigStore();
  const [pick, setPick] = useState(saver);
  const [wait, setWait] = useState(saverWait);
  const ref = useRef(null);
  useEffect(() => (SAVERS[pick] ? runSaver(ref.current, pick) : undefined), [pick]);
  const save = () => { set({ saver: pick, saverWait: Math.max(1, Math.min(120, Number(wait) || 10)) }); close(windowData); };
  return (
    <div className="saver-set">
      <div className="saver-tv"><div style={{ background: pick === 'bubbles' ? 'linear-gradient(#3a93d6,#1a5a9e)' : '#000' }}><canvas key={pick} ref={ref} aria-label="Preview" />{pick === 'matrix' && <span>01001110</span>}</div></div>
      <div className="group-box"><label>Screen saver:<select className="field" value={pick} aria-label="Screen saver" onChange={(e) => setPick(e.target.value)}><option value="none">(None)</option>{Object.entries(SAVERS).map(([id, [name]]) => <option key={id} value={id}>{name}</option>)}<option value="matrix">The Matrix</option></select></label>
        <button type="button" className="btn" disabled={pick === 'none'} onClick={() => showSaver(pick)}>Preview</button><label>Wait:<input className="field" type="number" min="1" max="120" value={wait} aria-label="Minutes" onChange={(e) => setWait(e.target.value)} style={{ width: 58 }} />minutes</label></div>
      <div className="row" style={{ justifyContent: 'flex-end', gap: 7 }}><button type="button" className="btn default" onClick={save}>OK</button><button type="button" className="btn" onClick={() => close(windowData)}>Cancel</button></div>
    </div>
  );
};

/* ---------- Character Map ---------- */
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const SETS = { 'Letters and signs': [...range(33, 126), ...range(161, 255).filter((n) => n !== 173)], 'Bengali': [...range(0x985, 0x98C), 0x98F, 0x990, ...range(0x993, 0x9A8), ...range(0x9AA, 0x9B0), 0x9B2, ...range(0x9B6, 0x9B9), 0x9CE, 0x9DC, 0x9DD, ...range(0x9DF, 0x9E1), ...range(0x9E6, 0x9EF), 0x9F3], 'Greek': [...range(0x391, 0x3A1), ...range(0x3A3, 0x3A9), ...range(0x3B1, 0x3C9)], 'Math': [...range(0x2200, 0x222B), ...range(0x2248, 0x224C), ...range(0x2260, 0x2267), ...range(0x2282, 0x2287)], 'Arrows and boxes': [...range(0x2190, 0x21A8), ...range(0x2550, 0x256C), ...range(0x2588, 0x2593)] };
export const CharMap = () => {
  const [set, pickSet] = useState('Letters and signs');
  const [on, setOn] = useState(null);
  const [at, setAt] = useState([0, 0]);
  const [text, setText] = useState('');
  const [done, setDone] = useState(false);
  const add = (ch) => { setText((t) => t + ch); setDone(false); };
  const copy = () => navigator.clipboard?.writeText(text).then(() => setDone(true)).catch(() => message({ title: 'Character Map', icon: 'warning', text: 'The browser did not allow copying. Select the text and press Ctrl + C.' }));
  return (
    <div className="charmap">
      <label className="row" style={{ gap: 9 }}>Set:<select className="field grow" value={set} aria-label="Set" onChange={(e) => { pickSet(e.target.value); setOn(null); }}>{Object.keys(SETS).map((s) => <option key={s}>{s}</option>)}</select></label>
      <div className="chars">{SETS[set].map((n) => <button key={n} type="button" className={on === n ? 'on' : ''} aria-label={`U+${n.toString(16).toUpperCase().padStart(4, '0')}`} onClick={(e) => { const b = e.currentTarget; const wide = b.parentElement.clientWidth; setAt([Math.max(2, Math.min(wide - 66, b.offsetLeft + b.offsetWidth / 2 - 31)), b.offsetTop > 70 ? b.offsetTop - 66 : b.offsetTop + 30]); setOn(n); }} onDoubleClick={() => add(String.fromCodePoint(n))} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(String.fromCodePoint(n)); } }}>{String.fromCodePoint(n)}</button>)}{on && <output style={{ left: at[0], top: at[1] }}>{String.fromCodePoint(on)}</output>}</div>
      <div className="row" style={{ gap: 7 }}><label className="row grow" style={{ gap: 7 }}>Characters to copy:<input className="field grow" value={text} aria-label="Characters to copy" onChange={(e) => { setText(e.target.value); setDone(false); }} /></label><button type="button" className="btn" disabled={!on} onClick={() => add(String.fromCodePoint(on))}>Select</button><button type="button" className="btn" disabled={!text} onClick={copy}>{done ? 'Copied' : 'Copy'}</button></div>
      <div className="statusbar"><span>{on ? `U+${on.toString(16).toUpperCase().padStart(4, '0')}` : 'Double-click a character to add it'}</span></div>
    </div>
  );
};

/* ---------- Change Appearance ---------- */
export const Appearance = ({ windowData }) => {
  const { deck, felt, set } = useConfigStore();
  const [was] = useState({ deck, felt });
  const row = (name, all, now) => <fieldset className="look"><legend>{name === 'deck' ? 'Select a deck' : 'Select a background'}</legend>{Object.entries(all).map(([id, label]) => <button key={id} type="button" aria-pressed={now === id} data-deck={name === 'deck' ? id : undefined} data-felt={name === 'felt' ? id : undefined} onClick={() => set({ [name]: id })}>{name === 'deck' ? <span className="card back" /> : <span className="felt" />}{label}</button>)}</fieldset>;
  return (
    <div className="saver-set">
      {row('deck', DECKS, deck)}{row('felt', FELTS, felt)}
      <div className="row" style={{ justifyContent: 'flex-end', gap: 7 }}><button type="button" className="btn default" onClick={() => close(windowData)}>OK</button><button type="button" className="btn" onClick={() => { set(was); close(windowData); }}>Cancel</button></div>
    </div>
  );
};

/* ---------- Internet Backgammon, Checkers and Spades ---------- */
const SITE = 'https://zone.msn.com';
export const Zone = ({ windowData }) => {
  const { title, icon } = APPS[windowData.app];
  const [on, setOn] = useState(false);
  const [ended, setEnded] = useState(false);
  useEffect(() => { if (!on || ended) return undefined; const t = setTimeout(() => { setEnded(true); play('error'); }, 3600); return () => clearTimeout(t); }, [on, ended]);
  return (
    <div className="zone">
      <header><img src={icon} alt="" width="48" height="48" /><h1>{title}</h1></header>
      <div className="grow">
        {!on && <><h2>Welcome</h2><p>This game pairs you with players from around the world. An Internet connection is needed.</p><p>Your computer will tell the game server your skill level and language, and nothing else.</p></>}
        {on && !ended && <><h2>Looking for other players...</h2><p>Waiting for the game server.</p><div className="progress marquee"><i /></div></>}
        {ended && <><h2>Nobody is there any more</h2><p>Microsoft switched the servers of its Internet games off on January 22, 2020. This one was only ever playable online, so nothing is left to play it against.</p><p>Microsoft still has games for the browser on its own site.</p></>}
      </div>
      <footer>{ended ? <button type="button" className="btn" onClick={() => window.open(SITE, '_blank', 'noopener,noreferrer')}>Microsoft's game site</button> : <button type="button" className="btn default" disabled={on} onClick={() => setOn(true)}>Play</button>}<button type="button" className="btn" onClick={() => close(windowData)}>{ended ? 'Close' : 'Quit'}</button></footer>
    </div>
  );
};

/* ---------- Game Statistics ---------- */
const clock = (n) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
const money = (n) => n.toLocaleString('en-US');
const BOARD = [
  ['solitaire'], ['freecell'], ['spider'], ['hearts'], ['chess'], ['mahjong', () => best('mahjong') && `Fastest: ${clock(best('mahjong'))}`],
  ['minesweeper', () => ['Beginner', 'Intermediate', 'Advanced'].filter((l) => best(`mines-${l}`)).map((l) => `${l}: ${best(`mines-${l}`)} s`).join(', ')],
  ['purble', () => [...['Beginner', 'Intermediate', 'Advanced'].filter((l) => best(`pairs-${l}`)).map((l) => `Pairs, ${l}: ${best(`pairs-${l}`)} tries`), ...['Beginner', 'Intermediate', 'Advanced'].filter((l) => best(`shop-${l}`)).map((l) => `Shop, ${l}: ${best(`shop-${l}`)} guesses`), best('cakes') && `Best day in the kitchen: $${money(best('cakes'))}`].filter(Boolean).join(', ')],
  ['pinball', () => best('pinball') && `Best: ${money(best('pinball'))}`], ['bricks', () => best('bricks') && `Best: ${money(best('bricks'))}`], ['ski', () => best('ski') && `Farthest: ${money(best('ski'))} m`], ['palm', () => best('drive') && `Most money: $${money(best('drive'))}`],
  ['flappy', () => best('flappy') && `Best: ${best('flappy')} pipes`], ['cube', () => best('cube') && `Fastest: ${clock(best('cube') / 1000)}`],
];
export const Scores = () => {
  const [, again] = useState(0);
  const all = tally();
  return (
    <div className="col" style={{ height: '100%' }}>
      <div className="grow" style={{ overflow: 'auto', padding: 10 }}>
        {BOARD.map(([id, more]) => { const [w, n] = all[id] || [0, 0]; const extra = more?.() || ''; return (
          <button key={id} type="button" className="p-row" style={{ alignItems: 'center', padding: '5px 8px' }} onDoubleClick={() => launch(id)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); launch(id); } }}>
            <img src={APPS[id].icon} alt="" width="28" height="28" /><span className="grow"><b style={{ fontWeight: 600 }}>{APPS[id].title}</b><br /><small>{extra || (n ? '' : 'Not finished yet')}</small></span>{n > 0 && <small>{id === 'solitaire' || id === 'freecell' || id === 'spider' ? `Won ${w}` : `Won ${w} of ${n}`}</small>}
          </button>); })}
      </div>
      <div className="row" style={{ justifyContent: 'space-between', padding: 9, background: '#f0f0f0', borderTop: '1px solid #dfdfdf' }}><small>Kept in this browser only. Double-click a game to play it.</small><button type="button" className="btn" onClick={async () => { if (await message({ title: 'Game Statistics', icon: 'question', text: 'Forget every score and every win?', buttons: ['Yes', 'No'] }) === 'Yes') { forgetScores(); again((x) => x + 1); } }}>Reset</button></div>
    </div>
  );
};
