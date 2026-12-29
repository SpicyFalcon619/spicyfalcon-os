// Where a visitor who has the games of Windows 7 hands them over, so that the real programs open instead of the ones made here
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import useConfigStore from '../../store/useConfigStore';
import useWindowStore from '../../store/useWindowStore';
import { APPS } from '../../data/apps';
import { launch } from '../../lib/launch';
import { play } from '../../lib/sounds';
import { PROGRAMS, forgetGames, loadGames, ownGames, setGames, watchGames } from '../../lib/ownGames';

const FOLDER = 'C:\\Program Files\\Microsoft Games';

const OriginalGames = ({ windowData }) => {
  const { originals, set } = useConfigStore();
  const own = useSyncExternalStore(watchGames, ownGames);
  const [said, setSaid] = useState('');
  const [busy, setBusy] = useState(null);
  const input = useRef(null);
  useEffect(() => { loadGames(); }, []);
  const some = Object.keys(own).length > 0;
  const chosen = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    setSaid('');
    const { found, failed } = await setGames(files, setBusy);
    setBusy(null);
    if (found.length) { set({ originals: true }); play('ding'); } else play('error');
    setSaid(found.length ? `${found.length === 1 ? '1 game is' : `${found.length} games are`} ready.${failed.length ? ` Could not use: ${failed.map((a) => APPS[a].title).join(', ')}.` : ''}`
      : failed.length ? `Could not use: ${failed.map((a) => APPS[a].title).join(', ')}. The 64-bit version is needed.` : 'None of the games is in that folder. Look for the one that holds Solitaire, Chess and the others.');
  };
  return (
    <div className="sheet">
      <div className="tabs"><button type="button" className="on">Games</button></div>
      <div className="tab-page col original-games" style={{ gap: 10 }}>
        <p>The games in this Windows were made for this site. If you have the ones that came with Windows 7, the real programs can run here instead.</p>
        <p>On a 64-bit Windows 7 they are in <span className="text">{FOLDER}</span>. Choose that folder. It stays in this browser and is not sent anywhere.</p>
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="btn" disabled={!!busy} onClick={() => input.current.click()}>Choose the folder...</button>
          <span role="status" className="grow">{busy ? `Reading ${APPS[busy].title}...` : said}</span>
          <input ref={input} type="file" webkitdirectory="" multiple hidden aria-label="Games folder" onChange={chosen} />
        </div>
        <ul>{Object.keys(PROGRAMS).map((app) => (
          <li key={app}><button type="button" onDoubleClick={() => launch(app)} onKeyDown={(e) => e.key === 'Enter' && launch(app)}><img src={APPS[app].icon} alt="" width="24" height="24" /><span className="grow">{APPS[app].title}</span><span className={own[app] ? 'yes' : ''}>{own[app] ? (originals ? 'Original' : 'Original, not in use') : 'Made for this site'}</span></button></li>
        ))}</ul>
        <label className="row" style={{ gap: 6 }}><input type="checkbox" checked={some && originals} disabled={!some} onChange={(e) => set({ originals: e.target.checked })} />Play the originals</label>
        <p className="soft">They need a computer with a recent Chrome or Edge and 8 GB of memory. The first start downloads the part that runs them.{some && <> <button type="button" className="linky" onClick={() => { forgetGames(); setSaid(''); }}>Remove my games from this browser</button></>}</p>
      </div>
      <div className="sheet-foot"><button type="button" className="btn default" onClick={() => useWindowStore.getState().closeWindow(windowData.id)}>OK</button></div>
    </div>
  );
};
export default OriginalGames;
