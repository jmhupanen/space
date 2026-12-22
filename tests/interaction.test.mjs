import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Mesh, PerspectiveCamera, PlaneGeometry, Scene } from 'three';
import { useExperience } from '../src/components/experience/store.ts';
import { createPicker, createTransition } from '../src/components/interactions/interaction.ts';

test('the first visible surface must belong to a target within two meters', () => {
  const pick = createPicker();
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  const group = new Group();
  const target = { prompt: 'Switch on', onInteract() {} };
  group.userData.interaction = target;
  group.add(new Mesh(new PlaneGeometry()));
  scene.add(group);
  group.position.z = -2;
  scene.updateMatrixWorld();
  assert.equal(pick(scene, camera), target);
  camera.position.z = 0.001;
  assert.equal(pick(scene, camera), null);
  camera.position.z = 0;
  camera.rotation.y = Math.PI;
  assert.equal(pick(scene, camera), null);
  camera.rotation.y = 0;

  const blocker = new Mesh(new PlaneGeometry());
  blocker.position.z = -1;
  scene.add(blocker);
  scene.updateMatrixWorld();
  assert.equal(pick(scene, camera), null);
  blocker.visible = false;
  assert.equal(pick(scene, camera), target);
});

test('focus can pause, resume or cancel and restores the original camera pose', () => {
  const { getState } = useExperience;
  const transition = createTransition();
  const camera = new PerspectiveCamera();
  camera.position.set(1, 2, 3);
  camera.rotation.y = 1;
  const original = camera.clone();
  const step = () => transition(getState(), camera, 1, 1 / 60);
  const target = {
    mode: 'computer',
    setView(view) {
      view.position.set(0, 0, 0);
      view.quaternion.identity();
    },
  };
  getState().ready();
  for (const cancel of [true, false]) {
    getState().interact(target);
    step();
    assert.equal(getState().mode, 'focusing');
    assert.ok(camera.position.x > 0 && camera.position.x < 1);
    getState().togglePause();
    const paused = camera.position.clone();
    step();
    assert.deepEqual(camera.position, paused);
    getState().togglePause();
    if (!cancel) {
      for (let i = 0; i < 90; i++) step();
      assert.equal(getState().mode, 'computer');
    }
    getState().leave();
    step();
    assert.equal(getState().mode, 'returning');
    for (let i = 0; i < 90; i++) step();
    assert.equal(getState().mode, 'exploring');
    assert.deepEqual(camera.position, original.position);
    assert.ok(camera.quaternion.equals(original.quaternion));
    assert.equal(getState().active, null);
  }
});
