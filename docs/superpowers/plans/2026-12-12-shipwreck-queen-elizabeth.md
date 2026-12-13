# Shipwreck: the Queen Elizabeth and the fire in Hong Kong harbour (plan)

Spec: `docs/superpowers/specs/2026-12-12-shipwreck-queen-elizabeth-design.md`
(rulings R1–R11). Branch `feat/shipwreck-queen-elizabeth`, target 1.47.0
(take the next free minor if main moves).
Screenshots: `/Users/griggen/dev/code/personal/shipwreck-shots/queen-elizabeth/`
(`NN-name.png` from 06 up; a line `NN-name.png — what it shows` in
`captions.txt` per shot).

Fast path: lint, type-check, `npm test`, the build, the Shipwreck e2e for
what changed and the perf spec (Chromium), `npx jest` on the sim files
touched. No full `npm run test:sims`, no every-e2e run locally: CI gates
the merge.

The wiring checklist is the Triumph plan's
(`docs/superpowers/plans/2026-12-10-shipwreck-triumph.md`, "Wiring
checklist"); `git show --stat 21f70bc1` (Doria) lists every file a new
ship touched.

## Tasks

1. **Data, sim, plumbing.** `ships/elizabeth.ts` (R1–R5): the
   Normandie's fire machinery (hoses, rooms, water at the side, aground
   with `paceFromStart`), lapse physics for the 20-hour night (the
   `lapseRun` mapping of `headway.path` and `blackout.atT`, tested in
   `lapsePhysics.test.ts`), ids/Records/unions everywhere, crossover
   tables, analytics enums + rules + tests, `elizabeth.test.ts` and
   `elizabethCrossovers.test.ts` in `jest.sims.js`.
2. **Model and paints (R6).** `elizabethRecipe.ts`, Seawise 1972 (her
   story's, default) and Cunard (her famous look), fun paints,
   ModelViewer, model shots script. Screenshots.
3. **Scene (R8).** `HongKongHarbour.tsx` (hills, city, junks, one mesh,
   window lights by night), `fireEffects.ts` harbour fire look (several
   origins, no control), fireboats on both sides backing off as she
   lists, cameras and harbour shots, cues; perf case and budget.
   Screenshots.
4. **Words and modes (R7, R9–R11).** Captions, end card ("at 3:13 AM on
   Monday"), help, What if (sea cocks, water amounts), places, parent
   line, line-up label, dive site and look-only finds. Screenshots.
5. **Release.** e2e for her story and a What if; perf; version 1.47.0
   and changelog; ONE combined review (spec + quality), fix
   Critical/Important; game-release-review; PR. Rebase on origin/main
   first (next free minor). **Merge on green CI and deploy (Gentry: ship
   to prod):** squash-merge, confirm the main deploy finishes and live
   /shipwreck/versions shows 1.47.0. Fix forward if CI fails.
