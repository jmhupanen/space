import { useEffect, useId, useRef, useState, type PointerEvent, type Ref } from 'react';
import { dialogPosition, type AppWindow } from './windows';

export interface Confirmation {
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  trigger: HTMLElement;
  onConfirm: () => void;
}

interface DialogProps extends Confirmation {
  cancelRef: Ref<HTMLButtonElement>;
  close: () => void;
}

export default function SystemDialog({
  title, message, confirmLabel, destructive, trigger, onConfirm, close, cancelRef,
}: DialogProps) {
  const titleId = useId();
  const messageId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number }>();
  const drag = useRef<{
    bounds: AppWindow['bounds']; x: number; y: number; scale: number; pointer: number;
  } | null>(null);

  function start(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return;
    const node = panel.current!;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      bounds: { left: node.offsetLeft, top: node.offsetTop, width: node.offsetWidth, height: node.offsetHeight },
      scale: node.offsetWidth / node.getBoundingClientRect().width,
      x: event.clientX, y: event.clientY, pointer: event.pointerId,
    };
  }

  function move(event: PointerEvent) {
    const origin = drag.current;
    if (!origin || origin.pointer !== event.pointerId) return;
    setPosition(dialogPosition(origin.bounds,
      (event.clientX - origin.x) * origin.scale, (event.clientY - origin.y) * origin.scale));
  }

  useEffect(() => {
    return () => trigger.focus({ preventScroll: true });
  }, [trigger]);

  return (
    <div ref={panel} className="window system-dialog" role="alertdialog" tabIndex={-1}
      style={position && { ...position, margin: 0 }}
      aria-labelledby={titleId} aria-describedby={messageId}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault();
          close();
        }
      }}>
      <header>
        <div id={titleId} onPointerDown={start} onPointerMove={move}
          onLostPointerCapture={() => { drag.current = null; }}>{title}</div>
        <button aria-label="Close dialog" onClick={close}>×</button>
      </header>
      <p id={messageId}>{message}</p>
      <div className="dialog-actions">
        <button ref={cancelRef} autoFocus onClick={close}>Cancel</button>
        <button className={destructive ? 'destructive' : undefined}
          onClick={() => { close(); onConfirm(); }}>{confirmLabel}</button>
      </div>
    </div>
  );
}
