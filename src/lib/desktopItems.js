import { useMemo } from 'react';
import { DESKTOP_ITEMS } from '../data/files';
import useDesktopStore from '../store/useDesktopStore';

const own = (e) => (e.type === 'link' ? { ...e.link, id: e.id, name: e.name, shortcut: true, own: true } : e.type === 'folder'
  ? { id: e.id, name: e.name, icon: '/assets/icons/w7/folder.png', type: 'File folder', to: 'empty', own: true }
  : { id: e.id, name: e.name, icon: '/assets/icons/w7/txt.png', type: 'Text Document', text: e.text || '', fileId: e.id, own: true });

/** What is on the desktop right now: the built-in icons plus the visitor's own, minus the ones in the bin. */
export const useDesktopItems = () => {
  const { extra, names, binned, trash } = useDesktopStore();
  return useMemo(() => {
    const named = (i) => ({ ...i, name: names[i.id] || i.name });
    const every = [...DESKTOP_ITEMS, ...extra.map(own)].map(named);
    const full = trash.length + binned.length > 0;
    return {
      desktop: every.filter((i) => !binned.includes(i.id)).map((i) => (i.id === 'recycle-bin' ? { ...i, icon: `/assets/icons/${full ? 'recycle-bin' : 'recycle-bin-empty'}.png` } : i)),
      binned: every.filter((i) => binned.includes(i.id)),
    };
  }, [extra, names, binned, trash]);
};
