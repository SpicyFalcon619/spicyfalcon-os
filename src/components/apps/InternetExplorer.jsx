import { useEffect, useRef, useState } from 'react';
import useWindowStore from '../../store/useWindowStore';
import { Magnifier } from '../desktop/StartMenu';
import { launch, message, openWeb } from '../../lib/launch';
import { portfolioData } from '../../data/portfolioData';
import { PAGES } from './RetroWeb';

const HOME = 'spicy://home';
// These sites refuse to be shown inside another page
const BLOCKED = ['github.com', 'linkedin.com', 'spotify.com', 'instagram.com', 'twitter.com', 'x.com', 'facebook.com', 'google.com', 'youtube.com', 'notion.so', 'notion.site', 'figma.com', 'canva.com', 'bing.com', 'orcid.org', 'wikipedia.org', 'microsoft.com', 'msn.com', 'reddit.com', 'otium-library.vercel.app'];
const host = (url) => { try { return new URL(url).hostname; } catch { return url; } };
const blocked = (url) => BLOCKED.some((b) => host(url) === b || host(url).endsWith(`.${b}`));
// Known to work in here; any other address may turn out to be an empty page
const OPEN = ['spicyfalcon619.github.io', 'nestly-core.vercel.app', 'shetu-congress.vercel.app', 'mandela-catalogue.vercel.app', 'project-wastopia.vercel.app'];
const FAVES = [['SpicyNet', HOME], ['SpicyTube', 'spicy://tube'], ['SpicyBook', 'spicy://book'], ['My portfolio', 'https://spicyfalcon619.github.io'], ['Nestly', 'https://nestly-core.vercel.app'], ['Drawer 378', 'https://spicyfalcon619.github.io/University/'], ['GitHub', portfolioData.personal.github]];
const BARS = ['SpicySearch', 'Free Smileys 4 U', 'WeatherBuddy', 'Coupon Wizard', 'Ringtone Central', 'My Horoscope Bar', 'PC Speed Doctor', 'Cursor Mania'];
const tidy = (text) => {
  const t = text.trim();
  if (/^spicy:\/\/search\?/i.test(t)) return t;
  if (/^spicy:/i.test(t)) return PAGES[t.toLowerCase().replace(/\/$/, '')] ? t.toLowerCase().replace(/\/$/, '') : 'spicy://missing';
  if (/^https?:\/\//i.test(t)) return t;
  if (/^[^\s]+\.[a-z]{2,}(\/|$|\?)/i.test(t)) return `https://${t}`;
  return `spicy://search?${t}`;
};
const Arrow = ({ flip }) => <svg width="13" height="12" viewBox="0 0 13 12" style={flip ? { transform: 'scaleX(-1)' } : undefined}><path d="M6 .8L.8 6 6 11.200V8h6.400V4H6z" fill="#fff" stroke="#1c3f6e" strokeWidth=".7" /></svg>;

const InternetExplorer = ({ windowData }) => {
  const { id, appData } = windowData;
  const first = tidy(appData?.url || HOME);
  const [hist, setHist] = useState([first]);
  const [at, setAt] = useState(0);
  const [text, setText] = useState(first);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(!first.startsWith('spicy:'));
  const [bars, setBars] = useState(appData?.toolbars || 0);
  const [turn, setTurn] = useState(0);
  const [hint, setHint] = useState(true);
  const frame = useRef(null);
  const url = hist[at];
  const local = url.startsWith('spicy:');
  const [Page, title] = local ? (url.startsWith('spicy://search?') ? PAGES.search : PAGES[url]) : [];
  const name = title || (local ? url : host(url));

  useEffect(() => { useWindowStore.getState().updateWindowTitle(id, `${name} - Windows Internet Explorer`); }, [id, name]);
  useEffect(() => { setText(url); setBusy(!url.startsWith('spicy:') && !blocked(url)); }, [url, turn]);
  useEffect(() => { if (!busy) return undefined; const t = setTimeout(() => setBusy(false), 12000); return () => clearTimeout(t); }, [busy, url]);

  const go = (to) => { const next = tidy(to); if (next === url) { setTurn((n) => n + 1); return; } setHist((h) => [...h.slice(0, at + 1), next]); setAt(at + 1); };
  const menu = (label) => message({ title: 'Internet Explorer', text: { Page: 'Zoom, Style, Compatibility View. You never clicked any of them.', Safety: 'This browser is safe. It only knows about nine sites.', Tools: 'Internet Options. The place where a cousin once "deleted the internet".' }[label] });

  return (
    <>
      <div className="nav">
        <button type="button" className="nav-round" aria-label="Back" disabled={!at} onClick={() => setAt(at - 1)}><Arrow /></button>
        <button type="button" className="nav-round fwd" aria-label="Forward" disabled={at >= hist.length - 1} onClick={() => setAt(at + 1)}><Arrow flip /></button>
        <form className="address" onSubmit={(e) => { e.preventDefault(); go(text); }}>
          <img src="/assets/icons/ie.png" alt="" />
          <input value={text} aria-label="Address" spellCheck="false" onChange={(e) => setText(e.target.value)} onFocus={(e) => e.target.select()} />
          <button type="button" className="addr-btn" aria-label="Refresh" title="Refresh (F5)" onClick={() => { setTurn((n) => n + 1); if (!local) setBusy(true); }}><svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="#2f8a2f" strokeWidth="1.800"><path d="M11 6.500a4.500 4.500 0 1 1-1.400-3.200M11.500 1v3.200H8.300" /></svg></button>
          <button type="button" className="addr-btn" aria-label="Stop" title="Stop (Esc)" onClick={() => setBusy(false)}><svg width="11" height="11"><path d="M1.500 1.500l8 8M9.500 1.500l-8 8" stroke="#b33" strokeWidth="2" /></svg></button>
        </form>
        <form className="search" onSubmit={(e) => { e.preventDefault(); if (query.trim()) go(`spicy://search?${query}`); }}><input value={query} placeholder="Search" aria-label="Search the web" onChange={(e) => setQuery(e.target.value)} /><Magnifier /></form>
      </div>
      <div className="pane">
        <div className="ie-faves"><button type="button" className="star" onClick={() => message({ title: 'Favorites', text: 'Added to Favorites, next to 214 other pages you will never open again.' })}><img src="/assets/icons/w7/trophy.png" alt="" width="16" height="16" />Favorites</button>
          {FAVES.map(([label, to]) => <button key={label} type="button" onClick={() => go(to)}><img src="/assets/icons/ie.png" alt="" width="14" height="14" />{label}</button>)}
        </div>
        {Array.from({ length: Math.min(bars, 17) }, (_, i) => (
          <div key={i} className="ie-bar" style={{ '--c': `${(i * 67) % 360}` }}><b>{BARS[i % BARS.length]}</b><input className="field" aria-label="Toolbar search" placeholder="Search here instead!!" /><button type="button" className="btn" onClick={() => setBars((n) => n + 1)}>GO</button>
            <span className="clip grow">{['Your PC may be slow. Click to make it slower.', 'You have (3) new smileys', 'It is 34 degrees somewhere', 'HOT: 10% off things you do not need'][i % 4]}</span>
            <button type="button" className="linky" onClick={() => setBars((n) => n + 1)}>Uninstall</button></div>
        ))}
        <div className="ie-tabs">
          <div className="ie-tab"><img src="/assets/icons/ie.png" alt="" width="16" height="16" /><span className="clip">{name}</span></div><button type="button" className="ie-new" aria-label="New tab" title="New Tab (Ctrl+T)" onClick={() => launch('ie')} />
          <div className="end"><button type="button" onClick={() => go(HOME)} title="Home" aria-label="Home"><svg width="16" height="15" viewBox="0 0 16 15"><path d="M8 1L1 7.500h2V14h4v-4h2v4h4V7.500h2z" fill="#f4b63f" stroke="#7a5514" /></svg></button>
            {['Page', 'Safety', 'Tools'].map((l) => <button key={l} type="button" onClick={() => menu(l)}>{l}<span className="drop">▼</span></button>)}
            <button type="button" aria-label="Help" onClick={() => go('spicy://help')}><img src="/assets/icons/w7/help.png" alt="" width="16" height="16" /></button></div>
        </div>
        <div className="grow" style={{ position: 'relative', overflow: 'hidden' }}>
          {local ? <div className="web text" key={`${url}${turn}`}><Page go={go} bar={() => setBars((n) => n + 1)} query={decodeURIComponent(url.split('?')[1] || '')} /></div>
            : blocked(url) ? (
              <div className="ie-error"><img src="/assets/icons/w7/info.png" alt="" width="40" height="40" /><div><h1>Internet Explorer cannot display the webpage</h1>
                <p><b>{host(url)}</b> does not allow itself to be shown inside another website. That is its own security rule, not a fault here.</p>
                <p>What you can try:</p><p><button type="button" className="btn default" onClick={() => openWeb(url)}>Open it in a new tab</button></p></div></div>
            ) : <>{hint && !OPEN.includes(host(url)) && <div className="ie-info"><img src="/assets/icons/w7/info.png" alt="" width="16" height="16" /><span className="grow">Some sites do not allow themselves to be shown here. If the page stays empty, <button type="button" className="linky" onClick={() => openWeb(url)}>open it in a new tab</button>.</span><button type="button" className="bx" aria-label="Close this message" onClick={() => setHint(false)}>x</button></div>}<iframe ref={frame} key={`${url}${turn}`} src={url} title={name} onLoad={() => setBusy(false)} sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads" /></>}
        </div>
        <div className="statusbar"><div className="grow clip">{busy ? `Waiting for ${host(url)}...` : 'Done'}</div>
          {busy && <div className="progress marquee" style={{ width: 90, height: 11, marginRight: 10 }}><i /></div>}
          <span>Internet | Protected Mode: On</span><span style={{ border: 0, boxShadow: 'none' }}>100%</span></div>
      </div>
    </>
  );
};
export default InternetExplorer;
