import assert from 'node:assert/strict';
import test from 'node:test';
import {
  apps, changeBounds, dialogPosition, dropShortcut, shortcutPosition, shortcutSize, updateWindows, workspace,
} from '../src/components/computer/windows.ts';

test('dragging a dialog keeps its title and actions inside the workspace', () => {
  const bounds = { left: 370, top: 200, width: 460, height: 220 };
  assert.deepEqual(dialogPosition(bounds, 50, -30), { left: 420, top: 170 });
  assert.deepEqual(dialogPosition(bounds, -900, -900), { left: 0, top: 0 });
  assert.deepEqual(dialogPosition(bounds, 900, 900), {
    left: workspace.width - bounds.width, top: workspace.height - bounds.height,
  });
});

test('Freedoom wraps to the second column without disturbing a saved desktop', () => {
  const position = shortcutPosition({}, 'Freedoom');
  assert.deepEqual(position, { left: 20 + shortcutSize, top: 20 });
  const saved = { Notes: position };
  assert.deepEqual(shortcutPosition(saved, 'Browser'), shortcutPosition({}, 'Browser'));
  assert.notDeepEqual(shortcutPosition(saved, 'Freedoom'), position);
});

test('shortcuts snap to the grid and swap with occupied slots, including defaults', () => {
  const origin = shortcutPosition({}, 'Notes');
  const moved = dropShortcut({}, 'Notes', origin.left + shortcutSize + 4, origin.top - 3);
  assert.deepEqual(moved.Notes, { left: origin.left + shortcutSize, top: origin.top });
  const target = shortcutPosition({}, 'Browser');
  const swapped = dropShortcut(moved, 'Notes', target.left, target.top);
  assert.deepEqual(swapped.Notes, target);
  assert.deepEqual(swapped.Browser, moved.Notes);
  assert.deepEqual(dropShortcut(swapped, 'Browser', origin.left, origin.top).Browser, origin);
});

test('all shortcuts stay fully inside the workspace after repeated drops beyond its edges', () => {
  let layout = {};
  for (const app of apps) {
    layout = dropShortcut(layout, app, 5000, 5000);
    assert.equal(layout[app].left + shortcutSize, workspace.width - 20);
    assert.equal(layout[app].top + shortcutSize, workspace.height - 20);
  }
  layout = dropShortcut(layout, 'Minesweeper', -5000, -5000);
  assert.deepEqual(layout.Minesweeper, shortcutPosition({}, 'Notes'));
  const positions = apps.map(app => JSON.stringify(shortcutPosition(layout, app)));
  assert.equal(new Set(positions).size, apps.length);
});

test('launch, focus, minimize, restore and close keep one window per app', () => {
  let windows = updateWindows([], 'Notes', 'show');
  windows = updateWindows(windows, 'Wallpaper', 'show');
  windows = updateWindows(windows, 'Notes', 'show');
  assert.deepEqual(windows.map(win => win.app), ['Wallpaper', 'Notes']);
  windows = updateWindows(windows, 'Notes', 'minimize');
  assert.equal(windows.filter(win => !win.minimized).at(-1).app, 'Wallpaper');
  windows = updateWindows(windows, 'Notes', 'show');
  assert.equal(windows.at(-1).minimized, false);
  windows = updateWindows(windows, 'Wallpaper', 'close');
  assert.equal(windows.length, 1);
  assert.equal(windows[0].app, 'Notes');
});

test('maximize preserves normal bounds through minimize and restore', () => {
  const original = updateWindows([], 'Notes', 'show');
  let windows = updateWindows(original, 'Notes', 'maximize');
  windows = updateWindows(windows, 'Notes', 'minimize');
  windows = updateWindows(windows, 'Notes', 'show');
  assert.equal(windows[0].maximized, true);
  assert.deepEqual(updateWindows(windows, 'Notes', 'maximize'), original);
});

test('dragging stops at the left edge and allows partial overflow on the right and bottom', () => {
  const bounds = updateWindows([], 'Notes', 'show')[0].bounds;
  const moved = changeBounds(bounds, false, -5000, 5000);
  assert.deepEqual(moved, { ...bounds, left: 0, top: workspace.height - 32 });
  const right = changeBounds(moved, false, 5000, -5000);
  assert.deepEqual(right, { ...bounds, left: workspace.width - 32, top: 0 });
  assert.deepEqual(changeBounds(right, false, bounds.left - right.left, bounds.top), bounds);
});

test('resizing a partially visible window avoids jumps', () => {
  const bounds = updateWindows([], 'Notes', 'show')[0].bounds;
  const corner = changeBounds(bounds, false, 5000, 5000);
  assert.deepEqual(changeBounds(corner, true, 0, 0), corner);
});

test('on-screen resize stays inside the work area above the taskbar', () => {
  const bounds = updateWindows([], 'Notes', 'show')[0].bounds;
  const expanded = changeBounds(bounds, true, 5000, 5000);
  assert.equal(expanded.left + expanded.width, workspace.width);
  assert.equal(expanded.top + expanded.height, workspace.height);
  const shrunk = changeBounds(bounds, true, -5000, -5000);
  assert.ok(shrunk.width >= 360 && shrunk.height >= 210);
});
