import { useEffect, useRef, useState } from 'react';
import useWindowStore from '../../store/useWindowStore';
import useConfigStore, { barRoom } from '../../store/useConfigStore';
import { APPS } from '../../data/apps';
import { launch } from '../../lib/launch';
import { heardElsewhere, loudFor } from '../../lib/sounds';

let running = null; // each one is a small Windows of its own and takes about 2.5 GB of memory, so only one at a time

// What the inside of the window measures when a game opens. Chess Titans comes in a size of its own.
const SHAPE = { any: [860, 640], minesweeper: [640, 660], chess: [800, 515], purble: [860, 660] };
/** Gives a window the size that makes its inside `width` by `height`, where the screen allows it */
const reshape = (patchWindow, id, frame, width, height, centre) => {
  const w = useWindowStore.getState().windows.find((x) => x.id === id);
  if (!w || !frame || w.isMaximized || w.snap) return;
  const most = [window.innerWidth - 16, window.innerHeight - barRoom() - 16];
  const next = { width: Math.min(most[0], width + w.width - frame.clientWidth), height: Math.min(most[1], height + w.height - frame.clientHeight) };
  if (centre) next.resizable = true;
  next.x = Math.max(4, Math.min(w.x + Math.round((w.width - next.width) / 2), window.innerWidth - next.width - 4));
  next.y = Math.max(4, Math.min(w.y, window.innerHeight - barRoom() - next.height - 4));
  patchWindow(id, next);
};
/**
 * A game that came with Windows 7: the visitor's own copy of the real program. It runs in public/win7/play.html, a page
 * of its own inside this window, because it needs shared memory and the rest of the site must not. That page reads the
 * files from this browser itself and only sends word back.
 */
const OriginalGame = ({ windowData, app }) => {
  const frame = useRef(null);
  const [other] = useState(() => running);
  const [state, setState] = useState(other ? { failed: `${APPS[other].title} is open. Close it first: each original game needs about 2.5 GB of memory.` } : { step: 'Starting', part: null });
  useEffect(() => { if (other) return undefined; running = app; return () => { running = null; }; }, [app, other]);
  const active = useWindowStore((s) => s.activeWindowId === windowData.id);
  const { closeWindow, focusWindow, patchWindow } = useWindowStore.getState();
  const { volume, muted, mix } = useConfigStore();
  const silent = useRef(0);
  const ready = state === null;
  const id = windowData.id;

  // The window opens in the shape that suits the original
  useEffect(() => { const [width, height] = SHAPE[app] || SHAPE.any; reshape(patchWindow, id, frame.current, width, height, true); }, [app, id, patchWindow]);
  // The X is the game's own X: it may ask whether to keep the game in progress. Pressed again, the window closes regardless.
  useEffect(() => {
    if (!ready) return undefined;
    let asked = 0;
    patchWindow(id, { ask: () => {
      if (Date.now() - asked < 8000) return false;
      asked = Date.now();
      focusWindow(id);
      frame.current?.contentWindow?.postMessage({ close: true }, window.location.origin);
      return true;
    } });
    return () => patchWindow(id, { ask: null });
  }, [ready, id, patchWindow, focusWindow]);
  useEffect(() => {
    const hear = (e) => {
      if (e.source !== frame.current?.contentWindow || e.origin !== window.location.origin || !e.data?.win7) return;
      const { win7, ...more } = e.data;
      silent.current = 0;
      if (win7 === 'step') setState(more);
      else if (win7 === 'ready') setState(null);
      else if (win7 === 'level') heardElsewhere(more.level);
      else if (win7 === 'beat') setState((s) => (s?.lost ? null : s)); // only busy after all
      else if (win7 === 'failed') setState({ failed: more.why });
      else if (win7 === 'size') reshape(patchWindow, id, frame.current, more.width, more.height);
      else if (win7 === 'closed') { patchWindow(id, { ask: null }); closeWindow(id); }
      else if (win7 === 'touched') focusWindow(id);
    };
    window.addEventListener('message', hear);
    return () => window.removeEventListener('message', hear);
  }, [id, closeWindow, focusWindow, patchWindow]);
  // The game's page is a process of its own. Without enough memory the browser ends that one, and nobody is told.
  useEffect(() => {
    if (other) return undefined;
    const t = setInterval(() => { silent.current += 1; if (silent.current === 12) setState((s) => (s?.failed ? s : { lost: true, failed: 'The game stopped answering. It needs about 2.5 GB of free memory: close some programs or tabs and open it again.' })); }, 2000);
    return () => clearInterval(t);
  }, [other]);
  useEffect(() => { if (active && ready) frame.current?.focus(); }, [active, ready]);
  useEffect(() => { frame.current?.contentWindow?.postMessage({ loud: loudFor('games') }, window.location.origin); }, [volume, muted, mix, ready]);

  const useMade = () => { useConfigStore.getState().set({ originals: false }); closeWindow(id); setTimeout(() => launch(app), 260); };
  return (
    <div className="stage original">
      <iframe ref={frame} src={other ? undefined : `/win7/play.html?game=${app}`} title={APPS[app].title} allow="autoplay; fullscreen; gamepad; cross-origin-isolated" />
      {state && (
        <div className="original-wait" role="status">
          <img src={APPS[app].icon} alt="" width="48" height="48" />
          <b>{APPS[app].title}</b>
          {state.failed ? <><p>{state.failed}</p><button type="button" className="btn" onClick={useMade}>Play the other version</button></>
            : <><div className={`progress${state.part == null ? ' marquee' : ''}`} aria-hidden="true"><i style={state.part == null ? undefined : { width: `${Math.round(state.part * 100)}%` }} /></div><span>{state.step}{state.of ? ` (${state.of})` : ''}</span></>}
        </div>
      )}
    </div>
  );
};
export default OriginalGame;
