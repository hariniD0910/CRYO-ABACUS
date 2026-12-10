# Gameplay Mechanics

This page describes the player-facing systems in CRYO ABACUS. Exact per-level values and implementation details remain defined in `game.js`.

## Abacus targets

Each level defines a target value for every column. Seated beads contribute their numerical values to the relevant column. A column is balanced when its current sum equals its target.

## Crystal beads

The active bead has a numerical value. Select the available bead value before launching. A successful bead placement changes the column sum by that value.

## Aiming and rebounds

The launcher aims crystal beads into the playfield. Angled bumpers redirect bead movement, so a planned route is important. Follow the level instructions for rebound requirements.

## Removing a seated bead

A seated bead can be selected and ejected. The column sum is recalculated after removal.

## Frost fractures

Hazards move through warning and active phases. Watch their visual state and time launches to avoid active fracture zones. Hazard penalties and timing are configured by the level/game rules.

## Countdown and completion

The ledger countdown limits the time available to balance all columns. Completing the required targets clears the level and records progression. Expiry leads to the retry flow.

## Player advice

- Check every column target before launching.
- Choose a bead value that helps close the remaining difference.
- Aim for a controlled rebound route.
- Watch hazard warnings before committing to a launch.
- Pause when you need time to plan.
