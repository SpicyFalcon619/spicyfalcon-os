import { EGGS } from '../../data/eggs';
import { useEffect, useState } from 'react';
import { portfolioData } from '../../data/portfolioData';
import { find } from '../../store/useEggStore';
import { launch, message, openItem, openWeb, writeMail } from '../../lib/launch';
import { play } from '../../lib/sounds';
import useFx from '../../store/useFx';
import { WALLPAPERS } from '../../data/files';

const { personal, projects } = portfolioData;
const visits = () => { const n = Number(localStorage.getItem('sf-visits') || 0) + 1; localStorage.setItem('sf-visits', n); return n; };
let count = null;

const NEWS = [
  ['2009', 'Windows 7 is out', 'People who skipped Vista feel very clever today.'],
  ['2010', 'Half your friends list now owns a virtual farm', 'The other half is asking them to stop sending requests.'],
  ['2011', 'A rainbow cat has been flying for ten hours', 'Nobody in the lab has closed the tab.'],
  ['2012', 'World to end on 21 December', 'Assignment deadlines are not affected.'],
  ['2013', 'GTA V earns a billion dollars in three days', 'A sequel is surely just around the corner.'],
  ['2014', 'The most annoying bird in the world is taken down by its own maker', 'Phones with the game still installed are listed for silly prices.'],
];
const Home = ({ go, bar }) => {
  const [n] = useState(() => { if (count === null) count = visits(); return 999999 + count; });
  const [ad, setAd] = useState(true);
  const [vote, setVote] = useState(null);
  const claim = async () => {
    find('visitor');
    if (await message({ title: 'Message from webpage', icon: 'question', main: 'CONGRATULATIONS!!!', text: `You are visitor number ${n.toLocaleString('en-US')}.\n\nTo receive your prize we only need to install one small toolbar.`, buttons: ['Install', 'Also install'] })) {
      bar(); find('toolbars'); setAd(false);
      message({ title: 'Your prize', text: 'The prize is the toolbar.' });
    }
  };
  return (
    <div className="portal">
      <header><h1>Spicy<i>Net</i></h1><span>Today is {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}. It feels like 2010.</span></header>
      <nav>{[['Home', 'home'], ['Video', 'tube'], ['Friends', 'book'], ['Help', 'help']].map(([l, p]) => <button key={p} type="button" onClick={() => go(`spicy://${p}`)}>{l}</button>)}<button type="button" onClick={() => launch('messenger')}>Messenger</button><button type="button" onClick={() => { play('dialup'); message({ title: 'Connecting...', text: 'Dialing 0-619-2009...\nPlease tell everyone at home not to pick up the phone.', sound: 'none' }); }}>Dial-up</button></nav>
      <div className="p-cols">
        <main>
          <h2>Headlines, then</h2>
          {NEWS.map(([y, h, t]) => <article key={y}><b>{y}</b><div><h3><button type="button" className="linky" onClick={() => go(`spicy://news/${y}`)}>{h}</button></h3><p>{t}</p></div></article>)}
          <h2>Built by the owner of this PC</h2>
          <div className="p-grid">{projects.slice(0, 6).map((p) => <button key={p.id} type="button" onClick={() => openItem({ name: p.name, icon: p.icon, project: p.id })}><img src={p.icon} alt="" width="32" height="32" /><span><b>{p.name}</b>{p.type}</span></button>)}</div>
        </main>
        <aside>
          {ad && <div className="p-ad"><button type="button" className="x" aria-label="Close ad" onClick={() => { setAd(false); setTimeout(() => setAd(true), 2500); }}>x</button><strong>YOU ARE THE<br />{n.toLocaleString('en-US')}{['th', 'st', 'nd', 'rd'][n % 10 < 4 && Math.floor((n % 100) / 10) !== 1 ? n % 10 : 0]} VISITOR!</strong><button type="button" className="p-claim" onClick={claim}>CLICK HERE TO CLAIM</button><small>This is not a joke. (It is.)</small></div>}
          <section><h2>Poll</h2><p>How do you feel about Vista?</p>
            {[['Never met it', 38], ['It asked me if I am sure', 41], ['Are you sure you want to vote?', 21]].map(([l, v], i) => vote === null ? <button key={l} type="button" className="linky" onClick={() => setVote(i)}>{l}</button> : <div key={l}>{l}{vote === i ? ' (you)' : ''}<div className="progress" style={{ height: 11, margin: '2px 0 6px' }}><i style={{ width: `${v}%` }} /></div></div>)}</section>
          <section><h2>Owner</h2><p><b>{personal.name}</b><br />{personal.tagline}</p><button type="button" className="linky" onClick={() => launch('portfolio')}>Read more about him</button></section>
          <section style={{ textAlign: 'center' }}><div className="counter">{String(n).padStart(8, '0').split('').map((d, i) => <i key={i}>{d}</i>)}</div><br /><small>Best viewed in 1024 x 768</small></section>
        </aside>
      </div>
      <footer><button type="button" className="linky" onClick={() => go('spicy://guestbook')}>Sign my guestbook</button> | <button type="button" className="linky" onClick={() => go('spicy://webring')}>Webring</button> | This site has no cookies because we ate them</footer>
    </div>
  );
};

