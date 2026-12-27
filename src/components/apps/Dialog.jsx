import useWindowStore from '../../store/useWindowStore';

const Dialog = ({ windowData }) => {
  const { icon, main, text, buttons = ['OK'], resolve } = windowData.appData;
  const answer = (b) => { useWindowStore.getState().closeWindow(windowData.id); resolve?.(b); };
  return (
    <div className="col" style={{ height: '100%', background: '#fff' }} role="alertdialog" aria-label={windowData.title}>
      <div className="row grow" style={{ alignItems: main ? 'flex-start' : 'center', gap: 12, padding: '18px 14px 12px', overflow: 'auto' }}>
        {icon && <img src={`/assets/icons/w7/${icon}.svg`} alt="" width="34" height="34" />}
        <div className="text" style={{ whiteSpace: 'pre-line', lineHeight: 1.42, overflowWrap: 'anywhere' }}>
          {main && <div style={{ fontSize: 16, color: '#039', marginBottom: 6, lineHeight: 1.25 }}>{main}</div>}{text}
        </div>
      </div>
      <div className="row" style={{ justifyContent: 'flex-end', gap: 8, padding: '10px 12px', background: '#f0f0f0', borderTop: '1px solid #dfdfdf' }}>
        {buttons.map((b, i) => <button key={b} type="button" className={`btn${i ? '' : ' default'}`} autoFocus={!i} onClick={() => answer(b)}>{b}</button>)}
      </div>
    </div>
  );
};
export default Dialog;
