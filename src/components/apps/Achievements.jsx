import { EGGS } from '../../data/eggs';
import useEggStore from '../../store/useEggStore';
import { message } from '../../lib/launch';

const Achievements = () => {
  const { found, reset } = useEggStore();
  const n = Object.keys(found).length;
  return (
    <div className="col" style={{ height: '100%' }}>
      <div className="row" style={{ gap: 14, padding: '13px 16px', background: 'linear-gradient(#fbfdff,#dfe9f6)', borderBottom: '1px solid #a0afc3' }}>
        <img src="/assets/icons/w7/trophy.png" alt="" width="44" height="44" />
        <div className="grow"><div style={{ fontSize: 15, color: '#039', marginBottom: 6 }}>{n} of {EGGS.length} hidden things found</div><div className="progress"><i style={{ width: `${(n / EGGS.length) * 100}%` }} /></div></div>
        <button type="button" className="btn" disabled={!n} onClick={async () => { if (await message({ title: 'Hidden Things', icon: 'question', text: 'Forget everything and start hunting again?', buttons: ['Yes', 'No'] }) === 'Yes') reset(); }}>Start over</button>
      </div>
      <div className="grow" style={{ overflow: 'auto', padding: '6px 10px 12px' }}>
        {EGGS.map((e) => (
          <div key={e.id} className="cell" style={{ alignItems: 'center', gap: 12, padding: '6px 8px', opacity: found[e.id] ? 1 : 0.85 }}>
            <img src={`/assets/icons/w7/${found[e.id] ? 'trophy' : 'question'}.png`} alt={found[e.id] ? 'Found' : 'Not found yet'} width="26" height="26" style={found[e.id] ? undefined : { filter: 'grayscale(1)', opacity: 0.45 }} />
            <div className="grow"><div style={{ fontWeight: found[e.id] ? 600 : 400 }}>{found[e.id] ? e.name : 'Not found yet'}</div><div style={{ color: '#5f5f5f' }}>{e.hint}</div></div>
            {found[e.id] && <span style={{ color: '#5f5f5f' }}>{new Date(found[e.id]).toLocaleDateString('en-US')}</span>}
          </div>
        ))}
      </div>
    </div>
  );
};
export default Achievements;
