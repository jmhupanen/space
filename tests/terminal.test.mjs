import assert from 'node:assert/strict';
import test from 'node:test';
import { initialFiles, changeEntry } from '../src/components/computer/files.ts';
import { execute, complete } from '../src/components/computer/terminal/shell.ts';
import { relocate } from '../src/components/computer/terminal/filesystem.ts';
import { Runtime } from '../src/components/computer/terminal/runtime.ts';

function session() {
  let state = { ...initialFiles('Keep'), cwd: '', stack: [], history: [], processes: [] };
  return (line, fails = false) => {
    const result = execute(line, state);
    assert.equal(result.status, fails ? 1 : 0, line + ' ' + result.stderr);
    if (fails) {
      assert.equal(result.files, state.files);
      assert.equal(result.stdout, '');
      assert.ok(result.stderr);
      return result.stderr;
    }
    state = { ...state, files: result.files, ...result.location };
    if (result.action?.type === 'move') {
      const { path, destination } = result.action.move;
      state = { ...state, ...changeEntry(state, path, destination), ...relocate(state, result.action.move) };
    }
    return result.stdout;
  };
}

test('directories, quoted paths, case, stack and moves track Explorer paths', () => {
  const run = session();
  run('mkdir -p "My Projects/Drafts"');
  run('cd My\\ Projects');
  run('pushd drafts');
  assert.equal(run('pwd'), '/My Projects/Drafts\n');
  run('mv "/My Projects" /Work');
  assert.equal(run('pwd'), '/Work/Drafts\n');
  run('popd');
  assert.equal(run('pwd'), '/Work\n');
  run('popd', true);
  run('cd ../../..');
  assert.equal(run('ls'), 'Notes.txt\nWork/\n');
  run('rmdir Work', true);
  run('rmdir Work/Drafts');
  run('rmdir Work');
  run('cd');
  assert.equal(run('pwd'), '/\n');
});

test('pipelines, escaping, output streams and appending work together', () => {
  const run = session();
  run('echo 10>numbers.txt');
  run('echo 2 >>numbers.txt');
  run('echo 2 | tee -a numbers.txt');
  assert.equal(run('cat numbers.txt|sort -nu|tee sorted.txt'), '2\n10\n');
  assert.equal(run('sort -rn sorted.txt'), '10\n2\n');
  assert.equal(run('echo -n "|" ">" "&" "" a\\ b'), '| > &  a b');
  run('echo "B" > "My file.txt"');
  run("echo 'A' >> 'My file.txt'");
  assert.equal(run('sort "My file.txt"'), 'A\nB\n');
  assert.equal(run('cat Notes.txt sorted.txt'), 'Keep2\n10\n');
  run('echo test | tee Notes.txt | invalid', true);
  assert.equal(run('cat Notes.txt'), 'Keep');
});

test('copies are independent, recursive deletion requests confirmation and root is protected', () => {
  const run = session();
  run('mkdir Work');
  run('cp Notes.txt Work');
  run('cp -r Work Backup');
  run('echo changed > Work/Notes.txt');
  run('mv Backup/Notes.txt backup.txt');
  run('rm Work/Notes.txt');
  assert.equal(run('cat backup.txt'), 'Keep');
  for (const command of ['rm -r /', 'rmdir /', 'mv / Test', 'cp Work x', 'cp -r Work Work/child',
    'mv Work Work/child', 'cp Notes.txt backup.txt', 'mv Notes.txt backup.txt', 'mkdir WORK',
    'rm Work', 'rmdir Notes.txt', 'cd Notes.txt', 'cat Work', 'ls Notes.txt/..']) run(command, true);
  const state = { files: [{ path: '/Work', kind: 'folder' }], cwd: '', stack: [] };
  assert.deepEqual(execute('rm -r Work', state).action,
    { type: 'move', move: { path: '/Work', destination: null }, confirm: true });
});

