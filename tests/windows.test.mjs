import assert from 'node:assert/strict';
import test from 'node:test';
import { changeBounds, updateWindows, workspace } from '../src/components/computer/windows.ts';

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

test('drag and resize stay inside the work area above the taskbar', () => {
  const bounds = updateWindows([], 'Notes', 'show')[0].bounds;
  const moved = changeBounds(bounds, false, -5000, 5000);
  assert.equal(moved.left, 0);
  assert.equal(moved.top + moved.height, workspace.height);
  const expanded = changeBounds(bounds, true, 5000, 5000);
  assert.equal(expanded.left + expanded.width, workspace.width);
  assert.equal(expanded.top + expanded.height, workspace.height);
  const shrunk = changeBounds(bounds, true, -5000, -5000);
  assert.ok(shrunk.width >= 360 && shrunk.height >= 210);
});
