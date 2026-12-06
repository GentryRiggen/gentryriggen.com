# Shipwreck: Dive the wreck — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** After a run leaves her on the bottom, the player dives a little sub with a searchlight to the wreck the run made, explores it in honest darkness and life, and finds real, sourced objects, saved per ship.

**Architecture:** The dive lives inside the existing night scene at the run's last frame (spec R1): a new `"dive"` camera driven by a `DiveRunner` (like `WalkRunner`), pure rules and data in `lib/shipwreck/dive/`, scene pieces in `components/shipwreck/scene/dive/`, UI in `components/shipwreck/ui/Dive*`. Save goes to v2 for the found list.

**Tech Stack:** Next.js 16 static export, React 19, TypeScript, three.js via @react-three/fiber, zustand playback store, Jest + RTL, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-05-shipwreck-dive-design.md` (rulings R1–R30, "Each wreck" holds the data and sources). Read it before any task.

## Global Constraints

- Read `CLAUDE.md` ("Shipwreck releases", "Game foundation"), `docs/games/foundation.md`, and the READMEs in `lib/shipwreck/sim/`, `lib/shipwreck/walk/`, `components/shipwreck/model/`, `components/shipwreck/scene/` before touching their areas. Read `node_modules/next/dist/docs/` before any Next.js-specific code.
- No change to any run's track: `titanicGolden`, `lusitaniaGolden`, `fitzgeraldGolden`, `concordiaGolden` must stay green untouched.
- Never human remains, shoes, bodies or anything grim; no scares, timers or fail states (spec anti-goals).
- Safari 15.0 compat: no `.at()`, `structuredClone`, `Object.hasOwn`, `findLast`, etc. in shipped code (`lib/game-kit/compat.ts`).
- Tailwind only; every overlay or pinned bar pads with `SAFE_INSETS`/`SAFE_TOP`/`SAFE_BOTTOM`/`SAFE_SIDES`; touch targets ≥ 64 px.
- Audio only through `useResilientAudio`'s engine (`audio.engine()`), Web Audio, every voice < 0.2 gain, rate-limited.
- `lib/shipwreck/analytics.ts` is the only caller of `trackGame`; enums only.
- `public/shipwreck-sw.js` is generated: never edit by hand.
- Card copy: plain words a 6–8-year-old follows; one real fact each, sourced in the data.
- Sim earth frame in `lib/shipwreck/dive/` (x along her heading at the first event, y to port, z up, z = 0 the sea); convert to three.js axes only in the scene with the existing helpers (`components/shipwreck/scene/cameraMath.ts` `shipToThree` and the walk runner's earth→three conversion).
- **Screenshots:** the moment any screenshot exists, copy it to `/Users/griggen/dev/code/personal/shipwreck-shots/dive/NN-descriptive-name.png` (NN continues the highest number already in that folder) and append `<filename> — what it shows` to `captions.txt` there. Every task that changes anything visible takes at least one.
- Only implementers commit; one commit per task, conventional message, no push.
- Don't write to Claude memory files.

## Review Focus

1. **A run that is still computing, or that floated, never offers a dive** — `canDive` false until `done` and outcome is `sank`/`aground` (Task 1 test; Task 5 e2e checks no button on a floating What-if).
2. **Seeking, a new run, Back to title or a ship change mid-dive ends the dive cleanly** (controls zeroed, camera far plane and fov restored, Hud back) — Task 4 store test, Task 5 component test.
3. **A crossover or What-if wreck with finds that cannot be placed** (debris on a whole wreck; a hull find on x beyond a broken part) is hidden, never at NaN or (0,0,0) — Task 1 test.
4. **Sub never ends up inside the hull or under the floor**, including a wreck on her side (Lusitania 75°), keel up (Poseidon) and aground half out of the water (Concordia) — Task 3 tests on real end frames.
5. **Old saves and newer saves survive**: a v1 save with walked/livery/whatIf data keeps all of it as v2; a v3 save is read but never written; junk in `found` is dropped per entry, never the whole save — Task 2 tests.

---

### Task 1: Dive data and the wreck's lie

**Files:**

- Create: `lib/shipwreck/dive/types.ts`, `sites.ts`, `finds.ts`, `lie.ts`, `water.ts`, `index.ts`, `README.md`
- Test: `lib/shipwreck/dive/__tests__/data.test.ts`, `lie.test.ts`, `water.test.ts`

**Interfaces:**

- Produces:
  - `types.ts`: `DiveSite`, `DiveFind`, `FindWhere`, `FindLook`, `DiveLife`, `LifeKind`, `DiveWaterLook`, `V3 = [number, number, number]` (re-export walk's `V3` if it fits).
    ```ts
    interface DiveSite {
      story: ShipId;
      place: string;
      realDepthM: number;
      water: {
        surface: number;
        deep: number;
        visibilityM: number;
        lightGoneM: number;
      };
      age: number;
      /* 0..1 */ rusticles: boolean;
      growth: "anemones" | "sparse" | "none" | "seagrass";
      sediment: number; /* sRGB hex */
      life: readonly DiveLife[];
      nets: readonly { x: number; y: number; z: number; r: number }[]; // ship frame of the wreck's hull
      realTripDown: string;
      intro: string;
      sources: readonly string[];
    }
    type FindWhere =
      | { on: "hull"; x: number; y: number; z: number } // ship frame
      | { on: "debris"; along: number; side: number } // 0 stern part..1 bow part, metres to port(+)
      | { on: "floor"; x: number; y: number }; // ship frame (x,y) dropped to the floor
    interface DiveFind {
      id: string;
      name: string;
      line: string;
      fact: string;
      where: FindWhere;
      look: FindLook;
      source: string;
    }
    interface DiveLife {
      kind: LifeKind;
      count: number;
      where: "school" | "hull" | "floor";
    }
    interface DiveWaterLook {
      fog: number;
      density: number;
      ambient: number;
      sun: number;
      lamp: number;
      lampRangeM: number;
      visibilityM: number;
    }
    ```
  - `sites.ts`: `DIVE_SITES: Partial<Record<ShipId, DiveSite>>`; `siteFor(story: ShipId, depthM: number): DiveSite` (generic dark site for a story without data).
  - `finds.ts`: `DIVE_FINDS: Partial<Record<ShipId, readonly DiveFind[]>>`; `findsFor(ship: ShipId): readonly DiveFind[]` (empty if none).
  - `lie.ts`: `canDive(track: SimTrack | null, done: boolean): boolean`; `interface LiePart { pose: BodyPose; fromX: number; toX: number }`; `interface WreckLie { parts: LiePart[]; broken: boolean; breakX: number | null; depthM: number; centre: V3 }`; `wreckLie(track: SimTrack, spec: ShipSpec): WreckLie`; `findPosition(find: DiveFind, lie: WreckLie, spec: ShipSpec): V3 | null` (earth frame); `arrival(lie: WreckLie, spec: ShipSpec): { from: V3; to: V3; yaw: number; pitch: number }`.
  - `water.ts`: `diveWater(site: DiveSite, depthM: number): DiveWaterLook`.

- [ ] **Step 1: Write failing tests.**
  - `data.test.ts`: every `DIVE_FINDS` entry has a unique id matching `/^[a-z0-9-]{1,48}$/`, ≤ 32 per ship, non-empty `name`/`line`/`fact`, `source` starting `http`; every `DIVE_SITES` entry has ≥ 1 source, `age` in [0,1], `visibilityM > 0`; every ship in `SHIP_IDS` except none has a site and ≥ 4 finds (the Poseidon's cards contain "made-up" or "story"; the Concordia's intro contains "2014"); a word scan over every card fails on `/body|bodies|remains|skeleton|bone|shoe|dead|corpse|died/i` except the find-free word "remember".
  - `lie.test.ts` (real runs, `simulate(spec, spec.realNight)`, cache per file): `canDive(track, false)` false; titanic real → true, 2 parts, `broken` true, `breakX` ≈ −27.1; lusitania → 1 part, |roll| ≈ 75°; concordia (`aground`) → true; a Titanic What-if that floats (`whatIfOpenings(titanic, ["hold1"])`) → false; `findPosition` of a debris find on the lusitania lie → null; titanic's telemotor-like hull find (x forward of `breakX`) lands within 30 m of the bow part's origin and is finite; every placed find for every ship's real run is finite and no lower than the floor − 2 m; `arrival(...).to` is ≥ 15 m from every hull point sampled at stations and above the floor.
  - `water.test.ts`: titanic site at 3,800 m: `sun` 0, `ambient` ≤ 0.05; lusitania at 93 m: `sun` > 0 and < titanic-shallow's; `density` grows (or holds) with depth for every site; `visibilityM` equals the site's at its real depth.
- [ ] **Step 2:** `npx jest lib/shipwreck/dive` → FAIL (modules missing).
- [ ] **Step 3: Write the data from the spec's "Each wreck" section** (finds, ship-frame positions read from each ship's data, `places.ts` and model recipes; sites with sources) and the functions. `wreckLie` reads the last frame's bodies; part x extents from `track.breakX` (stern: −∞..breakX, bow: breakX..∞, whole: all). `findPosition`: hull → pick the part holding x, `shipToEarth`; debris → lerp between the stern part's and bow part's earth origins at `along`, offset `side` square to that line, z = `floorAt(spec, x, y)`; floor → ship (x, y) through the part holding x, z = floor. `arrival`: 25 m off the bow part's stem, level with her deck edge (clamped ≥ floor + 6 m, ≤ −4 m), facing the stem; `from` = `to` + 60 m up (clamped ≤ −3 m).
- [ ] **Step 4:** `npx jest lib/shipwreck/dive` → PASS. `npm run type-check` clean.
- [ ] **Step 5: Commit** `feat(shipwreck): dive data, sites and the wreck's lie`.

