import { useEffect, useState } from 'react';
import useDesktopStore from '../../store/useDesktopStore';
import { SHORTCUTS } from '../../data/shortcuts';
import { wholeKeyboard } from '../../lib/keys';

const TOTAL = SHORTCUTS.reduce((n, [, list]) => n + list.length, 0);
const Caps = ({ list, full }) => {
  const shown = list.flatMap((c) => (c !== 'W' ? [c] : full ? ['W'] : ['Ctrl', 'Alt']));
  return shown.map((c, i) => <span key={c}>{i > 0 && <i>+</i>}<kbd aria-label={c === 'W' ? 'Windows key' : undefined}>{c === 'W' ? <img src="/assets/icons/w7/flag.png" alt="" /> : { Left: '←', Right: '→', Up: '↑', Down: '↓' }[c] || c}</kbd></span>);
};

const Keys = () => {
  const { fullKeys, usedKeys } = useDesktopStore();
  const [full, setFull] = useState(() => !!document.fullscreenElement);
  useEffect(() => { const f = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  return (
    <div className="shortcuts">
      <header>
        <div className="grow">
          <h1>Put the mouse away</h1>
          <p>{fullKeys ? 'The Windows key and Alt + Tab work in here now, as they did on the real thing. Hold Esc to leave the full screen.' : 'A web page never gets to see the Windows key, so Ctrl + Alt stands in for it. In full screen, Chrome and Edge can hand over the real one.'}</p>
        </div>
        <button type="button" className="btn default" onClick={wholeKeyboard}>{full ? 'Leave full screen' : 'Use the whole keyboard'}</button>
      </header>
      <div className="shortcut-list">
        {SHORTCUTS.map(([name, list]) => (
          <section key={name}>
            <h2 className="ghead">{name}</h2>
            {list.map(([id, keys, text, instead]) => (
              <div key={id} className={`shortcut${usedKeys.includes(id) ? ' used' : ''}`}>
                <span className="combo"><Caps list={!fullKeys && instead ? instead : keys} full={fullKeys} /></span><span>{text}</span>
                <svg width="12" height="11" viewBox="0 0 10 9" aria-label={usedKeys.includes(id) ? 'Used' : undefined}><path d="M1 4.500l2.700 3L9 1" fill="none" stroke="#3a9a2c" strokeWidth="1.900" /></svg>
              </div>
            ))}
          </section>
        ))}
      </div>
      <div className="statusbar"><span>{usedKeys.length} of {TOTAL} used</span><span style={{ border: 0, boxShadow: 'none' }}>Only Paint and some of the games still want a mouse.</span></div>
    </div>
  );
};
export default Keys;
