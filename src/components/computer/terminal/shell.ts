import { basename, parent, type Entry } from '../files.ts';
import { FileTree, type Location, type Move } from './filesystem.ts';
import { parse, tokenize } from './parser.ts';

export interface Process { pid: number; name: string; sleeping?: boolean }
interface Context extends Location {
  files: Entry[];
  history: string[];
  processes: Process[];
}
export type Effect =
  | { type: 'clear' | 'exit' }
  | { type: 'kill'; pid: number }
  | { type: 'sleep'; seconds: number; background: boolean }
  | { type: 'move'; move: Move; confirm?: boolean };

interface Command {
  usage: string;
  description: string;
  example: string;
  flags?: string;
  run: (args: string[], flags: string, input: string) => string | void;
}

const lines = (values: string[]) => values.length ? values.join('\n') + '\n' : '';
const pad = (text: string) => text.padEnd(13);

function registry(context: Context, tree: FileTree, location: Location, effect: (action: Effect) => void) {
  const commands: Record<string, Command> = {};
  function register(usage: string, description: string, example: string, run: Command['run']) {
    const name = usage.split(' ')[0];
    const flags = usage.match(/\[-([a-z]+)\]/)?.[1];
    commands[name] = { usage, description, example, flags, run };
  }
  register('pwd', 'Print working directory', 'pwd', () => (location.cwd || '/') + '\n');
  register('cd [path]', 'Change working directory', 'cd /', ([path = '/']) => {
    location.cwd = tree.folder(path);
  });
  register('pushd <path>', 'Save directory and change to path', 'pushd /', ([path]) => {
    location.stack.push(location.cwd);
    location.cwd = tree.folder(path);
  });
  register('popd', 'Return to saved directory', 'popd', () => {
    if (!location.stack.length) throw Error('Directory stack empty');
    location.cwd = location.stack.pop()!;
  });
  register('ls [-la] [path]', 'List entries. -l shows type and bytes, -a includes hidden names', 'ls -la /', ([path = '.'], flags) => {
    const entry = tree.get(path);
    const entries = entry.kind === 'text' ? [entry] : tree.files.filter(f =>
      parent(f.path) === entry.path && (flags.includes('a') || !basename(f.path).startsWith('.')));
    return lines(entries.sort((a, b) => a.path.localeCompare(b.path)).map(f => {
      const detail = f.kind === 'folder' ? 'dir   -' : 'file  ' + new TextEncoder().encode(f.content).length;
      return (flags.includes('l') ? pad(detail) : '') + basename(f.path) + (f.kind === 'folder' ? '/' : '');
    }));
  });
  register('cat [files...]', 'Print files or piped text', 'cat Notes.txt', (args, _, input) =>
    args.length ? args.map(path => tree.read(path)).join('') : input);
  register('mkdir [-p] <path>', 'Create directory. -p creates parents', 'mkdir -p Work/Drafts', ([path], flags) => {
    if (flags.includes('p')) {
      if (tree.lookup(path, true)?.kind !== 'folder') throw Error('Not a directory');
    } else {
      const name = path.replace(/\/+$/, '');
      if (!name) throw Error('Root already exists');
      tree.create(tree.target(name), basename(name), 'folder');
    }
  });
  register('cp [-r] <source> <destination>', 'Copy file. -r copies directory trees', 'cp Notes.txt copy.txt',
    ([from, to], flags) => { tree.transfer(from, to, true, flags.includes('r')); });
  register('mv <source> <destination>', 'Move or rename an entry', 'mv copy.txt draft.txt',
    ([from, to]) => { effect({ type: 'move', move: tree.transfer(from, to, false, false)! }); });
  function remove(path: string, folderOnly: boolean, recursive: boolean) {
    const entry = tree.get(path);
    if (!entry.path) throw Error('Cannot remove root');
    if (folderOnly && entry.kind !== 'folder') throw Error('Not a directory');
    if (entry.kind === 'folder' && !recursive) {
      if (!folderOnly) throw Error('Use rm -r for directories');
      if (tree.files.some(f => parent(f.path) === entry.path)) throw Error('Directory not empty');
    }
    effect({ type: 'move', move: { path: entry.path, destination: null }, confirm: recursive && entry.kind === 'folder' });
  }
  register('rm [-r] <path>', 'Delete file. -r confirms removal of a directory tree', 'rm draft.txt',
    ([path], flags) => remove(path, false, flags.includes('r')));
  register('rmdir <path>', 'Remove empty directory', 'rmdir Work', ([path]) => remove(path, true, false));
  register('echo [-n] [text...]', 'Print text. -n omits final newline', 'echo "Hello world"', (args, flags) =>
    args.join(' ') + (flags.includes('n') ? '' : '\n'));
  register('clear', 'Clear screen', 'clear', () => effect({ type: 'clear' }));
  register('history [count]', 'Show recent commands', 'history 10', ([count]) => {
    if (count !== undefined && !/^\d+$/.test(count)) throw Error('Expected a nonnegative integer');
    return lines(context.history.map((line, i) => (i + 1) + '  ' + line)
      .slice(Math.max(0, context.history.length - Number(count ?? context.history.length))));
  });
  register('man [command]', 'Show command documentation', 'man sort', ([name]) => {
    if (name === undefined) return lines(['Use man <command> for examples. Pipes | and redirects > >> are supported.',
      ...Object.keys(commands).sort().map(key => pad(key) + commands[key].description)]);
    if (!Object.hasOwn(commands, name)) throw Error('Unknown command ' + name);
    const cmd = commands[name];
    return lines([cmd.usage, cmd.description, 'Example: ' + cmd.example]);
  });
  register('ps', 'List applications and jobs', 'ps', () => lines([pad('PID') + pad('STATUS') + 'COMMAND',
    ...context.processes.map(p => pad(String(p.pid)) + pad(p.sleeping ? 'sleeping' : 'running') + p.name)]));
  register('kill <pid>', 'Close application or stop job', 'kill 104', ([id]) => {
    if (!/^\d+$/.test(id) || !context.processes.some(p => p.pid === Number(id))) throw Error('No such process');
    effect({ type: 'kill', pid: Number(id) });
  });
  register('sleep <seconds>', 'Pause. Add & to run in background', 'sleep 10 &', ([time]) => {
    if (!/^(?:\d+\.?\d*|\.\d+)$/.test(time) || Number(time) * 1000 > 2147483647) throw Error('Invalid duration');
    effect({ type: 'sleep', seconds: Number(time), background: false });
  });
  register('sort [-rnu] [file]', 'Sort lines. -r reverses, -n compares numbers, -u removes duplicates',
    'cat Notes.txt | sort -u', ([file], flags, input) => {
      const values = (file === undefined ? input : tree.read(file)).split(/\r?\n/);
      if (values.at(-1) === '') values.pop();
      values.sort(flags.includes('n') ? (a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0) : undefined);
      if (flags.includes('r')) values.reverse();
      return lines(flags.includes('u') ? [...new Set(values)] : values);
    });
  register('tee [-a] <file>', 'Save and forward input. -a appends', 'echo hello | tee result.txt',
    ([file], flags, input) => { tree.write(file, input, flags.includes('a')); return input; });
  register('exit', 'Close Terminal', 'exit', () => effect({ type: 'exit' }));
  return commands;
}