### Task 2: Save v2 with found items (data-boundary task: spec review + adversarial review)

**Files:**

- Modify: `lib/shipwreck/save.ts`, `lib/shipwreck/__tests__/save.test.ts`, any test or e2e asserting `v: 1` output
- Test: `lib/shipwreck/__tests__/save.test.ts`

**Interfaces:**

- Produces: `ShipwreckSave.v: 2`; `found?: Partial<Record<ShipId, string[]>>`; `SAVE_VERSION = 2`; `MAX_FOUND_PER_SHIP = 32`; `foundOf(save: ShipwreckSave, ship: ShipId): readonly string[]`; `withFound(save: ShipwreckSave, ship: ShipId, id: string): ShipwreckSave` (same object when already found or id invalid or the ship is full).

- [ ] **Step 1: Failing tests:** v1 save with walked, likeStory, wreck, whatIfByShip, liveryByShip → parses to v2 with every field equal; `emptySave().v === 2`; v2 with `found: { titanic: ["telemotor","bow-name"], lusitania: ["x"] }` round-trips; found entries: non-array dropped, non-string/invalid-shape/duplicate ids dropped, > 32 truncated to 32, unknown ship key dropped, rest kept; `v: 3` → `newer: true`, `writable: false`, main key unchanged after `writeSave` is not called; `withFound` idempotent and returns the same object on repeat; `loadSaveResult` on a stored v1 text → `writable: true`, and a following `writeSave` writes `"v":2` with the old fields intact; unreadable text still backs up as before.
- [ ] **Step 2:** `npx jest lib/shipwreck/__tests__/save.test.ts` → FAIL.
- [ ] **Step 3:** Implement: accept `v` 1 or 2 (migrate 1 → 2: nothing to convert), `newer = raw.v > SAVE_VERSION`; parse `found` per entry with `/^[a-z0-9-]{1,48}$/`. Update the doc comment (the R26 reason). Keep `SAVE_KEY = "shipwreck:v1"`.
- [ ] **Step 4:** `npx jest lib/shipwreck` and `npx jest e2e` none; grep e2e for `v: 1` seeds and confirm they still load (migration). PASS.
- [ ] **Step 5: Commit** `feat(shipwreck): save v2 remembers what each ship's dive found`.

