# Shipwreck: the Endurance (plan)

Spec: `docs/superpowers/specs/2026-12-11-shipwreck-endurance-design.md`
(rulings R1–R14). Branch `feat/shipwreck-endurance`, target 1.44.0.
Screenshots: `/Users/griggen/dev/code/personal/shipwreck-shots/endurance/`
(`NN-name.png` from 05 up; a line `NN-name.png — what it shows` in
`captions.txt` per shot; `ref-00..04.png` are the reference photos).

Fast path: lint, type-check, `npm test`, the build, the Shipwreck e2e for
what changed (Chromium), `npx jest` on the sim files touched. No full
`npm run test:sims`, no every-e2e run locally: CI gates the merge.

The wiring checklist is the Triumph plan's
(`docs/superpowers/plans/2026-12-10-shipwreck-triumph.md`, "Wiring
checklist"): every TS / test / SILENT spot there needs an Endurance or
`"crushed"` entry. `git show --stat 50df8cf2` (Triumph, 1.43.0) lists every
file a new ship touched.

## Tasks

1. **Data, sim, plumbing (she exists and plays).** `ships/endurance.ts`
   (hull, compartments, openings R2, pumps R3, `iceGrip` R4, `clockLapse`
   R5, depth 3,008 m), the `"crushed"` cause (R1) through every switch,
   the `iceGrip` rule in the sim with clock-time flooding while held, the
   date clock text, crossover copies (`crossover.ts`), every Record/union,
   basic words that compile (refined in task 4), analytics enums + rules +
   tests (R13), sim tests (in `jest.sims.js`). A placeholder model (an
   existing small ship's recipe) is fine until task 2.
2. **Model and paints (R12).** `enduranceRecipe.ts` (barquentine: black
   wooden hull with sheer, counter stern with the star and name, bowsprit
   and jib-boom, three masts, the foremast's yards, gaffs and booms on main
   and mizzen, furled sails, standing rigging as thin lines, deckhouses,
   the funnel, three boats on davits) and its test, liveries, fun paints,
   ModelViewer, model shots script, perf case and budget. Screenshots.
3. **Scene (R9).** Pack ice and ridges, her polar `"days"` light, the camp
   and boats, penguins, the stern light, the masts falling, bows buried,
   the lead opening and her last dive, cameras/cinematic shots, sounds.
   Screenshots of each.
4. **Words and modes (R6–R8, R10, R11).** Captions, end card, help, What
   if "The ice lets go", places, parent line, crossover words, line-up,
   dive site and finds. Screenshots.
5. **Release (R14).** e2e for her story, What if and a crossover; perf;
   version 1.44.0 and changelog; one combined review; game-release-review;
   PR. Rebase on origin/main first (keep 1.44.0). Merge on green CI and
   deploy (Gentry: get it deployed): squash-merge, confirm the main deploy
   finishes and live /shipwreck/versions shows 1.44.0. Fix forward if CI
   fails.
