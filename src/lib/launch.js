import { APPS } from '../data/apps';
import useWindowStore from '../store/useWindowStore';
import useDesktopStore from '../store/useDesktopStore';
import useConfigStore from '../store/useConfigStore';
import { play } from './sounds';
import { portfolioData } from '../data/portfolioData';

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
export const message = ({ title = 'Windows', icon = 'info', main, text, link, buttons = ['OK'], sound, width = 400, height }) => new Promise((resolve) => {
  play(sound || { error: 'error', warning: 'ding', question: 'question', shield: 'uac' }[icon] || 'ding');
  const lines = (link ? 2 : 0) + Math.ceil(((text || '').length + (main || '').length * 1.4) / ((width - 90) / 6)) + (text || '').split('\n').length;
  launch('dialog', { icon, main, text, link, buttons, resolve }, { title, width, height: height || Math.max(148, 112 + lines * 17) });
});

/** Open a web address in a real browser tab. A browser that swallows the tab gives no sign of it, so the link is offered by hand. */
export const openWeb = (url) => {
  const tab = window.open(url, '_blank');
  if (tab) { try { tab.opener = null; } catch { /* already another site's page */ } return; }
  message({ title: 'Internet Explorer', icon: 'warning', main: 'Your browser blocked the new tab', text: 'Open it yourself with this link:', link: url, buttons: ['Close'] });
};

/** Not every computer has a mail program, and then a mail link does nothing at all. */
export const writeMail = async () => {
  const { email } = portfolioData.personal;
  const answer = await message({ title: 'Windows Mail', main: 'Write an e-mail', text: email, buttons: ['Open mail program', 'Copy the address', 'Cancel'] });
  if (answer === 'Open mail program') window.location.href = `mailto:${email}`;
  if (answer === 'Copy the address') {
    try { await navigator.clipboard.writeText(email); useDesktopStore.getState().notify({ title: 'Address copied', text: `${email} is on the clipboard.` }); } catch { message({ title: 'Windows Mail', text: 'The browser did not allow copying. Select the address and press Ctrl + C.', main: email }); }
  }
};

/** Open whatever an entry in the file system points to. */
export const openItem = (item, nav) => {
  play('click');
  if (item.run) return item.run();
  if (item.to) return nav ? nav(item.to) : launch('explorer', { path: item.to });
  if (item.url) return openWeb(item.url);
  if (item.project) return launch('project', { id: item.project }, { title: `${item.name} Properties`, icon: item.icon, id: `project-${item.project}` });
  if (item.app) return launch(item.app, item.data || null, item.window || {});
  if (item.text !== undefined) return launch('notepad', { text: item.text, fileId: item.fileId }, { title: `${item.name} - Notepad` });
  return message({ title: item.name, icon: 'error', text: `Windows cannot open this file:\n${item.name}` });
};
