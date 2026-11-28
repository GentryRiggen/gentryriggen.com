# Shipwreck Places (pick where you walk) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** While walking on her deck, a Places button opens picture buttons
(open rooms plus deck spots); tapping one fades dark and stands the walker
there.

**Architecture:** Pure rules in `lib/shipwreck/walk/places.ts` merge the
interior's open room entries (`openEntries`) with new per-ship deck spots
(`WalkMap.spots`) into one `WalkPlace[]`. `WalkHud` gets a Places button
and panel; picking calls `requestWalkPlace` (the picker's path) and shows
a dark wipe.

**Tech Stack:** Next.js 16 static export, React 19, zustand, r3f, Tailwind 4,
Jest + RTL, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-28-shipwreck-places-design.md`

## Global Constraints

- No arrow, line or marker pointing the way (1.17.1 removed them; kids hate them).
- Pictures only; words only in `aria-label`: `"Go to: <label>"`.
- A place you can't stand in now is hidden, never greyed.
- Places button only in walk phase `"deck"` (not `"water"`, not `"boat"`), only on a ship with at least one place.
- Placement through `requestWalkPlace(runtime, area, x, y, yaw)` only.
- Reduced motion: no wipe (`motion-reduce:hidden`), placed at once.
- Tailwind only, light and dark, safe-area insets, Safari 15 (`lib/game-kit/compat.ts`), no per-frame allocations.
- `e2e/perf-budget.json`: existing entries unchanged.
- Release: `SHIPWRECK_VERSION` `1.19.0` + top changelog entry in plain words.
- Existing walk/scene/HUD tests pass unchanged.

## Review Focus

- The night moves on while the panel is open (a room closes or floods): picking it must do nothing (re-check at tap, as `Hud.pickRoom` does) and the panel must refresh.
- After the Titanic breaks: deck spots on a piece the walker can't stand on are hidden; no spot places the walker in mid-air or the sea.
- Concordia at heavy list (30–40°): rooms are closed so only deck spots show; a deck spot under wading depth is hidden.
- Panel on a landscape phone (e.g. 844×390): every button reachable, not under the stick, the clock card or the timeline.
- Opening Places while inside a room or in her glass lift car: placing out works and the lift ride/inside state resets as walking out would.

---

### Task 1: Deck spots data and the places rule

**Files:**

- Modify: `lib/shipwreck/walk/types.ts` (add `DeckSpot`, `WalkMap.spots?`)
- Modify: `lib/shipwreck/walk/titanicDecks.ts`, `lib/shipwreck/walk/concordiaDecks.ts` (spots data)
- Create: `lib/shipwreck/walk/places.ts`, export from `lib/shipwreck/walk/index.ts`
- Test: `lib/shipwreck/walk/__tests__/places.test.ts`

**Interfaces:**

- Produces:
  - `export type DeckSpotIcon = "bow" | "stern" | "lifeboats" | "pool";`
  - `export interface DeckSpot { id: string; label: string; icon: DeckSpotIcon; area: string; at: V2; yaw: number }` (area: an open-deck area id of the map)
  - `WalkMap.spots?: readonly DeckSpot[]`
  - `export interface WalkPlace { id: string; label: string; icon: EntryIcon | DeckSpotIcon; area: string; at: V2; yaw: number; inside: boolean }`
  - `export function walkPlaces(ship: ShipId, ctx: EntryContext): WalkPlace[]` — open room entries first (from `openEntries(interiorFor(ship), ctx)`, `area = entry.room`, `inside: true`), then open deck spots (`inside: false`). `[]` when `ctx.frame` is null.
- Consumes: `openEntries`, `EntryContext` (`lib/shipwreck/interior/entries.ts`), `interiorFor`, `walkMapFor` (`registry.ts`), `WALK_WADE_STOP_M`.

Data (exact positions/yaws are the builder's; each must stand on its area's floor, inside its outline, clear of blockers):

- Titanic: `bow` (forecastle, label "Bow"), `boats` (boat deck by the lifeboats, "Lifeboats"), `stern` (poop deck, "Stern").
- Concordia: `pool` (pool deck, "Pool deck"), `bow` ("Bow"), `boats` (by the boat recess, "Lifeboats").

Deck spot hide rule: hidden when its feet (earth frame, on the piece the walker would stand on there) are more than `WALK_WADE_STOP_M` under the sea, or that spot lies on a piece the walker cannot stand on now (after the break: reuse the walker's own piece/water rule from `step.ts`/`swim.ts`, do not invent a second one).

- [ ] **Step 1: Write failing tests** in `places.test.ts`:
  - `every deck spot stands on its area's floor inside its outline` (both ships; area exists, point inside outline, not inside a blocker).
  - `walkPlaces lists open rooms first, then deck spots` (Titanic at t=0: ids start with the 4 entry ids, then `bow`, `boats`, `stern`; Concordia at t=0: 5 entries then `pool`, `bow`, `boats`).
  - `walkPlaces is empty before the night has a frame`.
  - `a deck spot under wading depth is hidden` (Titanic late frame with the forecastle under: no `bow`).
  - `after the break, rooms are gone and only standable deck spots show` (Titanic just after the break).
  - `Concordia past her close angle shows only deck spots`.
  - `a ship without spots or rooms has no places` (e.g. `carpathia`).
- [ ] **Step 2: Run** `npx jest lib/shipwreck/walk/__tests__/places.test.ts` — expect FAIL (module missing).
- [ ] **Step 3: Implement** types, data and `walkPlaces`.
- [ ] **Step 4: Run** the same file, then `npx jest lib/shipwreck` — expect PASS.
- [ ] **Step 5: Commit** `feat(shipwreck): deck spots and the places rule`.

### Task 2: Places button, panel and jump

**Files:**

- Modify: `components/shipwreck/ui/WalkHud.tsx`
- Modify: `components/shipwreck/ui/Icon.tsx` (icons `places`, `bow`, `stern`, `lifeboats` if missing, `pool`)
- Modify: `app/globals.css` only if a new wipe keyframe is needed (the lift wipe `shipwreck-lift` may be reused)
- Test: `components/shipwreck/ui/__tests__/WalkHudPlaces.test.tsx`

**Interfaces:**

- Consumes: `walkPlaces(ship, ctx)` (Task 1); `requestWalkPlace` (`scene/runtime.ts`); the frame/target the picker builds in `Hud.tsx` `roomsNow()` (`roomWaterTargets`, sampled frame) — factor that context-building into one shared helper rather than copying it.
- Produces: testids `shipwreck-walk-places` (button), `shipwreck-places-panel`, `shipwreck-place-<id>` (each place button).

Behaviour: big round button (`BIG_OFF`, as Fly) placed so it never covers Fly, the stick, the inside controls or the timeline at phone, landscape phone and iPad widths. Tap toggles the panel; the panel lists `walkPlaces` computed when opened and recomputed each time it opens; tapping a place re-checks it is still in `walkPlaces` (else just closes), calls `requestWalkPlace(runtime, p.area, p.at[0], p.at[1], p.yaw)`, closes the panel and shows the dark wipe (as the lift's). Panel closes on a second tap of Places or Escape. Hidden when `phase !== "deck"` or the ship has no places.

- [ ] **Step 1: Write failing tests**:
  - `shows Places only on her deck` (deck: present; water, boat: absent).
  - `no Places on a ship with no places`.
  - `the panel lists room and deck pictures with Go to labels` (Titanic t=0: `aria-label="Go to: Grand Staircase"` … `"Go to: Stern"`).
  - `picking a place requests the walk place and closes the panel` (runtime.walkPlace equals the place's area/at/yaw; panel gone).
  - `a place that closed since opening does nothing` (advance the frame past the break between open and tap: `runtime.walkPlace` stays null).
- [ ] **Step 2: Run** `npx jest components/shipwreck/ui/__tests__/WalkHudPlaces.test.tsx` — expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** it, then `npx jest components/shipwreck lib/shipwreck`, `npm run lint`, `npm run type-check` — expect PASS/clean (incl. `safeAreaGuard.test.ts`).
- [ ] **Step 5: Commit** `feat(shipwreck): pick a place while walking`.

### Task 3: e2e, screenshots and release

**Files:**

- Modify: `e2e/shipwreck-walk.spec.ts` (or the spec holding the Titanic walk e2e) and `e2e/shipwreck-concordia.spec.ts`
- Modify: `lib/shipwreck/version.ts` → `"1.19.0"`, `lib/shipwreck/changelog.ts` (new top entry)

- [ ] **Step 1: e2e tests** (chromium, local): Titanic walking → tap `shipwreck-walk-places` → `shipwreck-place-gs-boat`-style entry for Grand Staircase → `getWalk().inside === true`, area `gs-boat`; → Places → `shipwreck-place-stern` → area `poop`, not inside. Concordia: → Places → Atrium → area `atrium-well`; → Places → `pool` → on the pool deck.
- [ ] **Step 2: Run** `npx playwright test <spec> --project=chromium` (one spec at a time) — expect PASS.
- [ ] **Step 3: Screenshots** with the panel open at iPad landscape (1180×820), iPad portrait (820×1180), phone landscape (844×390) and phone portrait (390×844) to `/Users/griggen/dev/code/personal/shipwreck-shots/places/`.
- [ ] **Step 4: Release**: version `1.19.0`; changelog entry in kid/parent words, e.g. "Pick where to go while you walk: tap the Places button and choose a room or a spot on deck, like the bow or the lifeboats, and you're there." `npx jest lib/shipwreck/__tests__/changelog.test.ts` — PASS.
- [ ] **Step 5: Commit** `feat(shipwreck): 1.19.0 — pick where you walk`.
