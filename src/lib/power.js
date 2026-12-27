import useDesktopStore from '../store/useDesktopStore';
import useWindowStore from '../store/useWindowStore';
import { play } from './sounds';

/** Close everything, show the blue screen with the ring, then go on to `next`. */
export const shutDown = (text, next) => {
  play(next === 'logon' ? 'logoff' : 'shutdown');
  const desk = useDesktopStore.getState();
  desk.setPower('shutting', text);
  setTimeout(() => useWindowStore.getState().closeAll(), 300);
  setTimeout(() => desk.setPower(next), 2600);
};
