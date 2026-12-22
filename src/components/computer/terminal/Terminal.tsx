import { Fragment, memo, useLayoutEffect, useRef, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { Entry } from '../files';
import type { App, AppWindow } from '../windows';
import type { Confirmation } from '../SystemDialog';
import type { Move } from './filesystem';
import { complete, execute } from './shell';
import type { LogLine, Runtime } from './runtime';
import './terminal.css';

function Prompt({ cwd }: { cwd: string }) {
  return <span>juho@space:<b>{cwd || '/'}</b>$ </span>;
}

const Scrollback = memo(function Scrollback({ lines }: { lines: LogLine[] }) {
  return (
    <div role="log">
      {lines.map(({ cwd, text }, i) => (
        <Fragment key={i}>{cwd !== undefined && <Prompt cwd={cwd} />}{text}</Fragment>
      ))}
    </div>
  );
});

interface Props {
  runtime: Runtime;
  active: boolean;
  files: Entry[];
  history: string[];
  windows: AppWindow[];
  save: (history: string[], files: Entry[]) => void;
  close: (app: App) => void;
  change: (path: string, destination: string | null) => void;
  confirm: (request: Confirmation) => void;
}

export default function Terminal({ runtime, active, files, history, windows, save, close, change, confirm }: Props) {
  const view = useSyncExternalStore(runtime.subscribe, runtime.snapshot);
  const input = useRef<HTMLInputElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const index = useRef(0);
  const draft = useRef('');

  useLayoutEffect(() => {
    const field = input.current!;
    if (!active) {
      field.blur();
      return;
    }
    field.focus({ preventScroll: true });

    // The launcher can retain DOM focus even after the window becomes active.
    // Capture typing before the scene's window-level shortcuts see it.
    function recoverFocus(event: KeyboardEvent) {
      const target = event.target;
      if (target !== document.body && !(target instanceof HTMLButtonElement &&
          field.closest('.desktop')?.contains(target))) return;
      runtime.typeFromLauncher(event, field);
    }
    window.addEventListener('keydown', recoverFocus, true);
    return () => window.removeEventListener('keydown', recoverFocus, true);
  }, [active, runtime, view.busy]);

  useLayoutEffect(() => {
    const node = screen.current!;
    node.scrollTop = node.scrollHeight;
  }, [view.output, view.input, view.busy, active]);

  function context() {
    return { ...view, files, history, processes: runtime.processes(windows) };
  }

  function apply(move: Move) {
    change(move.path, move.destination);
  }

  function submit() {
    index.current = 0;
    runtime.printPrompt();
    runtime.update({ input: '' });
    if (!view.input.trim()) return;
    const next = [...history, view.input].slice(-500);
    const { stdout, stderr, location, files: updated, action } = execute(view.input, { ...context(), history: next });
    save(next, updated);
    runtime.update(location);
    runtime.print(stdout + stderr);
    if (!action) return;
    switch (action.type) {
      case 'exit': close('Terminal'); break;
      case 'clear': runtime.update({ output: [] }); break;
      case 'sleep': runtime.sleep(action.seconds, action.background); break;
      case 'kill': {
        const app = runtime.kill(action.pid);
        if (app) close(app);
        break;
      }
      case 'move':
        if (action.confirm) confirm({
          title: 'Delete folder?', message: 'Permanently delete “' + action.move.path + '” and all its contents?',
          confirmLabel: 'Delete', destructive: true, trigger: input.current!,
          onConfirm: () => apply(action.move),
        });
        else apply(action.move);
    }
  }

  function keyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (!active || event.nativeEvent.isComposing) return;
    const key = event.ctrlKey ? 'Ctrl+' + event.key.toLowerCase() : event.key;
    if (key === 'Ctrl+c') {
      if (event.currentTarget.selectionStart !== event.currentTarget.selectionEnd) return;
      runtime.interrupt();
      index.current = 0;
    } else if (key === 'Ctrl+l') runtime.update({ output: [] });
    else if (view.busy) return;
    else if (key === 'Ctrl+d' && !view.input) close('Terminal');
    else if (key === 'Enter') submit();
    else if (key === 'ArrowUp' || key === 'ArrowDown') {
      if (!index.current) draft.current = view.input;
      index.current = Math.max(0, Math.min(history.length, index.current + (key === 'ArrowUp' ? 1 : -1)));
      runtime.update({ input: index.current ? history[history.length - index.current] : draft.current });
    } else if (key === 'Tab') {
      const result = complete(view.input, context());
      if (result.matches.length > 1) {
        runtime.printPrompt();
        runtime.print(result.matches.join('  ') + '\n');
      } else runtime.update({ input: result.line });
    } else return;
    event.preventDefault();
  }

  return (
    <div className="terminal" ref={screen} onClick={() => {
      if (active && !window.getSelection()?.toString()) input.current?.focus();
    }}>
      <Scrollback lines={view.output} />
      <label>
        {!view.busy && <Prompt cwd={view.cwd} />}
        <input aria-label="Terminal command" ref={input} value={view.input} readOnly={!active || view.busy}
          autoComplete="off" autoCapitalize="off" spellCheck={false} onKeyDown={keyDown}
          onChange={event => runtime.update({ input: event.target.value })} />
      </label>
    </div>
  );
}
