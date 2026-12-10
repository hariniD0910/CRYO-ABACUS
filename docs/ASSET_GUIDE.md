# Asset Guide

The game loads image assets from the paths configured in `game.js`.

## Directories

- `assets/images/` — menu, level-selection, and level artwork.
- `assets/sounds/` — optional audio files loaded by the asset manager.
- `assets/sprites/` — sprite images loaded by the sprite asset helper.

## Image conventions

- Keep filenames descriptive and stable.
- Match each level's configured preview filename to the actual file.
- Use web-friendly image formats such as PNG or JPEG.
- Avoid replacing an existing asset with an unrelated image under the same filename.
- Keep image dimensions appropriate for their display role.
- Check image loading in the browser after changing a filename or path.

## Adding or replacing an asset

1. Add the asset to the correct directory.
2. Update the relevant configuration or level definition if its filename changes.
3. Check that the file is tracked by Git.
4. Run the game through a local HTTP server.
5. Verify the asset appears in the intended screen and that the browser console has no 404 errors.

The game should continue to work when optional assets fail to load; do not remove the existing fallback rendering without testing it.
