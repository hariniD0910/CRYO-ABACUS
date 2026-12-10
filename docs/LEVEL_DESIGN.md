# Level Design Overview

The game defines ten themed levels. Each level supplies its own target sums, bead values, time limit, bumpers, and frost-fracture hazards in `game.js`.

| Level | Theme | Design direction |
|---:|---|---|
| 1 | Enchanted Forest | Introduces the abacus and basic rebound paths. |
| 2 | Crystal Ruins | Adds more columns and rebound planning. |
| 3 | Whispering Woods | Increases target complexity and hazard activity. |
| 4 | Floating Gardens | Combines multiple bumper routes and faster hazards. |
| 5 | Ancient Sanctuary | Tests multi-rebound planning and accurate sums. |
| 6 | Frostfall Valley | Extends the frozen-world journey. |
| 7 | Crystal Caverns | Continues the crystal environment progression. |
| 8 | Moonlit Frostwood | Introduces a darker forest atmosphere. |
| 9 | Frozen Sky Kingdom | Builds toward the final challenge. |
| 10 | Eternal Crystal Sanctuary | Final realm of the ten-level journey. |

## Design principles

- Teach a mechanic before relying on it in a harder level.
- Increase challenge through a considered mix of target sums, bead choices, time pressure, and obstacle placement.
- Keep every level's objective readable.
- Make hazards telegraph their active state.
- Preserve a fair opportunity to recover from a missed shot.

The table describes theme and intended progression. For exact gameplay parameters, use the level definitions in `game.js` as the source of truth.
