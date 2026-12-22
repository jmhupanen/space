export const workspace = { width: 1200, height: 620 };
export const apps = ['Notes', 'File Explorer', 'Wallpaper', 'Browser', 'Minesweeper', 'Freedoom', 'Terminal'] as const;
export type App = typeof apps[number];

const defaults = {
  Terminal: { left: 210, top: 65, width: 780, height: 490 },
  Notes: { left: 180, top: 62, width: 650, height: 460 },
  'File Explorer': { left: 400, top: 100, width: 660, height: 450 },
  Wallpaper: { left: 585, top: 180, width: 460, height: 290 },
  Browser: { left: 145, top: 24, width: 1010, height: 570 },
  Minesweeper: { left: 360, top: 14, width: 480, height: 592 },
  Freedoom: { left: 240, top: 10, width: 720, height: 600 },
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

export function dialogPosition(bounds: AppWindow['bounds'], dx: number, dy: number) {
  return {
    left: clamp(bounds.left + dx, 0, workspace.width - bounds.width),
    top: clamp(bounds.top + dy, 0, workspace.height - bounds.height),
  };
}

export type ShortcutLayout = Partial<Record<App, { left: number; top: number }>>;
export const shortcutSize = 116;
const inset = 20;

export function shortcutPosition(layout: ShortcutLayout, app: App) {
  if (layout[app]) return layout[app];
  const rows = Math.floor((workspace.height - 2 * inset) / shortcutSize);
  let slot = apps.indexOf(app);
  // An older saved layout may already use the first cell of the next column.
  while (true) {
    const left = inset + Math.floor(slot / rows) * shortcutSize;
    const top = inset + (slot % rows) * shortcutSize;
    if (!Object.values(layout).some(p => p.left === left && p.top === top)) return { left, top };
    slot++;
  }
}

export function dropShortcut(layout: ShortcutLayout, app: App, left: number, top: number) {
  function snap(value: number, extent: number) {
    const last = Math.floor((extent - 2 * inset) / shortcutSize) - 1;
    return inset + shortcutSize * clamp((value - inset) / shortcutSize, 0, last);
  }
  const target = { left: snap(left, workspace.width), top: snap(top, workspace.height) };
  const occupant = apps.find(other => {
    const position = shortcutPosition(layout, other);
    return position.left === target.left && position.top === target.top;
  });
  if (occupant === app) return layout;
  // Freeze the resolved grid so moving an old shortcut cannot shift a new one.
  const next: ShortcutLayout = {};
  for (const item of apps) next[item] = shortcutPosition(layout, item);
  next[app] = target;
  if (occupant) next[occupant] = shortcutPosition(layout, app);
  return next;
}

// Keep the title bar reachable at the right and bottom edges.
const grip = 32;

export function changeBounds(bounds: AppWindow['bounds'], resize: boolean, dx: number, dy: number) {
  const { left, top, width, height } = bounds;
  return resize ? {
    left, top,
    width: clamp(width + dx, 360, Math.max(width, workspace.width - left)),
    height: clamp(height + dy, 210, Math.max(height, workspace.height - top)),
  } : {
    width, height,
    left: clamp(left + dx, 0, workspace.width - grip),
    top: clamp(top + dy, 0, workspace.height - grip),
  };
}
