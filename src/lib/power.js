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

const to = (power) => () => useDesktopStore.getState().setPower(power);
/** Every way to leave, as the Start menu names them */
export const POWER = {
  off: ['Shut down', () => shutDown('Shutting down...', 'off')],
  restart: ['Restart', () => shutDown('Shutting down...', 'boot')],
  logoff: ['Log off', () => shutDown('Logging off...', 'logon')],
  lock: ['Lock', to('locked')],
  sleep: ['Sleep', to('sleep')],
};