/* ---------- One headline, opened ---------- */
const STORIES = {
  2009: ['22 October 2009', 'https://en.wikipedia.org/wiki/Windows_7', ['The new Windows arrives in shops, less than three years after Vista. The taskbar has big icons now, windows snap to the sides of the screen, and shaking one hides all the others.', 'The forum threads titled "should I upgrade" are answered with "yes", which has never happened before.']],
  2010: ['March 2010', 'https://en.wikipedia.org/wiki/FarmVille', ['More than eighty million people a month are planting strawberries on Facebook. Some set an alarm for the harvest.', 'The farm stayed open until the last day of 2020, and closed together with Flash, which it needed to run.']],
  2011: ['April 2011', 'https://en.wikipedia.org/wiki/Nyan_Cat', ['A cat with the body of a toaster pastry flies through space and leaves a rainbow behind. It began as an animated picture by Chris Torres. Somebody added a song that does not stop, and that was that.', 'The song is three and a half minutes long. Nobody has ever heard only three and a half minutes of it.']],
  2012: ['21 December 2012', 'https://en.wikipedia.org/wiki/2012_phenomenon', ['A cycle of more than five thousand years ends in an old Maya calendar, and a new one begins. Films, books and one uncle explain that this means the end.', 'The morning of the 22nd was cloudy in places. Open the calendar beside the clock if you want to see how close it was.']],
  2013: ['17 September 2013', 'https://en.wikipedia.org/wiki/Grand_Theft_Auto_V', ['Grand Theft Auto V comes out and takes three days to earn a billion dollars. No film, song or game had ever done that so quickly.', 'Homework handed in that week was noticeably shorter.']],
  2014: ['10 February 2014', 'https://en.wikipedia.org/wiki/Flappy_Bird', ['Dong Nguyen removes Flappy Bird from the shops at the top of the charts, because people cannot put it down.', 'This PC has its own bird, for safety. It is in the Start menu, under SpicyFalcon Games.']],
};
const story = (year) => function Story({ go }) {
  const [, title, lead] = NEWS.find(([y]) => y === year);
  const [date, more, text] = STORIES[year];
  const at = NEWS.findIndex(([y]) => y === year);
  return (
    <div className="portal story">
      <header><h1>Spicy<i>Net</i></h1><span>News from then</span></header>
      <h2>{title}</h2><p><small>{date}</small></p><p><b>{lead}</b></p>{text.map((p) => <p key={p}>{p}</p>)}
      <p><button type="button" className="btn default" onClick={() => openWeb(more)}>What really happened, on Wikipedia</button></p>
      <footer>{at > 0 && <button type="button" className="linky" onClick={() => go(`spicy://news/${NEWS[at - 1][0]}`)}>&laquo; {NEWS[at - 1][0]}</button>}{at > 0 && ' | '}<button type="button" className="linky" onClick={() => go('spicy://home')}>All headlines</button>{at < NEWS.length - 1 && ' | '}{at < NEWS.length - 1 && <button type="button" className="linky" onClick={() => go(`spicy://news/${NEWS[at + 1][0]}`)}>{NEWS[at + 1][0]} &raquo;</button>}</footer>
    </div>
  );
};

