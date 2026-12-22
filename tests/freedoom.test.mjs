import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

function asset(name) {
  return gunzipSync(readFileSync(new URL('../public/freedoom/v1/' + name, import.meta.url)));
}

test('the bundled browser engine is valid WebAssembly', () => {
  assert.ok(WebAssembly.validate(asset('doom.bin')));
});

test('the bundled IWAD contains all four Phase 1 episodes', () => {
  const wad = asset('phase1.bin');
  assert.equal(wad.toString('ascii', 0, 4), 'IWAD');
  const count = wad.readUInt32LE(4);
  const directory = wad.readUInt32LE(8);
  const names = new Set();
  for (let i = 0; i < count; i++) {
    const start = directory + i * 16 + 8;
    names.add(wad.toString('ascii', start, start + 8).split('\0')[0]);
  }
  for (let episode = 1; episode <= 4; episode++) {
    for (let map = 1; map <= 9; map++) {
      assert.ok(names.has(`E${episode}M${map}`));
    }
  }
});
