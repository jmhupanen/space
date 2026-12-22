# Space

An interactive 3D apartment built with Vite, React and React Three Fiber.

Use Node.js 24 and run `npm ci` to install dependencies.

- `npm run dev` starts the development server.
- `npm run lint` checks the source with ESLint.
- `node --test tests/interaction.test.mjs` checks targeting and camera transitions.
- `npm run build` checks TypeScript and builds the site into `dist/`.
- `npm run preview` or `npm start` serves the build locally.

## Scene controls

Select **Click to walk** or click an empty part of the room to capture the mouse.
Look around with the mouse, move with `WASD`, and hold `Shift` to sprint.
Press `Esc` or `P` to pause and release the mouse. Click **Resume** or
press `P` to resume.

Walk within two meters of the monitor and aim at it until **Use computer**
appears. Press `E` to focus. With the mouse free, you can also click a
visible object within reach. Press `Esc` to cancel or return to your
previous view, then click to walk again.
`P` also pauses and resumes the camera transition and computer view.

In development, expand **Scene** in the Leva panel and enable **orbit**
to drag around the monitor and scroll to zoom. Disable it to return to
the player. The panel also controls lighting, background color and the grid.

## Freedoom

Double-click **Freedoom** on the virtual desktop and choose mouse or keyboard
controls. Press Enter to open the game menu. Use WASD to move, the mouse or
arrow keys to turn, click or Ctrl to fire, E to use, Shift to run and 1–7
to select weapons. Esc releases a captured mouse or opens the game menu.
F10 pauses and releases controls. Use F2 to save and F3 to load.

The game pauses when minimized or when you leave the monitor. Closing the
window discards unsaved progress. Saves live in this browser's IndexedDB.
The first launch loads about 11.2 MB. Serve over HTTPS or localhost for
Cache Storage support. Keep the two .bin files as raw binary responses,
since the launcher decompresses them itself.

See [game credits and rebuild instructions](public/freedoom/README.md).
