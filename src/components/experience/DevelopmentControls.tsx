import { useControls } from 'leva';
import Environment from './Environment';
import Lighting from './Lighting';
import { useExperience } from './store';

export default function DevelopmentControls() {
  const { ambient, keyLight, background, grid } = useControls('Scene', {
    ambient: { value: 2, min: 0, max: 5, step: 0.1 },
    keyLight: { value: 2.5, min: 0, max: 8, step: 0.1 },
    background: '#171d2a',
    grid: false,
    orbit: { value: false, onChange: (orbit: boolean) => useExperience.setState({ orbit }) },
  }, { collapsed: true });

  return (
    <>
      <Environment background={background} grid={grid} />
      <Lighting ambient={ambient} keyLight={keyLight} />
    </>
  );
}
