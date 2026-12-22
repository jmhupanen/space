import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { useSession } from './storage';
import Minesweeper from './Minesweeper';
import Terminal from './terminal/Terminal';
import type { Runtime } from './terminal/runtime';
import Freedoom from './Freedoom';
import SystemDialog, { type Confirmation } from './SystemDialog';
import FileExplorer, { Notes } from './FileExplorer';
import { changeEntry, writeText, type Entry } from './files';
import Browser, { type useBrowser } from './Browser';
import {
  apps, changeBounds, dropShortcut, shortcutPosition, shortcutSize, updateWindows, workspace,
  type Action, type App, type AppWindow,
} from './windows';
import './desktop.css';

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const date = now.toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
  }).replace(',', '');
  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return <time title={now.toLocaleDateString()}>{date} {time}</time>;
}

function Icon({ app }: { app: App }) {
  return <span aria-hidden="true" className={`icon ${app}`} />;
}

interface PointerStart {
  x: number;
  y: number;
  scale: number;
  pointer: number;
}

interface Drag extends PointerStart {
  win: AppWindow;
  resize: boolean;
}

interface ShortcutProps {
  app: App;
  left: number;
  top: number;
  open: () => void;
  drop: (left: number, top: number) => void;
}

function Shortcut({ app, left, top, open, drop }: ShortcutProps) {
  const start = useRef<PointerStart | null>(null);
  const dragged = useRef(false);
  const [preview, setPreview] = useState<{ left: number; top: number }>();

  function move(event: PointerEvent<HTMLButtonElement>) {
    const origin = start.current;
    if (!origin || origin.pointer !== event.pointerId) return;
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    if (!dragged.current && Math.hypot(dx, dy) < 5) return;
    dragged.current = true;
    const x = left + dx * origin.scale;
    const y = top + dy * origin.scale;
    if (event.type === 'pointerup') drop(x, y);
    else setPreview({
      left: Math.max(0, Math.min(x, workspace.width - shortcutSize)),
      top: Math.max(0, Math.min(y, workspace.height - shortcutSize)),
    });
  }

  return (
    <button className={preview ? 'shortcut dragging' : 'shortcut'}
      style={{ width: shortcutSize, height: shortcutSize, left, top, ...preview }}
      onPointerDown={event => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        dragged.current = false;
        start.current = {
          x: event.clientX, y: event.clientY, pointer: event.pointerId,
          scale: shortcutSize / event.currentTarget.getBoundingClientRect().width,
        };
      }}
      onPointerMove={move} onPointerUp={move}
      onLostPointerCapture={event => {
        if (start.current?.pointer !== event.pointerId) return;
        start.current = null;
        setPreview(undefined);
      }}
      onClick={event => { if (event.detail === 0) open(); }}
      onDoubleClick={() => { if (!dragged.current) open(); }}>
      <Icon app={app} />{app}
    </button>
  );
}

type DesktopProps = ReturnType<typeof useSession> & {
  terminal: Runtime;
  previewOnly?: boolean;
  active: boolean;
  browser: ReturnType<typeof useBrowser>;
};

