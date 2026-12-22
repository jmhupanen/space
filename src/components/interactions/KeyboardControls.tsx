import { useEffect, type RefObject } from 'react';
import { useExperience } from '../experience/store';

interface ControlsProps {
  canvas: RefObject<HTMLCanvasElement | null>;
  togglePause: () => void;
}

export default function KeyboardControls({ canvas, togglePause }: ControlsProps) {
  const exploring = useExperience(state => state.mode === 'exploring' && !state.orbit);

  useEffect(() => {
    if (!exploring && document.pointerLockElement === canvas.current && canvas.current) {
      document.exitPointerLock();
    }
  }, [canvas, exploring]);

  useEffect(() => {
    function onLockChange() {
      const { locked, mode, orbit, resumeMode, togglePause } = useExperience.getState();
      const acquired = !!canvas.current && document.pointerLockElement === canvas.current;
      if (acquired && (orbit || !(mode === 'exploring' || (mode === 'paused' && resumeMode === 'exploring')))) {
        document.exitPointerLock();
        return;
      }
      useExperience.setState({ locked: acquired, lockFailed: false });
      if (acquired && mode === 'paused') togglePause();
      if (!acquired && locked && mode === 'exploring' && !orbit) togglePause();
    }

    function onBlur() {
      const state = useExperience.getState();
      if (state.locked && state.mode === 'exploring') state.togglePause();
    }

    function onLockError() {
      useExperience.setState({ lockFailed: true });
    }

    document.addEventListener('pointerlockchange', onLockChange);
    document.addEventListener('pointerlockerror', onLockError);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('pointerlockchange', onLockChange);
      document.removeEventListener('pointerlockerror', onLockError);
      window.removeEventListener('blur', onBlur);
    };
  }, [canvas]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      const { mode, active, target, interact, leave } = useExperience.getState();
      if (event.code === 'Escape' && active && mode !== 'paused') {
        event.preventDefault();
        leave();
        return;
      }
      if (event.target instanceof HTMLElement &&
          event.target.closest('input, textarea, select, [contenteditable]')) return;

      if (event.code === 'KeyE' && mode === 'exploring') interact(target);
      if (event.code === 'KeyP') togglePause();
      if (event.code === 'Escape' && mode === 'exploring') togglePause();
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePause]);
  return null;
}
