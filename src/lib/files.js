import useDesktopStore from '../store/useDesktopStore';
import { launch, message } from './launch';
import { play } from './sounds';

const FIELDS = ['icon', 'type', 'app', 'data', 'url', 'project', 'to', 'size'];

/** Remember files for Paste. What cannot travel (things with a secret inside) says so when it is pasted. */
export const copyFiles = (items) => {
  const list = items.filter((i) => i && i.id !== 'recycle-bin');
  if (!list.length) return false;
  useDesktopStore.setState({ clip: list.map((i) => ({ name: i.name, text: i.text, folder: i.type === 'File folder' && (i.own || !i.to), locked: !!(i.egg || i.run || i.total), link: Object.fromEntries(FIELDS.filter((f) => i[f] !== undefined).map((f) => [f, i[f]])) })) });
  return true;
};

/** Paste onto the desktop, with the famous window that cannot tell the time. */
export const pasteFiles = async () => {
  const { clip } = useDesktopStore.getState();
  if (!clip?.length) { play('ding'); return; }
  const locked = clip.filter((c) => c.locked);
  const free = clip.filter((c) => !c.locked);
  if (free.length) await new Promise((done) => { launch('copying', { names: free.map((c) => c.name), resolve: done }); }).then((ok) => { if (ok) useDesktopStore.getState().addCopies(free); });
  if (locked.length) message({ title: 'Copy File', icon: 'error', main: `Cannot copy ${locked.length > 1 ? `${locked.length} items` : locked[0].name}`, text: 'Access is denied. Whatever is in there wants to be opened where it is.' });
};
export const deny = (name) => message({ title: 'Destination Folder Access Denied', icon: 'shield', main: 'You need permission to copy to this folder', text: `Only SpicyFalcon can put things in ${name}.\nYour own desktop is yours, though. Paste it there.`, buttons: ['OK'] });
