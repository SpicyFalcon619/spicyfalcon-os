import { lazy, Suspense, useEffect, useState } from 'react';
import useConfigStore from '../../store/useConfigStore';
import { PROGRAMS, loadGames, ownGames } from '../../lib/ownGames';

const page = (load, name) => lazy(() => load().then((m) => ({ default: name ? m[name] : m.default })));
const settings = () => import('./Settings');
const tools = () => import('./Tools');
const extras = () => import('./Extras');
const small = () => import('./Small');
const APP = {
  explorer: page(() => import('./Explorer')), ie: page(() => import('./InternetExplorer')), portfolio: page(() => import('./Portfolio')),
  project: page(() => import('./Project')), pdf: page(() => import('./DocumentViewer')), notepad: page(() => import('./Notepad')),
  calculator: page(() => import('./Calculator')), paint: page(() => import('./Paint')), cmd: page(() => import('./CommandPrompt')), run: page(() => import('./Run')),
  'media-player': page(() => import('./MediaPlayer')), spicetify: page(() => import('./Spicetify')), messenger: page(() => import('./Messenger')),
  'photo-viewer': page(() => import('./PhotoViewer')), gadgets: page(() => import('../desktop/Gadgets'), 'Gallery'),
  minesweeper: page(() => import('./Minesweeper')), solitaire: page(() => import('./Solitaire')), cube: page(() => import('./Cube')), flappy: page(() => import('./Flappy')),
  freecell: page(() => import('./FreeCell')), spider: page(() => import('./Spider')), hearts: page(() => import('./Hearts')), chess: page(() => import('./Chess')),
  mahjong: page(() => import('./Mahjong')), purble: page(() => import('./Purble')), doom: page(() => import('./Doom')), backgammon: page(extras, 'Zone'), checkers: page(extras, 'Zone'), spades: page(extras, 'Zone'), appearance: page(extras, 'Appearance'), pinball: page(() => import('./Pinball')), bricks: page(() => import('./Bricks')),
  ski: page(() => import('./Ski')), palm: page(() => import('./PalmCity')), scores: page(extras, 'Scores'), charmap: page(extras, 'CharMap'), saver: page(extras, 'SaverSettings'),
  'task-manager': page(() => import('./TaskManager')), 'device-manager': page(() => import('./DeviceManager')),
  'control-panel': page(settings, 'ControlPanel'), personalize: page(settings, 'Personalize'), sounds: page(settings, 'Sounds'), mixer: page(settings, 'Mixer'),
  system: page(settings, 'System'), winver: page(settings, 'Winver'), update: page(settings, 'Update'),
  achievements: page(() => import('./Achievements')), gta: page(small, 'Gta'), 'plant-doctor': page(small, 'PlantDoctor'), defrag: page(small, 'Defrag'),
  keys: page(() => import('./Keys')), mobility: page(tools, 'Mobility'), taskbar: page(settings, 'TaskbarProperties'), shutdown: page(tools, 'ShutDown'), copying: page(tools, 'Copying'),
  'original-games': page(() => import('./OriginalGames')),
  dialog: page(() => import('./Dialog')),
};

const Original = page(() => import('./OriginalGame'));
const Wait = () => <div className="app-wait"><span className="ring blue" /></div>;

/** A game from Windows 7: the visitor's own copy if there is one, else the one made here. Settled once, when the window opens. */
const Either = ({ windowData, app }) => {
  const [own, setOwn] = useState(null);
  useEffect(() => { let here = true; loadGames().then(() => here && setOwn(!!ownGames()[app] && useConfigStore.getState().originals)); return () => { here = false; }; }, [app]);
  const Made = APP[app];
  return own === null ? <Wait /> : own ? <Original windowData={windowData} app={app} /> : <Made windowData={windowData} />;
};

const AppRouter = ({ windowData }) => {
  const App = APP[windowData.component];
  return App ? <Suspense fallback={<Wait />}>{PROGRAMS[windowData.component] ? <Either windowData={windowData} app={windowData.component} /> : <App windowData={windowData} />}</Suspense> : null;
};
export default AppRouter;
