# Release Checklist

Complete this checklist before publishing a notable game update.

## Source and history

- [ ] Confirm the intended branch and latest commit.
- [ ] Review the complete diff for unintended changes.
- [ ] Keep each commit focused and descriptive.
- [ ] Confirm no generated credentials, private data, or local-only files are included.

## Game integrity

- [ ] Confirm all ten level definitions remain present.
- [ ] Confirm level unlock and completion progression works.
- [ ] Confirm physics, collision, bead values, and target sums behave as intended.
- [ ] Confirm pause, restart, win, and failure states work.
- [ ] Confirm settings, achievements, and progress persistence remain compatible.

## Presentation and assets

- [ ] Confirm menu, level, and gameplay artwork loads.
- [ ] Confirm audio controls and mute behaviour.
- [ ] Check desktop and narrow viewport layouts.
- [ ] Check reduced-motion and high-contrast preferences.

## Deployment

- [ ] Confirm the GitHub Pages source and branch are correct.
- [ ] Wait for the deployment workflow to finish.
- [ ] Open the published game in a fresh browser tab.
- [ ] Check the browser console for runtime and asset errors.
- [ ] Record the published commit and any known limitations.

## Release notes

Summarize player-visible changes, fixes, and any known issues. Do not describe untested changes as verified.
