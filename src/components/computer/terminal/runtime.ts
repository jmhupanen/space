import type { App } from '../windows';
import { relocate, type Move } from './filesystem.ts';
import type { Process } from './shell';

export interface LogLine { text: string; cwd?: string }

function initial() {
  return { cwd: '', stack: [] as string[], input: '', output: [] as LogLine[], busy: false };
}

// One runtime per monitor. Timers survive switching between the two desktop views.
export class Runtime {
  private view = initial();
  private listeners = new Set<() => void>();
  private nextPid = 101;
  private apps = new Map<App, number>();
  private jobs = new Map<number, { name: string; timer: ReturnType<typeof setTimeout>; background: boolean }>();

  snapshot = () => this.view;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  update(patch: Partial<typeof this.view>) {
    this.view = { ...this.view, ...patch };
    this.listeners.forEach(listener => listener());
  }

  print(text: string) {
    if (!text) return;
    const lines = text.split(/(?<=\n)/).slice(-2000).map(text => ({ text }));
    this.update({ output: this.view.output.concat(lines).slice(-2000) });
  }

  printPrompt(suffix = '') {
    const { output, cwd, input } = this.view;
    this.update({ output: [...output, { cwd, text: input + suffix + '\n' }].slice(-2000) });
  }

  move(move: Move) {
    this.update(relocate(this.view, move));
  }

  typeFromLauncher(event: KeyboardEvent, field: HTMLInputElement) {
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey ||
        event.altKey || event.key.length !== 1) return;
    event.preventDefault();
    field.focus({ preventScroll: true });
    if (!this.view.busy) this.update({ input: this.view.input + event.key });
  }

  processes(windows: { app: App }[]): Process[] {
    const processes = windows.map(({ app }) => {
      if (!this.apps.has(app)) this.apps.set(app, this.nextPid++);
      return { pid: this.apps.get(app)!, name: app };
    });
    return [...processes, ...Array.from(this.jobs, ([pid, job]) => ({ pid, name: job.name, sleeping: true }))];
  }

  sleep(seconds: number, background: boolean) {
    const pid = this.nextPid++;
    const name = 'sleep ' + seconds;
    const timer = setTimeout(() => {
      this.jobs.delete(pid);
      if (background) this.print('[' + pid + '] Done ' + name + '\n');
      else this.update({ busy: false });
    }, seconds * 1000);
    this.jobs.set(pid, { name, timer, background });
    if (background) this.print('[' + pid + '] ' + name + '\n');
    else this.update({ busy: true });
  }

  kill(pid: number) {
    const job = this.jobs.get(pid);
    if (!job) return Array.from(this.apps).find(([, id]) => id === pid)?.[0];
    clearTimeout(job.timer);
    this.jobs.delete(pid);
    if (job.background) this.print('[' + pid + '] Terminated\n');
    else this.update({ busy: false });
  }

  interrupt() {
    if (this.view.busy) this.print('^C\n');
    else this.printPrompt('^C');
    for (const [pid, job] of this.jobs) if (!job.background) this.kill(pid);
    this.update({ input: '' });
  }

  close(app: App) {
    this.apps.delete(app);
    if (app !== 'Terminal') return;
    this.jobs.forEach(job => clearTimeout(job.timer));
    this.jobs.clear();
    this.update(initial());
  }
}
