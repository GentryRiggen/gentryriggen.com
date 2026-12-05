# Shipwreck: the Olympic Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add RMS Olympic to Shipwreck with her real story, the HMS Hawke crash of 20 September 1911, which she survives by honest physics.

**Architecture:** The Olympic's spec copies the Titanic's (as the Britannic does) with her story; a new `cause: "collision"` threads through the words, What if and scene; HMS Hawke is data (`ShipSpec.rammer`), a pure pose module (`lib/shipwreck/ram/`) and one scene component, the seam for a later ram mode. Model, walk and rooms reuse the Titanic's with her sourced differences.

**Tech Stack:** Next.js 16 static export, React 19, TypeScript, three.js / @react-three/fiber, Jest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-05-shipwreck-olympic-design.md` (rulings R1–R23; every task reads it).

## Global Constraints

- Every ship-id list follows the existing pattern: find them with `git grep -il poseidon -- lib components e2e firestore.rules firestore-tests scripts jest.sims.js` (the Poseidon was the last full ship added; commits `0ac9e569`, `ba839d96`).
- Order in `SHIP_IDS`: `titanic, olympic, lusitania, fitzgerald, carpathia, britannic, concordia, poseidon` (R22).
- No other ship's data, model, words or sim output may change. Existing fixture/snapshot tests must pass unchanged.
- Words are plain enough for a 6-year-old; no violence; "HMS Hawke" is the cruiser's name in words.
- ESLint bans APIs newer than Safari 15.0 in shipped code (use `lib/game-kit/compat.ts`).
- `public/shipwreck-sw.js` is generated; never edit it.
- Simulation tests (whole runs) go in `jest.sims.js`; run them with `npx jest <file>`.
- Tailwind only, both light and dark mode, for any UI.
- Analytics: players are children; only closed enums (R22). Changing an enum means `lib/analytics/gameEvents.ts`, `firestore.rules`, the dashboard and `firestore-tests/gameEvents.test.ts` together; run `npm run test:rules`.
- **Screenshots:** the moment any screenshot exists, copy it to `/Users/griggen/dev/code/personal/shipwreck-shots/olympic/NN-descriptive-name.png` (NN = next free two-digit number in that folder) and append `<filename> — what it shows` to `captions.txt` there. Every task that changes anything visible takes at least one.
- Don't write to Claude memory files. Commit with a conventional message; the pre-commit hook runs prettier and type-check.

## Review Focus

1. A crossover whose ship sinks in the Hawke story's 20 m sea (a small ship, or every chip on): it must reach an end card with honest words, never hang or say "the real Olympic did not". Test in Task 1 (sim) and Task 2 (words).
2. "Like the story ship" on with the Hawke story (story ship survives): the run must end `floated` with an end time, and the toggle's words must make sense. Test in Task 2.
3. The Olympic in the iceberg story with "Like the story ship": she sinks like the Titanic (the replay maps Titanic onto a same-hull ship). Test in Task 2.
4. Seeking/scrubbing the timeline before, during and after the strike: the Hawke's pose is a pure function of shown time (no state). Test in Task 4.
5. Old saves (no `olympic` key) load unchanged; a save with `ship: "olympic"` and her What if round-trips. Test in Task 1.

---

### Task 1: Her spec, the collision cause, registration and the sim

**Files:**

- Create: `lib/shipwreck/ships/olympic.ts`, `lib/shipwreck/ram/types.ts`, `lib/shipwreck/ram/hawke.ts`
- Modify: `lib/shipwreck/ships/types.ts` (`ShipId`, `cause`, `rammer?`), `lib/shipwreck/ships/index.ts`, `lib/shipwreck/ships/crossover.ts`, `lib/shipwreck/save.ts`, `lib/analytics/gameEvents.ts`, `firestore.rules`, the admin dashboard's ship list, plus every `Record<ShipId, …>` / exhaustive cause switch the compiler flags (give the Olympic the Titanic's entry there for now; later tasks replace them)
- Test: `lib/shipwreck/sim/__tests__/olympic.test.ts` (add to `jest.sims.js`), `lib/shipwreck/sim/__tests__/olympicCrossovers.test.ts` (add to `jest.sims.js`), `lib/shipwreck/__tests__/save.test.ts`, `lib/shipwreck/__tests__/analytics.test.ts`, `firestore-tests/gameEvents.test.ts`

**Interfaces:**

- Produces:
  - `ShipId` gains `"olympic"`; `ShipSpec["cause"]` gains `"collision"`.
  - `lib/shipwreck/ram/types.ts`: `export type RammerKind = "hawke"; export interface RammerSpec { kind: RammerKind; hitX: number; side: "port" | "starboard"; angleDeg: number; speedKn: number; approachS: number; }` (`hitX` ship frame m; `angleDeg` between the rammer's course and the target's at contact; `approachS` shown seconds of run-in before contact).
  - `lib/shipwreck/ram/hawke.ts`: `export const HAWKE = { name: "HMS Hawke", loaM: 118.1, beamM: 18.29, draughtM: 7.24, displacementT: 7350, funnels: 2, masts: 2 } as const` with sources in its header.
  - `ShipSpec.rammer?: RammerSpec` (types.ts, documented).
  - `lib/shipwreck/ships/olympic.ts`: `export const olympic: ShipSpec`, `export const OLYMPIC_LIVERIES: readonly Livery[]`, `export const OLYMPIC_HIT_T = 0`.
  - `crossover(host, story)` copies `story.rammer` with `hitX` moved by the same share-of-length rule as openings.

- [ ] **Step 1: Write the failing sim test** `olympic.test.ts`:
  - `runs her real afternoon to floated`: run the real story (as `lib/shipwreck/sim/__tests__/poseidon.test.ts` runs hers) → `track.outcome === "floated"`, `track.brokeAtT === null`, a `sheltered` event exists.
  - `floods what really flooded`: at the end, `aft-peak` and `tunnel-2` fill > 50% of their volume; every other compartment < 2%.
  - `settles a little by the stern`: final aft draught − forward draught between 0.6 m and 1.5 m more than at t = 0; |list| < 2°.
  - `has her rammer`: `olympic.rammer` is `{ kind: "hawke", side: "starboard" }` with `hitX` within 3 m of bulkhead P's x, `speedKn` 17, `angleDeg` 30.
  - `cause and clock`: `olympic.cause === "collision"`, `clockStartS === 12*3600 + 46*60`, `seaDepthM === 20`, `scripted.length === 0`.
- [ ] **Step 2: Run** `npx jest lib/shipwreck/sim/__tests__/olympic.test.ts` → FAIL (no `olympic`).
- [ ] **Step 3: Implement** `olympic.ts` per R1–R6, R9, R12: copy the Titanic's stations/decks/compartments/doors/portholes/superstructure/mass the way `britannic.ts` copies (never share arrays); `name: "Olympic"`, `year: 1911`; two starboard `realNight` openings (R4) with calibrated areas; `headway` 16 kn losing way (R5); `shelter: { t: <about 25 min>, name: "Cowes Roads" }`; `liveries` = 1911 White Star (default, the Titanic's look) + `dazzle-1918` (real; Task 3 draws it, give it its four swatches now: brown, dark blue, light blue, white) + `linerFun(...)` as the Titanic's. Header cites the spec's sources and states every calibrated number and why. Register in `index.ts` (`SHIPS`, `SHIP_IDS`, exports). Add `"collision"` to the cause union and fix every compile error with the simplest honest default (the iceberg's path for the sim; Task 2 writes the words).
- [ ] **Step 4: Run** the test → PASS. Spot-check by rerunning with the holes' areas halved and doubled and record the trims in the header (the band must hold at the chosen areas).
- [ ] **Step 5: Crossovers test** `olympicCrossovers.test.ts`: for every other ShipId, `specFor(id, "olympic")` runs to `done` with an outcome in `{floated, sank, broke-in-two, aground, capsized}` within the sim's normal budget, and its `rammer.hitX / lbp` equals the Olympic's share within 1%. `specFor("olympic", wreck)` for every other wreck runs to `done`. Record each outcome in the test as a comment table (it documents R13). Run → PASS.
- [ ] **Step 6: Save and analytics.** Tests: a v1 save with no `olympic` keys loads unchanged; `{ ship: "olympic" }` and her What if round-trip. `SHIPWRECK_SHIPS` gains `"olympic"` (analytics.test keeps it equal to `SHIP_IDS`); any cause enum mirrored in analytics gains `"collision"`; `firestore.rules` mirrors both; `firestore-tests/gameEvents.test.ts` feeds the new values; dashboard lists her. Run `npx jest lib/shipwreck/__tests__/save.test.ts lib/shipwreck/__tests__/analytics.test.ts lib/analytics` and `npm run test:rules` → PASS.
- [ ] **Step 7:** `npm run type-check && npm run lint && npm test` → clean. Commit `feat(shipwreck): the Olympic's spec, the collision cause and the Hawke crash in the sim`.

