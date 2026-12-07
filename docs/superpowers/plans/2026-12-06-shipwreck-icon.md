# Shipwreck: Icon of the Seas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the Icon of the Seas to Shipwreck as the first ship with no wreck of her own: she plays every other ship's wreck, ram mode and Line them up, and looks enormous.

**Architecture:** Her data file (`lib/shipwreck/ships/icon.ts`) on the Poseidon's recipe at her real size; a `noWreck` flag plus a `WreckId` type so every story-keyed map excludes her and `specFor` sends her to the Titanic's story when no wreck is chosen; her model from the cruise kit; words, line-up, analytics and release on top.

**Tech Stack:** Next.js 16 static export, React 19, TypeScript, three.js / R3F, Jest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-06-shipwreck-icon-design.md` (read it first: particulars, sources, rulings R1–R14).

## Global Constraints

- Her figures: LOA 364.75 m, beam 48.47 m, draught 9.25 m, 248,663 GT, 20 decks, 22 kn, year 2024; LBP 351.3 m (ours); displacement ours from Cb ≈ 0.68 (≈ 110,000 t); intact GM ≈ 2.5 m. Each cited in her file as the other ships' files cite theirs.
- Ship id `"icon"`, name `"Icon of the Seas"`, short name `"Icon"`.
- No existing ship's, story's or crossover's run may change (existing sim tests and fixtures stay green, untouched).
- At most 32 spaces (compartments + named superstructure boxes as the X-ray counts them).
- No company logos, crown-and-anchor or trademarks on the model; her name only.
- Every element light and dark mode; Tailwind only; Safari 15 compat (`lib/game-kit/compat.ts`); game-kit rules (`docs/games/foundation.md`).
- New shaders: guard every `pow()`/`sqrt()` argument (`max(x, 0.0)`), headless e2e cannot catch NaN.
- Analytics: enums only, players are children.
- `public/shipwreck-sw.js` is generated: never edit by hand.
- Screenshots: the moment any screenshot exists, copy it to `/Users/griggen/dev/code/personal/shipwreck-shots/icon/NN-descriptive-name.png` (next free number) and append `<filename> — what it shows` to `captions.txt` there.
- Commit per task (conventional commits); the controller squashes at ship time.

## Review Focus

1. A save with `ship: "icon"` and no `wreck` (or `wreck: "icon"`): must load into the Titanic's story, never an empty "own wreck" (Task 1 save tests).
2. `specFor("icon")`, `specFor("icon", null)`, `specFor("icon", "icon")` all equal `specFor("icon", "titanic")` (Task 1).
3. Every story with her (`WRECK_IDS`), both "Like the …" and "Surprise!", runs to an end with finite frames (Task 1 sims lane).
4. Ram mode with her as rammer and as target, at 22 kn and her mass, finishes with finite frames and does not blow up the other ship's run (Task 1, existing `ramPairs` sims cover pairs once she is in `SHIP_IDS`).
5. The title screen with her chosen: no ⭐ anywhere, the wreck button shows the iceberg with "Like the Titanic" (Task 3 component tests and e2e).

---

### Task 1: Her data, the no-wreck seam and every map (the risky one)

**Files:**

- Create: `lib/shipwreck/ships/icon.ts` (ship data, built like `poseidon.ts`, exporting `icon`, `ICON_DECKS`, `ICON_LIVERIES`, `ICON_BOATS`, `ICON_SUPERSTRUCTURE`, `AQUADOME`, `iconBox`, `iconComp` for the model and tests)
- Modify: `lib/shipwreck/ships/types.ts` (`ShipId` gains `"icon"`; `ShipSpec.noWreck?: { story: WreckId }`; `export type WreckId = Exclude<ShipId, "icon">`)
- Modify: `lib/shipwreck/ships/index.ts` (`SHIP_IDS` gains `"icon"` last; `SHIPS.icon`; `WRECK_IDS`, `isWreckId(v: unknown): v is WreckId`, `defaultWreckOf(id: ShipId): WreckId`; `specFor` redirect)
- Modify: `lib/shipwreck/ships/names.ts` (`SHORT_NAME.icon = "Icon"`; `SAILING_TODAY: ReadonlySet<ShipId> = new Set(["icon"])`)
- Modify: `lib/shipwreck/save.ts` (`wreck` validated with `isWreckId`; `wreckOf(save): WreckId` = `save.wreck ?? defaultWreckOf(shipOf(save))`; `withShip` to a ship with `noWreck` sets `likeStory: true`)
- Modify every story-keyed `Record<ShipId, …>` to `Record<WreckId, …>` (the compiler lists them: `lib/shipwreck/times.ts`, `lib/shipwreck/story.ts`, `components/shipwreck/ui/WreckPicker.tsx` `WRECK_CARDS`/`WRECK_FATE`, `components/shipwreck/scene/settings.ts` `SCENE_SETTINGS`, `components/shipwreck/Shipwreck.tsx` `WRECK_VIEW`, and their callers taking `WreckId`). Host-keyed maps get an `icon` entry: `lib/shipwreck/places.ts` `PLACES_BY_SHIP.icon` (four places: the AquaDome, the bridge, the pool deck, the water park; positions from her data), `components/shipwreck/parentLine.ts` `PARENT_LINES.icon` (exact copy below), `components/shipwreck/scene/xrayGeometry.ts` `BUILDERS.icon = {}` unless a place needs parts.
- Modify: `lib/analytics/gameEvents.ts` (`SHIPWRECK_SHIPS` gains `"icon"`), `firestore.rules` (both `ship in [...]` lists), `lib/analytics/gameAggregate.ts` and its test, `firestore-tests/gameEvents.test.ts` if it lists ships.
- Modify: `lib/shipwreck/sim/README.md` (a section "The Icon of the Seas's data": particulars, sources, R3 mass working, subdivision, calibration results)
- Test: `lib/shipwreck/__tests__/iconData.test.ts`, `lib/shipwreck/__tests__/iconStory.test.ts`; update any test that hard-codes the ship count or list (`analytics.test.ts`, `save.test.ts`, `liveries.test.ts`, `crossover.test.ts`, `settings.test.ts`, …).

**Interfaces:**

- Produces: `WreckId`, `WRECK_IDS: readonly WreckId[]` (SHIP_IDS without no-wreck ships, same order), `isWreckId`, `defaultWreckOf(id)` (`SHIPS[id].noWreck?.story ?? id`), `SAILING_TODAY`, `icon` spec, `AQUADOME` (`{ fromX, toX, halfBreadthM, baseZ, topZ }`), `ICON_DECKS` (`"20"` … `"1"`, top down), `iconBox(id)`, `ICON_LIVERIES` (`[{ id: "icon", label: "Her own colours", default: true, … }, ...cruiseFun()]`), `wreckOf(save): WreckId`.
- `specFor(id, wreck?)`: `const story = !wreck || wreck === id ? defaultWreckOf(id) : wreck; if (story === id) return SHIPS[id];` then the crossover cache as now.

Exact copy, `PARENT_LINES.icon`: "The Icon of the Seas is a real cruise ship sailing today, one of the biggest ships in the world. She has never sunk: every wreck here is pretend."

- [ ] **Step 1: Write the failing tests.** `iconData.test.ts`: `icon.loa` 364.75, `icon.beam` 48.47, `icon.draught` 9.25, `icon.serviceSpeedKn` 22, `icon.year` 2024, `icon.decks.length` 20; her hull's displacement at her draught (the hydrostatics the other ship data tests use, e.g. `lib/shipwreck/sim/hydrostatics.ts`) within 2% of `displacementT`, and `displacementT` within 100,000–120,000; LCB within 1% of LBP of `lcg`; intact GM between 1.5 and 3 m; stations ≥ 41; compartments + named boxes ≤ 32; an intact sim run (no openings) stays afloat upright (|roll| < 1°, |trim| < 0.5°) for 600 s. `iconStory.test.ts`: `specFor("icon")`, `specFor("icon", null)` and `specFor("icon", "icon")` are the same object as `specFor("icon", "titanic")` and have `.story === "titanic"`; `WRECK_IDS` excludes `"icon"` and equals `SHIP_IDS` without it; `isWreckId("icon") === false`; `wreckOf({ ...emptySave(), ship: "icon" })` is `"titanic"`; a parsed save `{ ship: "icon", wreck: "icon" }` has no `wreck` and `wreckOf` gives `"titanic"`; `withShip(save with likeStory false, "icon").likeStory === true`; `withShip(…, "titanic")` keeps `likeStory` as it was.
- [ ] **Step 2: Run** `npx jest lib/shipwreck/__tests__/iconData.test.ts lib/shipwreck/__tests__/iconStory.test.ts`. Expected: FAIL (no module `icon`).
- [ ] **Step 3: Implement** the types, `icon.ts` (Poseidon's structure scaled: decks every ~3.0 m with a bulkhead deck ~15–16 m, hull top at deck 2-ish, superstructure tiers to deck 20 ~ 65–70 m above the keel, the AquaDome box forward on top over the bridge, the water park / Thrill Island boxes aft, one funnel casing, ~20 compartments plus five side-tank groups a side; story fields per R1: the Titanic's `seaDepthM`, `clockStartS`, `cause: "iceberg"`, `realNight: []`, `scripted: []`, `noWreck: { story: "titanic" }`; `trappedAir`/`boxWaterAtSide` as the Poseidon's; her lifeboats (18 a side on the promenade, never lowered by her own story) as `crossoverBoats` so crossovers lower them), the index/save/names changes, the map retyping and the analytics enum.
- [ ] **Step 4: Run** `npx jest lib/shipwreck/__tests__/iconData.test.ts lib/shipwreck/__tests__/iconStory.test.ts` → PASS; `npm run type-check` → clean; `npm test` → green.
- [ ] **Step 5: Run the sims her presence touches:** `npx jest lib/shipwreck/sim/__tests__/crossoverRuns.test.ts lib/shipwreck/sim/__tests__/storyReplay.test.ts lib/shipwreck/ram/__tests__/ramPairs.test.ts lib/shipwreck/sim/__tests__/robustness.test.ts`. Expected: PASS with her rows included (update any table those tests pin only by adding her rows; no existing row may change). Note her outcomes (each story, Like and Surprise) for the README and PR body.
- [ ] **Step 6: Run** `npm run test:rules` (needs Java 21+; report if unavailable). Expected: PASS.
- [ ] **Step 7: Commit** `feat(shipwreck): the Icon of the Seas's data and the no-wreck seam`.