### Task 3: The sub, the finding rule and the sonar

**Files:**

- Create: `lib/shipwreck/dive/sub.ts`, `found.ts`, `diveInput.ts`
- Test: `lib/shipwreck/dive/__tests__/sub.test.ts`, `found.test.ts`

**Interfaces:**

- Consumes: Task 1 `WreckLie`, `LiePart`; `lib/shipwreck/walk/slope.ts` `earthToShip`/`shipToEarth`; `walk/swim.ts` `HullPiece` and its half-breadth logic (export what you need from swim.ts rather than copying).
- Produces:
  - `sub.ts`: `SUB_SPEED_MS = 1.0`, `SUB_STRAFE_MS = 0.6`, `SUB_RISE_MS = 0.5`, `SUB_EASE_S = 0.8`, `SUB_RADIUS_M = 1.5`, `SUB_FLOOR_CLEAR_M = 1.5`, `SUB_SEA_CLEAR_M = 2`, `SUB_PITCH_LIMIT = 70°` (rad), `BUMP_EVERY_S = 1`; `interface SubState { x; y; z; yaw; pitch; vx; vy; vz; lastBumpS: number }`; `interface SubInput { forward; strafe; rise; lookDx; lookDy }`; `interface SubWorld { pieces: readonly HullPiece[]; floorAt(x: number, y: number): number }`; `subWorld(lie: WreckLie, spec: ShipSpec): SubWorld`; `stepSub(s: SubState, input: SubInput, dt: number, world: SubWorld, nowS: number): { state: SubState; bumped: boolean }` (pure, returns new state).
  - `found.ts`: `FIND_RANGE_M = 12`, `BEAM_HALF_ANGLE_DEG = 20`, `FIND_HOLD_S = 0.5`, `findRange(visibilityM: number): number`; `interface FindTarget { id: string; pos: V3 }`; `inBeam(eye: V3, yaw: number, pitch: number, p: V3, range: number): boolean`; `createFindTracker(): FindTracker`; `stepFinding(t: FindTracker, eye: V3, yaw: number, pitch: number, targets: readonly FindTarget[], found: ReadonlySet<string>, range: number, dt: number): string | null` (the newly found id); `nearestUnfound(eye: V3, targets: readonly FindTarget[], found: ReadonlySet<string>): { id: string; distanceM: number; bearing: number } | null` (bearing: earth yaw toward it).
  - `diveInput.ts`: `diveInput = { rise: 0 }`, `resetDiveInput()`.
