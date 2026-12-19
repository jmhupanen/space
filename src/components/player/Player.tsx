import { useLayoutEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, Spherical, Vector3 } from 'three';
import { useExperience } from '../experience/store';

const target = new Vector3(0, 2.113, 0.416);

export default function Player() {
  const mode = useExperience(state => state.mode);
  const camera = useThree(state => state.camera);
  const previous = useRef<Vector3 | null>(null);

  useLayoutEffect(() => {
    if (mode === 'focusing' && !previous.current) {
      previous.current = camera.position.clone();
    }
    if (mode === 'exploring' && previous.current) {
      camera.position.copy(previous.current);
      previous.current = null;
    }
    camera.lookAt(target);
  }, [camera, mode]);

  useFrame(({ size }, delta) => {
    if (mode !== 'focusing' && mode !== 'computer') return;

    // Orbit around the monitor so focusing from behind never crosses the mesh.
    const distance = Math.max(4.5, 6.4 * size.height / size.width);
    if (mode === 'computer') {
      camera.position.set(target.x, target.y, target.z + distance);
      camera.lookAt(target);
      return;
    }

    const offset = new Spherical().setFromVector3(camera.position.clone().sub(target));
    const blend = 1 - Math.exp(-9 * delta);
    offset.radius = MathUtils.lerp(offset.radius, distance, blend);
    offset.theta *= 1 - blend;
    offset.phi = MathUtils.lerp(offset.phi, Math.PI / 2, blend);
    camera.position.setFromSpherical(offset).add(target);
    camera.lookAt(target);
    if (Math.abs(offset.radius - distance) < 0.01 &&
        Math.abs(offset.theta) + Math.abs(offset.phi - Math.PI / 2) < 0.005) {
      useExperience.getState().finishFocus();
    }
  });

  return (
    <OrbitControls target={target} enabled={mode === 'exploring'} enablePan={false}
      enableDamping={false} minDistance={3} maxDistance={24} maxPolarAngle={Math.PI / 2} />
  );
}