export default function Desktop({ active, browser, session, failed, setSession, previewOnly, terminal }: DesktopProps) {
  const drag = useRef<Drag | null>(null);
  const [preview, setPreview] = useState<AppWindow>();
  const surface = useRef<HTMLDivElement>(null);
  const [editorKey, setEditorKey] = useState(0);
  const [dialog, setDialog] = useState<Confirmation & { owner: App }>();
  const dialogCancel = useRef<HTMLButtonElement>(null);

  if (!session) return <div className="desktop" style={{ width: workspace.width }}>Starting…</div>;
  const { windows, wallpaper, files, folder } = session;
  const focused = windows.filter(win => !win.minimized).at(-1)?.app;

  function openFile(path: string) {
    // Reset any open Notes picker, even when reopening the same file.
    setEditorKey(key => key + 1);
    setSession(state => state && {
      ...state, document: path, windows: updateWindows(state.windows, 'Notes', 'show'),
    });
  }

  function create(entry: Entry) {
    setSession(state => state && { ...state, files: [...state.files, entry] });
    if (entry.kind === 'text') openFile(entry.path);
  }

  function change(path: string, destination: string | null) {
    setEditorKey(key => key + 1);
    terminal.move({ path, destination });
    setSession(state => state && { ...state, ...changeEntry(state, path, destination) });
  }

  function act(app: App, action: Action) {
    if (dialog?.owner === app) {
      dialogCancel.current?.focus();
      return;
    }
    if (action === 'close') terminal.close(app);
    if (app === 'Browser' && action === 'close') browser.go(null);
    setSession(state => state && {
      ...state,
      game: app === 'Minesweeper' && action === 'close' ? undefined : state.game,
      windows: updateWindows(state.windows, app, action),
    });
  }

  function start(event: PointerEvent, win: AppWindow, resize = false) {
    if (win.maximized || event.button !== 0 || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      win, resize, x: event.clientX, y: event.clientY, pointer: event.pointerId,
      scale: workspace.width / surface.current!.getBoundingClientRect().width,
    };
  }

  function move(event: PointerEvent) {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    const { win, resize, x, y, scale } = current;
    setPreview({ ...win, bounds: changeBounds(win.bounds, resize,
      (event.clientX - x) * scale, (event.clientY - y) * scale) });
  }

  function finish() {
    drag.current = null;
    if (!preview) return;
    setSession(state => state && { ...state, windows: state.windows.map(win =>
      win.app === preview.app ? { ...win, bounds: preview.bounds } : win) });
    setPreview(undefined);
  }

  return (
    <div className={`desktop ${wallpaper}`} ref={surface} inert={!active}
      style={{ width: workspace.width }} onPointerMove={move} onLostPointerCapture={finish}>
      <div className="workspace" style={{ height: workspace.height }}>
        {apps.map(app => (
          <Shortcut key={app} app={app} {...shortcutPosition(session.shortcuts ?? {}, app)}
            open={() => act(app, 'show')}
            drop={(left, top) => setSession(state => state && {
              ...state, shortcuts: dropShortcut(state.shortcuts ?? {}, app, left, top),
            })} />
        ))}
        {apps.map(app => {
          const index = windows.findIndex(win => win.app === app);
          const win = windows[index];
          if (!win || (win.minimized && app !== 'Freedoom')) return null;
          const bounds = preview?.app === app ? preview.bounds : win.bounds;
          return (
            <section key={app} aria-label={app} inert={dialog?.owner === app}
              className={`window ${focused === app && dialog?.owner !== app ? 'focused' : ''}`}
              style={{ display: win.minimized ? 'none' : undefined,
                zIndex: index + 1, ...(win.maximized ? { inset: 0 } : bounds) }}
              onPointerDownCapture={() => { if (focused !== app) act(app, 'show'); }}
              onFocusCapture={() => { if (focused !== app) act(app, 'show'); }}>
              <header>
                <div onPointerDown={event => start(event, win)} onDoubleClick={() => act(app, 'maximize')}>
                  <Icon app={app} />{app}
                </div>
                <button aria-label="Minimize" onClick={() => act(app, 'minimize')}>−</button>
                <button aria-label={win.maximized ? 'Restore' : 'Maximize'}
                  onClick={() => act(app, 'maximize')}>{win.maximized ? '❐' : '□'}</button>
                <button aria-label="Close" onClick={() => act(app, 'close')}>×</button>
              </header>
              {app === 'Notes' ? (
                <Notes key={editorKey} files={files} path={session.document} open={openFile} create={create}
                  edit={content => setSession(state => state && {
                    ...state, files: writeText(state.files, state.document, content),
                  })} />
              ) : app === 'File Explorer' ? (
                <FileExplorer files={files} folder={folder} open={openFile} create={create}
                  confirm={request => setDialog({ ...request, owner: app })}
                  change={change}
                  navigate={folder => setSession(state => state && { ...state, folder })} />
              ) : app === 'Terminal' ? (
                <Terminal runtime={terminal} active={active && !dialog && focused === app}
                  files={files} windows={windows} history={session.terminalHistory ?? []}
                  close={target => act(target, 'close')} change={change}
                  confirm={request => setDialog({ ...request, owner: app })}
                  save={(terminalHistory, updated) => {
                    if (updated !== files) setEditorKey(key => key + 1);
                    setSession(state => state && { ...state, terminalHistory, files: updated });
                  }} />
              ) : app === 'Freedoom' ? (
                <Freedoom active={active && !dialog && focused === app} previewOnly={previewOnly} />
              ) : app === 'Minesweeper' ? (
                <Minesweeper game={session.game}
                  onChange={game => setSession(state => state && { ...state, game })} />
              ) : app === 'Browser' ? (
                <Browser {...browser} active={active} onFocus={() => {
                  if (focused !== app) act(app, 'show');
                }} />
              ) : (
                <div className="wallpapers">
                  {['Dusk', 'Alpine', 'Ember'].map(name => (
                    <button key={name} aria-pressed={wallpaper === name}
                      onClick={() => setSession({ ...session, wallpaper: name })}>
                      <span className={name} />{name}
                    </button>
                  ))}
                </div>
              )}
              {!win.maximized && <div className="resize" title="Resize"
                onPointerDown={event => start(event, win, true)} />}
            </section>
          );
        })}
        {dialog && <SystemDialog {...dialog} cancelRef={dialogCancel} close={() => setDialog(undefined)} />}
      </div>
      <footer>
        <strong>Space</strong>
        {apps.map(app => windows.some(win => win.app === app) && (
          <button key={app} aria-pressed={focused === app}
            onClick={() => act(app, focused === app ? 'minimize' : 'show')}>
            <Icon app={app} />{app}
          </button>
        ))}
        {failed && <span role="alert">Changes may not be saved</span>}
        <Clock />
      </footer>
    </div>
  );
}
