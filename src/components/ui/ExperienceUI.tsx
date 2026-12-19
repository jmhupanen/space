import { useExperience } from '../experience/store';

export default function ExperienceUI() {
  const { mode, focus, leave, togglePause } = useExperience();

  if (mode === 'loading') {
    return (
      <section className="overlay" role="status">
        <progress aria-label="Loading scene" />
        Loading space…
      </section>
    );
  }
  if (mode === 'paused') {
    return (
      <section className="overlay">
        <h1>Paused</h1>
        <button onClick={togglePause}>Resume <kbd>Esc</kbd></button>
      </section>
    );
  }
  return (
    <nav aria-label="Scene controls">
      {mode === 'exploring' ? (
        <button onClick={focus}>Use computer <kbd>E</kbd></button>
      ) : (
        <button onClick={leave}>
          {mode === 'focusing' ? 'Cancel' : 'Leave computer'} <kbd>Esc</kbd>
        </button>
      )}
      <button onClick={togglePause}>Pause <kbd>P</kbd></button>
    </nav>
  );
}
