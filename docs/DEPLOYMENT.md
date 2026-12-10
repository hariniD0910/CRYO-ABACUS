# GitHub Pages Deployment

The project is published as a static browser game through GitHub Pages.

## Published address

https://harinid0910.github.io/CRYO-ABACUS/

## Source requirements

The site uses static files from the repository. Keep the entry page at the repository root:

- `index.html`
- `style.css`
- `game.js`
- `assets/`

Use relative paths for project assets so they resolve correctly on the GitHub Pages project site.

## After pushing a change

1. Open the repository's Actions tab.
2. Check the latest Pages deployment workflow, if enabled.
3. Wait for deployment to complete.
4. Open the published URL in a fresh browser tab.
5. Verify the changed feature and its related assets.
6. Check the browser console and Network panel for missing files.

A successful Git push does not by itself prove that the Pages deployment has completed or that the published game works. Verify the live site after each release.
