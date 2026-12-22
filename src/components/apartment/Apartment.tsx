import Desktop from '../computer/Desktop';
import Interactable, { type FocusInteraction } from '../interactions/Interactable';
import Desk from './Desk';
import Room from './Room';
import { monitorWidth, monitorZ, screenY, tabletopY } from './layout';

const computer: FocusInteraction = {
  prompt: 'Use computer',
  exitLabel: 'Leave computer',
  mode: 'computer',
  setView(view, aspect) {
    const distance = Math.min(3.4, Math.max(0.59, monitorWidth * 1.25 / aspect));
    view.position.set(0, screenY, monitorZ + distance);
    view.quaternion.identity();
  },
};

export default function Apartment() {
  return (
    <>
      <Room />
      <Desk />
      <Interactable interaction={computer}>
        <Desktop width={monitorWidth} position={[0, tabletopY, monitorZ]} />
      </Interactable>
    </>
  );
}
