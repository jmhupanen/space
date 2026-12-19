import { Component, type ReactNode } from 'react';

export default class SceneBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="overlay" role="alert">
        <h1>Couldn’t load the 3D scene</h1>
        <p>Check your connection and that your browser supports WebGL.</p>
        <button onClick={() => window.location.reload()}>Retry</button>
      </section>
    );
  }
}
