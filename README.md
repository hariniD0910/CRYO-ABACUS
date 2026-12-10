# CRYO ABACUS – FROZEN DIMENSION

A browser-based 2D arcade puzzle game set in a magical frozen world. Guide crystal beads through angled rebounds, balance abacus column sums, and avoid timed frost fractures before the ledger expires.

**Play:** https://harinid0910.github.io/CRYO-ABACUS/

## Features

- Ten themed levels with increasing challenge.
- Abacus column targets and multiple crystal bead values.
- Angled bumper rebounds and moving frost-fracture hazards.
- Keyboard and mouse controls.
- Score, timer, level progression, achievements, and saved progress.
- Settings for audio, visual preferences, and fullscreen mode.
- Canvas-based rendering with responsive interface.

## Technology

- HTML5 and Canvas
- CSS3
- Vanilla JavaScript (ES6+)
- Web Audio API
- Browser Local Storage
- GitHub Pages

## Levels

1. Enchanted Forest
2. Crystal Ruins
3. Whispering Woods
4. Floating Gardens
5. Ancient Sanctuary
6. Frostfall Valley
7. Crystal Caverns
8. Moonlit Frostwood
9. Frozen Sky Kingdom
10. Eternal Crystal Sanctuary

## Controls

| Input | Action |
|---|---|
| Mouse movement | Aim the launcher |
| Left click | Launch a bead or eject a seated bead |
| A / D or Left / Right | Move the launcher |
| W / S or Up / Down | Adjust launch aim |
| Q / E | Cycle the active bead value |
| Space / Enter | Launch |
| P / Esc | Pause, resume, or close the active screen |
| R | Restart the current level |

The in-game **How To Play** screen also explains the core mechanics.

## Run Locally

No build step or package installation is required.

1. Clone the repository:
   ```bash
   git clone https://github.com/hariniD0910/CRYO-ABACUS.git
   cd CRYO-ABACUS
   ```
2. Start a local HTTP server:
   ```bash
   python -m http.server 8000
   ```
3. Open http://localhost:8000 in your browser.

You can also open `index.html` directly, although serving the project over HTTP is recommended for consistent asset loading.

## Project Structure

- `index.html` — game viewport, menus, instructions, and overlays.
- `style.css` — layout, responsive styling, and interface effects.
- `game.js` — game state, input, physics, rendering, audio, levels, and progression.
- `assets/images/` — background and level artwork.
- `assets/sounds/` — audio assets.
- `assets/sprites/` — sprite assets.

## Gameplay Objective

Balance every abacus column so its current sum matches its target. Use the angled bumpers to guide launched beads, avoid active frost fractures, and complete the objective before the countdown reaches zero. Successful completion records progress and unlocks the next level.

## Accessibility and Preferences

The interface supports keyboard navigation for buttons, a high-contrast setting, and the operating system's reduced-motion preference. Audio and other game preferences can be adjusted in Settings.

## Repository

Source code and issue tracking: https://github.com/hariniD0910/CRYO-ABACUS
