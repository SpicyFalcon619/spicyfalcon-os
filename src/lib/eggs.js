import useDesktopStore from '../store/useDesktopStore';
import useWindowStore from '../store/useWindowStore';
import useFx from '../store/useFx';
import { find } from '../store/useEggStore';
import { launch, message, openItem } from './launch';
import { play } from './sounds';

const fx = (name, data) => useFx.getState().show(name, data);
const notify = (b) => useDesktopStore.getState().notify(b);
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** A game was won somewhere. */
export const missionPassed = (reward) => { fx('mission', { reward }); find('mission'); };

export const emptyBin = async () => {
  const { trash, binned } = useDesktopStore.getState();
  const n = trash.length + binned.length;
  if (!n) return;
  if (await message({ title: 'Delete Multiple Items', icon: 'warning', text: `Are you sure you want to permanently delete these ${n} items?`, buttons: ['Yes', 'No'] }) !== 'Yes') return;
  play('recycle');
  useDesktopStore.getState().emptyBin();
  find('recycler');
  setTimeout(() => notify({ title: 'Recycled. You earned 0 tokens.', text: 'Rewards for recycling are the idea behind Wastopia. The blockchain part is planned, not built.', icon: '/assets/icons/recycle.png', onClick: () => openItem({ name: 'Wastopia', icon: '/assets/icons/recycle.png', project: 'wastopia' }) }), 6000);
};

export const asAdmin = async (item) => {
  if (await message({ title: 'User Account Control', icon: 'shield', main: 'Do you want to allow the following program to make changes to this computer?', text: `Program name:  ${item.name}\nVerified publisher:  SpicyFalcon\nFile origin:  A folder called "New Folder (2)"`, buttons: ['Yes', 'No'], width: 460 }) === 'Yes') openItem(item);
};

const EGGS = {
  toolbars: () => { find('toolbars'); launch('ie', { url: 'spicy://home', toolbars: 5 }); },
  flash: () => message({ title: 'Flash Player', icon: 'warning', main: 'Flash Player is out of date', text: 'It has been out of date since 31 December 2020.\n\nIt was also out of date on every single day before that.', buttons: ['Remind me later', 'Remind me forever'] }),
  limewire: async () => {
    await message({ title: 'song_downloader', icon: 'warning', main: 'This song is 3 KB and ends in .exe', text: 'Open it anyway? In 2009 you would not have asked.', buttons: ['Open it anyway', 'Learn from the past'] }).then(async (a) => {
      if (a !== 'Open it anyway') return;
      await message({ title: 'Congratulations', icon: 'error', text: 'You now have a virus, three toolbars, and someone shouting "HELLO" for four minutes instead of the song.' });
    });
  },
  missingdll: (item) => message({ title: 'System Error', icon: 'error', text: `The program can't start because ${item.name} is missing from your computer. Try reinstalling the program to fix this problem.` }),
  sysfile: async (item) => {
    if (await message({ title: 'System32', icon: 'warning', main: `Delete ${item.name}?`, text: 'A person on a forum said deleting System32 makes the computer faster.', buttons: ['Leave it alone', 'Delete System32'] }) !== 'Delete System32') return;
    find('wasted');
    fx('wasted');
  },
  homework: (item) => { find('homework'); launch('notepad', { text: item.text }, { title: `${item.name} - Notepad` }); },
  sanandreas: () => message({ title: 'also_homework', icon: 'info', main: 'Ah. You remember.', text: 'The game is not here, but one of its cheats still works.\nClose everything, click the desktop and type:\n\nHESOYAM' }),
  ram: () => { launch('gta', { kind: 'ram' }, { title: 'Downloading RAM', icon: '/assets/icons/w7/exe.png', id: 'ram' }); },
  keygen: () => { launch('media-player', { track: 3 }); notify({ title: 'KEYGEN by TEAM SPiCY', text: 'Your key: SPCY-2009-WIN7-619X. It opens nothing, but listen to that music.', icon: '/assets/icons/w7/exe.png' }); },
  virus: async () => {
    for (let i = 0; i < 7; i++) {
      launch('dialog', { icon: i % 2 ? 'warning' : 'error', text: ['New Folder.exe was not a folder.', 'Every folder is now a shortcut.', 'The shortcuts are also shortcuts.', 'It has copied itself to your friend’s pen drive.', 'And to the university printer.', 'Somehow also to the projector.', 'Fixed by the one cousin who is "good with computers".'][i], buttons: ['OK'] }, { title: 'PENDRIVE (F:)', width: 330, height: 140, centre: false });
      play(i % 2 ? 'ding' : 'error');
      await wait(230);
    }
  },
  tape: () => { find('tape'); fx('tape'); },
  wildlife: () => message({ title: 'Not Wildlife', icon: 'info', main: 'You already know this one', text: 'Horses run on a beach. A bird looks at the camera. Thirty seconds later you have tested your speakers and learned nothing.\n\nYou watched it more than any film you own.' }),
  nobody: () => message({ title: 'Network', icon: 'error', main: 'Windows cannot access this computer', text: 'It is switched on, connected, and right there on the list. That has never helped anyone.', buttons: ['Diagnose', 'Cancel'] }).then((a) => a === 'Diagnose' && message({ title: 'Windows Network Diagnostics', icon: 'info', main: 'Troubleshooting couldn’t identify the problem', text: 'As always.' })),
  cafe: () => { play('ding'); notify({ title: 'CYBERCAFE-07', text: 'You have 5 minutes left. Two people are standing behind you, breathing, and they both know what your password is.', icon: '/assets/icons/computer.png', stay: 11000 }); },
  'cheat-health': () => { find('cheat'); fx('cheat', { text: 'Cheat activated', money: 250000, health: true }); },
  'cheat-wanted': () => { find('cheat'); fx('cheat', { text: 'Cheat activated: the police have forgotten you', money: 350 }); },
  'cheat-stars': () => { find('cheat'); fx('cheat', { text: 'Cheat activated', money: 350, stars: 6 }); },
  'cheat-jet': () => { find('cheat'); fx('cheat', { text: 'No runway on this desktop', money: 350, health: true }); },
  konami: () => { find('konami'); fx('konami'); },
  doge: () => { find('doge'); fx('doge'); },
  shake: () => { find('shake'); fx('shake'); },
  gangnam: () => notify({ title: 'Maximum views reached', text: 'In 2014 one music video went past 2,147,483,647 views and YouTube had to change its counter. That is what a 32-bit integer overflow looks like in the wild.', icon: '/assets/icons/w7/video.png', stay: 12000 }),
  creeper: () => fx('creeper'),
  cake: () => notify({ title: 'Aperture Science', text: 'The cake is still a lie.', icon: '/assets/icons/w7/warning.png' }),
  snakewin: () => missionPassed('Snake, like it is 2003'),
  matrix: () => { find('matrix'); useWindowStore.getState().triggerMatrix(); },
  nostalgia: () => notify({ title: 'You typed "nostalgia"', text: 'It is a school night in 2010. The modem has stopped screaming, the Aero glass is on, and nobody needs anything from you until morning.', icon: '/assets/icons/w7/user.png', stay: 14000 }),
  archhint: () => notify({ title: 'Arch?', text: 'Open the Command Prompt and type neofetch.', icon: '/assets/icons/cmd.png' }),
};
export const runEgg = (id, item, nav) => EGGS[id]?.(item, nav);
