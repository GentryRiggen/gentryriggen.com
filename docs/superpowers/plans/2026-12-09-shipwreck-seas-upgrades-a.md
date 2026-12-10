# Shipwreck Seas upgrades, Release A (1.41.0) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Icon, Legend and Wonder of the Seas look right (night dome, the Wonder's stern and Boardwalk), read in Line them up, fit the camera, show every Surprise! wreck, and are measured as players see them.

**Architecture:** Each fix lives where its follow-up already lives: the pane shader and `iconRecipe.ts` (dome), `wonderRecipe.ts` (Wonder detail), `lib/shipwreck/lineup/labels.ts` + `LineUp.tsx` (names), `cameraMath.ts` (framing), the sim/scene damage effects (Surprise!), `SceneCheck.tsx` + `e2e/perf.spec.ts` (`?scene&like`).

**Tech Stack:** Next.js 16, React 19, three.js / react-three-fiber, Jest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-09-shipwreck-seas-upgrades-design.md` (Release A, R1–R8).

## Global Constraints

- Every other ship's look, sim, camera and perf budget unchanged (their recipe snapshots and budgets pass untouched).
- Scenes for the three at or under 48 draw calls and 429,751 triangles at high; quality tiers (`high`/`medium`/`low`) respected (new detail may be `lod`-gated).
- No new draw calls for the dome glow; Wonder detail goes into existing merged meshes/materials where possible.
- Every `pow()`/`sqrt()` argument in a touched shader clamped to ≥ 0.
- ESLint's Safari 15.0 compat rules; Tailwind only for UI; light and dark.
- Screenshots: copy each to `/Users/griggen/dev/code/personal/shipwreck-shots/seas/NN-name.png` (next free number after 30) and append `NN-name.png — what it shows` to `captions.txt` there.
- Children's words: plain, short, no jargon (no "starboard").
- Never edit `public/shipwreck-sw.js` by hand.

## Review Focus

- A fun paint (`cruiseFun()`) on the Icon/Legend at night: the dome tint must still read (not black, not white-out) and the day look must be unchanged.
- The line-up on a 390 px portrait phone showing the whole row: the three full names must not overlap each other or the Normandie's label.
- A camera shot while she lists hard or goes keel up (the Poseidon's wave) must not put the camera inside her hull boxes or under the sea surface when it is an above-water shot.
- Surprise! with the Wonder in the Fitzgerald's storm and the Arizona's raid (unusual causes) must still show the hit.
- `?scene` with `&like=0` on a no-wreck ship must still run physics (the perf scene's old behaviour), and on a normal ship (`&ship=titanic`) `like` must not change her own story.

---

### Task 1: `?scene&like` and the Surprise! measurement

**Files:**

- Modify: `components/shipwreck/scene/SceneCheck.tsx`
- Modify: `e2e/perf.spec.ts` (the Icon, party, Wonder, Legend scenes add `&like=1` explicitly)
- Create: `lib/shipwreck/sim/__tests__/seasSurprise.test.ts` (sims lane: add to `jest.sims.js`)
- Modify: `lib/shipwreck/sim/README.md` (the measured table)

**Interfaces:**

- Produces: `sceneLikeStory(params: URLSearchParams, ship: ShipId, wreck: WreckId | null): boolean` (exported from a small pure module, e.g. `components/shipwreck/scene/sceneParams.ts`) — `like=1` true, `like=0` false, absent: `true` when the ship has `noWreck` and the run is a crossover, else `false`.
- Produces: the table (ship × wreck: max heel °, max trim °, flooded t, sank/floated/broke) Task 5 uses.

- [ ] Unit test `sceneLikeStory` (the five cases in Review Focus line 5).
- [ ] Wire it into `SceneCheck` (`s.start(..., { likeStory })`).
- [ ] Sims test running each of icon/legend/wonder in every `WRECK_IDS` wreck by physics (`likeStory: false`), printing and pinning the table loosely (floated vs sank).
- [ ] Commit.

### Task 2: the AquaDome glows at night (R1)

**Files:** `components/shipwreck/model/materials.ts` (pane shader), `cruiseKit.ts` (`createPanes`/`glassDome` tint hook), `iconRecipe.ts` (`ICON_CLASS_LOOKS`: per-ship night palette), tests in `components/shipwreck/model/__tests__/`.

**Interfaces:**

- Produces: an optional per-pane tint (instance attribute, default white) and `ICON_CLASS_LOOKS[id].domeNight: readonly number[]` (hex colours).

- [ ] Test: Icon/Legend dome panes carry non-white tints from their palettes; every other recipe's panes are all white (snapshot tests unchanged); draw counts unchanged.
- [ ] Implement; clamp pow/sqrt args.
- [ ] Screenshot Icon and Legend at night (model viewer), and check once in the dev server in Chrome at `&quality=medium` and `high`.
- [ ] Commit.

### Task 3: the Wonder's AquaTheater, zip line, Boardwalk, stern name (R2, R3)

**Files:** `components/shipwreck/model/wonderRecipe.ts`, `nameLayout.ts` if the stern name needs it, `components/shipwreck/model/__tests__/wonderRecipe.test.ts`, `components/shipwreck/model/README.md` (Wonder section: rulings updated).

- [ ] Compare her photos (`ref-wonder-*.png`, Wikimedia Commons) with the model; list what a kid would notice; fix the cheap ones.
- [ ] AquaTheater: pool, two towers (taller and shorter), tiered seats facing aft; roof opened at its sides.
- [ ] Zip line across the slot with end platforms; Boardwalk arcade fronts and forward arch; bigger stern name.
- [ ] Test: parts present (by part name or bbox), mesh count unchanged, triangles within the Icon's at each tier (the existing 2% check).
- [ ] Screenshots (stern, aerial, Boardwalk close).
- [ ] Commit.

### Task 4: names in Line them up (R4)

**Files:** `lib/shipwreck/lineup/labels.ts`, `components/shipwreck/lineup/LineUp.tsx`, `lib/shipwreck/ships/names.ts` (full names), tests in `lib/shipwreck/lineup/__tests__/`.

**Interfaces:**

- Produces: `Label.sub?: string` (second line, e.g. "of the Seas"); width from the longer line.

- [ ] Test: in the full row on 1180×820 and 390×844 the three carry their names (on, both lines) with no overlaps; other ships' labels unchanged.
- [ ] Implement; screenshot full row, iPad landscape and phone.
- [ ] Commit.

### Task 5: cameras and Surprise! (R5, R6)

**Files:** `components/shipwreck/scene/cameraMath.ts` (`crossoverScale` and shot framing), `CameraRig.tsx` if needed, the scene damage effect for R5 (from Task 1's table), `components/shipwreck/scene/__tests__/`.

- [ ] Screenshot the hit, the sinking and the end card for each of the three in a few wrecks at iPad landscape and phone; list crops.
- [ ] Test: for each giant, the framed shot's frustum contains her bounding box (length, height) at the three aspect ratios; every non-giant shot unchanged (pinned positions).
- [ ] Implement the framing.
- [ ] R5: for wrecks the table shows as invisible, visible damage at the hit; HUD/end card words. Test it appears.
- [ ] Screenshots after; commit.

### Task 6: release

- [ ] Perf: run `e2e/perf.spec.ts` for the four scenes; `PERF_UPDATE=1` only for them; check under the ceiling.
- [ ] `SHIPWRECK_VERSION` 1.41.0, changelog entry; e2e case(s) in `e2e/shipwreck.spec.ts` (line-up names; Wonder model parts) on Chromium.
- [ ] lint, type-check, `npm test`, build, touched sims files.
- [ ] One combined review; fix Critical/Important.
- [ ] Squash, push, PR, CI green, merge, confirm deploy.