test('syntax and option errors never commit partial changes', () => {
  const run = session();
  for (const command of ['echo |', '| sort', 'echo >', 'echo > a > b', 'echo "bad', 'echo \\',
    'sleep -5', 'sleep NaN', 'ls -z', 'mv a', 'unknown', 'echo test &', 'mkdir -p a/b | invalid',
    'echo x > missing/a', 'man constructor', 'constructor', 'sleep 10 | sort']) run(command, true);
  assert.equal(run('ls'), 'Notes.txt\n');
});

test('help, history, completion and process actions', () => {
  const state = { ...initialFiles(), cwd: '', stack: [], history: ['pwd', 'ls'],
    processes: [{ pid: 101, name: 'Notes' }] };
  const run = line => execute(line, state);
  assert.equal(run('man').stdout.trim().split('\n').length, 22);
  assert.match(run('man tee').stdout, /Example/);
  assert.equal(run('history 1').stdout, '2  ls\n');
  assert.deepEqual(run('clear').action, { type: 'clear' });
  assert.deepEqual(run('exit').action, { type: 'exit' });
  assert.match(run('ps').stdout, /101 +running +Notes/);
  assert.deepEqual(run('kill 101').action, { type: 'kill', pid: 101 });
  assert.equal(run('kill 999').status, 1);
  assert.deepEqual(run('sleep .25 &').action, { type: 'sleep', background: true, seconds: 0.25 });
  assert.equal(complete('his', state).line, 'history ');
  assert.equal(complete('cat No', state).line, 'cat Notes.txt ');
  assert.equal(complete('cat Notes.txt | so', state).line, 'cat Notes.txt | sort ');
});

test('typing p with focus still on the launcher consumes the pause shortcut and starts pwd', () => {
  const runtime = new Runtime();
  let focused = false;
  const field = { focus() { focused = true; } };
  const event = new Event('keydown', { cancelable: true });
  Object.assign(event, { key: 'p', code: 'KeyP' });
  runtime.typeFromLauncher(event, field);
  assert.equal(event.defaultPrevented, true);
  assert.equal(focused, true);
  assert.equal(runtime.snapshot().input, 'p');
  for (const key of ['Escape', 'Tab', 'Enter']) {
    const other = Object.assign(new Event('keydown', { cancelable: true }), { key });
    runtime.typeFromLauncher(other, field);
    assert.equal(other.defaultPrevented, false);
  }
});

test('scrollback keeps the original prompt paths and leaves printed text unstyled', () => {
  const runtime = new Runtime();
  runtime.update({ input: 'cd Work' });
  runtime.printPrompt();
  runtime.update({ cwd: '/Work', input: 'pwd' });
  runtime.interrupt();
  runtime.print('juho@space:/$ plain text\n');
  assert.deepEqual(runtime.snapshot().output, [
    { cwd: '', text: 'cd Work\n' },
    { cwd: '/Work', text: 'pwd^C\n' },
    { text: 'juho@space:/$ plain text\n' },
  ]);
});

test('stable app PIDs, cancellation, timer completion and session reset', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const runtime = new Runtime();
  const windows = [{ app: 'Notes' }, { app: 'Terminal' }];
  const [notes] = runtime.processes(windows);
  assert.equal(runtime.processes([...windows].reverse())[1].pid, notes.pid);
  assert.equal(runtime.kill(notes.pid), 'Notes');
  runtime.close('Notes');
  assert.notEqual(runtime.processes(windows)[0].pid, notes.pid);
  runtime.sleep(3, false);
  assert.ok(runtime.snapshot().busy);
  runtime.interrupt();
  assert.ok(!runtime.snapshot().busy);
  runtime.sleep(2, true);
  runtime.kill(runtime.processes(windows)[2].pid);
  t.mock.timers.tick(3000);
  assert.ok(!runtime.snapshot().output.some(line => line.text.includes('Done')));
  runtime.sleep(1, true);
  t.mock.timers.tick(1000);
  assert.match(runtime.snapshot().output.at(-1).text, /Done/);
  runtime.sleep(5, true);
  runtime.close('Terminal');
  t.mock.timers.tick(5000);
  assert.deepEqual(runtime.snapshot().output, []);
  assert.equal(runtime.processes([]).length, 0);
});
