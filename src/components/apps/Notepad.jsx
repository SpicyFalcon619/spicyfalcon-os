import { useEffect, useRef, useState } from 'react';
import { MenuBar } from '../shared/Menu';
import useWindowStore from '../../store/useWindowStore';
import useDesktopStore from '../../store/useDesktopStore';
import { launch, message } from '../../lib/launch';

const Notepad = ({ windowData }) => {
  const { text: first = '', fileId } = windowData.appData || {};
  const [text, setText] = useState(first);
  const [wrap, setWrap] = useState(true);
  const [status, setStatus] = useState(false);
  const [big, setBig] = useState(false);
  const [pos, setPos] = useState([1, 1]);
  const [file, setFile] = useState(fileId);
  const box = useRef(null);
  const name = windowData.title.replace(/ - Notepad$/, '');
  useEffect(() => { if (windowData.title === 'Notepad') useWindowStore.getState().updateWindowTitle(windowData.id, 'Untitled - Notepad'); }, [windowData.id, windowData.title]);

  const save = () => {
    const desk = useDesktopStore.getState();
    if (file) { desk.saveFile(file, text); return; }
    const title = `${(text.trim().split('\n')[0] || 'Untitled').slice(0, 24).replace(/[\\/:*?"<>|]/g, '').trim() || 'Untitled'}.txt`;
    setFile(desk.addFile('text', title, text));
    useWindowStore.getState().updateWindowTitle(windowData.id, `${title} - Notepad`);
    desk.notify({ title: 'Saved to the desktop', text: `${title} is on the desktop of this browser.`, icon: '/assets/icons/w7/txt.png' });
  };
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    a.download = name.endsWith('.txt') ? name : 'Untitled.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const insert = (s) => { const { selectionStart: a, selectionEnd: b } = box.current; setText(text.slice(0, a) + s + text.slice(b)); setTimeout(() => { box.current.focus(); box.current.setSelectionRange(a + s.length, a + s.length); }); };
  const copy = () => { const { selectionStart: a, selectionEnd: b } = box.current; navigator.clipboard?.writeText(text.slice(a, b) || text).catch(() => {}); };
  const where = (e) => { const lines = e.target.value.slice(0, e.target.selectionStart).split('\n'); setPos([lines.length, lines.at(-1).length + 1]); };

  return (
    <div className="col" style={{ height: '100%' }}>
      <MenuBar menus={[
        ['File', [{ label: 'New', short: 'Ctrl+N', action: () => launch('notepad') }, { label: 'Save', short: 'Ctrl+S', action: save }, { label: 'Save to my computer...', action: download }, '-', { label: 'Print...', off: true }, '-', { label: 'Exit', action: () => useWindowStore.getState().closeWindow(windowData.id) }]],
        ['Edit', [{ label: 'Undo', short: 'Ctrl+Z', action: () => { box.current.focus(); document.execCommand('undo'); } }, '-', { label: 'Copy', short: 'Ctrl+C', action: copy }, { label: 'Select All', short: 'Ctrl+A', action: () => { box.current.focus(); box.current.select(); } }, { label: 'Time/Date', short: 'F5', action: () => insert(new Date().toLocaleString('en-US')) }]],
        ['Format', [{ label: 'Word Wrap', mark: wrap && 'check', action: () => setWrap(!wrap) }, { label: 'Large font', mark: big && 'check', action: () => setBig(!big) }]],
        ['View', [{ label: 'Status Bar', mark: status && 'check', action: () => setStatus(!status) }]],
        ['Help', [{ label: 'About Notepad', action: () => message({ title: 'About Notepad', main: 'Notepad', text: 'Still the fastest way to write something down.' }) }]],
      ]} />
      <textarea
        ref={box} autoFocus value={text} spellCheck="false" aria-label={name} wrap={wrap ? 'soft' : 'off'}
        onChange={(e) => { setText(e.target.value); where(e); }} onSelect={where}
        onKeyDown={(e) => { if (e.ctrlKey && e.key === 's') { e.preventDefault(); save(); } if (e.key === 'F5') { e.preventDefault(); insert(new Date().toLocaleString('en-US')); } }}
        className="text grow" style={{ border: 0, resize: 'none', padding: '2px 4px', font: `${big ? 18 : 14}px/1.3 Consolas, "Lucida Console", monospace`, overflow: 'auto', overflowY: 'scroll' }}
      />
      {status && <div className="statusbar" style={{ justifyContent: 'flex-end' }}><span>Ln {pos[0]}, Col {pos[1]}</span></div>}
    </div>
  );
};
export default Notepad;
