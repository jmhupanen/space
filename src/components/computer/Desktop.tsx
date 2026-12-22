import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { useSession } from './storage';
import Minesweeper from './Minesweeper';
import FileExplorer, { Notes } from './FileExplorer';
import { writeText, type Entry } from './files';
import Browser, { type useBrowser } from './Browser';
import { apps, changeBounds, updateWindows, workspace, type Action, type App, type AppWindow } from './windows';
import './desktop.css';

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return <time title={now.toLocaleDateString()}>{now.toLocaleTimeString([], {
    hour: '2-digit', minute: '2-digit',
  })}</time>;
}

function Icon({ app }: { app: App }) {
  return <span aria-hidden="true" className={`icon ${app}`} />;
}

interface Drag {
  win: AppWindow;
  resize: boolean;
  x: number;
  y: number;
  scale: number;
  pointer: number;
}

type DesktopProps = ReturnType<typeof useSession> & {
  active: boolean;
  browser: ReturnType<typeof useBrowser>;
};

export default function Desktop({ active, browser, session, failed, setSession }: DesktopProps) {
  const drag = useRef<Drag | null>(null);
  const [preview, setPreview] = useState<AppWindow>();
  const surface = useRef<HTMLDivElement>(null);
  const [editorKey, setEditorKey] = useState(0);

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

  function act(app: App, action: Action) {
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
          <button key={app} className="shortcut" onClick={() => act(app, 'show')}>
            <Icon app={app} />{app}
          </button>
        ))}
        {apps.map(app => {
          const index = windows.findIndex(win => win.app === app);
          const win = windows[index];
          if (!win || win.minimized) return null;
          const bounds = preview?.app === app ? preview.bounds : win.bounds;
          return (
            <section key={app} aria-label={app} className={`window ${focused === app ? 'focused' : ''}`}
              style={{ zIndex: index + 1, ...(win.maximized ? { inset: 0 } : bounds) }}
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
                  navigate={folder => setSession(state => state && { ...state, folder })} />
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
