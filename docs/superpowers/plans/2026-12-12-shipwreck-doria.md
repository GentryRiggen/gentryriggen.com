# Shipwreck: the Andrea Doria and the Stockholm (plan)

Spec: `docs/superpowers/specs/2026-12-12-shipwreck-doria-design.md`
(rulings R1–R16). Branch `feat/shipwreck-doria`, target 1.46.0 (1.45.0, "Make her yours",
shipped first).
Screenshots: `/Users/griggen/dev/code/personal/shipwreck-shots/doria/`
(`NN-name.png` from 04 up; a line `NN-name.png — what it shows` in
`captions.txt` per shot; `ref-00..03.png` are the reference photos).

Fast path: lint, type-check, `npm test`, the build, the Shipwreck e2e for
what changed and the perf spec (Chromium), `npx jest` on the sim files
touched. No full `npm run test:sims`, no every-e2e run locally: CI gates
the merge.

The wiring checklist is the Triumph plan's
(`docs/superpowers/plans/2026-12-10-shipwreck-triumph.md`, "Wiring
checklist"); `git show --stat 2eb22cbe` (Empress + Storstad) and
`git show --stat 4c095946` (Endurance) list every file a new ship touched.

## Tasks

1. **Data, sim, plumbing (both exist and play).** `ships/doria.ts`
   (R1–R6), `ships/stockholm.ts` (R7), the lapse-physics rule (R5) with a
   box-ship test and sim README section, ids/Records/unions everywhere,
   crossover swap, basic words that compile, analytics enums + rules +
   tests (R15, incl. the `"andrea-doria"` tests), sim tests in
   `jest.sims.js`, ram pairs rows for the new pairs only, the ram README's
   Doria hole comparison. Placeholder models (existing liner recipes).
2. **Models and paints (R8, R13).** `doriaRecipe.ts`, `stockholmRecipe.ts`
   and tests, liveries, fun paints, ModelViewer, model shots script.
   Screenshots of each model.
3. **Scene (R8, R10).** Fog night at sea, the Stockholm as full model with
   her crushed bow at every tier, boats on the low side, the Île de France
   lit up, dawn and morning, her wreck; cameras; perf case and budget.
   Screenshots.
4. **Words and modes (R9, R11, R12, R14).** Captions, end card, help,
   What if (two toggles, save fields), places, parent line, line-up,
   dive site and finds. Screenshots.
5. **Release (R16).** e2e for her story, What if and a crossover; perf;
   version 1.46.0 and changelog; ONE combined review (spec + quality),
   fix Critical/Important; game-release-review; PR. Rebase on origin/main
   first (next free minor). **Merge on green CI and deploy (Gentry: ship
   to prod):** squash-merge, confirm the main deploy finishes and live
   /shipwreck/versions shows 1.46.0. Fix forward if CI fails.

## Done

Tasks 1–4 are committed. R6 landed as the closest honest result and is
amended in the spec (15–17° until about 12:40 AM, past 50° about 1.5 h
early, gone at 10:02 AM). Task 5: the review's fixes (R6 amendment, more
`lapseRun` refusals and the rammer's ×1 window check, comments, the
fishing-nets find, the style studio on both ships), the e2e block, perf,
1.46.0 and its changelog; the controller opens the PR and ships it.
