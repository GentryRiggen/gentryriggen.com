# Shipwreck: the $1 Yacht (plan)

Spec: `docs/superpowers/specs/2026-12-15-shipwreck-dollar-yacht-design.md`
(rulings R1–R14). Branch `feat/shipwreck-dollar-yacht` from origin/main 1.66.0,
worktree `/Users/griggen/dev/code/personal/gr-dollar-yacht`; target 1.67.0.

Templates: the Vasa (`git show --stat 4f444302`: small, shallow, near shore,
new cause) and the Felicity Ace (`git show --stat 55b7ac0e`: newest ship,
HUD counter, comedy). Wiring checklist: the Triumph plan's
(`docs/superpowers/plans/2026-12-10-shipwreck-triumph.md`), whose SILENT
entries nothing catches.

Fast path: lint, type-check, `npm test`, build, her own sim files with
`npx jest`, her e2e block and perf case in Chromium. No full sims lane
locally. Never loosen an existing test to let her pass: add her, or fix the
code. Commits conventional, with an `Assisted-by: Claude` trailer.

Screenshots: `/Users/griggen/dev/code/personal/shipwreck-shots/dollar-yacht/NN-name.png`
from 01, a line each in `captions.txt`; real in-game captures only.

## Tasks

1. **Data, sim, plumbing** (R1–R3, R7, R9, R13): `ships/winterhaven.ts`,
   cause `"leaky"`, ids/Records/unions/tables, What-if options, crossover
   rules, analytics enum + rules + tests, `winterhaven.test.ts` and
   `winterhavenCrossovers.test.ts` in `jest.sims.js`, sim README section.
   Stand-in model and scene settings so every screen works.
2. **Model and paints** (R10): `winterhavenRecipe.ts`, paints, ModelViewer,
   model shots, her thumbnail.
3. **Scene** (R4, R5, R8): the quarry, crane and launch, people, motorboat,
   cameras and shots, perf case and budget.
4. **Words, comedy and modes** (R2 group, R6, R7, R11, R12): captions, counter,
   sounds, end card, help, What-if UI, places, dive site and finds, stickers,
   movie, line-up.
5. **Release**: e2e, version, changelog, one combined review,
   game-release-review, PR, merge on green, confirm the deploy.