/* ---------- Guestbook: what a visitor writes stays in their own browser ---------- */
const readBook = () => { try { return JSON.parse(localStorage.getItem('sf-guestbook')) || []; } catch { return []; } };
const SIGNED = [['Minesweeper', 'nice site!! do not click anything', '3/14/2010'], ['Clippy', 'It looks like you are writing in a guestbook. Would you like help?', '7/2/2010'], ['Windows Vista', 'Are you sure you want to read this?', '10/22/2009']];
const Guestbook = ({ go }) => {
  const [list, setList] = useState(readBook);
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const keep = (next) => { setList(next); try { localStorage.setItem('sf-guestbook', JSON.stringify(next)); } catch { /* private mode */ } };
  const sign = (e) => { e.preventDefault(); if (!text.trim()) return; keep([[name.trim() || 'Anonymous', text.trim(), new Date().toLocaleDateString('en-US')], ...list].slice(0, 40)); setText(''); play('message'); };
  return (
    <div className="portal story">
      <header><h1>Guest<i>book</i></h1><span>Thank you for stopping by</span></header>
      <form className="g-form" onSubmit={sign}>
        <label>Name<input className="field" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /></label>
        <label>Message<textarea className="field" rows="3" value={text} maxLength={280} onChange={(e) => setText(e.target.value)} /></label>
        <div className="row" style={{ gap: 10 }}><button type="submit" className="btn default" disabled={!text.trim()}>Sign it</button><small>Kept in your browser only. To reach the owner, <button type="button" className="linky" onClick={writeMail}>write an e-mail</button>.</small></div>
      </form>
      {[...list, ...SIGNED].map(([who, what, when], i) => <article key={`${when}${what}${i}`}><div><h3>{who}</h3><p>{what}</p><small>{when}</small></div></article>)}
      {list.length > 0 && <p><button type="button" className="linky" onClick={() => keep([])}>Remove what I wrote</button></p>}
      <footer><button type="button" className="linky" onClick={() => go('spicy://home')}>Back to SpicyNet</button></footer>
    </div>
  );
};

/* ---------- Webring: the real sites the owner of this PC worked on ---------- */
const Webring = ({ go }) => {
  const ring = [{ name: 'Portfolio', type: 'The serious one', link: 'https://spicyfalcon619.github.io', icon: '/assets/my-logo.png' }, ...projects.filter((p) => !/github\.com|spicyfalcon-os/.test(p.link))];
  const [at, setAt] = useState(0);
  const step = (d) => setAt((at + d + ring.length) % ring.length);
  const on = ring[at];
  return (
    <div className="portal story">
      <header><h1>Web<i>ring</i></h1><span>{ring.length} sites, made alone or with a team</span></header>
      <div className="g-ring"><img src={on.icon} alt="" width="56" height="56" /><b>{on.name}</b><small>{on.type}</small><button type="button" className="linky" onClick={() => openWeb(on.link)}>{on.link.replace('https://', '')}</button>
        <div className="row" style={{ gap: 7, marginTop: 8 }}><button type="button" className="btn" onClick={() => step(-1)}>&laquo; Previous</button><button type="button" className="btn default" onClick={() => openWeb(on.link)}>Visit</button><button type="button" className="btn" onClick={() => step(1 + Math.floor(Math.random() * (ring.length - 1)))}>Random</button><button type="button" className="btn" onClick={() => step(1)}>Next &raquo;</button></div></div>
      <footer><button type="button" className="linky" onClick={() => go('spicy://home')}>Back to SpicyNet</button></footer>
    </div>
  );
};

