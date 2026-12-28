import { useEffect, useRef, useState } from 'react';
import useDesktopStore from '../../store/useDesktopStore';
import { press } from '../../lib/typing';
import { play } from '../../lib/sounds';

const k = (code, a, b, w) => ({ code, a, b, w });
const row = (codes, chars) => codes.map((c, i) => k(c, chars[i][0], chars[i][1]));
const letters = (s) => [...s].map((c) => k(`Key${c}`, c.toLowerCase(), c));
const ROWS = [
  [k('Escape', 'Esc'), k('Backquote', '`', '~'), ...row(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'], ['1!', '2@', '3#', '4$', '5%', '6^', '7&', '8*', '9(', '0)', '-_', '=+']), k('Backspace', 'Bksp', null, 1.7), k('Home', 'Home', null, 1.2)],
  [k('Tab', 'Tab', null, 1.5), ...letters('QWERTYUIOP'), ...row(['BracketLeft', 'BracketRight', 'Backslash'], ['[{', ']}', '\\|']), k('Delete', 'Del', null, 1.2), k('End', 'End', null, 1.2)],
  [k('CapsLock', 'Caps', null, 1.9), ...letters('ASDFGHJKL'), ...row(['Semicolon', 'Quote'], [';:', '\'"']), k('Enter', 'Enter', null, 2.1), k('F1', 'F1', null, 1.2)],
  [k('ShiftLeft', 'Shift', null, 2.4), ...letters('ZXCVBNM'), ...row(['Comma', 'Period', 'Slash'], [',<', '.>', '/?']), k('ArrowUp', '▲'), k('ShiftRight', 'Shift', null, 1.6), k('F2', 'F2', null, 1.2)],
  [k('ControlLeft', 'Ctrl', null, 1.4), k('MetaLeft', 'Win', null, 1.2), k('AltLeft', 'Alt', null, 1.2), k('Space', '', null, 6.6), k('AltRight', 'Alt', null, 1.2), k('ControlRight', 'Ctrl', null, 1.2), k('ArrowLeft', '◀'), k('ArrowDown', '▼'), k('ArrowRight', '▶')],
];
const MOD = { ShiftLeft: 'shift', ShiftRight: 'shift', ControlLeft: 'ctrl', ControlRight: 'ctrl', AltLeft: 'alt', AltRight: 'alt', MetaLeft: 'win' };

/** The On-Screen Keyboard. Its keys light up when the real ones go down, and they type into whatever has the caret. */
const Osk = () => {
  const [mods, setMods] = useState({});
  const [caps, setCaps] = useState(false);
  const [lit, setLit] = useState(() => new Set());
  const [at, setAt] = useState(null);
  const drag = useRef(null);
  const again = useRef(null);
  const close = () => useDesktopStore.setState({ osk: false });

  useEffect(() => {
    const down = (e) => { if (!e.isTrusted) return; setCaps(e.getModifierState('CapsLock')); setLit((s) => new Set(s).add(e.code)); };
    const up = (e) => { if (!e.isTrusted) return; setLit((s) => { const n = new Set(s); n.delete(e.code); return n; }); };
    const none = () => setLit(new Set());
    window.addEventListener('keydown', down, true);
    window.addEventListener('keyup', up, true);
    window.addEventListener('blur', none);
    return () => { window.removeEventListener('keydown', down, true); window.removeEventListener('keyup', up, true); window.removeEventListener('blur', none); clearInterval(again.current); };
  }, []);

  const face = (key) => { const big = !!mods.shift !== (caps && key.code.startsWith('Key')); return key.b && big ? key.b : key.a; };
  const hit = (key) => {
    if (key.code === 'CapsLock') { setCaps(!caps); return; }
    if (MOD[key.code]) {
      const m = MOD[key.code];
      if (m === 'win' && mods.win) { setMods({}); useDesktopStore.getState().toggleStart(); return; }
      setMods({ ...mods, [m]: !mods[m] });
      return;
    }
    const name = key.code === 'Space' ? ' ' : /^(Key|Digit|Back(quote|slash)|Minus|Equal|Bracket|Semicolon|Quote|Comma|Period|Slash)/.test(key.code) ? face(key) : key.code;
    press(name, mods, key.code);
    setMods({});
  };
  const start = (key) => (e) => {
    e.preventDefault(); // the caret stays where it is
    e.stopPropagation();
    if (e.button) return;
    play('click');
    hit(key);
    clearInterval(again.current);
    if (/^(Backspace|Delete|Space|Arrow|Key)/.test(key.code)) again.current = setTimeout(() => { again.current = setInterval(() => hit(key), 60); }, 480);
  };
  const stop = () => { clearTimeout(again.current); clearInterval(again.current); };

  return (
    <section
      className="osk glass" aria-label="On-Screen Keyboard" style={at ? { left: at.x, top: at.y, bottom: 'auto', transform: 'none' } : undefined}
      onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onMouseDown={(e) => e.preventDefault()} onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); }}
    >
      <header
        className="caption"
        onPointerDown={(e) => { const r = e.currentTarget.parentElement.getBoundingClientRect(); drag.current = [e.clientX - r.left, e.clientY - r.top]; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { if (drag.current) setAt({ x: Math.max(-300, Math.min(window.innerWidth - 120, e.clientX - drag.current[0])), y: Math.max(0, Math.min(window.innerHeight - 90, e.clientY - drag.current[1])) }); }}
        onPointerUp={() => { drag.current = null; }}
      >
        <span className="caption-text">On-Screen Keyboard</span>
        <div className="keys" onPointerDown={(e) => e.stopPropagation()}><button type="button" className="key x only" aria-label="Close the keyboard" onClick={close}><svg width="13" height="11" viewBox="0 0 13 11"><path d="M1 .7h3L6.500 3.400 9 .7h3L8 5.400l4.200 4.900h-3L6.500 7.300 3.800 10.300h-3L5 5.400z" fill="#fff" stroke="#4a2a28" strokeWidth=".9" strokeLinejoin="round" /></svg></button></div>
      </header>
      <div className="osk-body" onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}>
        {ROWS.map((keys, i) => (
          <div key={i} className="osk-row">
            {keys.map((key) => {
              const on = lit.has(key.code) || mods[MOD[key.code]] || (key.code === 'CapsLock' && caps);
              return (
                <button key={key.code} type="button" tabIndex={-1} aria-label={key.a || 'Space'} data-code={key.code} className={`cap${on ? ' lit' : ''}${key.b ? '' : ' word'}`} style={{ flexGrow: key.w || 1 }} onPointerDown={start(key)}>
                  {key.code === 'MetaLeft' ? <img src="/assets/icons/w7/flag.png" alt="" /> : key.b && !key.code.startsWith('Key') ? <><sup>{key.b}</sup>{key.a}</> : face(key)}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
};
export default Osk;
