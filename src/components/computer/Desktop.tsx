import { useMemo } from 'react';
import { Box3, Mesh } from 'three';
import type { ThreeElements } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';

const modelUrl = `${import.meta.env.BASE_URL}models/desktop.glb`;

export default function Desktop({ width, ...props }: ThreeElements['group'] & { width: number }) {
  const { nodes } = useGLTF(modelUrl);
  const { screen, bounds } = useMemo(() => {
    const screen = nodes.Screen;
    if (!(screen instanceof Mesh)) throw new Error('Missing Screen mesh in desktop.glb');
    return { screen, bounds: new Box3().setFromObject(screen, true) };
  }, [nodes]);

  const scale = width / (bounds.max.x - bounds.min.x);
  return (
    <group {...props} scale={scale}>
      <mesh geometry={screen.geometry} scale={screen.scale} castShadow receiveShadow
        position={[0, screen.position.y - bounds.min.y, screen.position.z]}>
        <meshStandardMaterial color="#282c33" roughness={0.5} />
      </mesh>
      {/* Inset inside the front bezel, in the original GLB coordinates. */}
      <mesh position={[0, 2.1224 - bounds.min.y, 0.436]}>
        <planeGeometry args={[4.396, 2.493]} />
        <meshStandardMaterial color="#19304f" roughness={0.28} />
      </mesh>
    </group>
  );
}

useGLTF.preload(modelUrl);
