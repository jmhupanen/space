import { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { CapsuleCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from '@react-three/rapier';
import { Euler, MathUtils, Quaternion, Vector3, type Group } from 'three';
import { monitorWidth, monitorZ, screenY } from '../apartment/layout';
import { useExperience } from '../experience/store';

const height = 1.8;
const eyeHeight = 1.65;
const radius = 0.28;
const walkSpeed = 1.8;
const sprintSpeed = 3.6;
const sensitivity = 0.002;
export const spawn: [number, number, number] = [0, eyeHeight, 0.9];
const target = new Vector3(0, screenY, monitorZ);
const initialPitch = Math.atan2(screenY - eyeHeight, spawn[2] - monitorZ);
const forward = new Quaternion();

export default function Player() {
  const { mode, orbit, locked } = useExperience();
  const walking = mode === 'exploring' && locked && !orbit;
  const body = useRef<RapierRigidBody>(null);
  const eyes = useRef<Group>(null);
  const keys = useRef(new Set<string>());
  const look = useRef(new Euler(initialPitch, 0, 0, 'YXZ'));
  const velocity = useRef(new Vector3());
  const destination = useRef(new Vector3());
  const orbitPosition = useRef<Vector3 | null>(null);

  useEffect(() => {
    if (!walking) return;
    const pressed = keys.current;
    function keyDown(event: KeyboardEvent) {
      if (!event.repeat) pressed.add(event.code);
    }
    function keyUp(event: KeyboardEvent) {
      pressed.delete(event.code);
    }
    function mouseMove(event: MouseEvent) {
      const rotation = look.current;
      rotation.y -= event.movementX * sensitivity;
      rotation.x = MathUtils.clamp(rotation.x - event.movementY * sensitivity, -Math.PI / 2, Math.PI / 2);
    }
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    document.addEventListener('mousemove', mouseMove);
    return () => {
      pressed.clear();
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      document.removeEventListener('mousemove', mouseMove);
    };
  }, [walking]);

  useBeforePhysicsStep(() => {
    if (!body.current) return;
    const pressed = keys.current;
    const x = Number(pressed.has('KeyD')) - Number(pressed.has('KeyA'));
    const z = Number(pressed.has('KeyS')) - Number(pressed.has('KeyW'));
    const speed = pressed.has('ShiftLeft') || pressed.has('ShiftRight') ? sprintSpeed : walkSpeed;
    const yaw = look.current.y;
    const motion = velocity.current.set(
      x * Math.cos(yaw) + z * Math.sin(yaw), 0,
      z * Math.cos(yaw) - x * Math.sin(yaw),
    ).normalize().multiplyScalar(walking ? speed : 0);
    motion.y = body.current.linvel().y;
    body.current.setLinvel(motion, true);
  });

  useFrame(({ camera, size }, delta) => {
    if (mode === 'loading' || mode === 'exploring') {
      if (orbit && orbitPosition.current) {
        camera.position.copy(orbitPosition.current);
        camera.lookAt(target);
      } else if (!orbit && eyes.current) {
        eyes.current.getWorldPosition(camera.position);
        camera.rotation.copy(look.current);
      }
      orbitPosition.current = null;
      return;
    }
    if (mode === 'paused') return;
    if (orbit && !orbitPosition.current) orbitPosition.current = camera.position.clone();

    const distance = Math.min(3.4, Math.max(0.59, monitorWidth * 1.25 * size.height / size.width));
    const goal = destination.current.set(0, screenY, monitorZ + distance);
    const blend = mode === 'computer' ? 1 : 1 - Math.exp(-9 * delta);
    camera.position.lerp(goal, blend);
    camera.quaternion.slerp(forward, blend);
    if (mode === 'focusing' && camera.position.distanceTo(goal) < 0.001 &&
        camera.quaternion.angleTo(forward) < 0.005) {
      useExperience.getState().finishFocus();
    }
  });

  return (
    <>
      <RigidBody ref={body} colliders={false} lockRotations ccd
        position={[spawn[0], height / 2, spawn[2]]}>
        <CapsuleCollider args={[height / 2 - radius, radius]} friction={0} />
        <group ref={eyes} position-y={eyeHeight - height / 2} />
      </RigidBody>
      {import.meta.env.DEV && orbit && (
        <OrbitControls target={target} enabled={mode === 'exploring'} enablePan={false}
          enableDamping={false} minDistance={0.65} maxDistance={3.4} />
      )}
    </>
  );
}
