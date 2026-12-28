import { useEffect } from 'react';
import useWindowStore from '../../store/useWindowStore';

const Dialog = ({ windowData }) => {
  const { icon, main, text, link, buttons = ['OK'], resolve } = windowData.appData;
  const answer = (b) => { useWindowStore.getState().closeWindow(windowData.id); resolve?.(b); };
  // Y for Yes, N for No, arrows to walk between the buttons
  useEffect(() => {
    const keys = (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey || useWindowStore.getState().activeWindowId !== windowData.id) return;
      const all = [...document.querySelectorAll(`[data-win="${windowData.id}"] .btn`)];
      const at = all.indexOf(document.activeElement);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); all[(at + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length]?.focus(); return; }
      const hit = e.key.length === 1 && buttons.filter((b) => b.toLowerCase().startsWith(e.key.toLowerCase()));
      if (hit?.length === 1) { e.preventDefault(); all[buttons.indexOf(hit[0])]?.click(); }
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [buttons, windowData.id]);
  return (
    <div className="col" style={{ height: '100%', background: '#fff' }} role="alertdialog" aria-label={windowData.title}>
      <div className="row grow" style={{ alignItems: main ? 'flex-start' : 'center', gap: 12, padding: '18px 14px 12px', overflow: 'auto' }}>
        {icon && <img src={`/assets/icons/w7/${icon}.png`} alt="" width="34" height="34" />}
        <div className="text" style={{ whiteSpace: 'pre-line', lineHeight: 1.42, overflowWrap: 'anywhere' }}>
          {main && <div style={{ fontSize: 16, color: '#039', marginBottom: 6, lineHeight: 1.25 }}>{main}</div>}{text}
          {link && <div style={{ marginTop: 6 }}><a href={link} target="_blank" rel="noopener noreferrer" onClick={() => answer(null)}>{link}</a></div>}
        </div>
      </div>
      <div className="row" style={{ justifyContent: 'flex-end', gap: 8, padding: '10px 12px', background: '#f0f0f0', borderTop: '1px solid #dfdfdf' }}>
        {buttons.map((b, i) => <button key={b} type="button" className={`btn${i ? '' : ' default'}`} autoFocus={!i} onClick={() => answer(b)}>{b}</button>)}
      </div>
    </div>
  );
};
export default Dialog;