function invoke(cmd: Command, args: string[], input: string) {
  let flags = '';
  while (args[0]?.startsWith('-') && args[0] !== '-') {
    const option = args.shift()!;
    if (option === '--') break;
    for (const flag of option.slice(1)) {
      if (!cmd.flags?.includes(flag)) throw Error('Unsupported option -' + flag);
      flags += flag;
    }
  }
  const required = cmd.usage.match(/</g)?.length ?? 0;
  const optional = cmd.usage.match(/\[[a-z]/g)?.length ?? 0;
  if (args.length < required || (!cmd.usage.includes('...') && args.length > required + optional)) {
    throw Error('Usage: ' + cmd.usage);
  }
  return cmd.run(args, flags, input) ?? '';
}

export function execute(line: string, context: Context) {
  const tree = new FileTree(context.files, context.cwd);
  const location = { cwd: context.cwd, stack: [...context.stack] };
  let action: Effect | undefined;
  let stdout = '', name = '';
  try {
    const { pipeline, redirect, background } = parse(line);
    const commands = registry(context, tree, location, value => {
      if (pipeline.length > 1 || redirect) throw Error('Run this command on its own');
      action = value.type === 'sleep' ? { ...value, background } : value;
    });
    for (const [command, ...args] of pipeline) {
      name = command;
      if (!Object.hasOwn(commands, command)) throw Error('Command not found');
      stdout = invoke(commands[command], args, stdout);
      tree.cwd = location.cwd;
    }
    if (redirect) {
      tree.write(redirect.file, stdout, redirect.append);
      stdout = '';
    }
    return { status: 0, stdout, stderr: '', files: tree.files, location, action };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { status: 1, stdout: '', stderr: (name || 'shell') + ': ' + message + '\n',
      files: context.files, location: { cwd: context.cwd, stack: context.stack }, action: undefined };
  }
}

export function complete(line: string, context: Context) {
  const tokens = tokenize(line, true);
  const last = tokens.pop()!;
  const tree = new FileTree(context.files, context.cwd);
  const before = line.slice(0, last.start);
  const command = !tokens.length || (tokens.at(-1)?.operator && tokens.at(-1)?.value === '|');
  const prefix = last.value.slice(0, last.value.lastIndexOf('/') + 1);
  let choices: string[];
  if (command || tokens.at(-1)?.value === 'man') {
    choices = Object.keys(registry(context, tree, context, () => {}));
  } else {
    try {
      const folder = tree.folder(prefix || '.');
      choices = context.files.filter(f => parent(f.path) === folder)
        .map(f => prefix + basename(f.path) + (f.kind === 'folder' ? '/' : ''));
    } catch { return { line, matches: [] }; }
  }
  const matches = choices.filter(s => s.toLowerCase().startsWith(last.value.toLowerCase())).sort();
  if (matches.length !== 1) return { line, matches };
  const match = matches[0];
  return { line: before + match.replace(/[\s\\'"|>&]/g, '\\$&') + (match.endsWith('/') ? '' : ' '), matches };
}
