import { useEffect } from 'react';
import { useExperience } from '../experience/store';

export default function KeyboardControls() {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof HTMLElement &&
          event.target.closest('input, textarea, select, [contenteditable]')) return;

      const { mode, focus, leave, togglePause } = useExperience.getState();
      if (event.code === 'KeyE') focus();
      if (event.code === 'KeyP') togglePause();
      if (event.code === 'Escape') {
        if (mode === 'computer' || mode === 'focusing') leave();
        else togglePause();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  return null;
}
