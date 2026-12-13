# Shipwreck: the Queen Mary and the giant wave of 1942 (plan)

> **Paused here (2026-12-12, Gentry's laptop battery).**
>
> **Done (committed on `feat/shipwreck-queen-mary`, pushed as a backup, no PR):**
> Tasks 1–4. Data and sim: `ships/mary.ts`, the new `wave.blow` physics (a
> breaking-wave slam on the relative speed, Goda / Wienke & Oumeraci, no
> roll rule), `troops`, the gale's `heel.wind`; her real run peaks at
> **40.7° to port** (reported ~52°), back within 5° 32 s after the wave,
> ends "floated" by `rideOut` at 244.8 s; sensitivity in the sim README
> ("The Queen Mary's calibration"); every crossover ship sane in her wave
> (`maryCrossovers`). Model and paints (`maryRecipe.ts`, wartime grey
> default + Cunard + fun). Scene (winter gale, the giant wave, `galeShots.ts`,
> perf budget 43 draws / 242,163 tris). Words, What if (wave choices only;
> "No soldiers aboard" dropped: it changes her peak by under 1°), the Long
> Beach epilogue, dive (no wreck), line-up label floor reworked, the two
> Queens side by side (`LINEUP_SISTERS`). Screenshots 06–33 in
> `shipwreck-shots/queen-mary/` with captions.
>
> **In progress (WIP commit, unchecked):** Task 5's release prep: version
> **1.50.0** (main is at 1.49.0 after PR #638 "Watch the movie"),
> its changelog entry, and a Queen Mary block in `e2e/shipwreck.spec.ts`.
> The helper was stopped mid-run: none of the e2e, perf or build checks
> for this commit has run.
>
> **Next:** (1) review the WIP version/changelog/e2e and finish them;
> (2) rebase on origin/main (expect conflicts in changelog.ts, version.ts,
> CameraRig/cameraMath cinematic shots, the Hud); take the next free
> version above main at that moment (1.50.0 unless another PR took it);
> check her shots under the new movie camera (cuts, slow-mo windows);
> (3) quick checks: lint, type-check, `npm test`, build, her e2e block,
> perf spec, smoke (Chromium); (4) ONE combined review (spec + quality),
> fix Critical/Important; game-release-review; (5) PR with the AI footer,
> then **merge on green CI and deploy (Gentry: ship to prod)**, confirm
> the deploy and live /shipwreck/versions. Follow-ups so far: the
> Poseidon's frozen first minute (sea stops before t=0), Poseidon end
> mark says "Whitefish Bay", the Curacoa ram story, a bigger-wave What if
> (needs her superstructure's openings), the funnel spacing ruling, her
> buried dive finds in the Poseidon's story.


Spec: `docs/superpowers/specs/2026-12-12-shipwreck-queen-mary-design.md`
(rulings R1–R12). Branch `feat/shipwreck-queen-mary`, target 1.48.0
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
