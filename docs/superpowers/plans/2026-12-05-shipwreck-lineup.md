# Shipwreck "Line them up" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Shipwreck view that lines up every ship and four landmarks at true scale, with drag, pinch, tap-for-words and "Stand them up".

**Architecture:** Pure maths and words in `lib/shipwreck/lineup/` (layout, view, words, landmarks), unit-tested. A React screen in `components/shipwreck/lineup/` draws them with React Three Fiber (orthographic camera, low-tier ship models, demand frame loop) under a DOM layer for gestures, labels and the card. `Shipwreck.tsx` gains a `lineup` screen that replaces the night scene.

**Tech Stack:** Next.js 16 static export, React 19, three.js + @react-three/fiber, Tailwind 4, Jest + RTL, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-05-shipwreck-lineup-design.md`

## Global Constraints

- Ships come only from `SHIP_IDS` / `getShip`; never a hard-coded ship list.
- Landmark sizes exactly as spec R4 (ESB roof 381 m, tip 443 m; field 109.73 x 48.77 m, 91.44 m goal to goal, crossbar 3.05 m, uprights 10.67 m above it; bus 12.09 m long, 3.07 m tall; whale 30 m).
- Camera elevation 10°, orthographic, starboard side, bow to the right.
- Words: metres first, feet in brackets; halves; "as long as / almost / a bit more than".
- Safari 15 compat (no `.at()`, `structuredClone`, etc.), `SAFE_*` padding, 64 px child targets, no page scroll at 390/744/1133 px.
- Never hand-edit `public/shipwreck-sw.js`.

## Review Focus

- Pinch where the two fingers land at the same point (zero distance): zoom must not become NaN/Infinity. Test in Task 2.
- A tap that lands between items (sea, sky) closes the card instead of picking the nearest item. Test in Task 1 (`hitTest` returns null).
- Resizing or rotating the iPad mid-view: the view re-clamps to the row and never shows empty space past both ends. Test in Task 2 (`clampView` with a new aspect).
- Ships with equal length (Titanic and Britannic, 269.1 m) keep registry order and never overlap. Test in Task 1.
- Leaving the line-up and coming back to the title rebuilds the night scene (no blank stage). e2e in Task 6.

---

### Task 1: Landmarks and layout

**Files:** Create `lib/shipwreck/lineup/landmarks.ts`, `lib/shipwreck/lineup/layout.ts`; Test `lib/shipwreck/lineup/__tests__/layout.test.ts`. Move `MADE_UP` from `TitleScreen.tsx` to `lib/shipwreck/ships/madeUp.ts` (export `MADE_UP: ReadonlySet<ShipId>`), import it in both places.

**Interfaces (produces):**

- `type LineupMode = "lie" | "stand"`
- `interface LineupItem { id: string; kind: "ship" | "landmark"; shipId?: ShipId; name: string; shortName: string; lengthM: number; heightM: number; }`
- `LANDMARKS: readonly Landmark[]` with `id: "esb" | "field" | "bus" | "whale"`, sizes, `source` strings.
- `lineupShips(): ShipSpec[]` (longest first, ties in `SHIP_IDS` order)
- `interface Placed { item: LineupItem; x: number; y: number; angle: number; box: { x0; x1; y0; y1 } }` — `x, y` the pivot (ship: stern at keel), `angle` 0 or π/2.
- `layoutLineup(mode): Placed[]`, `rowBounds(placed): {x0,x1,y0,y1}`, `hitTest(placed, x, y): Placed | null` (y in world metres, unprojected).

- [ ] Tests: every `SHIP_IDS` id appears once; ships sorted by `loa` descending, Titanic before Britannic; lying ship boxes never overlap and gaps are 30 m; each ship's lying box width equals `loa` exactly and its keel is at `-draught`; standing boxes have height `loa`, base at 0, no overlap, the longest stands nearest the ESB; ESB box height 443; `hitTest` on a ship's middle returns it and on open sea between ships returns null.
- [ ] Implement; run `npx jest lib/shipwreck/lineup`; commit.

### Task 2: View maths

**Files:** Create `lib/shipwreck/lineup/view.ts`; Test `lib/shipwreck/lineup/__tests__/view.test.ts`.

**Interfaces (produces):** `ELEVATION_RAD = 10°`; `interface View { cx: number; cy: number; halfW: number }` (cy in projected metres, `y·cos e`); `fitView(bounds, aspect): View`; `clampView(v, bounds, aspect): View`; `toWorld(v, size, px, py): {x, y}`; `panBy(v, size, dxPx, dyPx)`; `zoomAt(v, size, px, py, factor)`; `pinch(v, size, a0, b0, a1, b1)`; `scaleBar(metresPerPx, maxPx): { metres, px, label }`; `MIN_HALF_W = 20`.

- [ ] Tests: `fitView` contains the bounds at any aspect; `toWorld` of the screen centre is `(cx, cy/cos e)`; `zoomAt` keeps the world point under the finger fixed; `pinch` with coincident fingers returns a finite view; `clampView` keeps halfW within [MIN_HALF_W, fit] and the view inside the row after an aspect change; `scaleBar(2, 120)` returns 200 m / 100 px "200 m"; 1000 m labels "1 km".
- [ ] Implement; run; commit.

### Task 3: Words

**Files:** Create `lib/shipwreck/lineup/words.ts`; Test `lib/shipwreck/lineup/__tests__/words.test.ts`.

**Interfaces (produces):** `timesWords(ratio): string` ("3", "2 and a half", with prefix); `cardWords(item, mode): { title: string; lines: string[]; madeUp: boolean }`.

- [ ] Tests: `timesWords(2.94)` → "almost 3"; `timesWords(3.0)` → "as long as 3"; `timesWords(2.62)` → "a bit more than 2 and a half"; Titanic lying lines include "269 metres (883 feet) long" and "almost 3 football fields" and "22 school buses"; standing includes "269 metres (883 feet) tall" and the ESB roof; Poseidon `madeUp` true with "made-up"; ESB lines give 381 and 443 m; bus, whale, field each have a line.
- [ ] Implement; run; commit.

### Task 4: The scene

**Files:** Create `components/shipwreck/lineup/landmarkMeshes.ts`, `components/shipwreck/lineup/LineUpScene.tsx`; Test `components/shipwreck/lineup/__tests__/landmarkMeshes.test.ts`.

**Interfaces:** consumes Tasks 1–2. `buildLandmark(id): Group` (true size boxes: test the ESB's bounding box height 443 ± 0.5 and bus length 12.09). `LineUpScene({ mode, view, dark, reducedMotion, onReady })` renders: orthographic camera from `view`, sky colour per theme, land and see-through sea, landmarks, ships built one per frame with `createTitanicModel(spec, { quality: "low", breakX: null })`, each in a pivot group animated between lie and stand (staggered ~1 s, snap under reduced motion), disposes on unmount, `frameloop="demand"`; test hook render info (`calls`, `triangles`, `built`, `total`).

- [ ] Write the mesh test; implement; run; commit.

### Task 5: The screen and the way in

**Files:** Create `components/shipwreck/lineup/LineUp.tsx`; modify `components/shipwreck/ui/TitleScreen.tsx` (`onLineUp?: () => void`, pill top-left `data-testid="shipwreck-lineup-open"`), `components/shipwreck/Shipwreck.tsx` (screen `"lineup"`, NightScene not mounted then), `lib/shipwreck/testHooks.ts` (`"lineup"` screen). Tests `components/shipwreck/lineup/__tests__/LineUp.test.tsx` (scene mocked), `TitleScreen.test.tsx` (pill calls `onLineUp`).

**Interfaces:** `LineUp({ onBack })`. Test ids: `shipwreck-lineup`, `-back`, `-stand`, `-fit`, `-card`, `-card-close`, `-scale`, `-label-<id>`. Hooks `window.__shipwreckLineup = { info(), select(id|null), setMode(mode), view() }`.

- [ ] Tests: back calls `onBack`; stand toggles the button's words ("Stand them up" ↔ "Lie them down") and `aria-pressed`; `select("titanic")` via a tap on the gesture layer at the Titanic's screen point shows the card with her words; close hides it; the scale bar shows a label.
- [ ] Implement; run unit tests; commit.

### Task 6: e2e, release, screenshots

**Files:** `e2e/shipwreck-lineup.spec.ts`; `lib/shipwreck/version.ts`, `lib/shipwreck/changelog.ts`; spec status; the safe-area guard already covers `components/shipwreck`.

- [ ] e2e: open from the title, wait for every ship built, draw calls < 160 lying and standing, tap a ship shows the card, back returns to the title and the night scene draws again, no horizontal scroll at 390/744/1133 (`@smoke`).
- [ ] Bump minor, changelog entry, run lint, type-check, `npm test`, build, Shipwreck e2e on Chromium; screenshots to the shots folder.
