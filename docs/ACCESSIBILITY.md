# Accessibility Notes

The game combines a Canvas playfield with HTML controls and menus. The HTML interface should remain the primary accessible route for navigation and settings.

## Current interface support

- Semantic buttons and navigation landmarks are used for menu actions.
- The game canvas includes fallback text for browsers without Canvas support.
- Modal dialogs expose dialog semantics and accessible labels.
- Status messages such as achievement notifications use a live region.
- Visible controls provide focus styling.
- A high-contrast visual setting is available.
- CSS honours the operating system `prefers-reduced-motion` preference.
- Keyboard shortcuts are described in the How To Play screen.

## Testing guidance

- Navigate all menu buttons using Tab, Shift+Tab, Enter, and Space.
- Confirm focus remains visible against the dark forest and crystal backgrounds.
- Test the high-contrast setting.
- Enable reduced motion at the operating-system level and confirm interface transitions are reduced.
- Check text readability at smaller viewport sizes and browser zoom levels.

## Known limitation

Canvas gameplay visuals are not automatically exposed as individually navigable semantic objects to screen readers. Keep the HTML instructions and controls clear, and consider a dedicated accessible gameplay status or alternative interaction mode as a future enhancement.
