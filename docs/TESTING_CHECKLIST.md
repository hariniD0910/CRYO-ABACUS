# Gameplay Smoke-Test Checklist

Use this checklist after changes to game logic, controls, menus, assets, or styling. Record the browser, operating system, date, and commit being tested.

## Startup and assets

- [ ] Open the hosted game or run it through a local HTTP server.
- [ ] Confirm the main menu appears without a blank canvas.
- [ ] Confirm the menu and level-selection backgrounds load.
- [ ] Open the browser console and check for missing asset or script errors.

## Menus and navigation

- [ ] Start a new game from the main menu.
- [ ] Open and close Level Selection.
- [ ] Confirm ten level cards are displayed.
- [ ] Confirm locked levels cannot be started.
- [ ] Open How To Play and return to the menu.
- [ ] Open Achievements and return to the menu.
- [ ] Open Settings and verify controls respond.

## Gameplay

- [ ] Start an unlocked level.
- [ ] Aim with mouse and keyboard controls.
- [ ] Cycle bead values and launch a bead.
- [ ] Confirm bead movement and bumper rebounds.
- [ ] Confirm column sums update when beads are seated.
- [ ] Confirm seated beads can be ejected.
- [ ] Confirm frost-fracture warnings and active hazards behave as expected.
- [ ] Pause and resume; confirm the timer pauses too.
- [ ] Restart the level and verify its initial state is restored.
- [ ] Complete a level and verify progression.
- [ ] Allow a timer to expire and verify the retry flow.

## Persistence and browser behaviour

- [ ] Refresh after progress is saved and confirm progress remains.
- [ ] Change an audio or visual setting and verify it is retained after refresh.
- [ ] Switch to another browser tab during active gameplay and verify the game pauses.
- [ ] Return to the game and resume intentionally.

## Responsive and accessibility checks

- [ ] Check the game at desktop and narrow viewport sizes.
- [ ] Navigate visible buttons with Tab and activate with Enter or Space.
- [ ] Verify focus indicators remain visible.
- [ ] Enable the operating system reduced-motion preference and inspect transitions.
- [ ] Try the high-contrast setting.

## Test record

- Browser/version:
- Operating system:
- Viewport:
- Commit:
- Passed checks:
- Failed checks and reproduction steps:
