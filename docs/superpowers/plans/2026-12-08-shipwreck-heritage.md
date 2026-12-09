# The American Heritage and the Atlantic Asphalt (1.39.0) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the riverboat American Heritage (her own wreck, moored at the
Thalia Street Wharf) and the tanker Atlantic Asphalt (a ship of the game
with no wreck, the rammer) to Shipwreck, both at full model detail.

**Architecture:** The Empress/Storstad seams (`ShipSpec.rammer`,
`noWreck`, `cause: "collision"`, crossover swap, ram mode) plus the
Normandie's pier hold generalised to a `moored` spec field. The scene
learns to draw a full ship model as the rammer.

**Tech Stack:** Next.js 16 static export, React 19, three.js / R3F, Jest,
Playwright.

**Spec:** `docs/superpowers/specs/2026-12-08-shipwreck-heritage-design.md`
(rulings R1–R19). Templates: `git show 2eb22cbe` (Empress + Storstad),
`60b08775` (Normandie, pier), the Icon (`noWreck`, modern model).

## Global Constraints

- Ids: `heritage` (ShipId + WreckId), `asphalt` (ShipId only, `noWreck: { story: "heritage" }`).
- `SHIP_IDS` order: …, `icon`, `heritage`, `asphalt`, `normandie`, `arizona`.
- No scripted capsize; every unsourced number is a ruling in its file's header.
- Words: plain, for a 6-year-old; no injury/hospital counts, no names of people, no blame; "investigators are still checking".
- No logos (tanker funnel mark, "THINK GREEN" sign left off).
- Shaders: guard every `pow()`/`sqrt()` argument.
- Safari 15 compat (ESLint bans newer APIs; use `lib/game-kit/compat.ts`).
- Simulation tests go in `jest.sims.js`, run by path only.
- Every screenshot: copy to `/Users/griggen/dev/code/personal/shipwreck-shots/heritage/NN-name.png` (next free NN) and append `<file> — what it shows` to `captions.txt` there.
- One commit per task (`feat(shipwreck): …`); type-check and lint clean; `npm test` green for what it touched. No push.

## Review Focus

1. Crossovers of other ships into the Heritage story on her shallow 7.6 m floor (a deep liner grounds at once): must end, never hang or NaN. Owner: T2 crossover smoke test.
2. The Normandie unchanged after the `moored` refactor (same track, same pier). Owner: T1 (`moored.test.ts`, `normandie` tests).
3. "Steering works" with a crossover ship: no hole anywhere, ship upright. Owner: T6 whatIf test.
4. Low quality: stand-in rammer, fewer instanced parts. Owner: T5 test on the rammer chooser.
5. Line-up and ram mode with the tanker as host or rammer and the riverboat as the other (tiny vs big). Owner: T2 ram pairs + T6 e2e line-up.

---

### Task 1: The American Heritage's spec, mooring and her afternoon (sim; risky)

**Files:**

- Create: `lib/shipwreck/ships/heritage.ts`, `lib/shipwreck/sim/__tests__/heritage.test.ts` (sims lane)
- Modify: `lib/shipwreck/ships/types.ts` (ids, `moored?: { side: "port" | "starboard"; wharf: "pier88" | "thalia" }`), `ships/index.ts`, `moored.ts` (`isMooredAtPier(spec)` reads `spec.moored`), `ships/normandie.ts` (`moored: { side: "starboard", wharf: "pier88" }`), every exhaustive `Record<ShipId|WreckId>` (minimal entries marked `T3 model` / `T5 scene` / `T6 words` for later tasks), `jest.sims.js`, `lib/shipwreck/__tests__/moored.test.ts`.

**Interfaces:**

- Produces: `HERITAGE: ShipSpec`, `HERITAGE_HIT_X: number` (ship-frame x of the hit, 55% of LBP from the bow), `ShipSpec.moored`, `isMooredAtPier(spec: Pick<ShipSpec,"moored">)`.

- [ ] Step 1: spec per R1, R2 (seabed profile [0,7.6]→[60,15]→[150,25] off the wharf line on her starboard side, `waterDensity` 1000, clock 12:28 pm, `preRollS` 30), `moored` per R3, a provisional `rammer` (R4, kind `asphalt` once T2 adds it — use a placeholder gash until T2 pins `ramDamage`).
- [ ] Step 2: `moored.test.ts`: Normandie still moored; Heritage moored; a spec without `moored` is not.
- [ ] Step 3: `heritage.test.ts` (sims lane): R5 targets — lists to port; past 60° at 17–28 shown min; at rest roll 70–100° on her port side, some of her above the water; and upright and afloat with no hole.
- [ ] Step 4: calibrate only unsourced numbers (R5), record each in the header; run `npx jest lib/shipwreck/sim/__tests__/heritage.test.ts lib/shipwreck/sim/__tests__/normandie.test.ts lib/shipwreck/__tests__/moored.test.ts`.
- [ ] Step 5: commit.

### Task 2: The Atlantic Asphalt's spec, the blow from the ram model, ram checks (sim)

**Files:**

