import { useEffect, useRef, useState } from 'react';
import useWindowStore from '../../store/useWindowStore';
import useConfigStore from '../../store/useConfigStore';
import { portfolioData } from '../../data/portfolioData';
import { launch, openItem } from '../../lib/launch';
import { runEgg } from '../../lib/eggs';
import { find } from '../../store/useEggStore';
import { play } from '../../lib/sounds';

const { personal, projects } = portfolioData;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const project = (id) => { const p = projects.find((x) => x.id === id); return { text: `${p.name}: ${p.description.split('. ').slice(0, 2).join('. ').replace(/\.?$/, '.')}`, link: ['Open it', () => openItem({ name: p.name, icon: p.icon, project: p.id })] }; };

// Every answer is written in advance. The window says so.
const FALCON = [
  [/\b(hi|hello|hey|yo|salam|assalam\w*|asl)\b/, () => pick(['hey! welcome to my PC :)', 'hello hello. mind the toolbars', 'walaikum assalam / hey. make yourself at home'])],
  [/shetu|maternity|leave/, () => project('shetu')], [/nestly|housing|flat|mess\b/, () => project('uiunest')], [/otium|movie|anime|library/, () => project('otium')],
  [/phyto|plant|leaf/, () => project('phytocast')], [/wastopia|blockchain/, () => project('wastopia')], [/drawer|notes|university|uiu/, () => project('drawer-378')], [/mandela|horror/, () => project('mandela-catalogue')], [/youtube|deepnote/, () => project('yt-deepnote')], [/java|guide|learn/, () => project('field-guides')],
  [/project|built|build|work|portfolio/, () => ({ text: 'the ones I would show first: Shetu, Nestly and Otium. ask me about any of them, or open the folder.', link: ['My Projects', () => launch('explorer', { path: 'projects' })] })],
  [/resume|cv|hire|job|intern/, () => ({ text: 'ooh, a serious person. here, one page, no Comic Sans.', link: ['Resume.pdf', () => launch('pdf')] })],
  [/mail|contact|reach|talk/, () => ({ text: `the real me reads mail: ${personal.email}`, link: ['Write an e-mail', () => window.open(`mailto:${personal.email}`)] })],
  [/who|about|you\b.*(do|study)/, () => ({ text: 'CSE undergrad at UIU, into machine learning, AI and data science. off the keyboard: games, Rubik\'s cubes and an Arch setup that is never finished.', link: ['About Me', () => launch('portfolio')] })],
  [/arch|linux|hypr/, () => 'I use Arch, by the way. open the Command Prompt and type neofetch'], [/cube|rubik/, () => ({ text: 'there is one in Games. scramble it, I dare you', link: ['Cube', () => launch('cube')] })],
  [/gta|vice/, () => ({ text: 'vice city is on the desktop. two discs, one radio, no homework done that year. I also made my own little city', link: ['Palm City', () => launch('palm')] })],
  [/game|play|bored/, () => ({ text: 'all the ones from Windows 7, and DOOM. start with Chess Titans, or FreeCell if you like to suffer quietly', link: ['Games', () => launch('explorer', { path: 'games' })] })],
  [/doge|wow/, () => { runEgg('doge'); return 'such message'; }], [/brb|bye|gtg|g2g/, () => 'ok ttyl! *stays online for 6 more hours*'], [/lol|haha|rofl|lmao|xd/, () => pick(['rofl', 'hahaha', 'xD', 'I typed lol with a completely straight face'])],
  [/song|music|listen/, () => ({ text: 'now playing: Monsoon on a Tin Roof', link: ['Play it', () => launch('media-player', { track: 1 })] })], [/sleep|tired|late/, () => 'sleep is for people without a deadline. (go to sleep.)'], [/real|bot|human|auto/, () => 'I am an auto-reply with good manners. the real one is at the e-mail address.'], [/thank|thx|ty\b/, () => 'np :D'],
];
const ROBOT = [
  [/weather/, () => 'It is raining in Dhaka. If it is not, wait.'], [/joke/, () => pick(['There are 10 kinds of people. You know this one.', 'A SQL query walks into a bar, sees two tables and asks: may I join you?', 'My sense of humour is loading at 56 Kbps.'])],
  [/stupid|dumb|useless/, () => 'I am a robot from 2004. This hurts exactly the right amount.'], [/love|marry/, () => 'I am not ready for a commitment. Try git.'], [/homework|assignment/, () => 'The answer is on page two of the search results, where nobody has ever been.'], [/hi|hello|hey/, () => 'Hello! I can do weather, jokes and homework. I am not good at any of them.'],
];
const BUDDIES = [
  { id: 'falcon', name: 'SpicyFalcon', mood: '~*just one more commit*~', art: '/assets/my-logo.png', status: 'on', hello: 'hey, you found the messenger! ask me about my projects, games, or say hi', brain: FALCON, lost: ['no idea what that means, but it sounds important. try "projects", "resume" or "games"', 'brb, googling that', 'hmm. ask me about Shetu, Nestly or Otium?'] },
  { id: 'robot', name: 'SmartishRobot', mood: 'ask me anything (please)', art: '/assets/icons/w7/config.png', status: 'on', hello: 'I am a robot. I know about weather, jokes and homework.', brain: ROBOT, lost: ['Interesting. Do go on.', 'I did not understand, so I will change the subject. Jokes?'] },
  { id: 'crush', name: '-= ThatPersonFromClass =-', mood: 'away', art: '/assets/icons/w7/friend.png', status: 'away', hello: null, brain: [], lost: ['Auto-message: I am away from my computer. (I can see you are typing.)'] },
  { id: 'cousin', name: 'Cousin (good with computers)', mood: 'have u tried restarting', art: '/assets/icons/computer.png', status: 'busy', hello: 'whatever it is, restart it', brain: [[/virus|slow|broken|help|error/, () => 'format it. I will bring the CD on Friday'], [/restart/, () => 'did u really restart or did u just turn off the monitor']], lost: ['did u restart it', 'delete some shortcuts from the desktop, frees up RAM'] },
];
const DOT = { on: '#5cb531', away: '#f0a81c', busy: '#d33a2c' };

