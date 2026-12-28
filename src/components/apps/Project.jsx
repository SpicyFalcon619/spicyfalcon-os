import { useState } from 'react';
import useWindowStore from '../../store/useWindowStore';
import { portfolioData } from '../../data/portfolioData';
import { openWeb } from '../../lib/launch';
import { play } from '../../lib/sounds';

/** A project, shown the way Windows shows a file: its Properties. */
const Project = ({ windowData }) => {
  const p = portfolioData.projects.find((x) => x.id === windowData.appData.id);
  const [tab, setTab] = useState('General');
  const open = (url) => { play('click'); openWeb(url); };
  const code = p.repoLink || (/github\.com/.test(p.link) ? p.link : null);
  const live = /github\.com/.test(p.link) ? null : p.link;
  return (
    <div className="sheet">
      <div className="tabs">{['General', 'Details'].map((t) => <button key={t} type="button" className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>
      <div className="tab-page text" style={{ lineHeight: 1.55 }}>
        <div className="row" style={{ gap: 14, paddingBottom: 12, borderBottom: '1px solid #ddd', marginBottom: 12 }}><img src={p.icon} alt="" width="40" height="40" style={{ objectFit: 'contain' }} /><div><div style={{ fontSize: 16 }}>{p.name}</div><div style={{ color: '#555' }}>{p.type}</div></div></div>
        {tab === 'General' ? (
          <>
            <p style={{ fontSize: 13 }}>{p.description}</p>
            {p.extra && <p style={{ margin: '12px 0 0', padding: '9px 11px', background: '#f4f8fd', border: '1px solid #cfdcec' }}>{p.extra}</p>}
          </>
        ) : (
          <table style={{ borderSpacing: '0 7px' }}><tbody>
            {[['Built with', p.tags.join(', ')], ['Live at', live], ['Source', code]].filter(([, v]) => v).map(([k, v]) => <tr key={k}><td style={{ width: 90, color: '#555', verticalAlign: 'top' }}>{k}:</td><td style={{ overflowWrap: 'anywhere' }}>{/^http/.test(v) ? <button type="button" className="linky" onClick={() => open(v)}>{v}</button> : v}</td></tr>)}
          </tbody></table>
        )}
      </div>
      <div className="sheet-foot">
        {live && <button type="button" className="btn default" onClick={() => open(live)}>Open the site</button>}
        {code && <button type="button" className={`btn${live ? '' : ' default'}`} onClick={() => open(code)}>Source code</button>}
        <button type="button" className="btn" onClick={() => useWindowStore.getState().closeWindow(windowData.id)}>Close</button>
      </div>
    </div>
  );
};
export default Project;
