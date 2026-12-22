export const workspace = { width: 1200, height: 620 };
export const apps = ['Notes', 'File Explorer', 'Wallpaper', 'Browser', 'Minesweeper'] as const;
export type App = typeof apps[number];

const defaults = {
  Notes: { left: 180, top: 62, width: 650, height: 460 },
  'File Explorer': { left: 400, top: 100, width: 660, height: 450 },
  Wallpaper: { left: 585, top: 180, width: 460, height: 290 },
  Browser: { left: 145, top: 24, width: 1010, height: 570 },
  Minesweeper: { left: 360, top: 14, width: 480, height: 592 },
};

export interface AppWindow {
  app: App;
  bounds: typeof defaults.Notes;
  minimized: boolean;
  maximized: boolean;
}

export type Action = 'show' | 'minimize' | 'maximize' | 'close';

// Back to front. The last visible window owns focus.
export function updateWindows(windows: AppWindow[], app: App, action: Action) {
  const others = windows.filter(win => win.app !== app);
  if (action === 'close') return others;
  const win = windows.find(win => win.app === app) ??
    { app, bounds: defaults[app], minimized: false, maximized: false };
  return [...others, {
    ...win,
    minimized: action === 'minimize',
    maximized: action === 'maximize' ? !win.maximized : win.maximized,
  }];
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function changeBounds(bounds: AppWindow['bounds'], resize: boolean, dx: number, dy: number) {
  const { left, top, width, height } = bounds;
  return resize ? {
    left, top,
    width: clamp(width + dx, 360, workspace.width - left),
    height: clamp(height + dy, 210, workspace.height - top),
  } : {
    width, height,
    left: clamp(left + dx, 0, workspace.width - width),
    top: clamp(top + dy, 0, workspace.height - height),
  };
}
