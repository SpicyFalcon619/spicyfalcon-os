// The disk. Explorer, the desktop and the Command Prompt all read this one tree.
// An entry opens a folder (`to`), a program (`app`), a site (`url`), a project (`project`), a text (`text`)
// or does something by name (`egg`, handled in lib/eggs.js).
import { portfolioData, aboutMeText } from './portfolioData';
import { APPS } from './apps';

const I = '/assets/icons/';
const W = '/assets/icons/w7/';
const folder = (to, name, icon = `${W}folder.png`, date = '10/22/2009 9:00 AM') => ({ id: to, name, icon, type: 'File folder', to, date });
const txt = (name, text, date, size) => ({ id: name, name, icon: `${W}txt.png`, type: 'Text Document', text, date, size: size || `${Math.max(1, Math.round(text.length / 1024))} KB` });
const exe = (app, name = APPS[app].title) => ({ id: app, name, icon: APPS[app].icon, type: 'Application', app, date: '7/14/2009 7:14 AM', size: `${180 + app.length * 37} KB` });
const { personal, projects } = portfolioData;

export const WALLPAPERS = [
  ['Harmony', 'windows7-bg'], ['Matterhorn', 'architecture'], ['Above the Clouds', 'characters'],
  ['First Light', 'landscapes'], ['Crescent Moon', 'nature'], ['Northern Lights', 'scenes'],
];

export const TRASH = [
  { id: 't1', name: 'my_first_hello_world.c', kind: 'C Source File', size: '1 KB', date: '11/7/2022 11:41 PM',
    text: '#include <stdio.h>\nint main() {\n    printf("Hello Wordl\\n"); // typo survived 3 weeks\n    return 0;\n}\n\n// TODO: fix the typo\n// TODO: actually understand what return 0 does' },
  { id: 't2', name: 'study_plan_final_v7_ACTUAL_FINAL.txt', kind: 'Text Document', size: '1 KB', date: '3/15/2024 1:12 AM',
    text: '[Week 1] Complete Data Structures\n[Week 2] Algorithms + LeetCode grind\n[Week 3] Build a full-stack app\n[Week 4] Contribute to open source\n\nActual outcome: watched 14 hours of YouTube\n                played Minecraft until 4am\n                "I\'ll start Monday"\n\nReplaced by study_plan_final_v8_THIS_TIME_FOR_REAL.txt' },
  { id: 't3', name: 'blockchain_billion_dollar_idea.txt', kind: 'Text Document', size: '8 KB', date: '5/22/2025 2:30 AM',
    text: 'IDEA: Blockchain for everything\n- Blockchain for groceries\n- Blockchain for homework\n- Blockchain for my cat\n- Blockchain for blockchain\n\nNote: "decentralized" is just a fancy word\n      for "nobody is responsible for anything"' },
  { id: 't4', name: 'CSS_is_easy.txt', kind: 'Text Document', size: '1 KB', date: '2/10/2025 4:05 AM', text: 'LOL' },
  { id: 't5', name: 'git_push_force_prod.sh', kind: 'SH File', size: '1 KB', date: '9/1/2024 3:33 AM',
    text: '#!/bin/bash\n# DO NOT RUN THIS\n# I said DO NOT\ngit push origin main --force\n\n# History: ran this once.\n# Never spoke of it again.' },
  { id: 't6', name: 'sleep_schedule.txt', kind: 'Text Document', size: '1 KB', date: '12/28/2026 3:47 AM',
    text: 'Planned:  10:00 PM sleep\nActual:   3:47 AM   "just one more commit"\n          4:12 AM   "okay fixing this one bug"\n          5:30 AM   fell asleep on keyboard\n\nOutput from keyboard: "aaaaaaaaaaaaaaaaaaaaaaaa"\nThis was committed to main.' },
  { id: 't7', name: 'rubiks_solution_never_cheated.txt', kind: 'Text Document', size: '1 KB', date: '12/25/2023 6:20 PM',
    text: "R U R' U' R U2 R' ... (the algorithm everyone memorises)\n\nYes I do use algorithms.\nNo I will not apologize.\nThe cube is solved. That is what matters.\n\nTry it yourself: Start > All Programs > Games > Cube" },
  { id: 't8', name: 'README_update_later.md', kind: 'MD File', size: '1 KB', date: '6/3/2026 10:00 AM',
    text: '# TODO\n- [ ] Write README\n- [ ] Update README\n- [ ] Actually explain what the project does\n\nStatus: later' },
].map((t) => ({ ...t, icon: `${W}txt.png`, type: t.kind }));

