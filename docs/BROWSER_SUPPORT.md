# Browser Support and Local Serving

CRYO ABACUS is a modern browser game using HTML, CSS, JavaScript, Canvas, local storage, and the Web Audio API.

## Recommended environment

Use a current desktop version of Chrome, Edge, Firefox, or Safari with JavaScript enabled. The game is designed around a landscape 16:9 playfield and supports responsive scaling.

## Local hosting

From the repository root, run:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

Serving over HTTP is recommended because browsers can apply different security rules to files opened directly from disk.

## Browser capabilities

- Canvas 2D for game rendering.
- requestAnimationFrame for the render/update loop.
- localStorage for settings and progress.
- Web Audio API for generated music and effects.
- Fullscreen API where supported.

## Troubleshooting

- If the screen is blank, check the browser console for JavaScript errors.
- If artwork is missing, check the Network panel for 404 responses and verify asset filenames.
- If progress does not persist, check whether browser storage is disabled or restricted.
- If sound does not start, interact with the page first; browsers may block audio before a user gesture.
- If the viewport looks unusual, use landscape orientation and a current browser version.

This document is guidance, not a claim that every browser/version has been exhaustively tested.
