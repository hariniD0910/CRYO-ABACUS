# Performance Notes

The game renders a 1280 × 720 virtual playfield and scales it for the display. It uses Canvas drawing, animated environment particles, browser animation frames, and Web Audio.

## Practical checks

- Test on a current browser and avoid running many heavy tabs during performance checks.
- Compare performance with particle density settings where available.
- Check the browser console for repeated errors.
- Inspect image dimensions and file sizes when an asset causes slow loading.
- Avoid creating new timers or event listeners on every animation frame.
- Keep event listeners paired with cleanup when the game stops.
- Preserve the configured frame-time clamp and fixed physics-step behaviour when changing timing.

## Diagnosing slowdowns

1. Reproduce the issue on a known level.
2. Record browser, operating system, viewport, and whether the issue is continuous or intermittent.
3. Compare with particle density reduced.
4. Use browser developer tools to inspect CPU usage and memory.
5. Check whether the issue began after a specific commit.
6. Make one focused change and repeat the same test.

Do not trade away collision correctness or gameplay timing merely to increase a frame-rate measurement.
