import { useEffect, useState } from 'react';
import useWindowStore from '../../store/useWindowStore';
import useDesktopStore from '../../store/useDesktopStore';

const out = () => { const w = useWindowStore.getState(); w.hideBSOD(); w.closeAll(); useDesktopStore.getState().setPower('boot'); };

const Screen = () => {
  const [pct, setPct] = useState(0);
  useEffect(() => { const t = setInterval(() => setPct((p) => Math.min(100, p + 5)), 260); return () => clearInterval(t); }, []);
  useEffect(() => { if (pct < 100) return undefined; const t = setTimeout(out, 2600); return () => clearTimeout(t); }, [pct]);
  useEffect(() => {
    const arm = setTimeout(() => { window.addEventListener('keydown', out); window.addEventListener('pointerdown', out); }, 700);
    return () => { clearTimeout(arm); window.removeEventListener('keydown', out); window.removeEventListener('pointerdown', out); };
  }, []);
  return (
    <div className="bsod" role="alert">{`A problem has been detected and this portfolio has been shut down to prevent
damage to your opinion of it.

The problem seems to be caused by the following file: SPICYFALCON.SYS

YOU_FORMATTED_THE_WRONG_DRIVE

If this is the first time you've seen this Stop error screen, you are too young
for this website. Everybody else: you know what to do. Nothing. You wait.

Check to make sure no younger cousin has touched the computer. If problems
continue, disable or remove any newly installed toolbars. Then hit the side of
the monitor, once, with confidence.

Technical information:

*** STOP: 0x00000619 (0x00000007,0x20091022,0xC0FFEE00,0xDEADBEEF)

***  SPICYFALCON.SYS - Address C0FFEE00 base at C0FFEE00, DateStamp 4ae00000

Collecting data for crash dump ...
Initializing disk for crash dump ...
Beginning dump of physical memory.
Dumping physical memory to disk:  ${String(pct).padStart(3)}
${pct === 100 ? 'Physical memory dump complete.\nContact your system admin (a cousin) or press any key to restart.' : ''}`}</div>
  );
};
const BSOD = () => (useWindowStore((s) => s.showBSOD) ? <Screen /> : null);
export default BSOD;