- [ ] **Step 1: Failing tests:** full forward for 10 s reaches ≈ 1.0 m/s (±5%) and coasts to < 0.05 m/s within 2 s of release; rise 1 → 0.5 m/s up; never above z = −2; on the real Titanic, Lusitania (75° on her side), Poseidon (keel up), Concordia (aground) and Fitzgerald end frames: a sub driven straight at her middle for 60 s ends outside every piece (half-breadth test in each piece's frame > its value + radius − 0.05) and ≥ floor + 1.5 − 0.05; driving into the floor slides along it; `bumped` true at most once per second; `inBeam` true straight ahead at 10 m, false at 25° off, false beyond range; `stepFinding` returns the id only after 0.5 s held, resets when it leaves the beam, never returns an already-found id; `nearestUnfound` skips found ones and returns null when all found; `findRange(5) === 5`, `findRange(40) === 12`.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** `npx jest lib/shipwreck/dive lib/shipwreck/walk` → PASS.
- [ ] **Step 5: Commit** `feat(shipwreck): the dive sub, its gentle bumps and the finding rule`.

### Task 4: The dive in the store, the camera and the runner

**Files:**

- Modify: `lib/shipwreck/types.ts` (`CAMERA_IDS` gains `"dive"` last), `lib/shipwreck/playback.ts`, `lib/shipwreck/save.ts` (`settings.camera` never restores `"dive"`: parse it as `"orbit"`), `components/shipwreck/scene/runtime.ts`, `CameraRig.tsx`, `NightScene.tsx`, `sceneHooks.ts`, `lib/shipwreck/testHooks.ts`, `components/shipwreck/ui/Hud.tsx` (camera picker filters `"dive"`), `firestore.rules` (camera list gains `'dive'`), `firestore-tests/` shipwreck camera case if it lists values, `lib/shipwreck/analytics.ts` callers (none new beyond `trackCamera("dive")` at start), `components/shipwreck/scene/README.md`
- Create: `components/shipwreck/scene/DiveRunner.tsx`
- Test: `lib/shipwreck/__tests__/playbackDive.test.ts`, `components/shipwreck/scene/__tests__/diveRunner.test.ts` (pure helpers only)

**Interfaces:**

- Consumes: Tasks 1, 3.
- Produces:
  - store: `dive: { phase: "off" | "down" | "on"; from: "end" | "wreck"; seq: number; found: readonly string[]; lastFound: { id: string; n: number } | null }`; actions `startDive(from: "end" | "wreck", found: readonly string[]): boolean` (false unless `canDive(track, done)`; sets camera `"dive"`, phase `"down"`, pauses, leaves walk/X-ray/place, `resetWalkInput`/`resetDiveInput`), `diveArrived()`, `skipDiveDown()`, `foundDive(id: string)` (adds to `found`, sets `lastFound` with n+1), `leaveDive()` (phase off, camera orbit, inputs zeroed). `seek`, `start`, `setShip`, `reset`, `setCamera(other)` end a dive.
  - `runtime.dive: DiveRuntime | null` with `{ site: DiveSite; water: DiveWaterLook; depthM: number; lie: WreckLie; targets: (FindTarget & { look: FindLook })[]; found: Set<string>; lit: string | null /* target in the beam now */; bumps: number; speed01: number; arrivingS: number }`.
  - `DiveRunner` (priority −1.5): on `dive.seq` change builds lie, site (`siteFor(storyIdOf(spec), lie.depthM)`), targets (`findPosition`, nulls dropped), places the sub at `arrival.from`, eases to `arrival.to` over 6 s (`down`), then calls `diveArrived()`; steps `stepSub` from `walkInput` + `diveInput` in real time while `on`; `stepFinding` → `foundDive(id)`; writes `runtime.walker` (eyes in three axes) and `runtime.dive`; clears both on `off`.
  - `CameraRig`: treat `"dive"` like `"walk"` (`runtime.walker`), `near` 0.3, far = max(120, 3 × `runtime.dive.water.visibilityM`), fov 60; restore near/far/fov on leaving.
  - test hooks (`window.__shipwreck`): `startDive()`, `leaveDive()`, `setDiveInput(forward, strafe, rise)`, `placeDive(x, y, z, yaw, pitch)`, `skipDiveDown()`, `getDive()` → `{ phase, x, y, z, depthM, site, visibilityM, found: string[], nearest: { id, distanceM } | null, targets: { id, x, y, z }[] } | null`.
- [ ] **Step 1: Failing store tests:** `startDive` false before done and on a floated run; true after a real Titanic run is pumped to done; camera `"dive"`, phase `"down"`; `diveArrived` → `"on"`; `seek(0)` → phase off, camera orbit; `foundDive` twice same id → found once, `lastFound.n` 1; `leaveDive` zeroes `walkInput` and `diveInput`; saved camera `"dive"` parses to `"orbit"`.
- [ ] **Step 2:** FAIL. **Step 3:** implement; update rules' camera list and the rules test if it enumerates. **Step 4:** `npx jest lib/shipwreck components/shipwreck/scene`, `npm run test:rules` → PASS.
- [ ] **Step 5:** In `npm run dev`, `/shipwreck`, run Titanic's real night to the end via hooks (`pump`, `seek`), `startDive()`, screenshot the view (it will be the plain under-water look); copy per the screenshot rule.
- [ ] **Step 6: Commit** `feat(shipwreck): the dive camera, store and runner`.

### Task 5: Ways in and out, the dive HUD, the find card and the sound

**Files:**

- Create: `components/shipwreck/ui/DiveHud.tsx`, `DiveButton.tsx`, `FindCard.tsx`, `DiveRim.tsx`; `components/shipwreck/audio/dive.ts`
- Modify: `components/shipwreck/ui/EndCard.tsx` (`onDive?: () => void`, shown first when set), `Hud.tsx` (rail: `DiveButton` replaces `WalkButton` when `canDive` and at the story end; Hud hidden while diving), `components/shipwreck/ui/Icon.tsx` (icons: `dive`, `sonar`, `up`, `down`, `surface`, `star`), `components/shipwreck/Shipwreck.tsx` (R24, R25, found → `withFound` + `persist` on `lastFound`, `trackCamera("dive")`), `components/shipwreck/audio/useShipwreckSound.ts` (dive voices from `runtime.dive`), `lib/game-kit/__tests__/safeAreaGuard.test.ts` only if a new folder needs listing
- Test: `components/shipwreck/ui/__tests__/DiveHud.test.tsx`, `EndCard.test.tsx` (extend), `components/shipwreck/__tests__/Shipwreck.test.tsx` (extend), `components/shipwreck/audio/__tests__/dive.test.ts`

**Interfaces:**

- Consumes: Task 4 store and runtime, Task 2 `foundOf`/`withFound`, Task 3 `nearestUnfound`, `diveInput`.
- Produces: `DiveHud({ store, runtime, ship, onLeave })`: Back up (testid `shipwreck-dive-leave`), depth gauge (`shipwreck-dive-depth`, text like "93 m"), found count (`shipwreck-dive-found`, "★ 2 of 6", opens list `shipwreck-dive-list`), `WalkJoystick`, `WalkLookLayer`, up/down (`shipwreck-dive-up`/`-down`, pointer down/up write `diveInput.rise` ±1/0, released on window pointerup), sonar (`shipwreck-dive-sonar`: ping + arrow `shipwreck-dive-arrow` with "40 m" for 4 s, or "You found them all!"), lead-in line with `site.realTripDown` (tap skips: `skipDiveDown`), `FindCard` (`shipwreck-find-card`, name, line, fact; dismiss on tap or 20 m moved), the parts list in the found panel with Go buttons (R31) (`shipwreck-dive-go-<bow|stern|debris|wreck>`: dark fade, `placeDive` at that part's arrival, line "About N minutes at full speed." from the distance at `SUB_SPEED_MS`; Task 1 gains `partArrivals(lie, spec): { id: "bow" | "stern" | "debris" | "wreck"; to: V3; yaw: number; pitch: number }[]`), `DiveRim` (pointer-events none, `safe-area-ok` comment). End card button `shipwreck-dive` "Dive to her"; rail button `shipwreck-dive-rail`.
- [ ] **Step 1: Failing tests:** EndCard shows `shipwreck-dive` first when `onDive` given and not when floated; DiveHud: up button pointerdown sets `diveInput.rise` 1, pointerup 0; found count text "★ 1 of 4" from props; find card shows the find's name and fact when `lastFound` changes; sonar shows an arrow with metres; Shipwreck: after a sunk run's end card, clicking Dive hides the end card and shows DiveHud; Back up brings the end card back (from "end"); a found id lands in the save once (`withFound`) and `persist` is called; audio: ping and chime voices are < 0.2 gain and rate-limited (two pings 100 ms apart play one).
- [ ] **Step 2:** FAIL. **Step 3:** implement (Tailwind only, `SAFE_*` padding, 64 px targets, reduced motion per R29; sounds per R28 through the night buses). **Step 4:** `npx jest components/shipwreck` and `npx jest lib/game-kit` → PASS.
- [ ] **Step 5:** dev server: dive the Titanic, find one item (via `placeDive` next to a target), screenshot the HUD and the find card at 744×1133 portrait and 1133×744 landscape; copy per the rule.
- [ ] **Step 6: Commit** `feat(shipwreck): Dive to her — the dive HUD, finds and sound`.

### Task 6: The deep's water, light and draw distance

**Files:**

- Create: `components/shipwreck/scene/dive/MarineSnow.tsx`, `LightCone.tsx`, `diveLight.ts`
- Modify: `components/shipwreck/scene/Environment.tsx` (each of the four environments applies `applyDiveLight` when `runtime.dive` is set), `NightScene.tsx` (mount dive pieces while `camera === "dive"`; skip the sea's reflection and the sky while diving), `components/shipwreck/scene/README.md`
- Test: `components/shipwreck/scene/__tests__/diveLight.test.ts`

**Interfaces:**

- Consumes: `runtime.dive.water` (Task 1 `diveWater`), the existing `submersible-lamp` lights.
- Produces: `applyDiveLight(look: DiveWaterLook, fog: FogExp2, background: Color, lamp: SpotLight, ambient: { intensity: number }, sun: { intensity: number } | null, base: { ambient: number; sun: number }): void` (pure-ish, testable with three objects); lamp aims along the camera look (already), its intensity/distance from the look.
- [ ] **Step 1: Failing test:** `applyDiveLight` with the Titanic's 3,800 m look sets the sun to 0, ambient ≤ 0.05 of base, fog colour to the site's deep colour, lamp distance to `lampRangeM`; with the Lusitania's 93 m look the sun is > 0.
- [ ] **Step 2:** FAIL. **Step 3:** implement; snow ≤ 600 points in a box round the camera, one draw; cone one additive mesh on the lamp. **Step 4:** PASS; `npx jest components/shipwreck/scene`.
- [ ] **Step 5:** screenshots of the Titanic bow, Lusitania, Fitzgerald and Concordia dives (lighting difference visible); log draws/triangles from `getRenderInfo()`; copy per the rule.
- [ ] **Step 6: Commit** `feat(shipwreck): the deep's darkness, murk and searchlight`.

### Task 7: An aged wreck: rust, rusticles, fallen decks and the debris field

**Files:**

- Modify: `components/shipwreck/model/materials.ts` (`uWreck` in the shared `light` uniforms and the chunk, R18), `components/shipwreck/model/README.md`
- Create: `components/shipwreck/scene/dive/Rusticles.tsx`, `Debris.tsx`, `lib/shipwreck/dive/scatter.ts` (seeded placement: `rusticleSpots(spec, part, count, seed)`, `debrisSpots(lie, spec, count, seed)`, `tearHeap(lie, spec, seed)`)
- Test: `lib/shipwreck/dive/__tests__/scatter.test.ts`, extend `components/shipwreck/model/__tests__/` material test (`uWreck` 0 leaves the shader output unchanged: the chunk is inside an `if (uWreck > 0.0)` and default 0)

**Interfaces:**

- Consumes: `runtime.dive.site.age/rusticles/sediment`, `runtime.dive.lie`.
- Produces: `handles.light.uWreck` set by `DiveRunner` from `site.age` while diving, 0 otherwise.
- [ ] **Step 1: Failing tests:** scatter deterministic for a seed; debris spots all lie between the parts (projected `along` in [−0.1, 1.1]) and on the floor; none on a whole wreck; rusticle spots lie on downward-facing hull edges (normal z < 0 in the part's earth frame) and count 0 when `site.rusticles` false; `uWreck` default 0.
- [ ] **Step 2:** FAIL. **Step 3:** implement (rusticles one instanced draw; debris ≤ 2 draws; warm the programs so entering the dive compiles nothing new). **Step 4:** PASS; `npx jest components/shipwreck lib/shipwreck/dive`.
- [ ] **Step 5:** screenshots: Titanic bow with rusticles, Titanic debris field, Britannic (no rusticles, growth); copy per the rule.
- [ ] **Step 6: Commit** `feat(shipwreck): wrecks that look their age`.

### Task 8: Sea life, nets and the finds you can see

**Files:**

- Create: `components/shipwreck/scene/dive/SeaLife.tsx`, `Nets.tsx`, `FindMarkers.tsx`, `findShapes.ts` (low-poly shared geometries per `FindLook`), `lib/shipwreck/dive/life.ts` (`lifeSpots(site, lie, spec, seed)`, fish paths)
- Test: `lib/shipwreck/dive/__tests__/life.test.ts`, `components/shipwreck/scene/__tests__/findShapes.test.ts`

**Interfaces:**

- Consumes: `runtime.dive` (`targets`, `found`, `lit`), `site.life`, `site.nets`.
- Produces: markers named `dive-find-<id>` (for `isShown` in e2e); a found marker glows steadily (pulse once unless reduced motion), the lit unfound one glints.
- [ ] **Step 1: Failing tests:** the Fitzgerald's life count ≤ 5 total, the Lusitania's ≥ 40; abyss sites have no "school" life; every `FindLook` used by `DIVE_FINDS` has a shape with < 2,000 triangles; nets only for sites with `nets`.
- [ ] **Step 2:** FAIL. **Step 3:** implement (fish instanced, two shapes, one draw each; growth one instanced draw on upward hull faces; markers one draw per kind present; fish drift and turn from the lamp). **Step 4:** PASS.
- [ ] **Step 5:** screenshots: Lusitania with fish, anemones and nets; Titanic telemotor found glowing; Fitzgerald bare; copy per the rule.
- [ ] **Step 6: Commit** `feat(shipwreck): life on the wrecks and the things to find`.

### Task 9: e2e, the perf budget and the gallery of wrecks

**Files:**

- Create: `e2e/shipwreck-dive.spec.ts`
- Modify: `e2e/shipwreck-offline.spec.ts:372` (the Poseidon is walkable since 1.27.0: expect `shipwreck-walk` visible), `e2e/perf.spec.ts` (scenes `shipwreck-dive-titanic-bow`, `shipwreck-dive-lusitania`, `shipwreck-dive-fitzgerald`), `e2e/perf-budget.json` (via `PERF_UPDATE=1`)
- Test: the specs themselves

**Interfaces:**

- Consumes: Task 4 test hooks, Task 5 testids.

- [ ] **Step 1: Write `e2e/shipwreck-dive.spec.ts`** (chromium): real Titanic to the end → `shipwreck-dive` visible → click → `skipDiveDown` → `getDive().phase === "on"`, depth within 5% of 3,800; `placeDive` next to the first target facing it → within 2 s `shipwreck-find-card` visible and `getDive().found` has it; reload → save still has it (`localStorage["shipwreck:v1"]` parses with `v: 2` and the id); a floating What-if end card has no `shipwreck-dive`; Back up shows the end card again; Lusitania dive depth ≈ 93 m; a crossover (Titanic in the Lusitania's story) dives at ≈ 93 m with the Titanic's finds; `@smoke` layout: dive HUD at 744/1133/390 widths has no horizontal scroll.
- [ ] **Step 2:** `npx playwright test e2e/shipwreck-dive.spec.ts --project=chromium` → PASS (fix what fails in the owning code).
- [ ] **Step 3:** Fix the offline spec line; `npx playwright test e2e/shipwreck*.spec.ts --project=chromium` → PASS.
- [ ] **Step 4:** Add the perf scenes; `PERF_UPDATE=1 npx playwright test e2e/perf.spec.ts --project=chromium -g dive`; check each dive scene is ≤ the `shipwreck-underwater` scene + 20 draws and + 60k triangles; commit the budget.
- [ ] **Step 5:** Screenshot every ship's real wreck in the dive (titanic bow, titanic stern, titanic debris, lusitania, fitzgerald bow, fitzgerald stern, carpathia, britannic, concordia, poseidon) plus one crossover; copy per the rule.
- [ ] **Step 6: Commit** `test(shipwreck): dive e2e, perf budget, offline spec fix`.

### Task 10: Release

**Files:**

- Modify: `lib/shipwreck/version.ts` (next free minor above origin/main at PR time: 1.31.0 unless the Olympic lane took it), `lib/shipwreck/changelog.ts`, `CLAUDE.md` (Shipwreck section: the dive, save v2, `lib/shipwreck/dive/`), the READMEs touched, spec status line
- [ ] **Step 1:** Bump and write the changelog entry in plain words a young player follows (what the dive is, finding things, the save).
- [ ] **Step 2:** `npm run lint && npm run type-check && npm test && npm run build`, `npx playwright test e2e/shipwreck*.spec.ts --project=chromium`, `npm run test:rules` → all pass; record numbers.
- [ ] **Step 3:** Run the `game-release-review` skill; fix findings.
- [ ] **Step 4: Commit** `feat: Shipwreck 1.31.0 — Dive the wreck`.
