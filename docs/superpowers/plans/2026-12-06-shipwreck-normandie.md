# Shipwreck Normandie Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the SS Normandie and her real wreck, the fire at Pier 88 (9–10 Feb 1942), where firefighting water piled up high in her and she capsized by physics.

**Architecture:** A new ship spec (`normandie.ts`) with her own hull, a new cause `"fire"` and one new physical input (`ShipSpec.hoses`: water poured into named high boxes, held with a level free surface), calibrated against the historical timeline; then her model, her night scene at Pier 88 (fire, smoke, hose arcs, skyline), and every place a ship appears (words, What if, wreck picker, line-up, dive, ram, walk, analytics).

**Tech Stack:** TypeScript, React 19, three.js / react-three-fiber, Jest (fast and sims lanes), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-06-shipwreck-normandie-design.md` (rulings R1–R22; read it in full).

## Global Constraints

- Realism: real dimensions and sourced facts; every assumed number goes in the file header or README as a ruling with its range. She capsizes only by physics (R6–R8); a rule may only carry her rest on the mud after she is ≥ 45° over (R8).
- Ship id `normandie`, after `poseidon` in `SHIP_IDS`. Cause `"fire"`.
- Clock: shown t = 0 is 2:30 PM, `clockStartS = 14.5 * 3600`. Capsize band 1:45–3:45 AM (passes 45°); rest 70–88° to port, on the mud, part of her above water. She lists to **port** (pier on her starboard side).
- Words plain for a 6-year-old; the fire was an accident; no names of people; parent line "one person died and many were hurt" in `parentLine.ts`'s pattern; end card "She rolled over at the pier".
- Players are children: analytics are enums only. `lib/analytics/gameEvents.ts`, `firestore.rules`, the dashboard change together; run `npm run test:rules`.
- Save: new ids must parse; shape change = migration in `lib/shipwreck/save.ts`, never a reset.
- Never edit `public/shipwreck-sw.js` by hand. Never loosen any `e2e/perf-budget.json` entry other than adding hers.
- Simulation tests go in `jest.sims.js`. Repo rules: Tailwind only, `export default function`, `interface` props, Safari 15 compat (`lib/game-kit/compat.ts`).
- Screenshots: copy every screenshot taken to `/Users/griggen/dev/code/personal/shipwreck-shots/normandie/NN-descriptive-name.png` (next free NN, in order) and append `<filename> — what it shows` to `captions.txt` there.
- No Claude memory writes. Commit per task on `feat/shipwreck-normandie`; do not push.
- Interim state: Task 1 registers her so later tasks build on her; each task must leave `npm run type-check` passing and its own area's tests green. Registry-wide tests owned by a later task may be skipped only by a placeholder that task replaces (say which in the report). Task 5 makes everything green.

## Review Focus

1. Crossover: a small ship (the Carpathia, the Fitzgerald) at Pier 88 gets hoses scaled to her decks — she must not explode numerically or capsize from absurd water; test every ship in the fire story finishes with a sane outcome (Task 1).
2. The Normandie in every other story (iceberg, torpedo, rocks, wave, storm, mine, collision) runs to an end without NaN (Task 1).
3. What-if combos: "a little" + sea cocks; "a lot" + sea cocks — each ends without NaN and with an outcome the words cover (Task 1 outcomes, Task 4 words).
4. A saved What if from before 1.35 (no water/sea-cock fields) still loads; an unknown water value is ignored, not a reset (Task 4).
5. Ram mode: the Normandie rams and is rammed (her 313 m length against the smallest rammer) without breaking `ramPairs` (Task 4).

---

### Task 1: Sim and data (Opus)

**Files:**

- Create: `lib/shipwreck/ships/normandie.ts`, `lib/shipwreck/sim/hoses.ts` (if the inflow does not fit an existing file), `lib/shipwreck/sim/__tests__/normandie.test.ts`, `lib/shipwreck/sim/__tests__/normandieWhatIf.test.ts`, `lib/shipwreck/sim/__tests__/normandieCrossovers.test.ts`
- Modify: `lib/shipwreck/ships/types.ts` (`ShipId`, `cause`, `hoses`, `HoseSpec`), `lib/shipwreck/ships/index.ts`, `lib/shipwreck/ships/crossover.ts`, `lib/shipwreck/sim/run.ts` / `body.ts` / `flooding.ts` as needed, `lib/shipwreck/sim/README.md` (sections "The Normandie's data and sources", "The Normandie's calibration", hoses in "The model"), `scripts/shipwreck-sim.ts` (`--ship=normandie`, `--water=little|real|lot`, `--seacocks`), `jest.sims.js`, any `Record<ShipId,…>` that must compile (placeholders noted for Tasks 2–4).

**Interfaces:**

- Produces: `normandie: ShipSpec`, `NORMANDIE_DECKS`, `NORMANDIE_LIVERIES` (ids `"french-line-1935"` default, `"lafayette-1942"`), `HoseSpec = { id: string; side: "port" | "starboard"; into: readonly string[]; fromT: number; toT: number; m3s: number }`, `ShipSpec.hoses?: readonly HoseSpec[]`, cause `"fire"`, `SimOptions` fields `fireWater?: "little" | "real" | "lot"` (rate factor 0.25 / 1 / 1.5) and `seaCocks?: boolean`, `SimFrame` (or existing frame) exposing hose flow on/off for the scene (`hosesOn: boolean` or per-hose rate) and `boxWater` for her boxes.

- [ ] Step 1: Read the sim README "The model", the Concordia and Poseidon data/calibration sections, `types.ts`, `crossover.ts`, `poseidon.ts`. Confirm how box water is placed (centre line, `boxWaterAtSide`, or level surface).
- [ ] Step 2: Write failing sims tests: real run — water aboard from hoses by 8 PM 4,000–8,000 t; list ≥ 2° to port by 4:30 PM (t = 7200); 8–25° to port at midnight (t = 34200); passes 45° between t = 40500 and 47700; final rest 70–88° to port, outcome `aground`, some hull above water. What if: `little` — max list < 5°, ends `floated`; `real` + `seaCocks` — max list < 10°, on the mud upright; `lot` — passes 45° earlier than real. Crossovers: every ship in `"normandie"` story ends with a finite track and a known outcome; `normandie` in every other ship's story the same. A box with water heeled 20° has its water centre on the low side (hydrostatic check of the free-surface physics).
- [ ] Step 3: Implement `normandie.ts` (R1–R5, R7, R9, R10, R17's sea cocks as openings gated by `seaCocks`, `serviceSpeedKn: 29`, `waterDensity: 1008`, `seaDepthM: 14`), hoses in the sim (R6), level-surface box water for her boxes (gated by a spec flag so other ships' tracks stay bit for bit), crossover rules (R19). Register in `SHIP_IDS`/`SHIPS`.
- [ ] Step 4: Calibrate inside stated ranges; record each value, range and sweep in the README calibration table. If a band cannot be met honestly, stop and report.
- [ ] Step 5: Run `npx jest lib/shipwreck/sim` (both lanes for touched files), `npm run type-check`, `npm test`; confirm every other ship's sims still pass (`npm run test:sims`).
- [ ] Step 6: Commit `feat(shipwreck): the Normandie's sim and the fire at Pier 88`.

