# Shipwreck ram mode: plan

Spec: `docs/superpowers/specs/2026-12-06-shipwreck-ram-design.md`. One
implementer at a time; Opus builders; commit per task on
`feat/shipwreck-ram` (squashed at ship time).

1. **Physics** (R5–R11, R13): `serviceSpeedKn` on every ship (sourced);
   `lib/shipwreck/ram/` gains `bow.ts`, `energy.ts`, `openings.ts`,
   `ramSpec.ts`; `RammerKind = ShipId | "hawke"`; `rammerPose` straight
   path. Unit tests for the calibration bands and pose; a sims test
   (`jest.sims.js`) running every ordered pair. Combined review (the
   risky task).
2. **Run, save, UI, words** (R1–R3, R12, R18–R20): the ram runner (two
   sims), save field, the "Who bumps into her?" row, the ram What if
   (single chip, side, stopped), startRun wiring, captions, end card.
   Unit tests. A screenshot of the picker.
3. **Scene** (R14–R17): the stand-in rammer model from her spec and
   paint, posed by `rammerPose` plus her own track, bow crush, mirrored
   port-side camera, spray side, perf entry. Screenshots of the run-in,
   the blow and the end.
4. **Release**: rebase on the dive if merged (save v2, a rammed wreck
   divable); version 1.34.0 (or next free minor) and changelog; e2e ram
   cases; lint, types, unit tests, build, sims; squash, push, PR.
