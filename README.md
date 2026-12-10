# CRYO ABACUS – FROZEN DIMENSION
## About the Game

CRYO ABACUS – FROZEN DIMENSION is a 2D browser-based arcade game set in a magical frozen world.

Players solve abacus-based challenges, control bead movements, use angled bumpers, and avoid dangerous frost fractures.

The game combines puzzle-solving, timing, strategy, and arcade gameplay.
## Key Features

- Beautiful frozen fantasy environment.
- Multiple playable game levels.
- Interactive abacus-based gameplay.
- Keyboard and mouse controls.
- Angled bumper mechanics.
- Frost fracture obstacles.
- Sound effects and visual animations.
- Score and progress tracking.
- Restart option for replaying the game.

- ## Technologies Used

- HTML5 – Game structure and Canvas.
- CSS3 – Styling and visual design.
- JavaScript – Game logic and interactions.
- HTML5 Canvas API – Rendering game graphics.
- GitHub Pages – Game hosting and deployment.

- ## Game Controls

| Key | Action |
|---|---|
| A / Left Arrow | Move left |
| D / Right Arrow | Move right |
| Space / Enter | Select or launch |
| P / Esc | Pause or open menu |
| R | Restart game |

## Game Objectives

1. Complete the abacus challenges in each level.
2. Balance the required column sums.
3. Use angled bumpers to guide the beads.
4. Avoid frost fractures and obstacles.
5. Complete the stages before the timer expires.
6. Achieve the highest possible score.

## Installation and Setup

1. Clone or download the repository.
2. Extract the project files.
3. Open the project folder.
4. Run START_GAME.bat on Windows.
5. The game will launch in your browser.

Alternatively, use a local HTTP server to run the game.

## Game Architecture

CRYO ABACUS is developed using a structured JavaScript architecture.

The major components include:

- Configuration System – Stores game settings.
- Rendering System – Displays game graphics.
- Input System – Handles player controls.
- Physics System – Manages movement and collisions.
- Level Management – Controls game progression.
- Audio System – Manages sound effects.

- ## Level Progression

CRYO ABACUS features multiple stages in the Frozen Dimension.

Each stage introduces different challenges and gameplay elements.

Players must:
- Complete the level objectives.
- Balance the abacus values.
- Avoid environmental obstacles.
- Manage the available time.
- Unlock the next stage through successful completion.

- ## Visual Design

The game features a magical frozen fantasy environment.

Visual elements include:
- Snow-covered landscapes.
- Crystal formations.
- Frozen forests and ancient ruins.
- Magical lighting effects.
- Animated environmental particles.
- Frost-themed interface elements.
- 
- ## Future Enhancements

Future development may include:

- New frozen environments.
- Additional gameplay challenges.
- Improved visual effects.
- More interactive obstacles.
- Enhanced sound effects.
- Additional gameplay statistics.
- 
Alternatively, run a local HTTP server and open the game through localhost.

A five-level HTML5 Canvas puzzle-arcade game built with vanilla HTML, CSS, and JavaScript, combining indirect angled-bumper rebound physics with real-time abacus column-sum arithmetic and timed hazard navigation.

---

## Project Description

**CRYO ABACUS – FROZEN DIMENSION** challenges players to calibrate an ancient crystal frost-valve abacus across ten escalating frozen realms. Because a cryo deflector shield blocks direct upward shots into the abacus columns, players must aim and bank crystal beads off angled bumper walls, chain consecutive rebounds, dodge timed frost fracture hazards, and balance every column's target sum before the frozen ledger countdown expires.

---

## Game Objective

Calibrate all vertical abacus columns in each level so that every column's **Current Sum (`SUM`)** matches its **Target Sum (`TARGET`)** simultaneously before the **Ledger Countdown** reaches `00:00`.

---

## Technologies Used

- **HTML5** — Semantic structure, accessible dialogs, and `<canvas>` viewport.
- **CSS3** — Responsive 16:9 container (`aspect-ratio: 16 / 9`, `container-type: size`), frosted-crystal UI panels, hover/click animations, and smooth screen transitions.
- **Vanilla JavaScript (ES6+)** — Fixed-timestep (`1/120s`) 2D physics engine, vector normal rebound solver, state machine, level/progression managers, and procedural Web Audio API music & SFX synthesis.
- **Web Storage API (`localStorage`)** — Persistent level unlocks, completion records, high scores, settings, and achievements.

---

## Ten-Level Progression

1. **Level 1 — Crystal Awakening (`NOVICE`)**
   - *3 columns • Targets `[3, 4, 2]` • Bead values `+1, +2` • `120s` ledger • `1x` rebound*
   - Dawn-lit glacial valley introducing the frost-valve abacus, interactive 3-step tutorial, side angled bumpers, and gradual frost fracture warnings.
2. **Level 2 — Frozen Echoes (`ADEPT`)**
   - *4 columns • Targets `[7, 5, 9, 6]` • Bead values `+1, +2, +5` • `105s` ledger • `2x` rebounds*
   - Misty ice canyon with 5 angled bumpers, a moving horizontal frost fracture, and a 2-rebound requirement.
