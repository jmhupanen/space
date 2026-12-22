const canvas = document.querySelector('canvas');
const menu = document.querySelector('main');
const status = document.querySelector('#status');
const progress = document.querySelector('progress');
const actions = document.querySelector('#actions');
const retry = document.querySelector('#retry');
let engine;
let running = false;
let started = false;
let movement = 0;
const held = new Map();

function fail(error) {
  console.error('Freedoom', error);
  running = false;
  if (document.pointerLockElement) document.exitPointerLock();
  engine?.SDL2?.audioContext?.suspend();
  progress.hidden = actions.hidden = true;
  menu.hidden = retry.hidden = false;
  status.textContent = 'Could not start Freedoom.';
}
retry.onclick = () => location.reload();

function storageWarning() {
  document.querySelector('aside').textContent = 'Storage unavailable. Saves may be lost on close.';
}

async function restoreSaves(fs) {
  const db = await new Promise((resolve, reject) => {
    const open = indexedDB.open('freedoom-phase1', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('slots');
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
    open.onblocked = reject;
  });
  await new Promise((resolve, reject) => {
    const transaction = db.transaction('slots');
    transaction.onabort = reject;
    transaction.oncomplete = resolve;
    const cursor = transaction.objectStore('slots').openCursor();
    cursor.onsuccess = () => {
      const row = cursor.result;
      if (!row) return;
      fs.writeFile(row.key, row.value);
      row.continue();
    };
  });

  // Chocolate Doom commits a complete slot by renaming its temporary file.
  const rename = fs.rename;
  fs.rename = (from, to) => {
    rename(from, to);
    if (!to.startsWith('/saves/')) return;
    try {
      const transaction = db.transaction('slots', 'readwrite');
      transaction.onabort = storageWarning;
      transaction.objectStore('slots').put(fs.readFile(to), to);
    } catch { storageWarning(); }
  };
  window.addEventListener('pagehide', () => db.close());
}

function pause() {
  if (!running) return;
  for (const key of held.values()) {
    canvas.dispatchEvent(new KeyboardEvent('keyup', key));
  }
  held.clear();
  movement = 0;
  canvas.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
  running = false;
  if (document.pointerLockElement) document.exitPointerLock();
  engine._DB_PauseMainLoop();
  engine.SDL2.audioContext?.suspend();
  status.textContent = 'PHASE 1 · Paused';
  menu.hidden = false;
}

function play(mouse) {
  canvas.focus({ preventScroll: true });
  menu.hidden = true;
  running = true;
  try {
    if (!started) {
      started = true;
      engine.callMain(['-window', '-nograbmouse', '-iwad', '/freedoom1.wad',
        '-savedir', '/saves', '-config', '/default.cfg', '-extraconfig', '/chocolate.cfg']);
    } else engine._DB_ResumeMainLoop();
  } catch (error) {
    if (error !== 'unwind' && error !== 'SimulateInfiniteLoop') return fail(error);
  }
  engine.SDL2.audioContext?.resume();
  if (mouse) canvas.requestPointerLock?.()?.catch(() => pause());
}

document.querySelector('#play').onclick = () => play(true);
document.querySelector('#play').hidden = !canvas.requestPointerLock;
document.querySelector('#keys').onclick = () => play(false);
document.addEventListener('mousemove', event => {
  if (running && document.pointerLockElement === canvas) movement += event.movementX;
});
document.addEventListener('pointerlockerror', pause);
window.addEventListener('message', event => {
  if (event.source === parent && event.origin === location.origin && event.data === 'pause') pause();
});
window.addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) pause(); });
window.addEventListener('keydown', event => {
  if (!running) return;
  if (event.code === 'F10') {
    event.stopImmediatePropagation();
    event.preventDefault();
    pause();
    window.frameElement?.blur();
  } else held.set(event.code, event);
}, true);
window.addEventListener('keyup', event => held.delete(event.code), true);

async function launch() {
  let received = 0;
  // Version the directory whenever either compressed asset changes.
  const cache = await window.caches?.open('space-freedoom').catch(() => undefined);
  const total = 10225692 + 821621;
  async function unpack(file) {
    const url = './v1/' + file;
    const cached = await cache?.match(url).catch(() => undefined);
    const response = cached ?? await fetch(url);
    if (!response.ok) throw new Error(response.statusText);
    const copy = !cached && cache ? response.clone() : null;
    const count = new TransformStream({
      transform(chunk, controller) {
        received += chunk.length;
        progress.value = Math.min(100, received * 100 / total);
        status.textContent = 'PHASE 1 · Loading ' + Math.floor(progress.value) + '%';
        controller.enqueue(chunk);
      },
    });
    const data = response.body.pipeThrough(count).pipeThrough(new DecompressionStream('gzip'));
    try {
      const bytes = new Uint8Array(await new Response(data).arrayBuffer());
      if (copy) await cache.put(url, copy).catch(() => {});
      return bytes;
    } catch (error) {
      if (cached) await cache.delete(url).catch(() => {});
      throw error;
    }
  }
  const [{ default: createEngine }, wasmBinary, wad] = await Promise.all([
    import('./v1/doom.js'), unpack('doom.bin'), unpack('phase1.bin'),
  ]);
  engine = await createEngine({
    canvas, wasmBinary, noInitialRun: true, keyboardListeningElement: canvas,
    elementPointerLock: false, onAbort: fail,
    readMouseX() {
      const delta = movement;
      movement = 0;
      return delta;
    },
    gameQuit() { location.reload(); },
  });
  const fs = engine.FS;
  fs.writeFile('/freedoom1.wad', wad);
  fs.mkdir('/saves');
  fs.writeFile('/default.cfg', [
    'fullscreen 0', 'window_width 320', 'window_height 240', 'grabmouse 0',
    'use_mouse 1', 'key_up 17', 'key_down 31', 'key_strafeleft 30',
    'key_straferight 32', 'key_use 18', 'snd_musicdevice 3', '',
  ].join('\n'));
  fs.writeFile('/chocolate.cfg', 'smooth_pixel_scaling 0\nforce_software_renderer 1\nnovert 1\n');
  await restoreSaves(fs).catch(storageWarning);
  status.textContent = 'PHASE 1 · 36 levels';
  progress.hidden = true;
  actions.hidden = false;
}
launch().catch(fail);
