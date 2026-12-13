# Shipwreck: the Queen Mary and the giant wave of 1942 (plan)

> **Status (2026-12-13):** resumed and rebased on main 1.51.0 (movie
> 1.49, damage FX 1.50, ram 2.0 1.51); ships as **1.52.0**. Her wave got
> its own slow-mo window and a "She made it!" movie card; her ram 2.0
> pairs are re-pinned.

Spec: `docs/superpowers/specs/2026-12-12-shipwreck-queen-mary-design.md`
(rulings R1–R12). Branch `feat/shipwreck-queen-mary`, target 1.52.0
(take the next free minor if main moves; rebase right before merging).
Screenshots: `/Users/griggen/dev/code/personal/shipwreck-shots/queen-mary/`
(`NN-name.png` numbered after the refs; a line `NN-name.png — what it
shows` in `captions.txt` per shot).

Fast path: lint, type-check, `npm test`, the build, the Shipwreck e2e for
what changed and the perf spec (Chromium), `npx jest` on the sim files
touched. No full `npm run test:sims`, no every-e2e run locally: CI gates
the merge.

The wiring checklist is the Triumph plan's
(`docs/superpowers/plans/2026-12-10-shipwreck-triumph.md`, "Wiring
checklist"); `git show --stat d11c2d1f` (Queen Elizabeth) and `50df8cf2`
(Triumph) list every file a new ship touched.

## Tasks

1. **Data, sim, plumbing.** `ships/mary.ts` (R1–R6), `wave.blow` (R4,
   new physics, tested on a box ship), `troops` and `SimOptions.troops`
   (R2, R8), ids/Records/unions everywhere, crossover tables, analytics
   enums + rules + tests, `mary.test.ts` and `maryCrossovers.test.ts` in
   `jest.sims.js`; the sim README sections.
2. **Model and paints (R7).** `maryRecipe.ts`, wartime grey (default) and
   Cunard, fun paints, ModelViewer, model shots script. Screenshots.
3. **Scene (R9).** The winter gale at day to dusk, the giant wave,
   cameras and shots, cues; perf case and budget. Screenshots.
4. **Words and modes (R6, R8, R10–R12).** Captions, end card ("She made
   it!") and the Long Beach epilogue, help, What if (the wave: real, smaller, from ahead),
   places, parent line, line-up (both Queens, label floor reworked), dive
   site and look-only finds. Screenshots.
5. **Release.** e2e for her story and a What if; perf; version 1.48.0 and
   changelog; ONE combined review (spec + quality), fix
   Critical/Important; game-release-review; PR. Rebase on origin/main
   first (next free minor). **Merge on green CI and deploy (Gentry: ship
   to prod):** squash-merge, confirm the main deploy finishes and live
   /shipwreck/versions shows 1.48.0. Fix forward if CI fails.