### Task 2: Her model, camera and frame rate

**Files:**

- Create: `components/shipwreck/model/iconRecipe.ts` (built like `poseidonRecipe.ts` from `cruiseKit.ts`: tall white tiers, balconies by `balconyTiers`/`balconyFronts` texture, the AquaDome by `glassDome` forward on top, water-park slide tubes in bright colours aft by `waterSlide`, pools on the top deck, `recessBoats` on the promenade, `rakedFunnel` white with a navy top, `twinScrews`/pods, `bowAnchors`, `nameBoards` with "ICON OF THE SEAS", a navy boot top with a wave sweep at the bow drawn in the hull paint/texture)
- Modify: `components/shipwreck/model/shipModel.ts` (dispatch `spec.id === "icon"` to `iconRecipe`), `components/shipwreck/model/ModelViewer.tsx` (`&ship=icon`), `components/shipwreck/model/README.md` (a section "The Icon of the Seas": look notes, sources, no logos), `scripts/shipwreck-model-shots.mjs` (her in the unbroken set)
- Modify: `components/shipwreck/scene/cameraMath.ts` (her hull boxes for framing, as `POSEIDON_HULL_BOXES`, so the orbit and wreck views frame a 365 m ship), anything else that frames by ship id
- Modify: `e2e/perf.spec.ts` + `e2e/perf-budget.json` (a `shipwreck-icon` scene: `/shipwreck?scene&ship=icon&quality=high`; write only her budget with `PERF_UPDATE=1`, every other entry unchanged)
- Test: `components/shipwreck/model/__tests__/iconRecipe.test.ts`

