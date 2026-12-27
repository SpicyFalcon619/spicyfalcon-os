import { useEffect, useRef } from 'react';
import useWindowStore from '../../store/useWindowStore';
import useConfigStore from '../../store/useConfigStore';
import { launch } from '../../lib/launch';

const Rain = () => {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const c = el.getContext('2d');
    el.width = window.innerWidth; el.height = window.innerHeight;
    const S = 20;
    const drops = Array.from({ length: Math.ceil(el.width / S) }, () => Math.floor(Math.random() * -40));
    const glyph = () => String.fromCharCode(Math.random() < 0.8 ? 0x30A0 + Math.random() * 96 : 48 + Math.random() * 10);
    const tick = setInterval(() => {
      c.fillStyle = 'rgba(0,0,0,.07)'; c.fillRect(0, 0, el.width, el.height);
      c.font = `${S}px Consolas, monospace`;
      drops.forEach((y, i) => {
        c.fillStyle = '#0a2'; c.fillText(glyph(), i * S, (y - 1) * S);
        c.fillStyle = '#cfffd6'; c.fillText(glyph(), i * S, y * S);
        drops[i] = y * S > el.height && Math.random() > 0.96 ? 0 : y + 1;
      });
    }, 45);
    const out = () => {
      useWindowStore.getState().hideMatrix();
      const id = launch('notepad', { text: `Wake up, ${useConfigStore.getState().username}...\n\nIt was a dream. You are still in 2010,\nand there is still a class at 8:30.\n` }, { title: 'message.txt - Notepad', width: 430, height: 260 });
      setTimeout(() => useWindowStore.getState().updateWindowTitle(id, 'You have been unplugged - Notepad'), 3000);
    };
    const arm = setTimeout(() => { window.addEventListener('keydown', out, { once: true }); window.addEventListener('pointerdown', out, { once: true }); }, 700);
    return () => { clearInterval(tick); clearTimeout(arm); window.removeEventListener('keydown', out); window.removeEventListener('pointerdown', out); };
  }, []);
  return <canvas ref={ref} style={{ position: 'fixed', inset: 0, zIndex: 99980, background: '#000', cursor: 'none' }} />;
};
const MatrixScreensaver = () => (useWindowStore((s) => s.showMatrix) ? <Rain /> : null);
export default MatrixScreensaver;