### Task 2: Her model and paints (Opus)

**Files:**

- Create: `components/shipwreck/model/normandieRecipe.ts`, `components/shipwreck/model/__tests__/normandieRecipe.test.ts`
- Modify: `components/shipwreck/model/shipModel.ts`, `buildShip.ts` / `partGeometry.ts` (raked funnels, whaleback, if the kit lacks them, gated), `ModelViewer.tsx`, `lib/shipwreck/ships/funPaints.ts` (her fun paints), xray/hull diagram registrations, `components/shipwreck/model/README.md`, `scripts/shipwreck-model-shots.mjs` if it lists ships.

**Interfaces:**

- Consumes: `normandie`, `NORMANDIE_LIVERIES` from Task 1.
- Produces: `normandieRecipe(spec: ShipSpec): ShipRecipe` (the kit's recipe type), registered wherever recipes are looked up by id.

- [ ] Step 1: Failing tests: the recipe builds; three funnels raked aft (top x behind base x), the third marked dummy and smallest; hull length matches 313.6 m overall within 1%; both real liveries and the fun paints resolve; tri and draw-call counts under the Titanic's.
- [ ] Step 2: Implement R15, R16 (French Line: black hull, red boot, white upperworks, red funnels with black tops; Lafayette: navy grey). Name on bows.
- [ ] Step 3: Screenshot her in ModelViewer in both real paints; copy to the shots folder per Global Constraints.
- [ ] Step 4: `npx jest components/shipwreck/model`, `npm run type-check`, `npm test`.
- [ ] Step 5: Commit `feat(shipwreck): the Normandie's model and paints`.

### Task 3: The scene at Pier 88 (Opus)

**Files:**

- Create: `components/shipwreck/scene/Pier88.tsx` (pier shed + skyline), `components/shipwreck/scene/FireEffects.tsx` (flames, smoke, hose arcs, fireboats), pure helpers `components/shipwreck/scene/fireEffects.ts` with `__tests__/fireEffects.test.ts`
- Modify: `components/shipwreck/scene/settings.ts` (her story: night, fog, camera), `NightScene.tsx` / `Environment.tsx` / `CameraRig.tsx` / `cameraMath.ts` as needed, `SceneCheck.tsx`, audio beds/cues (R21), `e2e/perf.spec.ts` + `e2e/perf-budget.json` (`shipwreck-normandie-fire`), `components/shipwreck/scene/README.md`.

**Interfaces:**

- Consumes: Task 1's hose flow in the frame and the fire timeline (fire on 0 → 5:30 h, fading to 8 PM); Task 2's model.
- Produces: nothing other tasks call.

- [ ] Step 1: Failing unit tests for the pure helpers: flames' intensity at t (full at 1 h, zero after t = 19800), arcs on only while a hose runs, effect counts by quality tier.
- [ ] Step 2: Implement R13, R14 with the counts the tests pin; one material per effect; instancing or merged geometry; lower tiers draw fewer.
- [ ] Step 3: Add the perf scene; run `PERF_UPDATE=1 npx playwright test e2e/perf.spec.ts --project=chromium -g normandie` to write only her entry; confirm no other entry changed (`git diff e2e/perf-budget.json`).
- [ ] Step 4: Screenshots: fire at its height; the hose arcs; her capsized at rest. Copy per Global Constraints.
- [ ] Step 5: `npm run type-check`, `npm test`. Commit `feat(shipwreck): Pier 88, the fire and the hoses`.

### Task 4: Words, What if, picker, line-up, dive, ram, walk, analytics (Opus)

**Files:**

- Modify: `lib/shipwreck/story.ts`, `help.ts`, `whatIf.ts`, `places.ts`, `times.ts`, `save.ts`, `analytics.ts`, `components/shipwreck/parentLine.ts`, `ui/TitleScreen.tsx`, `ui/WreckPicker.tsx`, `ui/WhatIfEditor.tsx`, `ui/EndCard.tsx`, `ui/Icon.tsx` (a fire icon), `ui/Captions.tsx`, `lib/shipwreck/lineup/*`, `lib/shipwreck/dive/sites.ts`, `dive/finds.ts`, `lib/shipwreck/ram/*` (ram pairs, specs), `lib/shipwreck/walk/registry.ts` + `walk/normandieDecks.ts` (open decks; dining room on liner templates only if quick), `lib/analytics/gameEvents.ts`, `lib/analytics/gameAggregate.ts`, `firestore.rules`, `firestore-tests/gameEvents.test.ts`, `components/shipwreck/Shipwreck.tsx`; their tests.

**Interfaces:**

- Consumes: Tasks 1–3. What-if save fields `fireWater?: "little" | "real" | "lot"`, `seaCocks?: boolean` (unknown values dropped on parse).
- Produces: user-visible strings the e2e in Task 5 asserts: end title "She rolled over at the pier", water choices "A little water", "The real amount", "A lot of water", toggle "Open her sea cocks".

- [ ] Step 1: Failing tests: story words for `"fire"` (R9, R12) and captions with no names; end card title; parent line contains "one person died"; What if editor shows the water choices and the sea-cock toggle for her story (and for any ship in her story); save parses an old What if and drops an unknown `fireWater`; analytics accepts `normandie` and `fire`; dive site and finds exist with sources; ram pairs include her; walk registry has her.
- [ ] Step 2: Implement; replace every Task 1 placeholder.
- [ ] Step 3: `npm run test:rules`, `npm test`, `npm run type-check`, `npm run lint`.
- [ ] Step 4: Screenshot the wreck picker with her card and the What if editor; copy per Global Constraints.
- [ ] Step 5: Commit `feat(shipwreck): the Normandie's words, What if, dive, ram and walk`.

### Task 5: e2e, release, verification (controller + Sonnet helper if needed)

**Files:**

- Modify: `e2e/shipwreck.spec.ts` (her story to the end card; "A little water" ends upright; another ship plays the fire; her paint tray), `e2e/shipwreck-dive.spec.ts`, `e2e/shipwreck-lineup.spec.ts`, `e2e/shipwreck-ram.spec.ts` (her in the rammer row), `lib/shipwreck/version.ts` (1.35.0 or next free minor), `lib/shipwreck/changelog.ts`.

- [ ] Step 1: Add e2e cases; run `npx playwright test e2e/shipwreck*.spec.ts --project=chromium`.
- [ ] Step 2: Bump version, changelog in plain words.
- [ ] Step 3: `npm run lint`, `npm run type-check`, `npm test`, `npm run build`, `npm run test:sims`.
- [ ] Step 4: game-release-review skill, quickly.
- [ ] Step 5: Squash to one commit (`Assisted-by: Claude`), push, `gh pr create --head feat/shipwreck-normandie --base main` with rulings and sources and the AI-disclosure footer.