const Tube = () => {
  const [on, setOn] = useState(projects[1]);
  const [pct, setPct] = useState(0);
  useEffect(() => { setPct(0); const t = setInterval(() => setPct((p) => (p < 34 ? p + 1 : p)), 130); return () => clearInterval(t); }, [on]);
  return (
    <div className="tube">
      <header><h1>Spicy<i>Tube</i></h1><span>Buffer Yourself</span></header>
      <div className="p-cols"><main>
        <h2>{on.name} (full demo) (HQ) (no virus) (part 1/9)</h2>
        <div className="t-screen"><span className="ring" /><p>{pct < 34 ? 'Buffering...' : 'Pause it, go and drink some water, come back.'}</p>
          <div className="t-bar"><i style={{ width: `${pct}%` }} /><b /></div><div className="t-keys"><span>0:00 / 4:20</span><span>240p</span></div></div>
        <div className="row" style={{ justifyContent: 'space-between', margin: '8px 0' }}><Stars /><b>301+ views (the counter is stuck)</b></div>
        <p>{on.description}</p>
        <p><button type="button" className="btn default" onClick={() => openWeb(on.link)}>Skip the buffering, open the real thing</button></p>
        <h2>Comments (3)</h2>
        <p><b>FirstCommenter2009</b> first</p><p><b>SecondCommenter</b> first</p><p><b>xX_Falcon_Xx</b> who is watching this in 2026</p>
      </main><aside><h2>Related videos</h2>{projects.filter((p) => p !== on).slice(0, 7).map((p) => <button key={p.id} type="button" className="t-rel" onClick={() => setOn(p)}><span><img src={p.icon} alt="" /></span><div><b>{p.name}</b><small>{p.type}</small></div></button>)}</aside></div>
    </div>
  );
};
const Stars = () => { const [n, set] = useState(4); return <div className="row" aria-label="Rating">{[1, 2, 3, 4, 5].map((i) => <button key={i} type="button" aria-label={`${i} stars`} onClick={() => set(i)} style={{ border: 0, background: 'none', padding: 1 }}><svg width="18" height="18" viewBox="0 0 24 24"><path d="M12 1.500l3.200 7 7.600.8-5.700 5.100 1.600 7.500-6.700-3.900-6.700 3.900 1.600-7.500L1.200 9.300l7.600-.8z" fill={i <= n ? '#e2231a' : '#ddd'} /></svg></button>)}</div>; };

