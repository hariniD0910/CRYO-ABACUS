# Project Improvement Roadmap

This roadmap records potential work without claiming that unimplemented items are complete. Prioritize by player impact, reproducibility, and testability.

## Reliability

- [ ] Add automated tests for abacus column arithmetic and bead ejection.
- [ ] Add deterministic tests for collision and rebound calculations.
- [ ] Verify all configured asset paths against tracked files.
- [ ] Test progress migration and storage failure behaviour.
- [ ] Add browser-based smoke tests for menu and level transitions.

## Gameplay

- [ ] Review difficulty progression across all ten levels using playtest feedback.
- [ ] Add clear visual feedback when a bead is rejected or a column is overshot.
- [ ] Review hazard warning timing for readability.
- [ ] Validate every level can be completed with the available bead values and routes.

## Accessibility

- [ ] Provide a text-based status summary for important Canvas gameplay events.
- [ ] Test menu and settings navigation with keyboard-only input.
- [ ] Review contrast and text scaling at small viewport sizes.
- [ ] Consider an alternative interaction mode for players unable to use precise pointer aiming.

## Maintainability

- [ ] Separate pure arithmetic and geometry helpers into testable modules.
- [ ] Add documented asset inventory and automated missing-file checks.
- [ ] Keep architecture and player instructions synchronized with the implementation.
- [ ] Record verified releases in the changelog.

Roadmap entries should only be marked complete after implementation and verification.
