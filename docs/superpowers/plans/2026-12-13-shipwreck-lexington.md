# Shipwreck: the USS Lexington and the Battle of the Coral Sea (plan)

Spec: `docs/superpowers/specs/2026-12-13-shipwreck-lexington-design.md`
(rulings R1–R14). Branch `feat/shipwreck-lexington` from origin/main
1.57.0; target **1.58.0** (take the next free minor if main moves; rebase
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
5. **Release.** e2e for her story and a What if; perf; version 1.58.0 and
   changelog; ONE combined review (spec + quality), fix Critical/Important,
   Minor to follow-ups; game-release-review; PR with AI footer. Rebase on
   origin/main first (next free minor). **Merge on green CI and deploy
   (Gentry: ship to prod):** squash-merge, confirm the main deploy finishes
   and live /shipwreck/versions shows the version. Fix forward if CI
   fails.

## Paused here (2026-12-13, Gentry's pause; resume about 11 PM)

**Done**

- Facts checked: the spec's Facts table and "Changed from the brief".
- Model references saved in
  `/Users/griggen/dev/code/personal/shipwreck-shots/lexington/refs/` (20
  images and a README).
- Spec and plan committed (905775f9).
- Task 1 is partly done and in the WIP commit. It has:
  - `ships/lexington.ts` and `ships/lexingtonHull.ts`;
  - the `"airstrike"` cause and her id wired through the unions and
    Records;
  - analytics enums and `firestore.rules`;
  - crossover tables;
  - `run.ts` What-if plumbing, started.

  Type-check is clean. Lint, tests and calibration haven't been run. The
  implementer was stopped mid-task, while it was fetching sources for the
  wreck's finds.

- The implementer's calibration scripts are untracked in `scratch-lex/` in
  this worktree. They are not committed, and they must never be.

**Left**

- Finish Task 1:
  - review the WIP diff against R1–R8;
  - calibrate and report the numbers;
  - the What-if UI and save plumbing;
  - her sim tests, plus a line in `jest.sims.js`;
  - the sim README sections;
  - lint and `npm test`.
- Then Tasks 2–5 as above, Task 5 included: **merge on green CI and deploy
  (Gentry: ship to prod)**.
- Screenshots start at 04.

**Next step**

Dispatch a foreground Task 1 implementer to finish from the WIP commit. It
should read `git show HEAD --stat`, then `scratch-lex/`, before writing
anything.