const Book = () => {
  const [pokes, setPokes] = useState(0);
  const [wall, setWall] = useState([]);
  const [text, setText] = useState('');
  const [tab, setTab] = useState('Wall');
  const POSTS = [
    ['Internet Explorer', 'ie.png', 'FIRST!!!', '3 years ago, just arrived'], ['Recycle Bin', 'recycle-bin.png', 'is feeling empty today', '22 minutes ago via Mobile Web'],
    ['Windows Vista', 'winver.png', 'is asking if you are sure you want to read this status', '1 hour ago'], ['Minesweeper', 'minesweeper.png', 'needs you to click something. Anything. Not that.', '2 hours ago'], ['Paint', 'paint.png', 'has added 1 new photo to the album "horse, drawn with a mouse"', 'Yesterday at 23:58'],
  ];
  return (
    <div className="book">
      <header><h1>spicybook</h1></header>
      <div className="p-cols" style={{ gridTemplateColumns: '170px 1fr' }}><aside><img src="/assets/my-logo.png" alt="" width="160" height="160" style={{ border: '1px solid #ccc', objectFit: 'cover' }} />
        <button type="button" className="linky" onClick={() => { setPokes((n) => n + 1); play('message'); }}>Poke this computer{pokes ? ` (${pokes})` : ''}</button>{pokes > 4 && <p>It has poked you back. This is how wars started.</p>}
        <button type="button" className="linky" onClick={() => launch('portfolio')}>View the real profile</button><h2>Information</h2><p><b>Relationship status:</b><br />It is complicated, with CSS</p><p><b>Groups:</b><br />I flip my pillow to the cold side<br />I press Refresh for no reason<br />We used to queue for the computer</p></aside>
        <main><h2>SPICYFALCON-PC <small>is online, somehow</small></h2><div className="b-tabs" role="tablist">{['Wall', 'Info', 'Photos', 'Boxes'].map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t}</button>)}</div>
          {tab === 'Info' && <BookInfo />}{tab === 'Photos' && <BookPhotos />}{tab === 'Boxes' && <BookBoxes />}
          {tab === 'Wall' && <><form className="row" style={{ gap: 6, margin: '10px 0' }} onSubmit={(e) => { e.preventDefault(); if (text.trim()) setWall([text.trim(), ...wall]); setText(''); }}><input className="field grow" value={text} maxLength={140} onChange={(e) => setText(e.target.value)} placeholder="Write something..." aria-label="Write something" /><button type="submit" className="btn">Share</button></form>
          {wall.map((t, i) => <Post key={`${t}${i}`} name="You" icon="w7/person.png" text={t} when="a moment ago, only on this screen" />)}
          {POSTS.map(([name, icon, t, when]) => <Post key={name} name={name} icon={icon} text={t} when={when} />)}</>}
        </main></div>
    </div>
  );
};
const BookInfo = () => (
  <div className="b-page"><h3>Basic information</h3>
    <dl><dt>Owner</dt><dd>{personal.name}</dd><dt>Networks</dt><dd>United International University</dd><dt>Studies</dt><dd>{personal.tagline}</dd><dt>This PC since</dt><dd>22 October 2009, like all good computers</dd><dt>Interests</dt><dd>Being left on overnight for a download</dd></dl>
    <h3>Contact</h3><p><button type="button" className="linky" onClick={() => openWeb(personal.github)}>GitHub</button> · <button type="button" className="linky" onClick={() => openWeb(personal.linkedin)}>LinkedIn</button> · <button type="button" className="linky" onClick={writeMail}>E-mail</button></p></div>
);
const BookPhotos = () => (
  <div className="b-page"><h3>Wallpapers <small>{WALLPAPERS.length} photos</small></h3>
    <div className="b-photos">{WALLPAPERS.map(([name, f], i) => <button key={f} type="button" onClick={() => launch('photo-viewer', { index: i })}><img src={`/assets/wallpapers/thumbs/${f}.jpg`} alt="" /><small>{name}</small></button>)}</div></div>
);
const BookBoxes = () => (
  <div className="b-page"><h3>Things made on this PC</h3>
    <div className="p-grid">{projects.map((p) => <button key={p.id} type="button" onClick={() => openItem({ name: p.name, icon: p.icon, project: p.id })}><img src={p.icon} alt="" width="32" height="32" /><span><b>{p.name}</b>{p.type}</span></button>)}</div></div>
);
const Post = ({ name, icon, text, when }) => { const [like, setLike] = useState(false); return <article className="b-post"><img src={`/assets/icons/${icon}`} alt="" width="40" height="40" /><div><b>{name}</b> {text}<small>{when} · <button type="button" className="linky" onClick={() => setLike(!like)}>{like ? 'Unlike' : 'Like'}</button>{like && ' · You like this'}</small></div></article>; };

