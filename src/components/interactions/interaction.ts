import { Object3D, Raycaster, Vector2, type Camera, type Scene } from 'three';
import type { useExperience } from '../experience/store';
import type { Interaction } from './Interactable';

const center = new Vector2();

export function createPicker() {
  const ray = new Raycaster();
  ray.far = 2;

  return (scene: Scene, camera: Camera, point = center): Interaction | null => {
    camera.updateWorldMatrix(true, false);
    ray.setFromCamera(point, camera);
    // Only the first visible surface can own the interaction.
    for (const hit of ray.intersectObjects(scene.children)) {
      let target: Interaction | null = null;
      let node: Object3D | null = hit.object;
      while (node && node.visible) {
        target ??= node.userData.interaction;
        node = node.parent;
      }
      if (!node) return target ?? null;
    }
    return null;
  };
}

export function createTransition() {
  const previous = new Object3D();
  const focus = new Object3D();
  let saved = false;

  return (state: ReturnType<typeof useExperience.getState>, camera: Camera, aspect: number, delta: number) => {
    const { mode, active } = state;
    if (!active || mode === 'paused') return;

    if (!saved) {
      previous.position.copy(camera.position);
      previous.quaternion.copy(camera.quaternion);
      saved = true;
    }
    const returning = mode === 'returning';
    const goal = returning ? previous : focus;
    if (!returning) active.setView(goal, aspect);

    const blend = mode === active.mode ? 1 : 1 - Math.exp(-9 * delta);
    camera.position.lerp(goal.position, blend);
    camera.quaternion.slerp(goal.quaternion, blend);
    if (mode === active.mode || camera.position.distanceTo(goal.position) > 0.001 ||
        camera.quaternion.angleTo(goal.quaternion) > 0.005) return;

    camera.position.copy(goal.position);
    camera.quaternion.copy(goal.quaternion);
    if (returning) {
      saved = false;
      state.finishReturn();
    } else {
      state.finishFocus();
    }
  };
}
