# Freedoom Phase 1

This launcher runs the unmodified freedoom1.wad from
[Freedoom 0.13.0](https://github.com/freedoom/freedoom/releases/tag/v0.13.0).
See [license](v1/COPYING.txt), [contributors](v1/CREDITS.txt) and
[music credits](v1/CREDITS-MUSIC.txt).

The [engine source archive](v1/source.zip) contains the modified Chocolate
Doom 3.1.1 source and build files under the [GNU GPL](v1/LICENSE).
It is based on the [OscarRevollo browser port](https://github.com/OscarRevollo/doom-wasm/tree/4fff7af301e556ba902f5e42f098006b60be9aeb/engine/vendor/chocolate-doom).
Space changes made 2026-12-22 in browser_exports.c, doom/d_main.c,
i_timer.c, i_input.c and i_system.c implement frame-safe pausing, clock
adjustment, pointer movement and exit to the launcher. The JavaScript
launcher provides the readMouseX and gameQuit callbacks.

The v1 directory includes the license notices for Emscripten, SDL2,
SDL2_mixer, Ogg and Vorbis. The engine is provided without warranty.

## Rebuilding the engine

Extract v1/source.zip into a clean source directory. Activate Emscripten
4.0.14 with CMake 3.31 and Ninja available, then run in that directory.

```sh
emcmake cmake -G Ninja -S . -B build -DCMAKE_BUILD_TYPE=Release -DENABLE_SDL2_NET=OFF -DENABLE_SDL2_MIXER=ON
cmake --build build --target chocolate-doom
```

Copy build/src/chocolate-doom.js as doom.js. Gzip the corresponding
chocolate-doom.wasm and freedoom1.wad separately as doom.bin and phase1.bin
using gzip level 9. On releases with changed assets, use a fresh version
directory and update the paths and compressed byte counts in game.js.
Distribute the corresponding source and notices alongside the binaries.
The launcher never downloads the source archive during gameplay.
