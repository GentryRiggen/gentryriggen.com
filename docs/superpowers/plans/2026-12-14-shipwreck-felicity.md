# Shipwreck: the Felicity Ace (plan)

Spec: `docs/superpowers/specs/2026-12-14-shipwreck-felicity-design.md`
(rulings R1–R16). Branch `feat/shipwreck-felicity` from origin/main 1.63.0;
target **1.64.0** (next free minor if main moves; rebase before merging).
Screenshots: `/Users/griggen/dev/code/personal/shipwreck-shots/felicity/`
(`NN-name.png` from 01; a line `NN-name.png — what it shows` in
`captions.txt` per shot; real in-game captures only, at least one per task
that changes anything visible).

Fast path (Gentry: "it better not take two weeks"): lint, type-check,
`npm test`, the build, her own sim files with `npx jest`, her e2e block and
`e2e/perf.spec.ts` (Chromium). No full `npm run test:sims`, no other e2e
locally: CI gates the merge. Commits conventional with an
`Assisted-by: Claude` trailer.

Wiring checklist: the Triumph plan's
(`docs/superpowers/plans/2026-12-10-shipwreck-triumph.md`, "Wiring
checklist"); `git show --stat 310b421f` (Lexington, the newest ship) and
`50df8cf2` (Triumph: clockLapse, tugs, days, fireNeverStarts) list every
file a new ship touched.

## Tasks

1. **Data, sim, plumbing.** `ships/felicity.ts` (R1–R6), cause
   `"carfire"`, her What ifs (R10: `fireNeverStarts` generalised to her
   cause, `calmTow`), ids/Records/unions everywhere, crossover tables,
   analytics enums + rules + tests, `felicity.test.ts` +
   `felicityCrossovers.test.ts` (sims lane), `lib/shipwreck/felicity/`
   pure `fireState` + `carsToasted` (R4, R8) with fast tests; sim README
   sections (facts, sources, calibration vs history). Stand-in model.
2. **Model and paints (R13, R14).** `felicityRecipe.ts` (three tiers),
   scorch amount, paints, ModelViewer, model shots script. Shots.
3. **Scene (R7, R9, R8 visuals).** Mid-Atlantic days, fire/smoke/glow by
   `fireState`, scorch, hazard flashers, lifeboat + tanker, tugs cooling
   and towing, rough Day 14, sinking; X-ray cars; cameras/shots; perf case
   - budget. Shots.
4. **Comedy layer, words and modes (R8, R10–R12, R15).** Cars-toasted
   counter, car-alarm/tyre-pop cues, captions, end card, epilogue, help and
   fact cards, What-if UI, places, parent line, line-up label, dive site +
   finds, sticker, movie chapters, ram pairs. Shots.
5. **Release.** e2e for her story + a What if; perf; 1.64.0 and changelog;
   ONE combined review, fix Critical/Important; game-release-review; PR;
   merge on green; confirm deploy.

## Status

All five tasks landed and ship as 1.65.0 (1.64.0 went to the new start
screen). What was left for later is in the PR's follow-ups.
