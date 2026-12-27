import { useCallback, useEffect, useRef, useState } from 'react';
import { MenuBar } from '../shared/Menu';
import useWindowStore from '../../store/useWindowStore';
import { message } from '../../lib/launch';
import { play } from '../../lib/sounds';
import { find } from '../../store/useEggStore';

const show = (n) => (Number.isFinite(n) ? String(Number(n.toPrecision(15))) : 'Cannot divide by zero');
const DO = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b };
const SIGN = { '*': '×', '/': '÷', '-': '−', '+': '+' };
const JOKES = {
  5318008: 'Now turn the screen upside down.\n\nYou are not twelve any more. And yet.', 80085: 'Every calculator has seen this one.',
  1337: 'You typed 1337. Respect, from 2004.', 42: null, 619: 'That is the number of this PC. Booyaka.',
};
const KEYS = [
  ['MC', 'MR', 'MS', 'M+', 'M−'], ['←', 'CE', 'C', '±', '√'], ['7', '8', '9', '/', '%'], ['4', '5', '6', '*', '1/x'], ['1', '2', '3', '-', '='], ['0', '.', '+'],
];

const Calculator = ({ windowData }) => {
  const [s, setS] = useState({ now: '0', left: null, op: null, line: '', fresh: true, mem: 0, last: null });
  const front = useWindowStore((w) => w.activeWindowId === windowData.id);
  const root = useRef(null);
  const press = useCallback((k) => setS((o) => {
    const n = parseFloat(o.now);
    if (/^\d$/.test(k)) return { ...o, now: o.fresh || o.now === '0' ? k : o.now.length < 16 ? o.now + k : o.now, fresh: false };
    if (k === '.') return { ...o, now: o.fresh ? '0.' : o.now.includes('.') ? o.now : `${o.now}.`, fresh: false };
    if (DO[k]) {
      const r = o.op && !o.fresh ? DO[o.op](o.left, n) : n;
      return { ...o, now: show(r), left: r, op: k, line: o.fresh && o.op ? `${o.line.slice(0, -2)}${SIGN[k]} ` : `${o.line}${show(n)} ${SIGN[k]} `, fresh: true, last: null };
    }
    if (k === '=') {
      const op = o.op || o.last?.[0];
      if (!op) return { ...o, fresh: true };
      const b = o.op ? n : o.last[1];
      const r = DO[op](o.op ? o.left : n, b);
      return { ...o, now: show(r), left: null, op: null, line: '', fresh: true, last: [op, b] };
    }
    const one = { '±': -n, '√': Math.sqrt(n), '1/x': 1 / n, '%': ((o.left ?? 0) * n) / 100 }[k];
    if (one !== undefined) return { ...o, now: k === '√' && n < 0 ? 'Invalid input' : show(one), fresh: k !== '±' && k !== '%' };
    if (k === 'C') return { ...o, now: '0', left: null, op: null, line: '', fresh: true, last: null };
    if (k === 'CE') return { ...o, now: '0', fresh: true };
    if (k === '←') return o.fresh ? o : { ...o, now: o.now.length > 1 ? o.now.slice(0, -1) : '0' };
    if (k === 'MC') return { ...o, mem: 0 };
    if (k === 'MR') return { ...o, now: show(o.mem), fresh: true };
    if (k === 'MS') return { ...o, mem: n, fresh: true };
    if (k === 'M+') return { ...o, mem: o.mem + n, fresh: true };
    if (k === 'M−') return { ...o, mem: o.mem - n, fresh: true };
    return o;
  }), []);

  useEffect(() => {
    if (!front) return undefined;
    const keys = (e) => {
      const k = { Enter: '=', Backspace: '←', Delete: 'CE', x: '*', ',': '.' }[e.key] || e.key;
      if (/^[\d.+\-*/=%]$|^←$|^CE$/.test(k) && !e.ctrlKey) { e.preventDefault(); press(k); }
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [front, press]);
  const { now } = s;
  useEffect(() => {
    if (JOKES[now] === undefined || !JOKES[now]) return undefined;
    const t = setTimeout(() => { find('calc'); message({ title: 'Calculator', text: JOKES[now] }); }, 700);
    return () => clearTimeout(t);
  }, [now]);

  const key = (k, span) => (
    <button
      key={k} type="button" aria-label={k} onClick={() => press(k)} className={`ck${/^[\d.]$/.test(k) ? ' num' : ''}`}
      style={{ gridColumn: k === '0' ? 'span 2' : undefined, gridRow: k === '=' ? 'span 2' : undefined, ...span }}
    >{SIGN[k] || k}</button>
  );
  return (
    <div ref={root} className="col" style={{ height: '100%', background: '#d9e4f1' }}>
      <MenuBar menus={[
        ['View', [{ label: 'Standard', mark: 'dot' }, { label: 'Scientific', off: true }, { label: 'Programmer', action: () => message({ title: 'Calculator', text: 'You are a programmer. You were going to open a terminal anyway.' }) }]],
        ['Edit', [{ label: 'Copy', short: 'Ctrl+C', action: () => navigator.clipboard?.writeText(now).catch(() => {}) }]],
        ['Help', [{ label: 'About Calculator', action: () => { play('ding'); message({ title: 'About Calculator', main: 'Calculator', text: 'It has seen things. Mostly the same number, upside down.' }); } }]],
      ]} />
      <div className="col grow" style={{ padding: '9px 10px 10px', gap: 8 }}>
        <div className="calc-face"><small className="clip">{s.line}&nbsp;</small><div className="row"><span style={{ fontSize: 11 }}>{s.mem ? 'M' : ''}</span><b className="text" style={{ fontSize: now.length > 12 ? 14 : 21 }}>{now}</b></div></div>
        <div className="calc-keys">{KEYS.flat().map((k) => key(k))}</div>
      </div>
      <style>{`
        .calc-face { height: 50px; border: 1px solid #8e9cb0; border-radius: 3px; background: linear-gradient(#fff, #e7f0fb 60%, #f7fbff); padding: 3px 6px; text-align: right; }
        .calc-face small { display: block; color: #555; font-size: 11px; height: 14px; }
        .calc-face .row { justify-content: space-between; height: 27px; }
        .calc-face b { font-weight: 400; }
        .calc-keys { flex: 1; display: grid; grid-template-columns: repeat(5, 1fr); gap: 5px; }
        .ck { border: 1px solid #93a5bc; border-radius: 3px; background: linear-gradient(#f3f8fd, #dfe9f5 48%, #cfdcec 52%, #dce8f5); box-shadow: inset 0 0 0 1px rgba(255,255,255,.7); padding: 0; }
        .ck.num { background: linear-gradient(#fff, #f4f8fd 48%, #e6eef8 52%, #f3f8fd); font-size: 14px; }
        .ck:hover { border-color: #c98f1f; background: linear-gradient(#fff7dc, #ffeaa0 48%, #ffd353 52%, #ffe795); }
        .ck:active { background: linear-gradient(#e8c875, #f3b53a 52%, #f7d17a); }
      `}</style>
    </div>
  );
};
export default Calculator;
