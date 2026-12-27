import { useState } from 'react';
import { MenuBar } from '../shared/Menu';
import { message } from '../../lib/launch';
import { play } from '../../lib/sounds';

const I = '/assets/icons/';
// The real parts of the PC behind this portfolio, plus a few that should have drivers
const TREE = [
  ['Batteries', 'w7/config.png', [['Willpower', 'This device has reached the end of its charge cycle. (Code 31)', true], ['Microsoft ACPI-Compliant Control Method Battery']]],
  ['Disk drives', 'drive-windows.png', [['SAMSUNG MZVL2512HDJD-00BL2 (512 GB NVMe SSD)']]],
  ['Display adapters', 'computer.png', [['Intel(R) UHD Graphics'], ['NVIDIA GeForce RTX 4050 Laptop GPU']]],
  ['Human Interface Devices', 'games.png', [['Coffee-powered human', 'This device cannot start before 11:00. (Code 10)', true]]],
  ['Keyboards', 'device-manager.png', [['HID Keyboard Device (the E is getting shiny)']]],
  ['Network adapters', 'network.png', [['Bluetooth Device (Personal Area Network)'], ['Intel(R) Wi-Fi 6E AX211 160MHz'], ['Realtek PCIe GbE Family Controller']]],
  ['Processors', 'device-manager.png', [['13th Gen Intel(R) Core(TM) i7-13650HX @ 2.60GHz'], ['19 more, all of them waiting for the first one']]],
  ['Sound, video and game controllers', 'w7/sounds.png', [['Realtek High Definition Audio'], ['WebAudio synthesizer (every sound on this PC)']]],
  ['Other devices', 'w7/question.png', [['ESP32 with a plant attached', 'Windows found new hardware and it is thirsty.', true], ['Unknown device', 'Nobody has ever known what this is. It has been here since the day you bought the PC.', true]]],
];
const DeviceManager = () => {
  const [open, setOpen] = useState(() => new Set(['Batteries', 'Other devices']));
  const [on, setOn] = useState(null);
  const [scan, setScan] = useState(0);
  const flip = (n) => { const s = new Set(open); if (!s.delete(n)) s.add(n); setOpen(s); };
  const rescan = () => { play('disconnect'); setOpen(new Set()); setTimeout(() => { play('connect'); setOpen(new Set(TREE.map(([n]) => n))); setScan((n) => n + 1); }, 700); };
  const show = ([name, why]) => message({ title: `${name.slice(0, 40)} Properties`, icon: why ? 'warning' : 'info', main: name, text: `Device status:\n${why || 'This device is working properly.'}` });
  return (
    <div className="col" style={{ height: '100%' }}>
      <MenuBar menus={[['File', [{ label: 'Options', off: true }]], ['Action', [{ label: 'Scan for hardware changes', action: rescan }]], ['View', [{ label: 'Expand all', action: () => setOpen(new Set(TREE.map(([n]) => n))) }, { label: 'Collapse all', action: () => setOpen(new Set()) }]], ['Help', [{ label: 'About Device Manager', action: () => message({ title: 'Device Manager', text: 'The yellow triangle is not angry with you. It is only disappointed.' }) }]]]} />
      <div className="grow scroll" key={scan} style={{ padding: 8, overflow: 'auto' }}>
        <div className="dev"><img src={`${I}computer.png`} alt="" />SPICYFALCON-PC</div>
        {TREE.map(([name, icon, kids]) => (
          <div key={name} style={{ paddingLeft: 16 }}>
            <button type="button" className="dev" onClick={() => flip(name)} aria-expanded={open.has(name)}><svg width="9" height="9" style={{ transform: open.has(name) ? 'rotate(45deg)' : undefined }}><path d="M2 1l5 3.500L2 8z" fill={open.has(name) ? '#404040' : '#fff'} stroke="#8a8a8a" /></svg><img src={`${I}${icon}`} alt="" />{name}</button>
            {open.has(name) && kids.map((k) => <button key={k[0]} type="button" className={`dev kid${on === k[0] ? ' on' : ''}`} onClick={() => setOn(k[0])} onDoubleClick={() => show(k)}><span><img src={`${I}${icon}`} alt="" />{k[2] && <img className="bang" src={`${I}w7/warning.png`} alt="Problem" />}</span>{k[0]}</button>)}
          </div>
        ))}
      </div>
      <div className="statusbar">{on ? 'Double-click for properties' : '\u00a0'}</div>
    </div>
  );
};
export default DeviceManager;
