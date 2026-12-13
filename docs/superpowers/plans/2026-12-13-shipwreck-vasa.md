# Shipwreck: the Vasa, the ship that sank in her own harbour (plan)

Spec: `docs/superpowers/specs/2026-12-13-shipwreck-vasa-design.md`
(rulings R1–R12). Branch `feat/shipwreck-vasa` from origin/main 1.54.0;
target **1.55.0**, shipped as **1.57.0** (main moved to 1.56.1; take the next free minor if main moves; rebase right
before merging). Screenshots: `/Users/griggen/dev/code/personal/shipwreck-shots/vasa/`
(`NN-name.png` from 05; a line `NN-name.png — what it shows` in
`captions.txt` per shot; real in-game captures only).

Fast path: lint, type-check, `npm test`, the build, `e2e/shipwreck.spec.ts`
(her block) and `e2e/perf.spec.ts` (Chromium), `npx jest` on the sim
files touched. No full `npm run test:sims`, no other e2e locally: CI gates
the merge. Commits conventional with an `Assisted-by: Claude` trailer.

Wiring checklist: the Triumph plan's
(`docs/superpowers/plans/2026-12-10-shipwreck-triumph.md`, "Wiring
checklist"); `git show --stat 155e84e4` (Queen Mary) and `d11c2d1f`
(Queen Elizabeth) list every file a new ship touched.

## Tasks

1. **Data, sim, plumbing.** `ships/vasa.ts` (R1–R6), the new cause
   `"gust"`, `heel.wind.gusts` + `heelPower` (R3, new physics, tested on a
   box ship in the fast lane), `PortholeRow.heightM` (R4),
   `SimOptions.ballast` / `spec.ballast` and `SimOptions.gusts` (R7),
   ids/Records/unions everywhere, crossover tables, analytics enums +
   rules + tests, `vasa.test.ts` and `vasaCrossovers.test.ts` in
   `jest.sims.js`; the sim README sections with her calibration and the
   numbers vs history.
2. **Model and paints (R8).** `vasaRecipe.ts` (hull, gun decks and ports
   with lids, beakhead and lion, the stern's carvings, three masts, yards,
   sails set and furled, rigging, flags; three tiers), her two real paints
   and the fun ones, ModelViewer, model shots script. Screenshots.
3. **Scene (R9).** Stockholm harbour 1628, gusts on the water, boats,
   salute, cameras and shots, cues; perf case and budget. Screenshots.
4. **Words and modes (R6, R7, R10–R12).** Captions, end card, epilogue
   (raised 1961, the museum), help and fact cards, What if UI (gunports,
   ballast, gusts), places, parent line, line-up label, dive site and
   finds, movie chapters, ram pairs. Screenshots.
5. **Release.** e2e for her story and a What if; perf; version 1.57.0 and
   changelog; ONE combined review (spec + quality), fix Critical/Important;
   game-release-review; PR with AI footer. Rebase on origin/main first
   (next free minor). **Merge on green CI and deploy (Gentry: ship to
   prod):** squash-merge, confirm the main deploy finishes and live
   /shipwreck/versions shows 1.57.0. Fix forward if CI fails.
