import { useRef, useState } from 'react';
import { basename, createEntry, parent, type Entry } from './files';
import type { Confirmation } from './SystemDialog';
import './files.css';

interface ExplorerProps {
  files: Entry[];
  folder: string;
  navigate: (folder: string) => void;
  open: (path: string) => void;
  create: (entry: Entry) => void;
  change?: (path: string, destination: string | null) => void;
  confirm?: (dialog: Confirmation) => void;
  cancel?: () => void;
  newFile?: boolean;
}

export default function FileExplorer({ files, folder, navigate, open, create, change, confirm, cancel, newFile }: ExplorerProps) {
  const browser = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<{ entry: Entry; left: number; top: number; trigger: HTMLButtonElement }>();
  const [target, setTarget] = useState<Entry>();
  const [kind, setKind] = useState<Entry['kind'] | null>(newFile ? 'text' : null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const entries = files.filter(entry => parent(entry.path) === folder)
    .sort((a, b) => a.kind.localeCompare(b.kind) || a.path.localeCompare(b.path));

  function openEntry(entry: Entry) {
    if (target) reset();
    if (entry.kind === 'folder') navigate(entry.path);
    else open(entry.path);
  }

  function beginRename(entry: Entry) {
    reset();
    setTarget(entry);
    setKind(entry.kind);
    setName(basename(entry.path));
    browser.current!.scrollTop = 0;
  }

  function requestDelete(entry: Entry, trigger: HTMLButtonElement) {
    setMenu(undefined);
    const folder = entry.kind === 'folder';
    confirm?.({
      title: folder ? 'Delete folder?' : 'Delete file?',
      message: `Permanently delete “${basename(entry.path)}”${folder ? ' and all its contents' : ''}? This can’t be undone.`,
      confirmLabel: 'Delete',
      destructive: true,
      trigger,
      onConfirm: () => { change?.(entry.path, null); reset(); },
    });
  }

  function reset() {
    setTarget(undefined);
    setMenu(undefined);
    setKind(null);
    setName('');
    setError('');
  }

  return (
    <div className="file-browser" ref={browser} onScroll={() => setMenu(undefined)} onKeyDown={event => {
      if (event.key !== 'Escape' || (!menu && !target && !kind && !cancel)) return;
      event.preventDefault();
      if (menu) {
        setMenu(undefined);
        menu.trigger.focus();
      } else if (kind || target) reset();
      else cancel?.();
    }}>
      <div className="file-bar" onClick={() => { if (target) reset(); }}>
        <button disabled={!folder} aria-label="Up one folder" onClick={() => navigate(parent(folder))}>↑</button>
        <button onClick={() => navigate('')}>Home</button>
        <span title={'Home' + folder}>{folder}</span>
        {cancel && <button onClick={cancel}>Back to note</button>}
      </div>
      {kind ? (
        <form onSubmit={event => {
          event.preventDefault();
          const entry = createEntry(files.filter(file => file.path !== target?.path), folder, kind, name);
          if (typeof entry === 'string') return setError(entry);
          if (target) change?.(target.path, entry.path);
          else create(entry);
          reset();
        }}>
          <div className="file-bar">
            <input key={target?.path} autoFocus aria-label="Name"
              onFocus={event => { if (target) event.currentTarget.select(); }}
              placeholder={kind === 'folder' ? 'Folder name' : 'File name (.txt)'}
              value={name} onChange={event => { setName(event.target.value); setError(''); }} />
            <button type="submit">{target ? 'Rename' : 'Create'}</button>
            <button type="button" onClick={reset}>Cancel</button>
          </div>
          {error && <div role="alert">{error}</div>}
        </form>
      ) : (
        <div className="file-bar">
          <button onClick={() => setKind('folder')}>+ New folder</button>
          <button onClick={() => setKind('text')}>+ New text file</button>
        </div>
      )}
      <div className="file-list" key={folder}>
        {!entries.length && <p>This folder is empty</p>}
        {entries.map(entry => (
          <button key={entry.path} title={basename(entry.path)}
            aria-expanded={change ? menu?.entry.path === entry.path : undefined}
            onContextMenu={event => {
              if (!change) return;
              event.preventDefault();
              const panel = browser.current!;
              const rect = panel.getBoundingClientRect();
              const row = event.currentTarget.getBoundingClientRect();
              const left = ((event.clientX || row.left) - rect.left) * panel.offsetWidth / rect.width;
              const top = ((event.clientY || row.bottom) - rect.top) * panel.offsetHeight / rect.height;
              setMenu({ entry, trigger: event.currentTarget, left, top: top + panel.scrollTop });
            }}
            onClick={event => { if (event.detail === 0) openEntry(entry); }}
            onDoubleClick={() => openEntry(entry)}>
            <span aria-hidden="true" className={entry.kind === 'folder' ? 'icon Explorer' : 'icon Notes'} />
            <span>{basename(entry.path)}</span>
            <small>{entry.kind === 'folder' ? 'Folder' : 'Text file'}</small>
          </button>
        ))}
      </div>
      {menu && (
        <div key={menu.entry.path} className="file-menu file-context" role="group"
          aria-label={basename(menu.entry.path)}
          ref={node => {
            if (!node) return;
            const panel = node.parentElement!;
            node.style.left = Math.min(menu.left, panel.clientWidth - node.offsetWidth) + 'px';
            node.style.top = Math.min(menu.top, panel.scrollTop + panel.clientHeight - node.offsetHeight) + 'px';
            if (!node.contains(document.activeElement)) node.querySelector('button')?.focus({ preventScroll: true });
          }}
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) setMenu(undefined);
          }}>
          <button onClick={() => beginRename(menu.entry)}>Rename</button>
          {confirm && <button className="file-delete" onClick={() => requestDelete(menu.entry, menu.trigger)}>Delete</button>}
        </div>
      )}
    </div>
  );
}

interface NotesProps extends Pick<ExplorerProps, 'files' | 'open' | 'create'> {
  path: string;
  edit: (content: string) => void;
}

export function Notes({ files, path, edit, open, create }: NotesProps) {
  const [view, setView] = useState<'editor' | 'menu' | 'open' | 'new'>('editor');
  const [folder, setFolder] = useState(parent(path));
  const file = files.find(entry => entry.path === path);
  if (file?.kind !== 'text' || view === 'open' || view === 'new') {
    return <FileExplorer files={files} folder={folder} navigate={setFolder} newFile={view === 'new'}
      cancel={file ? () => setView('editor') : undefined} open={next => { setView('editor'); open(next); }}
      create={entry => {
        create(entry);
        if (entry.kind === 'text') setView('editor');
      }} />;
  }

  return (
    <>
      <div className="file-bar" onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setView('editor');
      }} onKeyDown={event => {
        if (event.key === 'Escape' && view === 'menu') {
          event.preventDefault();
          setView('editor');
        }
      }}>
        <button aria-expanded={view === 'menu'}
          onClick={() => setView(view === 'menu' ? 'editor' : 'menu')}>File ▾</button>
        <span title={path}>{basename(path)}</span>
        {view === 'menu' && (
          <div className="file-menu">
            <button onClick={() => { setFolder(parent(path)); setView('open'); }}>Open…</button>
            <button onClick={() => { setFolder(parent(path)); setView('new'); }}>New text file…</button>
          </div>
        )}
      </div>
      {/* Session updates cross the monitor's React root. Let the browser keep the caret between renders. */}
      <textarea key={path} aria-label="Note" placeholder="Write a note…" defaultValue={file.content}
        onChange={event => edit(event.target.value)} />
    </>
  );
}