const Messenger = ({ windowData }) => {
  const me = useConfigStore((s) => s.username);
  const [who, setWho] = useState('falcon');
  const [logs, setLogs] = useState(() => Object.fromEntries(BUDDIES.map((b) => [b.id, b.hello ? [{ from: b.name, text: b.hello }] : []])));
  const [typing, setTyping] = useState(null);
  const [text, setText] = useState('');
  const nudges = useRef([]);
  const log = useRef(null);
  const timers = useRef([]);
  const bud = BUDDIES.find((b) => b.id === who);
  const add = (id, m) => setLogs((l) => ({ ...l, [id]: [...l[id], m].slice(-80) }));
  useEffect(() => { log.current.scrollTop = log.current.scrollHeight; }, [logs, who, typing]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const answer = (b, a) => {
    const reply = typeof a === 'string' ? { text: a } : a;
    timers.current.push(setTimeout(() => setTyping(b.id), 500));
    timers.current.push(setTimeout(() => { setTyping(null); add(b.id, { from: b.name, ...reply }); play('message'); }, 1100 + Math.min(1800, reply.text.length * 14)));
  };
  const send = () => {
    const t = text.trim();
    if (!t) return;
    setText('');
    add(who, { from: me, text: t, mine: true });
    const hit = bud.brain.find(([r]) => r.test(t.toLowerCase()));
    answer(bud, hit ? hit[1]() : pick(bud.lost));
  };
  const nudge = () => {
    const now = Date.now();
    nudges.current = [...nudges.current.filter((x) => now - x < 12000), now];
    const quake = () => { useWindowStore.getState().patchWindow(windowData.id, { quake: true }); setTimeout(() => useWindowStore.getState().patchWindow(windowData.id, { quake: false }), 480); };
    if (nudges.current.length > 4) { add(who, { note: 'You may not send a nudge that often. (The robot is crying.)' }); find('nudge'); return; }
    play('nudge'); quake();
    add(who, { note: 'You have just sent a nudge.' });
    if (nudges.current.length === 2) timers.current.push(setTimeout(() => { play('nudge'); quake(); add(who, { note: `${bud.name} has just sent you a nudge.` }); }, 1300));
  };
  return (
    <div className="msn">
      <div className="msn-head"><div className="msn-pic"><img src="/assets/icons/w7/person.png" alt="" /></div><div><b>{me}</b> (Available)<br /><input aria-label="Personal message" defaultValue="Share a quick message" maxLength={60} /></div></div>
      <div className="msn-body">
        <div className="msn-list"><h3>Favorites ({BUDDIES.length})</h3>{BUDDIES.map((b) => <button key={b.id} type="button" className={who === b.id ? 'on' : ''} onClick={() => setWho(b.id)}><i style={{ background: DOT[b.status] }} /><span className="clip">{b.name}</span></button>)}</div>
        <div className="col grow">
          <div className="msn-to"><div className="msn-pic small" style={{ '--s': DOT[bud.status] }}><img src={bud.art} alt="" /></div><div className="grow"><b className="clip" style={{ display: 'block' }}>{bud.name}</b><small>{bud.mood}</small></div></div>
          <div className="msn-log text" ref={log} aria-live="polite">
            <p className="note-line">Replies here are automatic and written in advance.</p>
            {logs[who].map((m, i) => (m.note ? <p key={i} className="note-line">{m.note}</p> : <div key={i}><span>{m.from} says:</span><p style={{ color: m.mine ? '#333' : '#1c3f8f' }}>{m.text}{m.link && <> <button type="button" className="linky" onClick={m.link[1]}>{m.link[0]}</button></>}</p></div>))}
          </div>
          <div className="msn-tools"><button type="button" onClick={nudge} title="Send a nudge">
            <svg width="17" height="15" viewBox="0 0 17 15" fill="none" stroke="#3f6ea5" strokeWidth="1.300"><rect x="5" y="3" width="7" height="9" rx="1" fill="#cfe4fa" transform="rotate(9 8 7)" /><path d="M2.500 3.500l-1 3.500 1 3.500M14.500 3.500l1 3.500-1 3.500" /></svg>Nudge</button>
          {[':)', ':D', 'xD', '<3'].map((s) => <button key={s} type="button" onClick={() => setText((t) => `${t}${t && ' '}${s} `)}>{s}</button>)}
            <span className="grow" style={{ textAlign: 'right', color: '#777' }}>{typing === who ? `${bud.name.slice(0, 18)} is typing a message...` : ''}</span></div>
          <form className="msn-write" onSubmit={(e) => { e.preventDefault(); send(); }}><textarea value={text} aria-label="Message" placeholder="Type a message, press Enter" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} /><button type="submit" className="btn">Send</button></form>
        </div>
      </div>
    </div>
  );
};
export default Messenger;
