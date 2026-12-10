# Game Engine Architecture

CRYO ABACUS is a client-side HTML5 Canvas game built with vanilla JavaScript. It does not require a bundler or package installation.

## Runtime entry

- `index.html` defines the canvas, menu screens, dialogs, and interface controls.
- `style.css` controls the responsive 16:9 presentation and interface appearance.
- `game.js` contains the runtime, game systems, level definitions, and startup logic.

## Main systems

- **Game configuration** — central dimensions, timing constants, asset paths, storage keys, and theme values.
- **Input manager** — translates keyboard and pointer input into game-space coordinates and per-frame input state.
- **Collision utilities** — shared geometric tests used by gameplay objects.
- **Physics and game objects** — movement, collision response, bead behaviour, and hazard interactions.
- **Abacus mechanism** — bead seating, ejection, and column-sum calculations.
- **Level definitions and level manager** — level-specific targets, bead palettes, bumpers, hazards, and progression.
- **Game state manager** — controls transitions between menu, play, pause, completion, and failure states.
- **Progress and score managers** — track unlocked levels, completed levels, records, and scores.
- **Timer manager** — controls the level countdown and pause behaviour.
- **Audio system** — synthesizes ambient audio and sound effects through the Web Audio API.
- **Renderer** — draws the current game and environment to the Canvas.
- **Menu UI controller** — synchronizes HTML screens and controls with the game state.

## Frame lifecycle

1. The browser calls the animation-frame loop.
2. Elapsed time is clamped to the configured maximum delta.
3. Game update logic advances active systems.
4. The renderer draws the current state.
5. Per-frame input flags are cleared.
6. The next animation frame is requested.

The physics configuration defines a fixed simulation step. Keep changes to timing and frame accumulation carefully tested.

## Persistence

Settings, progress, and achievements use separate versioned browser storage keys. Storage access is guarded so restricted browser environments do not crash the game.

## Change guidance

Keep gameplay rules in the game systems rather than duplicating them in DOM handlers. Keep screen presentation in the UI controller and CSS. Preserve level definitions, storage compatibility, and existing asset paths when refactoring.
