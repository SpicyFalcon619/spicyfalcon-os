import useConfigStore from '../store/useConfigStore';
import { play, whenAudible } from './sounds';

let timer = null;
/** The little "ding" that tells you how loud it is now. Waits until the slider has come to rest. */
export const sampleVolume = (wait = 140) => { clearTimeout(timer); timer = setTimeout(() => whenAudible(() => play('ding')), wait); };

export const nudgeVolume = (step) => {
  const { volume, muted, setVolume } = useConfigStore.getState();
  setVolume(Math.max(0, Math.min(100, (muted ? 0 : volume) + step)));
  sampleVolume();
};
