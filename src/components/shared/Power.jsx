import { useEffect, useState } from 'react';
import useDesktopStore from '../../store/useDesktopStore';
import useConfigStore from '../../store/useConfigStore';
import { play, whenAudible } from '../../lib/sounds';

export const Flag = ({ size = 120 }) => (
  <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
    <defs>
      {[['r', '#ffb18a', '#f04e23', '#b52b0c'], ['g', '#dcf59a', '#7fba28', '#3d7d12'], ['b', '#a8e2ff', '#2a9be3', '#0b4fa0'], ['y', '#fff1a0', '#fdc21c', '#e08a00']].map(([id, a, b, c]) => (
        <radialGradient key={id} id={`fl-${id}`} cx=".45" cy=".35" r=".85"><stop offset="0" stopColor={a} /><stop offset=".55" stopColor={b} /><stop offset="1" stopColor={c} /></radialGradient>
      ))}
    </defs>
    <path d="M20 17Q34 8 49 17L43 45Q29 37 13 45z" fill="url(#fl-r)" /><path d="M53 19Q67 28 85 20L78 48Q62 55 47 47z" fill="url(#fl-g)" />
    <path d="M12 50Q28 42 42 50L36 78Q22 70 5 78z" fill="url(#fl-b)" /><path d="M46 52Q61 60 77 53L70 81Q54 88 40 80z" fill="url(#fl-y)" />
  </svg>
);

const Boot = () => (
  <>
    <div className="boot-lights">
      {[['l-r', '#ff5a2a'], ['l-g', '#86d12a'], ['l-b', '#2fa4ff'], ['l-y', '#ffcf2e']].map(([name, c]) => <i key={name} style={{ animationName: name, background: `radial-gradient(circle, #fff, ${c} 32%, transparent 70%)` }} />)}
      <div className="flag"><Flag /></div>
    </div>
    <div style={{ fontSize: 21, fontWeight: 300 }}>Starting SpicyFalcon OS</div>
    <div style={{ marginTop: 60, fontSize: 12, color: '#8a8a8a' }}>A tribute to 2009</div>
    <div className="skip">Click to skip</div>
  </>
);

const Power = () => {
  const { power, powerText } = useDesktopStore();
  const { setPower } = useDesktopStore.getState();
  const username = useConfigStore((s) => s.username);
  const [typed, setTyped] = useState(0);

  useEffect(() => {
    const timers = [];
    const later = (ms, fn) => timers.push(setTimeout(fn, ms));
    if (power === 'boot') later(2700, () => setPower('logon'));
    if (power === 'logon') { for (let i = 1; i <= 8; i++) later(350 + i * 70, () => setTyped(i)); later(1250, () => setPower('welcome')); }
    if (power === 'welcome') later(1000, () => { setPower('on'); whenAudible(() => play('startup')); });
    return () => { timers.forEach(clearTimeout); setTyped(0); };
  }, [power, setPower]);
  useEffect(() => {
    if (power !== 'sleep' && power !== 'off') return undefined;
    const wake = () => setPower(power === 'off' ? 'boot' : 'locked');
    const arm = setTimeout(() => { window.addEventListener('pointerdown', wake); window.addEventListener('keydown', wake); }, 500);
    return () => { clearTimeout(arm); window.removeEventListener('pointerdown', wake); window.removeEventListener('keydown', wake); };
  }, [power, setPower]);

  if (power === 'on') return null;
  if (power === 'boot') return <div className="power" role="dialog" aria-label="Starting" onPointerDown={() => setPower('on')}><Boot /></div>;
  if (power === 'sleep') return <div className="power" style={{ cursor: 'none' }} />;
  if (power === 'off') return <div className="power"><button type="button" aria-label="Power on" style={{ width: 66, height: 66, borderRadius: '50%', border: '1px solid #3b3b3b', background: 'radial-gradient(circle at 40% 30%, #3a3a3a, #111)', color: '#6cc6ff' }}><svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round"><path d="M13 3v10M7 6.500a9 9 0 1 0 12 0" /></svg></button><div style={{ marginTop: 20, color: '#6a6a6a', fontSize: 12 }}>It is now safe to turn on your nostalgia.</div></div>;

  const wait = power === 'welcome' ? 'Welcome' : power === 'shutting' ? powerText : null;
  const enter = () => { play('logon'); setPower('welcome'); };
  return (
    <div className="power logon">
      {power !== 'shutting' && (
        <>
          <div className="logon-pic"><img src="/assets/my-logo.png" alt="" /></div>
          <h1>{username}</h1>
        </>
      )}
      {wait ? <div className="logon-wait"><span className="ring" />{wait}</div> : (
        <div className="logon-pass">
          <span>{power === 'locked' ? <em style={{ letterSpacing: 0, color: '#777', fontSize: 12 }}>No password needed</em> : '●'.repeat(typed)}</span>
          <button type="button" className="logon-go" aria-label="Log on" autoFocus onClick={enter}><svg width="15" height="13"><path d="M0 5h8V1l7 5.500L8 12V8H0z" fill="#fff" /></svg></button>
        </div>
      )}
      <div className="logon-brand"><Flag size={30} />SpicyFalcon OS<small style={{ fontSize: 13, alignSelf: 'flex-start' }}>Ultimate</small></div>
      {power === 'locked' && <button type="button" className="logon-off" aria-label="Shut down" onClick={() => setPower('off')}><svg width="15" height="15" fill="none" stroke="#fff" strokeWidth="2"><path d="M7.500 1v6M4 3a5.300 5.300 0 1 0 7 0" /></svg></button>}
    </div>
  );
};
export default Power;
