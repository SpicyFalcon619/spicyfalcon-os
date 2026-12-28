import { APPS } from '../data/apps';
import useWindowStore from '../store/useWindowStore';
import useDesktopStore from '../store/useDesktopStore';
import useConfigStore from '../store/useConfigStore';
import { play } from './sounds';

let n = 0;
const MANY = new Set(['copying', 'notepad', 'explorer', 'ie', 'cmd', 'photo-viewer', 'project', 'dialog', 'paint', 'pdf']);

/** Open a program. `data` goes to the program, `extra` overrides window fields. */
export const launch = (app, data = null, extra = {}) => {
  const def = APPS[app];
  if (!def) return null;
  useDesktopStore.getState().dismiss();
  if (app !== 'dialog') useDesktopStore.setState({ busy: Date.now() });
  if (app === 'sticky') {
    const { note, set } = useConfigStore.getState();
    set({ note: { ...(note || {}), text: note?.text ?? '', open: true } });
    return null;
  }
  const id = extra.id || (MANY.has(app) ? `${app}-${++n}` : app);
  useWindowStore.getState().openWindow({
    id, app, component: app, title: def.title, icon: null,
    width: def.size[0], height: def.size[1], resizable: def.resizable !== false, glass: def.glass, centre: def.centre,
    appData: data, ...extra,
  });
  return id;
};

/** A message box. Resolves with the text of the button that was clicked (or null when closed). */
export const message = ({ title = 'Windows', icon = 'info', main, text, buttons = ['OK'], sound, width = 400, height }) => new Promise((resolve) => {
  play(sound || { error: 'error', warning: 'ding', question: 'question', shield: 'uac' }[icon] || 'ding');
  const lines = Math.ceil(((text || '').length + (main || '').length * 1.4) / ((width - 90) / 6)) + (text || '').split('\n').length;
  launch('dialog', { icon, main, text, buttons, resolve }, { title, width, height: height || Math.max(148, 112 + lines * 17) });
});

/** Open whatever an entry in the file system points to. */
export const openItem = (item, nav) => {
  play('click');
  if (item.run) return item.run();
  if (item.to) return nav ? nav(item.to) : launch('explorer', { path: item.to });
  if (item.url) return window.open(item.url, '_blank', 'noopener,noreferrer');
  if (item.project) return launch('project', { id: item.project }, { title: `${item.name} Properties`, icon: item.icon, id: `project-${item.project}` });
  if (item.app) return launch(item.app, item.data || null, item.window || {});
  if (item.text !== undefined) return launch('notepad', { text: item.text, fileId: item.fileId }, { title: `${item.name} - Notepad` });
  return message({ title: item.name, icon: 'error', text: `Windows cannot open this file:\n${item.name}` });
};
