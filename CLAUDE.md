# Awana Lego Movie Countdown

## Dev Commands

```bash
npm install          # Install dependencies (first time)
npm run dev          # Start dev server + open browser
npm run build        # Build for production into dist/
npm run preview      # Preview production build
```

## Testing / Debug Mode

Add URL parameters to accelerate the countdown for testing:

```
http://localhost:5173/?debug=1&speed=60
```

- `?debug` — shows FPS, phase, body count overlay
- `?speed=N` — multiplies countdown speed (60 = 30min in 30sec)

## Project Structure

```
src/
  main.js              — Entry point, wires DOM + start button
  app.js               — Main orchestrator, rAF loop, phase wiring
  style.css            — All styles
  constants.js         — Shared constants (colors, timing, caps)
  digits.js            — 5x7 pixel font grids for 0-9 and ':'
  audio/
    AudioEngine.js     — Web Audio API sound synthesis
  physics/
    PhysicsWorld.js    — Matter.js engine, walls, gravity
    NumberComposer.js  — Brick digit creation/destruction
    GarbageCollector.js— Off-screen body removal
  rendering/
    BrickRenderer.js   — 3D plastic brick drawing
    colorUtils.js      — Color lighten/darken/lerp
  phases/
    PhaseManager.js    — State machine + timer
    phaseConfigs.js    — Per-phase physics/visual config
  transition/
    CRTTransition.js   — Finale animation sequence
```

## Conventions

- Vanilla JS, ES modules, no framework
- Matter.js for physics only (no built-in renderer)
- All rendering via Canvas 2D API
- All audio synthesized via Web Audio API (no external files)
- Timer uses `performance.now()` for drift-proof accuracy
- `movie.mp4` goes in `public/` (gitignored)

## Architecture Notes

- Static bricks form the current time display; on digit change they switch to dynamic
- Only changed digit positions are rebuilt (diffing optimization)
- GC runs every 500ms: off-screen removal + hard cap of 200 falling bricks
- CRT transition snapshots brick positions, stops physics, animates purely on canvas
