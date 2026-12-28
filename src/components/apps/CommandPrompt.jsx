import { useEffect, useRef, useState } from 'react';
import useWindowStore from '../../store/useWindowStore';
import useDesktopStore from '../../store/useDesktopStore';
import { find } from '../../store/useEggStore';
import { PLACES } from '../../data/files';
import { portfolioData } from '../../data/portfolioData';
import { launch, message, openItem } from '../../lib/launch';
import { runEgg } from '../../lib/eggs';
import { shutDown } from '../../lib/power';
import { play } from '../../lib/sounds';
import { runCommand } from './Run';

const { personal, projects, skills } = portfolioData;
const COLOURS = '000080 008000 008080 800000 800080 808000 c0c0c0 808080 0000ff 00ff00 00ffff ff0000 ff00ff ffff00 ffffff'.split(' ');
const colour = (h) => { const n = parseInt(h, 16); return n ? `#${COLOURS[n - 1]}` : '#000'; };
const pad = (t, n) => String(t).padEnd(n);

const ARCH = `                  -\`
                 .o+\`
                \`ooo/
               \`+oooo:
              \`+oooooo:
              -+oooooo+:
            \`/:-:++oooo+:
           \`/++++/+++++++:
          \`/++++++++++++++:
         \`/+++ooooooooooooo/\`
        ./ooosssso++osssssso+\`
       .oossssso-\`\`\`\`/ossssss+\`
      -osssssso.      :ssssssso.
     :osssssss/        osssso+++.
    /ossssssss/        +ssssooo/-
  \`/ossssso+/:-        -:/+osssso+-
 \`+sso+:-\`                 \`.-/+oso:
\`++:.                           \`-/+/
.\`                                 \`/`.split('\n');

const HELP = `For more information on a specific command, try it and see.

ABOUT          Who made this PC.
PROJECTS       Lists what I have built. PROJECTS <name> opens one.
SKILLS         Lists languages and tools.
CONTACT        Ways to reach me.
OPEN           Opens a file or a program. Example: open resume.pdf

CD, DIR, TREE, TYPE, CLS, COLOR, DATE, ECHO, HOSTNAME, IPCONFIG,
PING, SYSTEMINFO, TASKLIST, TASKKILL, TITLE, VER, WHOAMI, SHUTDOWN

SNAKE          The best thing a phone could do in 2003.
FORTUNE        Advice of uncertain quality.

Some commands are not listed. You used a computer in 2010, you know how it is.
`;
const FORTUNES = [
  'The bug is in the line you are sure about.', 'It works on this machine. Ship the machine.', 'A cache was involved. A cache is always involved.',
  'You will find the answer in a forum post from 2011. The author wrote "never mind, fixed it".', 'Today is a good day to commit before you refactor.',
  'The semicolon you seek is one line above.', 'Validation accuracy is what you hope. Field photos are what you get.', 'Sleep is also a dependency.',
];

const Snake = ({ onOver, front }) => {
  const ref = useRef(null);
  const live = useRef(front);
  useEffect(() => { live.current = front; }, [front]);
  useEffect(() => {
    const c = ref.current.getContext('2d');
    const [W, H, S] = [32, 17, 18];
    let snake = [[8, 8], [7, 8], [6, 8]];
    let dir = [1, 0];
    let next = dir;
    let food = [20, 8];
    let score = 0;
    const tick = setInterval(() => {
      if (!live.current) return;
      dir = next;
      const head = [snake[0][0] + dir[0], snake[0][1] + dir[1]];
      if (head[0] < 0 || head[1] < 0 || head[0] >= W || head[1] >= H || snake.some(([x, y]) => x === head[0] && y === head[1])) { clearInterval(tick); play('hit'); onOver(score); return; }
      snake = [head, ...snake];
      if (head[0] === food[0] && head[1] === food[1]) {
        score += 7; play('coin');
        do food = [Math.floor(Math.random() * W), Math.floor(Math.random() * H)]; while (snake.some(([x, y]) => x === food[0] && y === food[1]));  
      } else snake.pop();
      // The green of an old phone screen
      c.fillStyle = '#9bbc0f'; c.fillRect(0, 0, W * S, H * S);
      c.fillStyle = '#1f2f0a';
      snake.forEach(([x, y]) => c.fillRect(x * S + 1, y * S + 1, S - 2, S - 2));
      c.fillRect(food[0] * S + 5, food[1] * S + 5, S - 10, S - 10);
      c.font = '700 15px Consolas, monospace'; c.fillText(String(score).padStart(4, '0'), 8, 17);
    }, 115);
    const keys = (e) => {
      if (!live.current) return;
      const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }[e.key];
      if (d) { e.preventDefault(); if (d[0] !== -dir[0] || d[1] !== -dir[1]) next = d; }
      if (e.key === 'Escape') { clearInterval(tick); onOver(score); }
    };
    window.addEventListener('keydown', keys);
    return () => { clearInterval(tick); window.removeEventListener('keydown', keys); };
  }, [onOver]);
  return <div style={{ height: '100%', background: '#000', display: 'grid', placeItems: 'center' }}><canvas ref={ref} width={576} height={306} style={{ maxWidth: '96%', border: '6px solid #3b4a12' }} /></div>;
};

