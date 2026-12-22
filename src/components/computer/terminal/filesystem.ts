import { basename, createEntry, parent, writeText, type Entry } from '../files.ts';

export interface Location { cwd: string; stack: string[] }
export type Move = { path: string; destination: string | null };

export function relocate(location: Location, { path, destination }: Move) {
  function update(p: string) {
    if (p !== path && !p.startsWith(path + '/')) return p;
    return destination === null ? parent(path) : destination + p.slice(path.length);
  }
  return { cwd: update(location.cwd), stack: location.stack.map(update) };
}

const root: Entry = { path: '', kind: 'folder' };
export class FileTree {
  files: Entry[];
  cwd: string;
  constructor(files: Entry[], cwd: string) {
    this.files = files;
    this.cwd = cwd;
  }

  create(folder: string, name: string, kind: Entry['kind']) {
    const entry = createEntry(this.files, folder, kind, name);
    if (typeof entry === 'string') throw Error(name + ': ' + entry);
    this.files = [...this.files, entry];
    return entry;
  }

  // Resolve each component against real folders, preserving spelling from Explorer.
  lookup(input: string, parents = false): Entry | undefined {
    if (!input) throw Error('Empty path');
    let current = input.startsWith('/') ? '' : this.cwd;
    const parts = input.split('/');
    for (const [i, part] of parts.entries()) {
      if (!part || part === '.') continue;
      if (part === '..') {
        current = parent(current);
        continue;
      }
      const path = current + '/' + part;
      let entry = this.files.find(f => f.path.toLowerCase() === path.toLowerCase());
      if (!entry && parents) entry = this.create(current, part, 'folder');
      if (i === parts.length - 1) return entry;
      if (!entry) throw Error(path + ': No such directory');
      if (entry.kind !== 'folder') throw Error(path + ': Not a directory');
      current = entry.path;
    }
    return current ? this.files.find(f => f.path === current) : root;
  }

  get(input: string) {
    const entry = this.lookup(input);
    if (!entry) throw Error(input + ': No such file or directory');
    return entry;
  }

  folder(input: string) {
    const entry = this.get(input);
    if (entry.kind !== 'folder') throw Error(input + ': Not a directory');
    return entry.path;
  }

  read(input: string) {
    const entry = this.get(input);
    if (entry.kind !== 'text') throw Error(input + ': Is a directory');
    return entry.content;
  }

  target(input: string) {
    const slash = input.lastIndexOf('/');
    return this.folder(slash < 0 ? '.' : input.slice(0, slash + 1));
  }

  write(input: string, data: string, append: boolean) {
    let entry = this.lookup(input);
    if (!entry) {
      const name = basename(input);
      if (name && !name.toLowerCase().endsWith('.txt')) entry = this.lookup(input + '.txt');
      entry ??= this.create(this.target(input), name, 'text');
    }
    if (entry.kind !== 'text') throw Error(input + ': Is a directory');
    this.files = writeText(this.files, entry.path, (append ? entry.content : '') + data);
  }

  transfer(source: string, target: string, copy: boolean, recursive: boolean): Move | undefined {
    const entry = this.get(source);
    if (!entry.path) throw Error('Cannot transfer root');
    if (copy && entry.kind === 'folder' && !recursive) throw Error('Use cp -r for directories');
    const existing = this.lookup(target);
    if (existing?.kind === 'text') throw Error(target + ': Already exists');
    const folder = existing?.path ?? this.target(target);
    if (folder === entry.path || folder.startsWith(entry.path + '/')) throw Error('Destination inside source');
    const name = basename(existing ? entry.path : target);
    const next = createEntry(this.files, folder, entry.kind, name);
    if (typeof next === 'string') throw Error(next);
    if (!copy) return { path: entry.path, destination: next.path };
    const copies = this.files.filter(f => f === entry || f.path.startsWith(entry.path + '/'))
      .map(f => ({ ...f, path: next.path + f.path.slice(entry.path.length) }));
    this.files = [...this.files, ...copies];
  }
}
