import { useEffect, useMemo, useState } from 'react';
import { Runtime } from './terminal/runtime';
import { Box3, Mesh } from 'three';
import { useThree, type ThreeElements } from '@react-three/fiber';
import Desktop from './Desktop';
import { useBrowser } from './Browser';
import { useSession } from './storage';
import { workspace } from './windows';
import { useExperience } from '../experience/store';
import { Html, useGLTF } from '@react-three/drei';

const modelUrl = `${import.meta.env.BASE_URL}models/desktop.glb`;

export default function Monitor({ width, ...props }: ThreeElements['group'] & { width: number }) {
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
      <Display y={2.1224 - bounds.min.y} scale={scale} />
    </group>
  );
}

function Display({ y, scale }: { y: number; scale: number }) {
  const active = useExperience(state => state.mode === 'computer');
  const height = useThree(state => state.size.height);
  const session = useSession();
  const [terminal] = useState(() => new Runtime());
  useEffect(() => () => terminal.close('Terminal'), [terminal]);
  const playing = session.session?.windows.some(win => win.app === 'Freedoom');
  const browser = useBrowser(session.session?.windows.some(win => win.app === 'Browser') ?? false);
  const unitsPerPixel = 4.396 / workspace.width;
  return (
    <group position={[0, y, 0.436]}>
      <mesh>
        <planeGeometry args={[4.396, 2.493]} />
        <meshStandardMaterial color="#19304f" roughness={0.28} />
      </mesh>
      {/* Head-on, use a flat projection to avoid seams between perspective-composited tiles.
          Recompute scale even when resizing leaves the projected center unchanged. */}
      {(active || playing) && (
        <Html center occlude position-z={0.005} zIndexRange={[1, 0]} eps={-1}
          distanceFactor={unitsPerPixel * height * scale} pointerEvents="none">
          <div hidden={!active}>
            <Desktop active={active} browser={browser} terminal={terminal} {...session} />
          </div>
        </Html>
      )}
      {!active && (
        <Html transform occlude position-z={0.005} zIndexRange={[1, 0]} eps={-1}
          distanceFactor={unitsPerPixel * 400} pointerEvents="none">
          <Desktop active={false} previewOnly browser={browser} terminal={terminal} {...session} />
        </Html>
      )}
    </group>
  );
}

useGLTF.preload(modelUrl);

