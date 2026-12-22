import { useExperience } from '../experience/store';

export default function ExperienceUI({ walk, togglePause }: { walk: () => void; togglePause: () => void }) {
  const { mode, target, active, interact, leave, locked, orbit, lockFailed } = useExperience();
  const error = lockFailed && !orbit && <p role="alert">Mouse capture failed. Click again to retry.</p>;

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
        {error}
        <button onClick={togglePause}>Resume <kbd>P</kbd></button>
      </section>
    );
  }
  if (mode === 'exploring' && !orbit) {
    if (locked) return (
      <>
        <div className="crosshair" aria-hidden="true" />
        {target && <div className="prompt" role="status"><kbd>E</kbd> {target.prompt}</div>}
      </>
    );
    return (
      <nav className="instructions" aria-label="Walking controls">
        {error}
        {target && <button onClick={() => interact(target)}>{target.prompt} <kbd>E</kbd></button>}
        <button onClick={walk}>Click to walk</button>
        <span><kbd>WASD</kbd> Move · Mouse to look · <kbd>Shift</kbd> Sprint · <kbd>E</kbd> Interact · <kbd>Esc</kbd> Pause</span>
      </nav>
    );
  }
  return (
    <nav aria-label="Scene controls">
      {mode === 'exploring' && target && (
        <button onClick={() => interact(target)}>{target.prompt} <kbd>E</kbd></button>
      )}
      {active && mode !== 'returning' && (
        <button onClick={leave}>
          {mode === 'focusing' ? 'Cancel' : active.exitLabel} <kbd>Esc</kbd>
        </button>
      )}
      <button onClick={togglePause}>Pause <kbd>P</kbd></button>
    </nav>
  );
}