### Task 2: Her words (story, end cards, What if, help, places, replay)

**Files:**

- Modify: `lib/shipwreck/story.ts`, `lib/shipwreck/whatIf.ts`, `lib/shipwreck/help.ts`, `lib/shipwreck/places.ts`, `lib/shipwreck/sim/storyReplay.ts` (only if the replay misbehaves), `lib/shipwreck/sim/run.ts` (What-if openings for `"collision"`: R16's `gash`)
- Test: `lib/shipwreck/__tests__/olympicStory.test.ts`, `lib/shipwreck/__tests__/help.test.ts`, `lib/shipwreck/sim/__tests__/storyReplay.test.ts` (sims lane if it already is)

**Interfaces:**

- Consumes: Task 1's `olympic`, `"collision"`, `RammerSpec`.
- Produces: `storyOf({cause:"collision"})` → `{ cause: "HMS Hawke", justHit: "Just hit by HMS Hawke", justBefore: "Just before HMS Hawke", period: "afternoon", realLabel: "The real afternoon" }`; `endWords` for her real run → `{ outcome: "floated", title: "She made it home!" }`; `historyNote(olympic)`; `spotAria` for collision → `"<label>: HMS Hawke's bow hits here"` / `"<label>: not hit"`; `whatIfOpenings` for collision returns the real openings for real ids and `gash` holes for others; `rammerHitXFor(spec, openedIds): number` exported from `lib/shipwreck/ram/types.ts`'s sibling `lib/shipwreck/ram/hit.ts` (the aftmost chosen chip's middle, else `spec.rammer.hitX`).