- Create: `lib/shipwreck/ships/asphalt.ts`, `lib/shipwreck/sim/__tests__/asphalt.test.ts`, `heritageCrossovers.test.ts` (sims lane)
- Modify: ids/maps as T1, `NO_WRECK_IDS`, `heritage.ts` (`rammer` and gash from `ramDamage`), `ram/__tests__/ramPairs.test.ts` + `ram/README.md` (new pairs only), `crossover.ts` if the swap needs it.

**Interfaces:**

- Consumes: `HERITAGE`, `HERITAGE_HIT_X`.
- Produces: `ASPHALT: ShipSpec` (`serviceSpeedKn` 13), the Heritage's final `rammer` (`kind: "asphalt"`, port, 75°, 7 kn, `holdS` 40, `driftMs` 0.15, `crushM`/`approachM`/`bowXM` from `ramDamage`).

- [ ] Step 1: spec per R6 (bulbous bow, double hull, ballast at 6.9 m).
- [ ] Step 2: test pins the Heritage's `rammer` crush/approach to `ramDamage` (±10%) and her gash + crush openings to the reach (R4).
- [ ] Step 3: R7 test: the tanker with her crushed bow floats in fresh water.
- [ ] Step 4: R8 crossover swap test; crossovers smoke (every ship into `heritage` ends, no NaN; `asphalt` into three wrecks).
- [ ] Step 5: rerun T1's calibration with the real gash; re-tune if needed (R5); run new ram pairs only.
- [ ] Step 6: commit.

**Review:** one combined spec + quality review of T1+T2 (runs while T3 builds).

### Task 3: The American Heritage's model (R10)

**Files:** Create `components/shipwreck/model/heritageRecipe.ts` + test; modify `shipModel.ts` (`recipeFor`), `buildShip.ts`/`textures.ts` if a name style is needed, `ModelViewer.tsx` (`SHIP_CAMERAS`, `shipFromUrl`), `funPaints.ts`, liveries in `heritage.ts`, `help.ts` `LIVERY_WORDS`, `xrayGeometry.ts`, `scripts/shipwreck-model-shots.mjs`.

- [ ] Steps: recipe test (parts present: paddlewheel, two stacks, pilothouse, four balcony tiers, name boards; size matches spec; triangle count within a budget per quality); build; screenshots of the model (ModelViewer or model-shots script) next to `ref-heritage-*.png`; commit.

### Task 4: The Atlantic Asphalt's model (R11)

Same files pattern as T3 for `asphaltRecipe.ts`. Screenshots next to `ref-atlantic-asphalt-*.png`. Commit.

### Task 5: The river scene (R12)

**Files:** `components/shipwreck/scene/settings.ts` (`heritage` scene: daylit, brown water), `Environment.tsx`/`Sea.tsx` as needed, `pierLayout.ts` (side + wharf sizes), new `ThaliaWharf.tsx` (wharf, shed, skyline hint, bridge, far bank) or generalised `Pier88.tsx`, `NightScene.tsx` (story gate), `Rammer.tsx` (full model rammer: `createTitanicModel(getShip(kind))` posed by `applyBodyPose`, no crush shader; stand-in on low quality and for every other kind), `cameraMath.ts` (`hullBoxesFor`, `groundFor`, shots), new `heritageShots.ts`, `CameraRig.tsx`, `e2e/perf.spec.ts` + `e2e/perf-budget.json` (`shipwreck-heritage-hit`).

- [ ] Steps: tests for the rammer chooser (full model for `asphalt` on medium/high, stand-in on low) and `pierLayout` sides; camera tests; perf case; screenshots: the collision, her on her side at the wharf; commit.

### Task 6: Words, What if, UI, analytics, dive, line-up

**Files:** `story.ts`, `help.ts`, `places.ts`, `times.ts`, `parentLine.ts`, `ships/names.ts`, `WreckPicker.tsx`, `TitleScreen.tsx`, `Shipwreck.tsx` (`WRECK_VIEW`), `whatIf.ts` + `WhatIfEditor.tsx` + `save.ts` (`steeringWorks?: boolean`, R9) + `playback.ts`, `Rammer`'s pass-by pose for "Steering works", line-up labels/landmarks, `audio/cues.ts`, `lib/analytics/gameEvents.ts` + `gameAggregate.ts` + `firestore.rules` + `firestore-tests/gameEvents.test.ts` (R18, `npm run test:rules`), `dive/sites.ts` + `dive/finds.ts` (R16).

- [ ] Steps: words tests (no digits of people, rammer name), whatIf + save tests, analytics tests, dive data test; screenshot of both in Line them up; commit.

### Task 7: e2e, release, ship

- [ ] `e2e/shipwreck.spec.ts`: a Heritage case (her story plays to its end; "Steering works"; the Atlantic Asphalt crash crossover) on Chromium; line-up spec budget if needed.
- [ ] `SHIPWRECK_VERSION` 1.39.0 + changelog; sim/ram/scene/model README rows.
- [ ] Quick checks: lint, type-check, `npm test`, build, touched sims files, the e2e cases; squash, PR, CI, merge, deploy check.