const readme = `WELCOME TO THIS PC
==================
It is a Windows 7 desktop, and it is my portfolio.

Looking for something serious?
  About Me.txt     who I am
  My Projects      what I have built, with links
  Resume.pdf       one page, for the busy

Just looking around?
  Right-click things. Drag windows to the edges. Shake them.
  Type words on the desktop. Try the Command Prompt.
  Some things are hidden. Start > Games > Hidden Things keeps count.
`;

export const PLACES = {
  computer: {
    title: 'Computer', icon: `${I}computer.png`, path: 'Computer', view: 'tiles',
    groups: [
      { label: 'Hard Disk Drives', items: [
        { id: 'c', name: 'Local Disk (C:)', icon: `${I}drive-windows.png`, type: 'Local Disk', to: 'c', free: 61, total: 465 },
        { id: 'projects', name: 'Projects (P:)', icon: `${I}drive-windows.png`, type: 'Local Disk', to: 'projects', free: 19 - projects.length, total: 19, unit: 'ideas' },
      ] },
      { label: 'Devices with Removable Storage', items: [
        { id: 'dvd', name: 'DVD RW Drive (D:) GTA_VC', icon: `${W}gta.png`, type: 'CD Drive', app: 'gta' },
        { id: 'pendrive', name: 'PENDRIVE (F:)', icon: `${W}usb.png`, type: 'Removable Disk', to: 'pendrive', free: 0.2, total: 3.7 },
      ] },
      { label: 'Network Location', items: [
        { id: 'gh', name: 'GitHub (G:)', icon: `${I}network.png`, type: 'Network Location', url: personal.github },
      ] },
    ],
  },
  c: { title: 'Local Disk (C:)', parent: 'computer', icon: `${I}drive-windows.png`, path: 'C:\\', view: 'details', items: [
    folder('perflogs', 'PerfLogs'), folder('programs', 'Program Files'), folder('programs86', 'Program Files (x86)'),
    folder('users', 'Users'), folder('windows', 'Windows'), folder('cubit', 'SpicyFalcon'),
    txt('readme.txt', readme, '12/28/2026 3:40 AM'),
  ] },
  perflogs: { title: 'PerfLogs', parent: 'c', path: 'C:\\PerfLogs', items: [] },
  empty: { title: 'New folder', parent: 'desktop', path: 'C:\\Users\\SpicyFalcon\\Desktop\\New folder', items: [] },
  cubit: { title: 'SpicyFalcon', parent: 'c', path: 'C:\\SpicyFalcon', items: [
    txt('todo.txt', '[x] make the taskbar 40 pixels\n[x] round the right corners\n[x] argue with the shade of the start orb\n[ ] sleep', '12/28/2026 3:59 AM'),
    { id: 'src', name: 'Source code of this PC', icon: `${W}config.png`, type: 'Internet Shortcut', url: 'https://github.com/SpicyFalcon619/spicyfalcon-os' },
  ] },
  programs: { title: 'Program Files', parent: 'c', path: 'C:\\Program Files', items: [
    folder('games', 'Microsoft Games', `${I}games.png`), exe('ie'), exe('media-player'), exe('photo-viewer'), exe('gadgets'), exe('messenger', 'Windows Live Messenger'), exe('spicetify'), exe('plant-doctor'),
  ] },
  programs86: { title: 'Program Files (x86)', parent: 'c', path: 'C:\\Program Files (x86)', items: [
    { id: 'toolbars', name: 'Seventeen Toolbars', icon: `${W}exe.png`, type: 'Application', egg: 'toolbars', date: '4/2/2011 5:16 PM', size: '88 MB' },
    { id: 'flash', name: 'Flash Player', icon: `${W}exe.png`, type: 'Application', egg: 'flash', date: '12/31/2020 11:59 PM', size: '17 MB' },
    { id: 'lime', name: 'song_downloader.exe', icon: `${W}exe.png`, type: 'Application', egg: 'limewire', date: '8/19/2009 9:40 PM', size: '6 MB' },
  ] },
  windows: { title: 'Windows', parent: 'c', path: 'C:\\Windows', items: [
    folder('system32', 'System32'), exe('explorer', 'explorer.exe'), exe('notepad', 'notepad.exe'), exe('cmd', 'cmd.exe'), exe('task-manager', 'taskmgr.exe'), exe('winver', 'winver.exe'),
  ] },
  system32: { title: 'System32', parent: 'windows', path: 'C:\\Windows\\System32', items: [
    ...['ntoskrnl.exe', 'hal.dll', 'kernel32.dll', 'user32.dll', 'coffee.dll', 'motivation.dll', 'sleep.dll'].map((name, i) => ({
      id: name, name, icon: `${W}config.png`, type: i ? 'Application extension' : 'Application', size: `${(i + 3) * 214} KB`, date: '7/14/2009 7:14 AM', egg: name === 'motivation.dll' || name === 'sleep.dll' ? 'missingdll' : 'sysfile',
    })),
  ] },
  users: { title: 'Users', parent: 'c', path: 'C:\\Users', items: [folder('user', 'SpicyFalcon', `${W}user.png`), folder('public', 'Public')] },
  public: { title: 'Public', parent: 'users', path: 'C:\\Users\\Public', items: [folder('samplemusic', 'Sample Music', `${W}music-folder.png`), folder('samplepics', 'Sample Pictures', `${W}pictures.png`), folder('samplevids', 'Sample Videos', `${W}folder.png`)] },
  user: { title: 'SpicyFalcon', parent: 'users', icon: `${W}user.png`, path: 'C:\\Users\\SpicyFalcon', items: [
    folder('desktop', 'Desktop', `${W}desktop.png`), folder('downloads', 'Downloads', `${W}downloads.png`), folder('documents', 'My Documents', `${W}documents.png`),
    folder('music', 'My Music', `${W}music-folder.png`), folder('pictures', 'My Pictures', `${W}pictures.png`), folder('videos', 'My Videos', `${W}videos.png`),
    folder('games', 'Saved Games', `${I}games.png`), folder('links', 'Links'),
  ] },
  libraries: { title: 'Libraries', icon: `${I}explorer.png`, path: 'Libraries', view: 'tiles', items: [
    { ...folder('documents', 'Documents', `${W}documents.png`), type: 'Library' }, { ...folder('music', 'Music', `${W}music-folder.png`), type: 'Library' },
    { ...folder('pictures', 'Pictures', `${W}pictures.png`), type: 'Library' }, { ...folder('videos', 'Videos', `${W}videos.png`), type: 'Library' },
  ] },
  documents: { title: 'Documents', parent: 'libraries', library: 'My Documents', icon: `${W}documents.png`, path: 'C:\\Users\\SpicyFalcon\\Documents', items: [
    { id: 'about', name: 'About Me.txt', icon: `${W}txt.png`, type: 'Text Document', text: aboutMeText, date: '12/28/2026 1:20 AM', size: '4 KB' },
    { id: 'resume', name: 'Resume.pdf', icon: `${I}pdf.png`, type: 'PDF File', app: 'pdf', date: '12/27/2026 11:05 PM', size: '96 KB' },
    folder('university', 'University'), folder('homework', 'New Folder (2)'),
    { id: 'assignment', name: 'assignment_final_FINAL_v7 (submitted at 11:59).txt', icon: `${W}txt.png`, type: 'Text Document', date: '4/18/2025 11:59 PM', size: '1 KB', text: 'Table of contents\n  1. Introduction ............ copied from last assignment\n  2. Methodology ............. "we used Python"\n  3. Results ................. it works on my machine\n  4. Conclusion .............. see Introduction\n\nFont size: 12.5 (nobody noticed)\nMargins:   slightly wider (nobody noticed)' },
  ] },
  university: { title: 'University', parent: 'documents', path: 'C:\\Users\\SpicyFalcon\\Documents\\University', items: [
    { id: 'drawer', name: 'Drawer 378 (every course)', icon: `${I}w7/book.png`, type: 'Internet Shortcut', url: 'https://spicyfalcon619.github.io/University/' },
    txt('group_project_roles.txt', 'Person 1: codes\nPerson 2: "I will do the slides"\nPerson 3: last seen in week 2\nPerson 4: joined the group chat, left it on read\n\n(My real teammates are nothing like this. Hello, teammates.)', '11/2/2025 8:14 PM'),
    txt('attendance_calculator.txt', 'classes held:      24\nclasses attended:  see below\nbelow:\n\n(this file ends here)', '3/9/2026 8:01 AM'),
    txt('things_said_before_the_viva.txt', '"It was working last night."\n"The projector is the problem."\n"That is a feature."\n"My teammate wrote that part."', '6/21/2026 9:12 AM'),
  ] },
  homework: { title: 'New Folder (2)', parent: 'documents', path: 'C:\\Users\\SpicyFalcon\\Documents\\New Folder (2)', items: [folder('homework2', 'homework')] },
  homework2: { title: 'homework', parent: 'homework', path: '...\\New Folder (2)\\homework', items: [folder('homework3', 'maths')] },
  homework3: { title: 'maths', parent: 'homework2', path: '...\\homework\\maths', items: [folder('homework4', 'DO NOT OPEN (seriously)')] },
  homework4: { title: 'DO NOT OPEN (seriously)', parent: 'homework3', path: '...\\maths\\DO NOT OPEN (seriously)', items: [
    { ...txt('it is.txt', 'It is maths homework.\n\n  x^2 + 5x + 6 = 0\n  (x + 2)(x + 3) = 0\n\nWhat did you think it was?', '5/30/2010 10:30 PM'), egg: 'homework' },
    { id: 'gtasa', name: 'also_homework.exe', icon: `${W}exe.png`, type: 'Application', egg: 'sanandreas', date: '6/7/2005 4:00 PM', size: '4.7 GB' },
  ] },
  downloads: { title: 'Downloads', parent: 'user', icon: `${W}downloads.png`, path: 'C:\\Users\\SpicyFalcon\\Downloads', items: [
    { id: 'gta', name: 'GTA_Vice_City_Setup.exe', icon: `${W}gta.png`, type: 'Application', app: 'gta', date: '5/13/2003 4:20 PM', size: '1.4 GB' },
    { id: 'ram', name: 'download_more_ram.exe', icon: `${W}exe.png`, type: 'Application', egg: 'ram', date: '2/11/2010 7:20 PM', size: '16 GB' },
    { id: 'keygen', name: 'keygen (turn your volume down).exe', icon: `${W}exe.png`, type: 'Application', egg: 'keygen', date: '9/9/2009 9:09 PM', size: '212 KB' },
    { id: 'song', name: 'best_song_ever.mp3.exe', icon: `${W}music.png`, type: 'Application', egg: 'limewire', date: '8/19/2009 9:41 PM', size: '3 KB' },
    txt('chain_message.txt', 'FWD: FWD: FWD: FWD: DO NOT DELETE!!!\n\nSend this to 10 friends in the next 10 minutes\nor your Windows will never be genuine.\n\nA boy in Ohio did not send it.\nHe now uses Vista.', '1/15/2009 6:06 PM'),
  ] },
  pendrive: { title: 'PENDRIVE (F:)', parent: 'computer', icon: `${W}usb.png`, path: 'F:\\', items: [
    { id: 'autorun', name: 'autorun.inf', icon: `${W}config.png`, type: 'Setup Information', text: '[autorun]\nopen=definitely_not_a_virus.exe\naction=Open folder to view files\n\n; This pen drive has visited every PC in the cyber café.', date: '6/1/2010 3:00 PM', size: '1 KB' },
    { id: 'shortcut', name: 'New Folder.exe', icon: `${W}folder.png`, type: 'Application', egg: 'virus', date: '6/1/2010 3:01 PM', size: '604 KB' },
    folder('homework', 'Final slides (use this one)'),
  ] },
  desktop: { title: 'Desktop', parent: 'user', icon: `${W}desktop.png`, path: 'C:\\Users\\SpicyFalcon\\Desktop', live: 'desktop', items: [] },
  links: { title: 'Links', parent: 'user', path: 'C:\\Users\\SpicyFalcon\\Links', items: [
    ['Classic portfolio', 'https://spicyfalcon619.github.io'], ['GitHub', personal.github], ['LinkedIn', personal.linkedin], ['ORCID', personal.orcid], ['Google Scholar', personal.scholar], ['Instagram', personal.instagram],
  ].map(([name, url]) => ({ id: name, name, url, icon: `${I}ie.png`, type: 'Internet Shortcut', date: '12/22/2026 5:00 PM', size: '1 KB' })) },
  music: { title: 'Music', parent: 'libraries', library: 'My Music', icon: `${W}music-folder.png`, path: 'C:\\Users\\SpicyFalcon\\Music', items: [
    folder('samplemusic', 'Sample Music', `${W}music-folder.png`), { ...exe('spicetify', 'My playlist (Spicetify)'), type: 'Playlist' },
  ] },
  samplemusic: { title: 'Sample Music', parent: 'music', path: 'C:\\Users\\Public\\Music\\Sample Music', view: 'details', items: [
    ['Not Kalimba', '2:04'], ['Monsoon on a Tin Roof', '2:20'], ['Startup, Extended', '1:36'], ['Boss Level (8-bit)', '1:12'], ['Neon Avenue', '2:18'], ['Sunset Cassette', '2:11'],
  ].map(([name, length], i) => ({ id: name, name, icon: `${W}music.png`, type: 'MP3 Format Sound', app: 'media-player', data: { track: i }, date: '7/14/2009 11:32 AM', size: length })) },
  pictures: { title: 'Pictures', parent: 'libraries', library: 'My Pictures', icon: `${W}pictures.png`, path: 'C:\\Users\\SpicyFalcon\\Pictures', items: [folder('samplepics', 'Sample Pictures', `${W}pictures.png`)] },
  samplepics: { title: 'Sample Pictures', parent: 'pictures', path: 'C:\\Users\\Public\\Pictures\\Sample Pictures', view: 'large', items:
    WALLPAPERS.map(([name, f], i) => ({
      id: f, name: `${name}.jpg`, icon: `${W}image.png`, thumb: `/assets/wallpapers/thumbs/${f}.jpg`, type: 'JPEG image', app: 'photo-viewer', data: { index: i }, date: '7/14/2009 11:32 AM', size: '640 KB',
    })) },
  videos: { title: 'Videos', icon: `${W}videos.png`, parent: 'libraries', library: 'My Videos', path: 'C:\\Users\\SpicyFalcon\\Videos', items: [folder('samplevids', 'Sample Videos')] },
  samplevids: { title: 'Sample Videos', parent: 'videos', path: 'C:\\Users\\Public\\Videos\\Sample Videos', items: [
    { id: 'tape', name: 'tape_04_do_not_watch.avi', icon: `${W}tape.png`, type: 'Video Clip', egg: 'tape', date: '9/21/1992 3:33 AM', size: '33 MB' },
    { id: 'wild', name: 'Not Wildlife.wmv', icon: `${W}video.png`, type: 'Windows Media Video', egg: 'wildlife', date: '7/14/2009 11:32 AM', size: '25 MB' },
  ] },
  projects: { title: 'My Projects', parent: 'computer', icon: `${W}folder-open.png`, path: 'P:\\', view: 'large', items:
    projects.map((p) => ({ id: p.id, name: p.name, icon: p.icon, type: p.type, project: p.id, date: '12/28/2026 2:00 AM', about: p.description })) },
  games: { title: 'Games', icon: `${I}games.png`, path: 'Games', view: 'large', items: [
    ...['chess', 'freecell', 'hearts', 'backgammon', 'checkers', 'spades', 'mahjong', 'minesweeper', 'purble', 'solitaire', 'spider'].map((a) => ({ ...exe(a), type: 'Game' })),
    { id: 'moregames', name: 'More Games from Microsoft', url: 'https://zone.msn.com', icon: `${W}moregames.png`, type: 'Internet Shortcut' },
    { ...exe('doom'), type: 'Game' }, { ...exe('gta', 'GTA Vice City'), type: 'Game' },
    folder('mygames', 'SpicyFalcon Games', `${W}folder.png`),
    { ...exe('original-games'), type: 'Play the real ones from your own copy' },
    { ...exe('scores'), type: 'Wins and best scores' },
    { ...exe('achievements'), type: 'How many have you found?' },
  ] },
  mygames: { title: 'SpicyFalcon Games', parent: 'games', icon: `${W}folder.png`, path: 'Games\\SpicyFalcon Games', view: 'large', items: ['palm', 'pinball', 'bricks', 'ski', 'cube', 'flappy'].map((a) => ({ ...exe(a), type: 'Game' })) },
  network: { title: 'Network', icon: `${I}network.png`, path: 'Network', view: 'tiles', items: [
    ['SPICYFALCON-PC', null, 'This computer'], ['FAMILY-PC', 'nobody', 'Someone is watching a serial'], ['CYBERCAFE-07', 'cafe', '30 minutes left'], ['SMARTFRIDGE', 'nobody', 'It is 2009. How?'],
  ].map(([name, egg, type]) => ({ id: name, name, icon: `${I}computer.png`, type, ...(egg ? { egg } : { to: 'computer' }) })) },
  recycle: { title: 'Recycle Bin', icon: `${I}recycle-bin.png`, path: 'Recycle Bin', view: 'details', live: 'recycle', items: [] },
};

