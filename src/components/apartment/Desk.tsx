import { RoundedBox } from '@react-three/drei';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { desk, tabletopY } from './layout';

const inset = 0.07;
const legColor = '#fafafa';
const legX = desk.width / 2 - inset;
const legZ = desk.depth / 2 - inset;

function AdilsLeg({ x, z }: { x: number; z: number }) {
  const foot = 0.018;
  const plate = 0.004;
  const tube = desk.legHeight - foot - plate;
  return (
    <group name="ADILS" position={[x, 0, z]}>
      <mesh position-y={foot / 2} castShadow>
        <cylinderGeometry args={[0.019, 0.019, foot, 24]} />
        <meshStandardMaterial color="#181818" />
      </mesh>
      <mesh position-y={foot + tube / 2} castShadow receiveShadow>
        <cylinderGeometry args={[0.02, 0.02, tube, 32]} />
        <meshStandardMaterial color={legColor} roughness={0.42} />
      </mesh>
      <mesh position-y={desk.legHeight - plate / 2} castShadow>
        <cylinderGeometry args={[0.055, 0.055, plate, 12]} />
        <meshStandardMaterial color={legColor} />
      </mesh>
    </group>
  );
}

export default function Desk() {
  return (
    <RigidBody type="fixed" colliders={false} position-z={desk.z}>
      {/* A standing player cannot fit under the tabletop. */}
      <CuboidCollider position={[0, tabletopY / 2, 0]}
        args={[desk.width / 2, tabletopY / 2, desk.depth / 2]} />
      <RoundedBox name="LINNMON" args={[desk.width, desk.thickness, desk.depth]}
        position-y={desk.legHeight + desk.thickness / 2}
        radius={0.003} smoothness={2} castShadow receiveShadow>
        <meshStandardMaterial color="#faf8f2" roughness={0.55} />
      </RoundedBox>
      <AdilsLeg x={-legX} z={-legZ} />
      <AdilsLeg x={legX} z={-legZ} />
      <AdilsLeg x={-legX} z={legZ} />
      <AdilsLeg x={legX} z={legZ} />
    </RigidBody>
  );
}
