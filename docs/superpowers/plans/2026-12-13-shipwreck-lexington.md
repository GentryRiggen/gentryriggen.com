# Shipwreck: the USS Lexington and the Battle of the Coral Sea (plan)

Spec: `docs/superpowers/specs/2026-12-13-shipwreck-lexington-design.md`
(rulings R1–R14). Branch `feat/shipwreck-lexington` from origin/main
1.57.0; target 1.58.0, shipped as **1.61.0** (take the next free minor if main moves; rebase
right before merging). Screenshots:
`/Users/griggen/dev/code/personal/shipwreck-shots/lexington/` (`NN-name.png`
from 04; a line `NN-name.png — what it shows` in `captions.txt` per shot;
real in-game captures only, at least one per task that changes anything
visible).

Fast path: lint, type-check, `npm test`, the build, `e2e/shipwreck.spec.ts`
(her block) and `e2e/perf.spec.ts` (Chromium), `npx jest` on the sim files
touched. No full `npm run test:sims`, no other e2e locally: CI gates the
merge. Commits conventional with an `Assisted-by: Claude` trailer.

Wiring checklist: the Triumph plan's
(`docs/superpowers/plans/2026-12-10-shipwreck-triumph.md`, "Wiring
checklist"); `git show --stat 4f444302` (Vasa), `155e84e4` (Queen Mary)
and `143c69bf` (Arizona) list every file a new ship touched.

## Tasks

1. **Data, sim, plumbing.** `ships/lexington.ts` (R1–R7), the new cause
   `"airstrike"`, her What-if `SimOptions` (R8), ids/Records/unions
   everywhere, crossover tables, analytics enums + rules + tests,
   `lexington.test.ts` and `lexingtonCrossovers.test.ts` in `jest.sims.js`;
   the sim README sections with her calibration and the numbers vs
   history (list after the hits, the blast, abandon, the sinking).
2. **Model and paints (R9).** `lexingtonRecipe.ts` (battlecruiser hull,
   the long flight deck, the starboard island and its huge flat funnel,
   5-inch galleries, the 1942 guns where the 8-inch turrets were, planes
   parked aft; three tiers), her real paints and the fun ones,
   ModelViewer, model shots script. Screenshots: three tiers, planes on
   deck, paints.
3. **Scene (R10).** The Coral Sea in daylight; the attack (reuse
   AirRaid/raidMath planes and bombs, Torpedo wakes), the 12:47 blast and
   later ones, the spreading fire (reuse FireAtPier's FIRE_GLSL and the
   Arizona's fireball and smoke), escorts and the Phelps, abandon ship
   (no people), her last explosion; cameras and shots, cues; perf case
   and budget. Screenshots: attack, blast, fire, abandon, Phelps, sinking.
4. **Words and modes (R8, R11–R14).** Captions, end card, epilogue (found
   2018), help and fact cards (the shoes, last off), What if UI, places,
   parent line, line-up label, dive site and finds (the Petrel's ROV),
   movie chapters, ram pairs. Screenshots: What if survival, dive,
   line-up.
5. **Release.** e2e for her story and a What if; perf; version 1.61.0 and
   changelog; ONE combined review (spec + quality), fix Critical/Important,
   Minor to follow-ups; game-release-review; PR with AI footer. Rebase on
   origin/main first (next free minor). **Merge on green CI and deploy
   (Gentry: ship to prod):** squash-merge, confirm the main deploy finishes
   and live /shipwreck/versions shows the version. Fix forward if CI
   fails.

## Status

Tasks 1–4 are done. She ships as **1.61.0**: main moved to 1.60.1 while
she was being built (photo mode 1.59.0, the sticker book 1.60.0), so the
branch was rebased onto it. The open items are in the PR's follow-ups.
