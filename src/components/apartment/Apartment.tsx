import Monitor from '../computer/Monitor';
import Interactable, { type FocusInteraction } from '../interactions/Interactable';
import Desk from './Desk';
import Room from './Room';
import { monitorWidth, monitorZ, screenY, tabletopY } from './layout';

const computer: FocusInteraction = {
  prompt: 'Use computer',
  exitLabel: 'Leave computer',
  mode: 'computer',
  setView(view, aspect) {
    // The display sits 0.436 model units in front of the monitor origin.
    const distance = monitorWidth * 0.436 / 4.5 + Math.max(0.43, monitorWidth * 1.06 / aspect);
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
        <Monitor width={monitorWidth} position={[0, tabletopY, monitorZ]} />
      </Interactable>
    </>
  );
}
