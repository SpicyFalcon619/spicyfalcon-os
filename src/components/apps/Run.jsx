import { useState } from 'react';
import useWindowStore from '../../store/useWindowStore';
import useDesktopStore from '../../store/useDesktopStore';
import { APPS } from '../../data/apps';
import { launch, message } from '../../lib/launch';
import { runEgg } from '../../lib/eggs';

const NAMES = { mspaint: 'paint', calc: 'calculator', iexplore: 'ie', taskmgr: 'task-manager', control: 'control-panel', wmplayer: 'media-player', winmine: 'minesweeper', sol: 'solitaire', spidersolitaire: 'spider', mshearts: 'hearts', shvlzm: 'hearts', chesstitans: 'chess', mahjongtitans: 'mahjong', purbleplace: 'purble', pairs: 'purble', doom2: 'doom', bckgzm: 'backgammon', chkrzm: 'checkers', pbrush: 'paint', skifree: 'ski', vicecity: 'gta', 'gta-vc': 'gta', devmgmt: 'device-manager', 'devmgmt.msc': 'device-manager', msconfig: 'system', dfrgui: 'defrag', 'desk.cpl': 'personalize', 'mmsys.cpl': 'sounds', msnmsgr: 'messenger', msn: 'messenger', solitaire: 'solitaire', explorer: 'explorer', resume: 'pdf', regedit: 'system', mblctr: 'mobility', shutdown: 'shutdown', keys: 'keys' };
export const runCommand = (text) => {
  const t = text.trim().toLowerCase().replace(/\.exe$/, '');
  if (!t) return true;
  const app = APPS[t] && !['dialog', 'project', 'copying'].includes(t) ? t : NAMES[t];
  if (t === 'osk') useDesktopStore.setState({ osk: true });
  else if (t === 'displayswitch') useDesktopStore.setState({ projector: 0 });
  else if (app) launch(app);
  else if (/^(https?:|www\.|spicy:)|\.(com|org|net|io|app|dev)\b/.test(t)) launch('ie', { url: text.trim() });
  else if (/^\\\\|^c:|^p:/.test(t)) launch('explorer', { path: t.startsWith('p') ? 'projects' : 'c' });
  else if (['doge', 'shake', 'matrix', 'nostalgia'].includes(t)) runEgg(t);
  else return false;
  return true;
};
const Run = ({ windowData }) => {
  const [text, setText] = useState('');
  const close = () => useWindowStore.getState().closeWindow(windowData.id);
  const go = () => { if (runCommand(text)) close(); else message({ title: text, icon: 'error', text: `Windows cannot find '${text}'. Make sure you typed the name correctly, and then try again.` }); };
  return (
    <form className="col" style={{ height: '100%', background: '#f0f0f0' }} onSubmit={(e) => { e.preventDefault(); go(); }}>
      <div className="grow" style={{ background: '#fff', padding: '18px 14px' }}>
        <div className="row" style={{ gap: 14, marginBottom: 18 }}><img src="/assets/icons/w7/run.png" alt="" width="34" height="34" />Type the name of a program, folder, document, or Internet resource, and Windows will open it for you.</div>
        <label className="row" style={{ gap: 12 }}>Open:<input className="field grow" autoFocus value={text} onChange={(e) => setText(e.target.value)} /></label>
      </div>
      <div className="row" style={{ justifyContent: 'flex-end', gap: 7, padding: 11 }}><button type="submit" className="btn default">OK</button><button type="button" className="btn" onClick={close}>Cancel</button><button type="button" className="btn" onClick={() => launch('explorer', { path: 'c' })}>Browse...</button></div>
    </form>
  );
};
export default Run;
