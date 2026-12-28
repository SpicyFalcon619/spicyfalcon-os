import useWindowStore from './store/useWindowStore';
import Window from './components/window/Window';
import Desktop from './components/desktop/Desktop';
import BSOD from './components/shared/BSOD';
import MatrixScreensaver from './components/shared/MatrixScreensaver';
import Saver from './components/shared/Saver';

const App = () => {
  const windows = useWindowStore((state) => state.windows);
  return (
    <>
      <Desktop>{windows.map((win) => <Window key={win.id} win={win} />)}</Desktop>
      <BSOD />
      <MatrixScreensaver />
      <Saver />
    </>
  );
};
export default App;
