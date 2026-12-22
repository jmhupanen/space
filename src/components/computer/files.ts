export type Entry = { path: string; kind: 'folder' } | { path: string; kind: 'text'; content: string };

export function initialFiles(note = '') {
  const document = '/Notes.txt';
  const files: Entry[] = [{ path: document, kind: 'text', content: note }];
  return { document, files, folder: '' };
}

export function parent(path: string) {
  return path.slice(0, path.lastIndexOf('/'));
}

export function basename(path: string) {
  return path.slice(path.lastIndexOf('/') + 1);
}

export function createEntry(files: Entry[], folder: string, kind: Entry['kind'], input: string): Entry | string {
  let name = input.trim();
  if (!name || name === '.' || name === '..' || /[/\\]/.test(name)) {
    return 'Enter a name without slashes or path segments.';
  }
  if (kind === 'text' && !name.toLowerCase().endsWith('.txt')) name += '.txt';
  const path = folder + '/' + name;
  if (files.some(file => file.path.toLowerCase() === path.toLowerCase())) {
    return 'This name is already in use.';
  }
  return kind === 'folder' ? { path, kind } : { path, kind, content: '' };
}

export function writeText(files: Entry[], path: string, content: string) {
  return files.map(file => file.path === path && file.kind === 'text' ? { ...file, content } : file);
}
