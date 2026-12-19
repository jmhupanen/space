import { lazy, Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import Apartment from '../apartment/Apartment';
import KeyboardControls from '../interactions/KeyboardControls';
import Player from '../player/Player';
import ExperienceUI from '../ui/ExperienceUI';
import SceneBoundary from '../ui/SceneBoundary';
import Environment from './Environment';
import Lighting from './Lighting';
import { useExperience } from './store';

const Studio = import.meta.env.DEV
  ? lazy(() => import('./DevelopmentControls'))
  : () => <><Environment /><Lighting /></>;

const Panel = import.meta.env.DEV
  ? lazy(() => import('leva').then(({ Leva }) => ({ default: Leva })))
  : null;

function Scene() {
  // This effect runs once all suspended scene assets have committed.
  useEffect(() => useExperience.getState().ready(), []);

  return (
    <>
      <Studio />
      <Player />
      <Apartment />
    </>
  );
}

export default function Experience() {
  return (
    <main>
      <SceneBoundary>
        {Panel && <Suspense fallback={null}><Panel /></Suspense>}
        <Canvas camera={{ position: [3.2, 3.5, 8], fov: 45 }}>
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </Canvas>
        <KeyboardControls />
        <ExperienceUI />
      </SceneBoundary>
    </main>
  );
}