**Interfaces:**

- Consumes: `icon`, `AQUADOME`, `ICON_BOATS`, `iconBox`, `ICON_DECKS` from Task 1.
- Produces: `iconRecipe(spec: ShipSpec): ShipRecipe`, `ICON_PAINT: ShipPaint`, `ICON_BALCONY_DECKS`.

- [ ] **Step 1: Write the failing test** `iconRecipe.test.ts` (as `poseidonRecipe.test.ts`): the recipe builds; its AquaDome sits over `AQUADOME` (x within its range, top above deck 20); the water park's parts lie aft of x = −100; no part is wider than her beam + 1 m either side; the livery ids map to paints (`icon` and every `cruiseFun()` id); her model's triangle count is under the Poseidon's × 1.6 (read the same counter the Poseidon test uses).
- [ ] **Step 2: Run** `npx jest components/shipwreck/model/__tests__/iconRecipe.test.ts` → FAIL.
- [ ] **Step 3: Implement** the recipe and the wiring.
- [ ] **Step 4: Run** the test → PASS; `npm run type-check`; `npx jest components/shipwreck` → green.
- [ ] **Step 5: Screenshot** her model (`npm run dev`, `/shipwreck?model&ship=icon` or `scripts/shipwreck-model-shots.mjs`): broadside and three-quarter bow views, copied to the shots folder per the Global Constraints. Fix anything that looks wrong (floating parts, logos, z-fighting).
- [ ] **Step 6: Run** `PERF_UPDATE=1 npx playwright test e2e/perf.spec.ts --project=chromium -g icon` then `npx playwright test e2e/perf.spec.ts --project=chromium` → PASS, and `git diff e2e/perf-budget.json` adds only her entries. Her draw calls must stay within the Poseidon's party scene + 25%; if not, merge geometry or move detail to textures.
- [ ] **Step 7: Commit** `feat(shipwreck): the Icon of the Seas's model`.