3. **Level 3 — Crystal Labyrinth (`HARD`)**
   - *5 columns • Targets `[8, 10, 6, 12, 9]` • Bead values `+1, +3, +5` • `95s` ledger • `2x` rebounds*
   - Translucent crystal maze introducing `+3` crystal beads, 7 labyrinth bumpers, and 3 moving frost fractures.
4. **Level 4 — Shattered Kingdom (`EXPERT`)**
   - *5 columns • Targets `[11, 14, 9, 16, 12]` • Bead values `+1, +2, +3, +5` • `90s` ledger • `2x` rebounds*
   - Fractured citadel with 8 angled bumpers and 4 faster counter-oscillating horizontal and vertical fracture zones.
5. **Level 5 — The Eternal Frost (`MASTER`)**
   - *5 columns • Targets `[15, 19, 13, 21, 17]` • Bead values `+1, +2, +3, +5` • `95s` ledger • `3x` rebounds*
   - Colossal glacier sanctum combining 9 angled bumpers, 5 moving/pulsing frost fractures, and a `3x` consecutive rebound requirement.

6. **Level 6 — Frostfall Valley**
7. **Level 7 — Crystal Caverns**
8. **Level 8 — Moonlit Frostwood**
9. **Level 9 — Frozen Sky Kingdom**
10. **Level 10 — Eternal Crystal Sanctuary**
---

## Gameplay Rules

- **Indirect Rebounds Required**: A horizontal deflector shield blocks direct upward shots into the columns. Beads must rebound off angled bumpers/walls (`>= minRebounds`) before locking onto a column track.
- **Column Sum Calculation**: Each bead adds its numerical value (`+1`, `+2`, `+3`, or `+5`) to its column. Balanced columns glow emerald (`✓`); overshot or under-target columns display their exact delta.
- **Ejecting Seated Beads**: Click any seated bead on a column to eject it and recalculate the column sum.
- **Frost Fracture Hazards**: Fractures cycle through *Inactive* → *Warning* → *Active*. Hitting an active fracture shatters the launched bead, deducts `30` points, and trims `5s` from the ledger countdown.
- **Win & Lose Conditions**: Balancing all columns clears the level, records your best score/time, and unlocks the next level. If the ledger reaches `00:00`, the ledger locks and you can retry.

---

## Keyboard and Mouse Controls

| Input | Action |
| :--- | :--- |
| **Mouse Move** | Aim trajectory vector inside the abacus arena |
| **Left Click** | Launch crystal bead (or click a seated bead to eject it) |
| **A / D** or **← / →** | Move launcher carriage left / right |
| **W / S** or **↑ / ↓** | Fine-tune launch aim angle |
| **Q / E** | Cycle active crystal bead value (`+1`, `+2`, `+3`, `+5`) |
| **Space / Enter** | Launch crystal bead |
| **P / Esc** | Pause / Resume simulation (or close open modal/screen) |
| **R** | Restart current level |

---

## Project Features

- Full-screen 16:9 landscape Canvas + frosted-crystal UI across Main Menu, Level Selection, How To Play, Achievements, and Gameplay HUD.
- Reusable modular engine (`Physics`, `Collision`, `GameObject`, `AbacusMechanism`, `FrostFractureHazard`, `GameStateManager`, `LevelManager`, `ProgressManager`, `ScoreManager`, `TimerManager`, `CryoAudio`, `GameRenderer`).
- Procedural Web Audio ambient music and 8 distinct sound effects with independent **Music Volume**, **SFX Volume**, and **Master Audio** controls.
- Fullscreen toggle, high-contrast UI mode, particle density settings, and progress reset with confirmation.
- Persistent achievements (*First Calibration*, *Triple Convergence*, *Eternal Frost Master*, *Precision Balancer*, *Unbroken Ledger*, and more).

---

## Screenshots

- **Main Menu (`FROZEN DIMENSION`)**: `assets/images/frozen_dimension_bg.jpg`
- **Level 1 — Crystal Awakening**: `assets/images/level_01_crystal_awakening.jpg`
- **Level 2 — Frozen Echoes**: `assets/images/level_02_frozen_echoes.jpg`
- **Level 3 — Crystal Labyrinth**: `assets/images/level_03_crystal_labyrinth.jpg`
- **Level 4 — Shattered Kingdom**: `assets/images/level_04_shattered_kingdom.jpg`
- **Level 5 — The Eternal Frost**: `assets/images/level_05_eternal_frost.jpg`

---

## Installation & Running Locally

No build tools, package managers, or external frameworks are required.

1. **Clone the repository**:
   ```bash
   git clone https://github.com/hariniD0910/CRYO-ABACUS.git
   cd CRYO-ABACUS
   ```
2. **Run locally** (choose either option):
   - Open `index.html` directly in any modern web browser.
   - Or serve over HTTP:
     ```bash
     python -m http.server 8000
     ```
     Then open `http://localhost:8000`.