const Help = ({ go }) => (
  <div className="help"><header><img src="/assets/icons/w7/help.png" alt="" width="42" height="42" /><h1>Help and Support</h1></header>
    <h2>Find what you came for</h2>
    <p><button type="button" className="linky" onClick={() => launch('portfolio')}>Who is this?</button><button type="button" className="linky" onClick={() => launch('explorer', { path: 'projects' })}>What has he built?</button><button type="button" className="linky" onClick={() => launch('pdf')}>Read the resume</button><button type="button" className="linky" onClick={writeMail}>Write an e-mail</button></p>
    <h2>Use the desktop</h2>
    <ul>
      <li><b>Snap.</b> Drag a window to the left or right edge for half the screen, to the top to fill it.</li><li><b>Shake.</b> Grab a title bar and shake it to hide all the others.</li>
      <li><b>Peek.</b> Rest the mouse on the strip at the right end of the taskbar.</li><li><b>Flip 3D.</b> Ctrl + the key left of 1. Arrow keys to flip, Enter to choose.</li>
      <li><b>Personalize.</b> Right-click the desktop for wallpapers, glass colours and gadgets.</li><li><b>Sound.</b> The speaker is in the corner, next to the clock. The green bar is what you hear.</li>
      <li><b>Keyboard.</b> Windows, menus and folders work without the mouse. <button type="button" className="linky" onClick={() => launch('keys')}>See the shortcuts</button></li><li><b>Copy.</b> Ctrl + C on a file, Ctrl + V on the desktop.</li>
    </ul>
    <h2>Hidden things</h2><p>There are {EGGS.length}. <button type="button" className="linky" onClick={() => launch('achievements')}>See your list</button> The hints are honest.</p>
    <p>Still stuck? <button type="button" className="linky" onClick={() => go('spicy://search?have you tried turning it off and on again')}>Ask the web</button></p></div>
);
const Search = ({ query, go }) => {
  const words = query.toLowerCase().split(/\W+/).filter((w) => w.length > 2);
  const hits = projects.filter((p) => words.some((w) => `${p.name} ${p.type} ${p.tags.join(' ')} ${p.description}`.toLowerCase().includes(w))).slice(0, 5);
  const [text, setText] = useState(query);
  useEffect(() => { if (/harlem|shake/.test(query)) useFx.getState().show('shake'); }, [query]);
  return (
    <div className="help"><header><h1 style={{ fontSize: 30 }}>Spicy<span style={{ color: '#e07b1f' }}>Search</span></h1></header>
      <form className="row" style={{ gap: 7, marginBottom: 14 }} onSubmit={(e) => { e.preventDefault(); go(`spicy://search?${text}`); }}><input className="field" style={{ width: 340 }} value={text} aria-label="Search" onChange={(e) => setText(e.target.value)} /><button type="submit" className="btn">Search</button></form>
      <p style={{ color: '#666' }}>About {hits.length + 2} results, all of them from this PC</p>
      {hits.map((p) => <article key={p.id} className="hit"><button type="button" className="linky" onClick={() => openItem({ name: p.name, icon: p.icon, project: p.id })}>{p.name} - {p.type}</button><p>{p.description.slice(0, 170)}...</p><small>{host(p.link)}</small></article>)}
      <article className="hit"><button type="button" className="linky" onClick={() => message({ title: 'forum post, 2011', main: '[SOLVED]', text: '"never mind, fixed it"\n\nThread closed. The author was last seen in 2011.' })}>[SOLVED] {query}</button><p>Hi all, I have exactly the same problem as you, word for word. Please help, it is urgent...</p><small>oldforum.example</small></article>
      <article className="hit"><a href={`https://duckduckgo.com/?q=${encodeURIComponent(query)}`} target="_blank" rel="noopener noreferrer">Search the real internet for &quot;{query}&quot;</a><p>Opens in a new tab. It is 2026 out there, be careful.</p></article></div>
  );
};
const host = (u) => { try { return new URL(u).hostname; } catch { return ''; } };
const Missing = ({ go }) => <div className="help"><header><h1>The page cannot be found</h1></header><p>It was here in 2010. Many good things were.</p><button type="button" className="linky" onClick={() => go('spicy://home')}>Go home</button></div>;

export const PAGES = {
  'spicy://home': [Home, 'SpicyNet'], 'spicy://tube': [Tube, 'SpicyTube - Buffer Yourself'], 'spicy://book': [Book, 'SpicyBook | SPICYFALCON-PC'],
  ...Object.fromEntries(NEWS.map(([y, h]) => [`spicy://news/${y}`, [story(y), `${h} - SpicyNet`]])), 'spicy://guestbook': [Guestbook, 'Sign my guestbook'], 'spicy://webring': [Webring, 'The webring'],
  'spicy://help': [Help, 'Help and Support'], 'spicy://missing': [Missing, 'HTTP 404 Not Found'], search: [Search, 'SpicySearch'],
};