### Task 3: Words, title screen, line-up, ram lists, e2e and the release

**Files:**

- Modify: `components/shipwreck/ui/TitleScreen.tsx` (a "Sailing today" badge on her chip, testid `shipwreck-sailing-today-icon`, styled as the made-up badge; her parent line `PARENT_LINES.icon` always, not the crossover line; the play button's words work for her)
- Modify: `components/shipwreck/ui/WreckPicker.tsx` (iterate `WRECK_IDS`; `own` is false for a no-wreck ship so no ⭐ and no "her real wreck")
- Modify: `lib/shipwreck/story.ts` (end card for her: append "The real Icon of the Seas has never sunk: she is sailing today. This was pretend." to the crossover note)
- Modify: `lib/shipwreck/lineup/words.ts` (her card: "The biggest ship in the game, and one of the biggest in the world. She is sailing today." in place of the made-up line; `SAILING_TODAY`), `lib/shipwreck/lineup/layout.ts`/`labels.ts` if a 365 m ship breaks the layout
- Modify: `components/shipwreck/ui/RammerPicker.tsx` and ram lists only if they do not already list her from `SHIP_IDS`
- Modify: `lib/shipwreck/help.ts` if it lists ships
- Modify: `e2e/shipwreck.spec.ts` (an Icon case: choose her → wreck button `data-wreck="titanic"`, `data-like-story="true"`, no `shipwreck-wreck-real-*` in the tray, the parent line says "never sunk"; play the real run a few seconds with no page errors), `e2e/shipwreck-lineup.spec.ts` (her card says "biggest"), `e2e/shipwreck-ram.spec.ts` (she is in the rammer list)
- Modify: `lib/shipwreck/version.ts` (`"1.35.0"`), `lib/shipwreck/changelog.ts` (top entry, plain words, e.g. "The Icon of the Seas is here! She is one of the biggest ships in the world, sailing today. She has never sunk, so she plays the other ships' wrecks: the Titanic's iceberg, the giant wave and the rest. Line her up to see how big she is, or let her bump into another ship.")
- Test: `components/shipwreck/ui/__tests__/TitleScreen.test.tsx`, `components/shipwreck/ui/__tests__/WreckPicker*.test.tsx` (or the existing file covering it), `lib/shipwreck/lineup/__tests__/words.test.ts`, `lib/shipwreck/__tests__/story.test.ts`

**Interfaces:**

- Consumes: `WRECK_IDS`, `SAILING_TODAY`, `defaultWreckOf`, `PARENT_LINES.icon`, `wreckOf` from Task 1.

- [ ] **Step 1: Write the failing tests:** TitleScreen with `ship="icon"`, `wreck="titanic"` renders `shipwreck-sailing-today-icon`, the parent line contains "never sunk", no element with testid starting `shipwreck-wreck-real-`, and the wreck tray has no `shipwreck-wreck-icon`; `cardWords` for her contains "biggest" and no "made-up"; her crossover end card contains "never sunk".
- [ ] **Step 2: Run** those files → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** them → PASS; `npm test` green; `npm run lint`; `npm run type-check`.
- [ ] **Step 5: Screenshots:** her title screen (wreck button on the iceberg) and Line them up with her beside the Titanic; copy per the Global Constraints.
- [ ] **Step 6: Run** `npx playwright test e2e/shipwreck.spec.ts e2e/shipwreck-lineup.spec.ts e2e/shipwreck-ram.spec.ts --project=chromium` → PASS.
- [ ] **Step 7: Commit** `feat: Shipwreck 1.35.0 — the Icon of the Seas`.

### Ship (controller)

- [ ] `npm run lint && npm run type-check && npm test && npm run build`, `npm run test:sims`, the Shipwreck e2e specs on Chromium.
- [ ] Run the `game-release-review` skill against the diff.
- [ ] Squash to one commit with an `Assisted-by: Claude` trailer; push; `gh pr create --head feat/shipwreck-icon --base main` with rulings, sources and follow-ups; CI green; squash-merge; confirm `/shipwreck/version.json` shows 1.35.0.

## Status (paused 2026-12-06, night)

Tasks 1–3 are committed on `feat/shipwreck-icon` (pushed as a backup; no PR yet).

**Verified**

- Task 1 (data + no-wreck seam, 5a70b038): fast lane green, Firestore rules tests (507) green, sims run: crossoverRuns, storyReplay, robustness, olympicCrossovers, ramPairs (72/72; the 56 old rows unchanged). One combined review: approved, its 4 Minor findings fixed in 4cc35fa6.
- Task 2 (model, 16451d66): Shipwreck unit tests, type-check, lint, `e2e/perf.spec.ts` 24/24; budget adds only `shipwreck-icon` (48 calls, 429,751 tris) and `shipwreck-icon-party` (34, 332,399).
- Task 3 (words, line-up, e2e, 1.35.0, ecc47336): lint, type-check, `npm test` (11,357) green; Chromium e2e `shipwreck`, `shipwreck-lineup`, `shipwreck-ram`, `smoke` 70/70 on an E2E build.
- Screenshots 01–30 with captions: `/Users/griggen/dev/code/personal/shipwreck-shots/icon/`.

**Left (the Ship step above)**

1. `npm run build` (plain, without the E2E flag) and the full `npm run test:sims` once.
2. The remaining Shipwreck e2e specs on Chromium (`shipwreck-offline`, `shipwreck-walk`, `shipwreck-dive` if present) to catch anything the new ship id touched.
3. `game-release-review` skill against the diff.
4. Squash to one commit (`feat: Shipwreck 1.35.0 — the Icon of the Seas`, `Assisted-by: Claude` trailer), push, open the PR (`gh pr create --head feat/shipwreck-icon --base main`) with rulings R1–R14, sources and follow-ups, AI-disclosure footer as #617; CI green; squash-merge; check `/shipwreck/version.json` shows 1.35.0.

**Follow-ups to list in the PR**

- Walk her open decks (pool deck, AquaDome, water park), then rooms.
- Her own dive finds (dive works now with the story's site and no finds).
- Check her Titanic-night scene on a real iPad mini 6 (430k triangles, the heaviest Shipwreck scene).
- "Surprise!" barely floods her in most wrecks (side tanks' trapped air hold the sea back, as the Poseidon's): consider whether that reads as "nothing happens" to the boys.
- Crossover camera shots checked only with her afloat and level; sinking, listing and broken poses not yet.
- The "Sailing today" badge is small (14 px); the Titanic run's caption says "starboard side".
- Three ram pairs with her stop at the approach limit (listed in `LIMITED`).
