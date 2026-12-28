import { useEffect, useRef, useState } from 'react';
import useDesktopStore from '../../store/useDesktopStore';
import useWindowStore from '../../store/useWindowStore';
import useConfigStore from '../../store/useConfigStore';
import { iconOf } from '../../data/apps';
import { choose } from '../../lib/keys';
import { message } from '../../lib/launch';
import { play } from '../../lib/sounds';
import Thumb from './Thumb';

/* ---------- Alt + Tab ---------- */
export const Switcher = () => {
  const { list, at } = useDesktopStore((s) => s.switcher);
  const windows = useWindowStore((s) => s.windows);
  const wallpaper = useConfigStore((s) => s.wallpaper);
  const chosen = list[at];
  const row = useRef(null);
  // Wait on one and Windows shows you where it is
  useEffect(() => {
    const { setPeek } = useWindowStore.getState();
    const t = setTimeout(() => setPeek(chosen), 650);
    row.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    return () => clearTimeout(t);
  }, [chosen]);
  const title = chosen === 'desktop' ? 'Desktop' : windows.find((w) => w.id === chosen)?.title;
  return (
    <div className="switcher glass" role="dialog" aria-label="Switch between windows" onPointerDown={(e) => e.stopPropagation()}>
      <div className="switcher-title clip" aria-live="polite">{title}</div>
      <div className="switcher-row" ref={row}>
        {list.map((id, i) => {
          const w = windows.find((x) => x.id === id);
          return (
            <button key={id} type="button" tabIndex={-1} aria-label={w?.title || 'Desktop'} className={`switch-card${i === at ? ' on' : ''}`} onClick={() => choose(id)} onPointerMove={() => i !== at && useDesktopStore.setState((s) => (s.switcher ? { switcher: { ...s.switcher, at: i } } : s))}>
              {w ? <><Thumb id={id} width={148} height={96} /><img src={iconOf(w)} alt="" /></> : <span className="switch-desk" style={wallpaper.startsWith('#') ? { background: wallpaper } : { backgroundImage: `url("${wallpaper}")` }} />}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ---------- Windows key + P ---------- */
const MODES = [
  ['Computer only', ['on']],
  ['Duplicate', ['on', 'on over']],
  ['Extend', ['on', 'on beside']],
  ['Projector only', ['off', 'on over']],
];
const SAID = {
  1: ['Duplicate', 'The class can see your screen now', 'There is no projector, but close the group chat anyway. It is a good habit.'],
  2: ['Extend', 'Your desktop goes on to the right', 'Windows will open over there from now on, where nobody can see them, until the presentation is over.'],
};
export const Projector = () => {
  const at = useDesktopStore((s) => s.projector);
  const [dark, setDark] = useState(false);
  const pick = (i) => {
    if (i !== 3) useDesktopStore.setState({ projector: null });
    if (SAID[i]) { play('connect'); message({ title: SAID[i][0], main: SAID[i][1], text: SAID[i][2], sound: 'none' }); }
    if (i === 3) {
      play('disconnect');
      setDark(true);
      setTimeout(() => { useDesktopStore.setState({ projector: null }); play('connect'); message({ title: 'Projector only', main: 'No signal', text: 'Somebody has the adapter. Nobody knows who. The first ten minutes of the lecture are for finding out.', sound: 'none' }); }, 3000);
    }
  };
  useEffect(() => { const f = () => pick(useDesktopStore.getState().projector); window.addEventListener('project', f); return () => window.removeEventListener('project', f); });
  if (dark) return <div className="no-signal"><span>NO SIGNAL</span></div>;
  return (
    <div className="projector glass" role="dialog" aria-label="Projector" onPointerDown={(e) => e.stopPropagation()}>
      {MODES.map(([name, screens], i) => (
        <button key={name} type="button" tabIndex={-1} className={at === i ? 'on' : ''} onPointerMove={() => at !== i && useDesktopStore.setState({ projector: i })} onClick={() => pick(i)}>
          <span className="screens">{screens.map((c) => <img key={c} src="/assets/icons/w7/desktop.png" alt="" className={c} />)}</span>{name}
        </button>
      ))}
    </div>
  );
};

/* ---------- The ring beside the pointer while something starts ---------- */
export const Busy = () => {
  const busy = useDesktopStore((s) => s.busy);
  const [on, setOn] = useState(false);
  const ref = useRef(null);
  const at = useRef([-60, -60]);
  useEffect(() => {
    const place = () => { if (ref.current) ref.current.style.transform = `translate(${at.current[0] + 13}px, ${at.current[1] + 3}px)`; };
    const move = (e) => { if (e.pointerType === 'mouse') { at.current = [e.clientX, e.clientY]; place(); } };
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerdown', move, true);
    return () => { window.removeEventListener('pointermove', move, true); window.removeEventListener('pointerdown', move, true); };
  }, []);
  useEffect(() => {
    if (!busy) return undefined;
    const show = setTimeout(() => setOn(true), 0);
    const hide = setTimeout(() => setOn(false), 750);
    return () => { clearTimeout(show); clearTimeout(hide); };
  }, [busy]);
  return on ? <div className="busy" ref={(n) => { ref.current = n; if (n) n.style.transform = `translate(${at.current[0] + 13}px, ${at.current[1] + 3}px)`; }}><span className="ring blue" /></div> : null;
};

/** The brightness slider of the Mobility Center, on a page that cannot touch the real one. */
export const Dim = () => {
  const bright = useDesktopStore((s) => s.bright);
  return bright < 100 ? <div className="dim" style={{ opacity: ((100 - bright) / 100) * 0.72 }} /> : null;
};