- [ ] **Step 1: Failing tests** in `olympicStory.test.ts`:
  - `storyOf` values above, exactly.
  - real run end card: title `"She made it home!"`; lines mention "two rooms", "stern", "Cowes" and "Southampton"; no line matches `/sank|broke/`.
  - `historyNote(olympic)` mentions "Belfast" and "Titanic" and "nobody was hurt".
  - a crossover that floats in the Hawke story (`specFor("titanic","olympic")`): lines include "Just like the real Olympic" / "stayed afloat too" and never "did not" (R14/R15).
  - a crossover that sinks in the Hawke story (synthetic track): lines include "after HMS Hawke hit her" and "The real Olympic stayed afloat".
  - captions at the hit and after it for her real run contain no `/attack|fight|shot|gun|kill/i`.
  - `spotAria` and `rammerHitXFor` cases (no chips → real hitX; chips on `engine` and `tunnel-1` → `tunnel-1`'s middle).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** R7, R8, R14–R16, R21 in the files above, following each file's existing per-cause branches (captions: a `collisionCaption` beside `rocksCaption`; `crossoverEnd`'s `what` gets "HMS Hawke"; a story that really floated is known from `getShip(ship.story).shelter && storyOf…` — use an explicit `const STORY_SURVIVED: readonly ShipId[] = ["olympic"]` in story.ts).
- [ ] **Step 4: Replay tests** in `storyReplay.test.ts`: `like the story ship, Hawke crash` — Carpathia in the Hawke story with the replay runner ends `floated`, `storyEndT` non-null, both flooded compartments' mapped fills > 0; `like the story ship, Olympic in the iceberg` — ends `sank` or `broke-in-two` near the Titanic's real time (± 2 min). Fix `storyReplay.ts` only if one fails, and say why in its header.
- [ ] **Step 5: Run** `npx jest lib/shipwreck` (and the replay file) → PASS; `npm run type-check && npm run lint` clean. Commit `feat(shipwreck): the Olympic's story words, What if and the Hawke crash for every ship`.

### Task 3: Her model and paints

**Files:**

- Create: `components/shipwreck/model/olympicRecipe.ts`, `components/shipwreck/model/__tests__/olympicRecipe.test.ts`
- Modify: `components/shipwreck/model/titanicRecipe.ts` (optional inputs only), `components/shipwreck/model/dazzle.ts` (her shapes beside the Carpathia's), `components/shipwreck/model/shipModel.ts` / `buildShip.ts` / `ModelViewer.tsx` / `funPaint.ts` as the Poseidon/Britannic registration needs, `scripts/shipwreck-model-shots.mjs`, `components/shipwreck/model/README.md`

**Interfaces:**

- Consumes: Task 1's `olympic`, `OLYMPIC_LIVERIES` (ids `white-star-1911`, `dazzle-1918`).
- Produces: `olympicRecipe(spec: ShipSpec, paint?: "white-star-1911" | "dazzle-1918"): ShipRecipe`.

- [ ] **Step 1: Failing tests** `olympicRecipe.test.ts`: no A deck enclosed-promenade window lights (`lights` with A deck big-window size count 0) while the Titanic's recipe has them; her B deck has the promenade openings from the bridge deck's forward end to about the third funnel (x ≈ −15) on both sides, evenly spaced (spacing variance < 1 cm); the name reads "OLYMPIC"; the centre propeller has 4 blades (Titanic's 3); `titanicRecipe(titanic)` and `britannicRecipe(...)` outputs are unchanged (the existing fixture/snapshot tests pass); her dazzle paint has the four colours and port ≠ starboard.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** R17 and R18: new optional inputs on the Titanic recipe (absent = today's output exactly), `olympicRecipe` sets them; dazzle shapes in `dazzle.ts` in her four colours, slanted bands, hull + houses + funnels, the Carpathia's machinery. Register her model and paints wherever the Britannic's are.
- [ ] **Step 4: Run** the model tests (`npx jest components/shipwreck/model`) → PASS.
- [ ] **Step 5: Screenshots** with `scripts/shipwreck-model-shots.mjs` (or `/shipwreck` model viewer under `npm run dev`): her starboard side in White Star paint, a close look at A and B decks, her dazzle both sides. Copy and caption per the Screenshots rule. Look at them and fix anything wrong.
- [ ] **Step 6:** `npm run type-check && npm run lint` clean. Commit `feat(shipwreck): the Olympic's model and her 1911 and 1918 paints`.

### Task 4: HMS Hawke and the strike in the scene

**Files:**

- Create: `lib/shipwreck/ram/motion.ts`, `lib/shipwreck/ram/__tests__/motion.test.ts`, `components/shipwreck/scene/Rammer.tsx`, `components/shipwreck/model/hawkeGeometry.ts`, `components/shipwreck/model/__tests__/hawkeGeometry.test.ts`
- Modify: `components/shipwreck/scene/NightScene.tsx` (mount `Rammer` when `spec.rammer`), `components/shipwreck/scene/settings.ts` (her story: the Lusitania's afternoon look), `components/shipwreck/scene/Effects.tsx` (strike spray at contact for `"collision"`), `components/shipwreck/scene/cameraMath.ts` (frame the strike in the run-in), `components/shipwreck/audio/cues.ts` (collision crunch = the iceberg's), `components/shipwreck/scene/README.md`, `lib/shipwreck/ram/README.md` (new: the seam for ram mode, R12)

**Interfaces:**

- Consumes: `RammerSpec`, `HAWKE`, Task 2's `rammerHitXFor`.
- Produces: `rammerPose(rammer: RammerSpec, t: number, target: { x: number; y: number; heading: number; speedMs: number }, out: RammerPose): RammerPose` where `RammerPose = { x: number; y: number; heading: number; heelDeg: number; smashed: number /* 0..1 */; }` in the scene's earth frame (as `convoyMotion.ts`); `buildHawkeGeometry(): BufferGeometry` (bow at +x, waterline y 0, `aPart` attribute like `buildSteamerGeometry`).

- [ ] **Step 1: Failing tests** `motion.test.ts`: at `t = 0` the rammer's bow tip is within 1 m of the target's side at `hitX` on `side`; for `t < −approachS` she is abreast-astern on that side ≥ 40 m off; heading at contact differs from the target's by `angleDeg` ± 1; `smashed` 0 before contact, 1 from 1 s after; `heelDeg` peaks 8–12 then is < 1 by 20 s; the pose is identical whether computed in time order or for random t (pure); at no `t > 2` is her bow inside the target's hull box. `hawkeGeometry.test.ts`: length 118 ± 1 m, beam 18.3 ± 0.3, draught 7.2 ± 0.3, the forefoot under the waterline is the forward-most point, triangles < 1,500.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** R10–R12 (one draw call, grey, no per-frame allocation; reflection only at the high tier as the convoy does; the hit point comes from `rammerHitXFor` for a What if).
- [ ] **Step 4: Run** the tests → PASS; `npx jest components/shipwreck/scene` → PASS (shader guards etc.).
- [ ] **Step 5: Screenshots** under `npm run dev` on `/shipwreck` (her story): the Hawke closing in the run-in, the moment of the strike, the Hawke falling astern with her bow smashed, and the Olympic settled by the stern at the end. Copy and caption. Look at them; fix what looks wrong.
- [ ] **Step 6:** `npm run type-check && npm run lint` clean. Commit `feat(shipwreck): HMS Hawke strikes the Olympic`.

### Task 5: Her UI, walk and e2e

**Files:**

- Modify: `components/shipwreck/ui/TitleScreen.tsx`, `WreckPicker.tsx` (her card, starred: the Hawke crash), `WhatIfEditor.tsx`, `EndCard.tsx` + `Icon.tsx` (a `collision` icon), `HullDiagram.tsx`, `HelpCard.tsx` if per-ship, `components/shipwreck/parentLine.ts`, `components/shipwreck/Shipwreck.tsx`, `lib/shipwreck/walk/registry.ts` (R19), `lib/shipwreck/testHooks.ts` if per-ship, `e2e/shipwreck.spec.ts`, `e2e/shipwreck-walk.spec.ts`
- Test: the matching `components/shipwreck/ui/__tests__/*.test.tsx`, `lib/shipwreck/walk/__tests__/registry.test.ts`

**Interfaces:**

- Consumes: everything above.

- [ ] **Step 1: Failing tests**: TitleScreen lists an "Olympic" chip after the Titanic; WreckPicker shows her card with the star on "the Hawke crash" and other ships can pick it; WhatIfEditor for the Olympic shows compartment chips with Task 2's aria labels; EndCard renders the `collision` icon for her; `walkMapFor("olympic")` is non-null with the Titanic's rooms and `interiorFor` entries; any code that keyed walk or interior on `"titanic"` reads the registry (grep `=== "titanic"` under `lib/shipwreck/walk`, `lib/shipwreck/interior`, `components/shipwreck/interior`).
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** `npx jest components/shipwreck lib/shipwreck/walk` → PASS.
- [ ] **Step 5: e2e** (tag the first `{ tag: "@smoke" }` only if peers are): `olympic real story ends "She made it home!"` (through `window.__shipwreck` fast-forward as other ship cases do); `titanic in the Hawke crash reaches an end card`; `olympic walk enters the Grand Staircase`; `olympic paint tray has White Star 1911 and dazzle 1918`. Run `npx playwright test e2e/shipwreck.spec.ts e2e/shipwreck-walk.spec.ts --project=chromium` → PASS.
- [ ] **Step 6: Screenshots**: title screen with her chip, the wreck picker with her card, her end card, a walk on her boat deck and inside. Copy and caption.
- [ ] **Step 7:** `npm run type-check && npm run lint && npm test` clean. Commit `feat(shipwreck): the Olympic on the title screen, wreck picker, What if and walk`.

### Task 6: Release

**Files:**

- Modify: `lib/shipwreck/version.ts`, `lib/shipwreck/changelog.ts`, `lib/shipwreck/sim/README.md` ("The Olympic's data and sources", "calibration"), `lib/shipwreck/interior/README.md` (cost row: wall time and tokens, filled by the controller), `e2e/perf-budget.json` only if a perf scene changed, `CLAUDE.md` Shipwreck paragraph if it lists ships

- [ ] **Step 1:** Bump `SHIPWRECK_VERSION` to the next free minor above origin/main (1.30.0 now); changelog entry in plain words from `git log origin/main..HEAD`. `npx jest lib/shipwreck/__tests__/changelog.test.ts` → PASS.
- [ ] **Step 2:** Full verify: `npm run lint && npm run type-check && npm test && npm run build`, `npx jest <the Olympic sims files> lib/shipwreck/sim/__tests__/crossoverRuns.test.ts`, `npx playwright test e2e/shipwreck*.spec.ts --project=chromium`. All PASS.
- [ ] **Step 3:** Run the `game-release-review` skill; fix findings.
- [ ] **Step 4:** Commit `chore(shipwreck): 1.30.0 — the Olympic`.
