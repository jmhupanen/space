# Space

An interactive 3D apartment built with Vite, React and React Three Fiber.

Use Node.js 24 and run `npm ci` to install dependencies.

- `npm run dev` starts the development server.
- `npm run lint` checks the source with ESLint.
- `npm run build` checks TypeScript and builds the site into `dist/`.
- `npm run preview` or `npm start` serves the build locally.

## Scene controls

Select **Click to walk** or click an empty part of the room to capture the mouse.
Look around with the mouse, move with `WASD`, and hold `Shift` to sprint.
Press `Esc` or `P` to pause and release the mouse. Click **Resume** or
press `P` to resume.

Press `E` or click the monitor with the mouse free to focus on the computer.
Press `Esc` to return to your previous view, then click to walk again.
`P` also pauses and resumes the camera transition and computer view.

In development, expand **Scene** in the Leva panel and enable **orbit**
to drag around the monitor and scroll to zoom. Disable it to return to
the player. The panel also controls lighting, background color and the grid.
