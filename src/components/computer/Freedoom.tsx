import { useEffect, useRef } from 'react';
import './freedoom.css';

export default function Freedoom({ active, previewOnly }: { active: boolean; previewOnly?: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!active) frame.current?.contentWindow?.postMessage('pause', location.origin);
  }, [active]);

  return (
    <div className="freedoom">
      {previewOnly ? 'FREEDOOM · PAUSED' : (
        <iframe ref={frame} title="Freedoom Phase 1" tabIndex={active ? 0 : -1}
          src={`${import.meta.env.BASE_URL}freedoom/index.html`} />
      )}
      {!active && <div className="freedoom-cover" />}
    </div>
  );
}