export const DESKTOP_ITEMS = [
  { id: 'my-computer', name: 'Computer', icon: `${I}computer.png`, type: 'System Folder', to: 'computer' },
  { id: 'recycle-bin', name: 'Recycle Bin', icon: `${I}recycle-bin.png`, type: 'System Folder', to: 'recycle' },
  { id: 'about-me', name: 'About Me.txt', icon: `${I}notepad.png`, type: 'Text Document', app: 'portfolio', data: { section: 'about' } },
  { id: 'projects', name: 'My Projects', icon: `${W}folder-open.png`, type: 'File folder', to: 'projects' },
  { id: 'resume', name: 'Resume.pdf', icon: `${I}pdf.png`, type: 'PDF File', app: 'pdf' },
  { id: 'ie-icon', name: 'Internet Explorer', icon: `${I}ie.png`, type: 'Shortcut', shortcut: true, app: 'ie' },
  { id: 'spicetify-icon', name: 'Spicetify', icon: `${I}spicetify.png`, type: 'Shortcut', shortcut: true, app: 'spicetify' },
  { id: 'messenger-icon', name: 'Messenger', icon: `${I}w7/messenger.png`, type: 'Shortcut', shortcut: true, app: 'messenger' },
  { id: 'doom-icon', name: 'DOOM', icon: `${W}doom.png`, type: 'Shortcut', shortcut: true, app: 'doom' },
  { id: 'gta-icon', name: 'GTA Vice City', icon: `${W}gta.png`, type: 'Shortcut', shortcut: true, app: 'gta' },
  { id: 'games-icon', name: 'Games', icon: `${I}games.png`, type: 'File folder', to: 'games' },
  { id: 'wastopia-icon', name: 'Wastopia', icon: `${I}recycle.png`, type: 'Internet Shortcut', shortcut: true, url: 'https://project-wastopia.vercel.app' },
];
