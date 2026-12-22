import { lazy, Suspense, useEffect, useRef } from 'react';
import { Physics } from '@react-three/rapier';
import { Canvas } from '@react-three/fiber';
import Apartment from '../apartment/Apartment';
import KeyboardControls from '../interactions/KeyboardControls';
import InteractionManager from '../interactions/InteractionManager';
import Player, { spawn } from '../player/Player';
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
      <InteractionManager />
    </>
  );
}

export default function Experience() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const paused = useExperience(state => state.mode === 'paused');

  function walk() {
    const { mode, orbit, locked } = useExperience.getState();
    if (orbit || locked || (mode !== 'exploring' && mode !== 'paused')) return;
    const failed = () => useExperience.setState({ lockFailed: true });
    if (!canvas.current?.requestPointerLock) return failed();
    canvas.current.requestPointerLock()?.catch(failed);
  }

  function togglePause() {
    const state = useExperience.getState();
    if (state.mode === 'paused' && state.resumeMode === 'exploring' && !state.orbit) walk();
    else state.togglePause();
  }

  return (
    <main onClick={event => {
      if (!event.defaultPrevented && event.target === canvas.current) walk();
    }}>
      <SceneBoundary>
        {Panel && <Suspense fallback={null}><Panel /></Suspense>}
        <Canvas ref={canvas} shadows camera={{ position: spawn, near: 0.01, far: 20, fov: 54 }}>
          <Suspense fallback={null}>
            <Physics paused={paused} updatePriority={-2}>
              <Scene />
            </Physics>
          </Suspense>
        </Canvas>
        <KeyboardControls canvas={canvas} togglePause={togglePause} />
        <ExperienceUI walk={walk} togglePause={togglePause} />
      </SceneBoundary>
    </main>
  );
}
