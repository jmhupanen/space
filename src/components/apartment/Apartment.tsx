import Desktop from '../computer/Desktop';
import { useExperience } from '../experience/store';
import Desk from './Desk';
import Room from './Room';
import { monitorWidth, monitorZ, tabletopY } from './layout';

export default function Apartment() {
  const focus = useExperience(state => state.focus);
  return (
    <>
      <Room />
      <Desk />
      <Desktop width={monitorWidth} position={[0, tabletopY, monitorZ]} onClick={event => {
        if (event.delta < 5 && !useExperience.getState().locked) focus();
      }} />
    </>
  );
}
