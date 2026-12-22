import { useState } from 'react';
import { basename, createEntry, parent, type Entry } from './files';
import './files.css';

interface ExplorerProps {
  files: Entry[];
  folder: string;
  navigate: (folder: string) => void;
  open: (path: string) => void;
  create: (entry: Entry) => void;
  cancel?: () => void;
  newFile?: boolean;
}

export default function FileExplorer({ files, folder, navigate, open, create, cancel, newFile }: ExplorerProps) {
  const [kind, setKind] = useState<Entry['kind'] | null>(newFile ? 'text' : null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const entries = files.filter(entry => parent(entry.path) === folder)
    .sort((a, b) => a.kind.localeCompare(b.kind) || a.path.localeCompare(b.path));

  function openEntry(entry: Entry) {
    if (entry.kind === 'folder') navigate(entry.path);
    else open(entry.path);
  }

  function reset() {
    setKind(null);
    setName('');
    setError('');
  }

  return (
    <div className="file-browser" onKeyDown={event => {
      if (event.key !== 'Escape' || (!kind && !cancel)) return;
      event.preventDefault();
      if (kind) reset();
      else cancel?.();
    }}>
      <div className="file-bar">
        <button disabled={!folder} aria-label="Up one folder" onClick={() => navigate(parent(folder))}>↑</button>
        <button onClick={() => navigate('')}>Home</button>
        <span title={'Home' + folder}>{folder}</span>
        {cancel && <button onClick={cancel}>Back to note</button>}
      </div>
      {kind ? (
        <form onSubmit={event => {
          event.preventDefault();
          const entry = createEntry(files, folder, kind, name);
          if (typeof entry === 'string') return setError(entry);
          create(entry);
          reset();
        }}>
          <div className="file-bar">
            <input autoFocus aria-label="Name" placeholder={kind === 'folder' ? 'Folder name' : 'File name (.txt)'}
              value={name} onChange={event => { setName(event.target.value); setError(''); }} />
            <button type="submit">Create</button>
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
            onClick={event => { if (event.detail === 0) openEntry(entry); }}
            onDoubleClick={() => openEntry(entry)}>
            <span aria-hidden="true" className={entry.kind === 'folder' ? 'icon Explorer' : 'icon Notes'} />
            <span>{basename(entry.path)}</span>
            <small>{entry.kind === 'folder' ? 'Folder' : 'Text file'}</small>
          </button>
        ))}
      </div>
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
  if (!file || file.kind !== 'text') return null;

  if (view === 'open' || view === 'new') {
    return <FileExplorer files={files} folder={folder} navigate={setFolder} newFile={view === 'new'}
      cancel={() => setView('editor')} open={next => { setView('editor'); open(next); }}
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
      <textarea aria-label="Note" placeholder="Write a note…" value={file.content}
        onChange={event => edit(event.target.value)} />
    </>
  );
}
