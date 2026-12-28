// Every program on the machine. `size` is the first window size, `menu` its place in All Programs.
const I = '/assets/icons/';
const W = '/assets/icons/w7/';

export const APPS = {
  explorer: { title: 'Windows Explorer', icon: `${I}explorer.png`, size: [860, 560], glass: true, hue: '255 214 120', menu: 'Accessories' },
  ie: { title: 'Internet Explorer', icon: `${I}ie.png`, size: [980, 640], glass: true, hue: '110 190 255', menu: 'root' },
  portfolio: { title: 'About Me', icon: `${I}notepad.png`, size: [780, 580], hue: '120 200 220', menu: 'root' },
  project: { title: 'Project', icon: `${W}folder.png`, size: [470, 540], hue: '255 214 120' },
  pdf: { title: 'Resume.pdf', icon: `${I}pdf.png`, size: [820, 640], hue: '255 110 90', menu: 'root' },
  notepad: { title: 'Notepad', icon: `${I}notepad.png`, size: [600, 440], hue: '120 200 220', menu: 'Accessories' },
  calculator: { title: 'Calculator', icon: `${I}calculator.png`, size: [228, 322], resizable: false, hue: '170 200 230', menu: 'Accessories' },
  paint: { title: 'Paint', icon: `${I}paint.png`, size: [900, 620], hue: '150 200 255', menu: 'Accessories' },
  cmd: { title: 'Command Prompt', icon: `${I}cmd.png`, size: [680, 400], hue: '200 200 200', menu: 'Accessories' },
  sticky: { title: 'Sticky Notes', icon: `${W}sticky.png`, menu: 'Accessories' },
  run: { title: 'Run', icon: `${W}run.png`, size: [420, 208], resizable: false, hue: '150 200 255', menu: 'Accessories' },
  'media-player': { title: 'Windows Media Player', icon: `${W}player.png`, size: [760, 520], hue: '255 170 80', menu: 'root' },
  spicetify: { title: 'Spicetify', icon: `${I}spicetify.png`, size: [980, 620], hue: '80 220 120', menu: 'root' },
  messenger: { title: 'Messenger', icon: `${I}w7/messenger.png`, size: [620, 480], hue: '120 220 140', menu: 'root' },
  'photo-viewer': { title: 'Windows Photo Viewer', icon: `${I}photo-viewer.png`, size: [800, 580], hue: '150 210 255', menu: 'root' },
  gadgets: { title: 'Desktop Gadget Gallery', icon: `${W}gadgets.png`, size: [560, 380], hue: '120 190 255', menu: 'root' },
  minesweeper: { title: 'Minesweeper', icon: `${I}minesweeper.png`, size: [420, 480], resizable: false, hue: '190 200 215', menu: 'Games' },
  solitaire: { title: 'Solitaire', icon: `${I}solitaire.png`, size: [760, 560], hue: '255 130 130', menu: 'Games' },
  cube: { title: 'Cube', icon: `${W}cube.png`, size: [520, 560], hue: '255 190 60', menu: 'Games' },
  flappy: { title: 'Flappy Falcon', icon: '/assets/my-logo.png', size: [360, 560], resizable: false, hue: '130 120 230', menu: 'Games' },
  'task-manager': { title: 'Windows Task Manager', icon: `${I}task-manager.png`, size: [500, 540], hue: '110 230 130', menu: 'Accessories' },
  'control-panel': { title: 'Control Panel', icon: `${I}control-panel.png`, size: [860, 560], hue: '110 190 255' },
  personalize: { title: 'Personalization', icon: `${W}personalize.png`, size: [860, 580], glass: true, hue: '150 200 255' },
  sounds: { title: 'Sound', icon: `${W}sounds.png`, size: [400, 470], resizable: false, hue: '190 210 230' },
  mixer: { title: 'Volume Mixer', icon: `${W}sounds.png`, size: [500, 340], resizable: false, hue: '190 210 230' },
  system: { title: 'System', icon: `${I}computer.png`, size: [860, 580], glass: true, hue: '120 170 255' },
  'device-manager': { title: 'Device Manager', icon: `${I}device-manager.png`, size: [620, 480], hue: '190 200 215' },
  winver: { title: 'About Windows', icon: `${I}winver.png`, size: [440, 400], resizable: false, hue: '120 170 255' },
  update: { title: 'Windows Update', icon: `${W}update.png`, size: [700, 440], hue: '120 210 120', menu: 'root' },
  achievements: { title: 'Hidden Things', icon: `${W}trophy.png`, size: [560, 560], hue: '255 210 80', menu: 'Games' },
  gta: { title: 'GTA Vice City Setup', icon: `${W}gta.png`, size: [520, 400], resizable: false, hue: '255 110 170' },
  'plant-doctor': { title: 'Plant Doctor', icon: `${W}plant.png`, size: [500, 460], hue: '140 220 110', menu: 'Accessories' },
  defrag: { title: 'Disk Defragmenter', icon: `${W}defrag.png`, size: [560, 440], hue: '150 190 240', menu: 'Accessories' },
  keys: { title: 'Keyboard Shortcuts', icon: `${W}help.png`, size: [760, 560], hue: '120 190 255', menu: 'Accessories' },
  mobility: { title: 'Windows Mobility Center', icon: `${I}battery-windows.png`, size: [620, 372], resizable: false, hue: '120 190 255', menu: 'Accessories' },
  shutdown: { title: 'Shut Down Windows', icon: `${W}flag.png`, size: [420, 236], resizable: false, centre: true, hue: '190 210 230' },
  copying: { title: 'Copying', icon: `${W}folder-open.png`, size: [470, 214], resizable: false, centre: true, hue: '120 220 130' },
  dialog: { title: '', icon: null, size: [400, 170], resizable: false, centre: true, hue: '190 210 230' },
};

export const PINNED_TASKBAR = ['ie', 'explorer', 'media-player'];
export const PINNED_START = ['portfolio', 'pdf', 'ie', 'messenger', 'media-player', 'minesweeper', 'paint', 'calculator', 'sticky', 'cmd'];
export const iconOf = (win) => win.icon || APPS[win.app]?.icon || `${W}exe.png`;
