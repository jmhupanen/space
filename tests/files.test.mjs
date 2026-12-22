import assert from 'node:assert/strict';
import test from 'node:test';
import { basename, changeEntry, createEntry, initialFiles, parent, writeText } from '../src/components/computer/files.ts';

test('the original note remains available when editing a nested text file', () => {
  const { files, document } = initialFiles('Keep this');
  files.push(createEntry(files, '', 'folder', 'Work'));
  files.push(createEntry(files, '/Work', 'folder', 'Drafts'));
  const draft = createEntry(files, '/Work/Drafts', 'text', ' Notes ');
  assert.equal(draft.path, '/Work/Drafts/Notes.txt');
  assert.equal(basename(draft.path), 'Notes.txt');
  assert.equal(parent(draft.path), '/Work/Drafts');
  assert.equal(parent(document), '');
  const updated = writeText([...files, draft], draft.path, 'New text');
  assert.equal(updated.find(file => file.path === document).content, 'Keep this');
  assert.equal(updated.at(-1).content, 'New text');
  assert.equal(draft.content, '');
});

test('invalid names and conflicting names cannot overwrite files or folders', () => {
  const { files } = initialFiles();
  for (const name of ['', ' ', '.', '..', 'a/b', 'a\\b', 'notes', 'NOTES.TXT']) {
    assert.equal(typeof createEntry(files, '', 'text', name), 'string');
  }
  assert.equal(typeof createEntry(files, '', 'folder', ' Notes.txt '), 'string');
  assert.equal(createEntry(files, '', 'text', 'Other.TXT').path, '/Other.TXT');
});

test('renaming and deleting a folder tracks nested paths and leaves similar names alone', () => {
  const state = initialFiles('Keep');
  state.files.push(
    { path: '/Work', kind: 'folder' },
    { path: '/Work/Drafts', kind: 'folder' },
    { path: '/Work/Drafts/Test.txt', kind: 'text', content: 'Draft' },
    { path: '/Workshop', kind: 'folder' },
  );
  state.folder = '/Work/Drafts';
  state.document = '/Work/Drafts/Test.txt';
  const renamed = changeEntry(state, '/Work', '/work');
  assert.equal(renamed.folder, '/work/Drafts');
  assert.equal(renamed.document, '/work/Drafts/Test.txt');
  assert.equal(renamed.files.find(file => file.path === renamed.document).content, 'Draft');
  const deleted = changeEntry(renamed, '/work', null);
  assert.equal(deleted.document, '');
  assert.equal(deleted.folder, '');
  assert.deepEqual(deleted.files, [state.files[0], state.files.at(-1)]);
});

test('renaming the open note preserves its text and deleting the last note leaves an empty explorer', () => {
  const state = initialFiles('Hello');
  const renamed = changeEntry(state, state.document, '/New.txt');
  assert.equal(renamed.document, '/New.txt');
  assert.equal(renamed.files[0].content, 'Hello');
  assert.deepEqual(changeEntry(renamed, renamed.document, null), { document: '', folder: '', files: [] });
});