const CommandPrompt = ({ windowData }) => {
  const [lines, setLines] = useState(['Microsoft Windows [Version 6.1.7601]', 'Copyright (c) 2009. Type "help" if you are lost.', '']);
  const [input, setInput] = useState('');
  const [place, setPlace] = useState('user');
  const [paint, setPaint] = useState(['#000', '#c0c0c0']);
  const [snake, setSnake] = useState(false);
  const past = useRef([]);
  const at = useRef(0);
  const box = useRef(null);
  const field = useRef(null);
  const front = useWindowStore((s) => s.activeWindowId === windowData.id);
  const win = useWindowStore.getState();
  const cwd = PLACES[place].path;
  const print = (...t) => setLines((l) => [...l, ...t.flatMap((x) => (typeof x === 'string' ? x.split('\n') : [x]))].slice(-600));
  const slowly = (list, ms) => list.forEach((t, i) => setTimeout(() => print(t), ms * (i + 1)));

  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [lines, snake]);
  useEffect(() => { if (front && !snake) field.current?.focus(); }, [front, snake]);

  const items = () => (PLACES[place].groups ? PLACES[place].groups.flatMap((g) => g.items) : PLACES[place].items);
  const match = (name) => items().find((i) => i.name.toLowerCase() === name) || items().find((i) => i.name.toLowerCase().startsWith(name));

  const DO = {
    help: () => HELP, '?': () => HELP,
    cls: () => { setLines([]); return null; },
    about: () => `${personal.name}\n${personal.tagline}\n\n${personal.bio}\n`,
    projects: (a) => {
      if (!a) return `${projects.map((p) => `  ${pad(p.id, 22)}${p.type}`).join('\n')}\n\nType "projects ${projects[0].id}" to open one.\n`;
      const p = projects.find((x) => x.id === a || x.name.toLowerCase().startsWith(a));
      if (!p) return 'The system cannot find the project specified.';
      openItem({ name: p.name, icon: p.icon, project: p.id });
      return `Opening ${p.name}...`;
    },
    skills: () => `Languages:     ${skills.languages.join(', ')}\nTechnologies:  ${skills.technologies.join(', ')}\n`,
    contact: () => `E-mail     ${personal.email}\nGitHub     ${personal.github}\nLinkedIn   ${personal.linkedin}\nORCID      ${personal.orcid}\n`,
    dir: () => {
      const list = items();
      const files = list.filter((i) => !i.to);
      return ` Volume in drive C has no label. It prefers not to be labelled.\n Volume Serial Number is 0619-2009\n\n Directory of ${cwd}\n\n${list.map((i) => `${pad(i.date || '10/22/2009 9:00 AM', 22)}${i.to ? '<DIR>         ' : `${(i.size || '1 KB').padStart(12)}  `}${i.name}`).join('\n')}\n${String(files.length).padStart(16)} File(s)\n${String(list.length - files.length).padStart(16)} Dir(s)  61 GB free\n`;
    },
    cd: (a) => {
      if (!a) return `${cwd}\n`;
      if (a === '..') { if (PLACES[place].parent) setPlace(PLACES[place].parent); return null; }
      if (a === '\\' || a === 'c:\\') { setPlace('c'); return null; }
      const hit = match(a);
      const direct = Object.entries(PLACES).find(([, p]) => p.path.toLowerCase() === a);
      if (hit?.to || direct) { setPlace(hit?.to || direct[0]); return null; }
      return 'The system cannot find the path specified.\n';
    },
    tree: () => {
      const walk = (id, lead, depth) => (PLACES[id].items || []).filter((i) => i.to && PLACES[i.to]?.parent === id).flatMap((i, n, all) => [`${lead}${n === all.length - 1 ? '└───' : '├───'}${i.name}`, ...(depth ? walk(i.to, `${lead}${n === all.length - 1 ? '    ' : '│   '}`, depth - 1) : [])]);
      return `Folder PATH listing\n${cwd}\n${walk(place, '', 4).join('\n') || 'No subfolders exist'}\n`;
    },
    type: (a) => {
      const hit = a && match(a);
      if (!hit) return 'The system cannot find the file specified.\n';
      if (hit.egg) { runEgg(hit.egg, hit); return null; }
      return hit.text === undefined ? 'Access is denied. Also, it would beep a lot.\n' : `${hit.text}\n`;
    },
    open: (a, raw) => {
      if (!a) { launch('cmd'); return null; }
      const hit = match(a);
      if (hit?.egg) { runEgg(hit.egg, hit); return null; }
      if (hit) { openItem(hit); return null; }
      if (runCommand(raw)) return null;
      return `Windows cannot find '${raw}'.\n`;
    },
    color: (a) => {
      if (!a) { setPaint(['#000', '#c0c0c0']); return null; }
      if (!/^[0-9a-f]{1,2}$/.test(a) || (a.length === 2 && a[0] === a[1])) return 'Sets the console colours. Example: COLOR 0A for the "I am hacking" look.\n';
      setPaint([a.length === 2 ? colour(a[0]) : '#000', colour(a.at(-1))]);
      return null;
    },
    date: () => `The current date is: ${new Date().toDateString()}\n`, time: () => `The current time is: ${new Date().toLocaleTimeString()}\n`,
    echo: (a, raw) => (raw ? `${raw}\n` : 'ECHO is on.\n'), title: (a, raw) => { win.updateWindowTitle(windowData.id, raw || 'Command Prompt'); return null; },
    ver: () => '\nMicrosoft Windows [Version 6.1.7601]\nPretending since 2026.\n', hostname: () => 'SPICYFALCON-PC\n', whoami: () => 'spicyfalcon-pc\\you, a welcome guest\n',
    ipconfig: () => '\nWindows IP Configuration\n\nWireless LAN adapter UIU campus Wi-Fi:\n\n   Connection-specific DNS Suffix  . : please.work\n   IPv4 Address. . . . . . . . . . . : 127.0.0.1\n   Subnet Mask . . . . . . . . . . . : 255.255.255.0\n   Default Gateway . . . . . . . . . : the main gate, then left\n',
    ping: (a) => { const h = a || 'localhost'; slowly([`Pinging ${h} with 32 bytes of data:`, ...[1, 2, 3].map(() => `Reply from ${h}: bytes=32 time=${2 + Math.floor(Math.random() * 60)}ms TTL=619`), 'Request timed out. (Somebody started a download.)', `\nPackets: Sent = 4, Received = 3, Lost = 1 (25% loss), Blamed on ISP = 4\n`], 520); return null; },
    systeminfo: () => 'Host Name:           SPICYFALCON-PC\nOS Name:             SpicyFalcon OS Ultimate\nOS Version:          6.1.7601 Service Pack 1\nProcessor:           13th Gen Intel Core i7\nGraphics:            NVIDIA GeForce RTX 4050 Laptop GPU\nTotal Memory:        16 GB\nOriginal Install:    10/22/2009, or so it says\n',
    tasklist: () => `\nImage Name                     PID   Mem Usage\n=========================  ======  ===========\n${[{ app: 'system idle process' }, { app: 'explorer' }, ...useWindowStore.getState().windows].map((w, i) => `${pad(`${w.app}${i ? '.exe' : ''}`.slice(0, 25), 27)}${String(i * 412 + 4).padStart(6)}  ${String(24 + w.app.length * 1311).padStart(9)} K`).join('\n')}\n`,
    taskkill: (a) => { const w = useWindowStore.getState().windows.filter((x) => a && a.includes(x.app)); w.forEach((x) => win.closeWindow(x.id)); return w.length ? `SUCCESS: ${w.length} process(es) terminated.\n` : 'ERROR: Say which one. Example: taskkill notepad\n'; },
    shutdown: () => { print('The system will shut down now. Save your work. You have no work.'); setTimeout(() => shutDown('Shutting down...', 'off'), 900); return null; },
    exit: () => { win.closeWindow(windowData.id); return null; },
    snake: () => { setSnake(true); return null; },
    matrix: () => { runEgg('matrix'); return null; },
    fortune: () => `${FORTUNES[Math.floor(Math.random() * FORTUNES.length)]}\n`,
    neofetch: () => {
      find('arch');
      const info = [`${personal.gamertag}@arch`, '-'.repeat(19), 'OS: Arch Linux x86_64', 'Host: a Windows 7 window', 'WM: Hyprland', 'Packages: more than needed', 'Shell: zsh, since you ask', 'CPU: 13th Gen Intel Core i7', 'GPU: NVIDIA GeForce RTX 4050', 'Memory: 3 browser tabs / 16 GB', '', 'Yes, I use Arch, by the way.', 'Next: type "hyprland"'];
      print(...ARCH.map((l, i) => ({ art: pad(l, 40), text: info[i - 2] || '' })), '');
      return null;
    },
    hyprland: () => {
      const s = useWindowStore.getState();
      if (s.windows.filter((w) => !w.isMinimized).length < 3) { launch('notepad', { text: 'monitor = ,preferred,auto,1\nbind = SUPER, Q, exec, kitty\nbind = SUPER, C, killactive\n\n# 400 more lines, all of them important' }, { title: 'hyprland.conf - Notepad' }); launch('photo-viewer', { index: 2 }); }
      setTimeout(() => useWindowStore.getState().arrange('dwindle'), 260);
      find('hypr');
      return 'Tiling. The mouse is now decorative.\n';
    },
    harlem: () => { win.minimizeWindow(windowData.id); setTimeout(() => runEgg('shake'), 400); return null; },
    sudo: (a) => (a.startsWith('rm') ? DO.format('c:') : a.includes('pacman') ? ':: Synchronizing package databases...\nerror: this is Windows 7. Your wallpaper is not a kernel.\n' : 'spicyfalcon is not in the sudoers file. This incident will be reported to nobody.\n'),
    format: (a) => {
      if (!/^c:?/.test(a)) return 'The parameter is missing. It should stay missing.\n';
      print('WARNING, ALL DATA ON NON-REMOVABLE DISK DRIVE C: WILL BE LOST!', 'Proceeding anyway, because you typed it.');
      setTimeout(() => { find('bsod'); win.triggerBSOD(); }, 1300);
      return null;
    },
    rm: () => DO.format('c:'), 'del': (a) => (a.includes('system32') ? (runEgg('sysfile', { name: 'System32' }), null) : 'Access is denied. For your own good.\n'),
    git: (a) => ({ status: 'On branch main\nYour branch is ahead of your sleep schedule by 619 commits.\n', blame: 'It was you. It is always you.\n', push: 'Everything up-to-date (this is never true)\n' }[a.split(' ')[0]] || 'git: try status, blame or push\n'),
    vim: () => 'Opened vim. You live here now. (Type :q)\n', ':q': () => 'E37: No write since last change. (Try :q!)\n', ':q!': () => 'Freedom.\n', ':wq': () => 'Written. And you got out. Impressive.\n',
    cowsay: (a, raw) => { const t = raw || 'moo'; return ` ${'_'.repeat(t.length + 2)}\n< ${t} >\n ${'-'.repeat(t.length + 2)}\n        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||\n`; },
    telnet: () => 'That film would have loaded frame by frame in letters. The server is gone, the memory is not.\n',
    msg: (a, raw) => { message({ title: 'Message from SPICYFALCON-PC', text: raw || 'Hello' }); return null; },
    netstat: () => 'Active Connections\n\n  Proto  Local Address      Foreign Address            State\n  TCP    you                this portfolio             ESTABLISHED\n  TCP    you                everything else to do      TIME_WAIT\n',
    dialup: () => { play('dialup'); slowly(['Dialing...', 'Handshaking. Please do not pick up the phone.', 'Connected at 49.2 Kbps', 'Somebody picked up the phone.\n'], 1200); return null; },
    doge: () => { runEgg('doge'); return null; }, creeper: () => { runEgg('creeper'); return null; }, nostalgia: () => { runEgg('nostalgia'); return null; },
  };
  const SAME = { ls: 'dir', clear: 'cls', cat: 'type', man: 'help', start: 'open', hypr: 'hyprland', shake: 'harlem', colour: 'color', arch: 'neofetch', screenfetch: 'neofetch', pacman: 'sudo', nano: 'vim', emacs: 'vim', rd: 'rm', erase: 'del', quit: 'exit', pwd: 'cd', reboot: 'shutdown' };

  const enter = () => {
    const raw = input.trim();
    setInput('');
    print(`${cwd}>${input}`);
    if (!raw) return;
    past.current.push(raw); at.current = past.current.length;
    const [first, ...rest] = raw.split(/\s+/);
    const name = first.toLowerCase().replace(/\.exe$/, '');
    const arg = rest.join(' ');
    const lower = raw.toLowerCase();
    const run = DO[SAME[name] || name];
    let out;
    if (lower === 'iddqd' || lower === 'hesoyam') { runEgg('cheat-health'); return; }
    if (/^cd\.\.?/.test(lower)) out = DO.cd('..');
    else if (run) out = run(arg.toLowerCase(), arg);
    else {
      const file = match(lower);
      if (file && lower.includes('.')) out = DO.open(lower, raw);
      else out = runCommand(raw) ? null : `'${first}' is not recognized as an internal or external command,\noperable program or batch file.\n`;
    }
    if (out !== null && out !== undefined) print(out);
  };
  const keys = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); enter(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      at.current = Math.max(0, Math.min(past.current.length, at.current + (e.key === 'ArrowUp' ? -1 : 1)));
      setInput(past.current[at.current] || '');
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const [head, ...tail] = input.split(' ');
      const want = (tail.length ? tail.join(' ') : head).toLowerCase();
      const hit = tail.length ? items().find((i) => i.name.toLowerCase().startsWith(want))?.name : Object.keys(DO).find((k) => k.startsWith(want));
      if (hit) setInput(tail.length ? `${head} ${hit}` : hit);
    } else if (e.key === 'c' && e.ctrlKey && !window.getSelection().toString()) { print(`${cwd}>${input}^C`); setInput(''); }
  };
  if (snake) return <Snake front={front} onOver={(s) => { setSnake(false); print(`Game over. Score: ${s}. ${s > 100 ? 'Your old phone would be proud.' : 'The phone had real buttons, that is why.'}`, ''); if (s > 100) runEgg('snakewin'); }} />;
  return (
    <div ref={box} className="cmd text" style={{ background: paint[0], color: paint[1] }} onContextMenu={(e) => { e.preventDefault(); useDesktopStore.getState().openMenu({ x: e.clientX, y: e.clientY, items: [{ label: 'Mark', off: true }, { label: 'Copy', short: 'Enter', action: () => navigator.clipboard?.writeText(window.getSelection().toString()).catch(() => {}) }, { label: 'Select All', action: () => window.getSelection().selectAllChildren(box.current) }] }); }} onClick={() => { if (!window.getSelection().toString()) field.current?.focus(); }}>
      {lines.map((l, i) => <div key={i}>{typeof l === 'string' ? l || '\u00a0' : <><span style={{ color: '#1793d1' }}>{l.art}</span>{l.text}</>}</div>)}
      <div className="row"><span>{cwd}&gt;</span><input ref={field} aria-label="Command" value={input} spellCheck="false" autoComplete="off" autoCapitalize="off" onChange={(e) => setInput(e.target.value)} onKeyDown={keys} /></div>
    </div>
  );
};
export default CommandPrompt;
