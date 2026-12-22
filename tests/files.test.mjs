import assert from 'node:assert/strict';
import test from 'node:test';
import { basename, createEntry, initialFiles, parent, writeText } from '../src/components/computer/files.ts';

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
