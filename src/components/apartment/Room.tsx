import { CuboidCollider, RigidBody } from '@react-three/rapier';

const roomSize = 4;
const height = 2.6;
const oak = ['#c19a76', '#ba926f', '#c6a07c', '#bf9774', '#b9906c'];

export default function Room() {
  return (
    <RigidBody type="fixed" colliders={false}>
      <CuboidCollider position={[0, -0.05, 0]} args={[roomSize / 2, 0.05, roomSize / 2]} />
      {Array.from({ length: 25 }, (_, i) => (
        <mesh key={i} position={[(i - 12) * 0.16, -0.02, 0]} receiveShadow>
          <boxGeometry args={[0.16, 0.04, roomSize]} />
          <meshStandardMaterial color={oak[i % oak.length]} roughness={0.75} />
        </mesh>
      ))}
      {[0, 1, 2, 3].map(side => (
        <group key={side} rotation-y={side * Math.PI / 2}>
          <CuboidCollider position={[0, height / 2, -roomSize / 2 - 0.05]}
            args={[roomSize / 2, height / 2, 0.05]} />
          <mesh position={[0, height / 2, -roomSize / 2]} receiveShadow>
            <planeGeometry args={[roomSize, height]} />
            <meshStandardMaterial color={side === 0 ? '#859e98' : '#e5e2d9'} />
          </mesh>
          <mesh position={[0, 0.04, -roomSize / 2 + 0.008]} receiveShadow>
            <boxGeometry args={[roomSize, 0.08, 0.016]} />
            <meshStandardMaterial color="#f4f1e9" />
          </mesh>
        </group>
      ))}
    </RigidBody>
  );
}
