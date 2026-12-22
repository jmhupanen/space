import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector2 } from 'three';
import { useExperience } from '../experience/store';
import { createPicker, createTransition } from './interaction';

export default function InteractionManager() {
  const { gl, camera, scene } = useThree();
  const pick = useMemo(() => createPicker(), []);
  const transition = useMemo(() => createTransition(), []);

  useEffect(() => {
    const canvas = gl.domElement;
    const down = new Vector2();
    function pointerDown(event: PointerEvent) {
      down.set(event.clientX, event.clientY);
    }
    function click(event: MouseEvent) {
      const state = useExperience.getState();
      if (state.locked || state.mode !== 'exploring' || event.button !== 0) return;
      const point = new Vector2(event.clientX, event.clientY);
      if (point.distanceTo(down) >= 5) return;
      const rect = canvas.getBoundingClientRect();
      point.set(2 * (point.x - rect.left) / rect.width - 1, 1 - 2 * (point.y - rect.top) / rect.height);
      const target = pick(scene, camera, point);
      if (target) {
        event.preventDefault();
        state.interact(target);
      }
    }
    canvas.addEventListener('pointerdown', pointerDown);
    canvas.addEventListener('click', click);
    return () => {
      canvas.removeEventListener('pointerdown', pointerDown);
      canvas.removeEventListener('click', click);
    };
  }, [camera, gl, pick, scene]);

  useFrame(({ size }, delta) => {
    const state = useExperience.getState();
    if (state.mode === 'exploring') {
      const target = pick(scene, camera);
      if (target !== state.target) useExperience.setState({ target });
      return;
    }
    transition(state, camera, size.width / size.height, delta);
  });
  return null;
}
