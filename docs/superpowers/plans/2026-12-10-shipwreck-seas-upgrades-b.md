# Shipwreck Seas upgrades, Release B (1.42.0) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Walk the top decks of the Icon, the Legend and the Wonder of the Seas, and dive to finds of their own.

**Architecture:** Deck maps in `lib/shipwreck/walk/` on the existing kit, sharing numbers with the recipes through new `lib/shipwreck/ships/iconLayout.ts` / `wonderLayout.ts`; finds in `lib/shipwreck/dive/finds.ts`.

**Tech Stack:** TypeScript, Jest, Playwright; three.js recipes.

**Spec:** `docs/superpowers/specs/2026-12-09-shipwreck-seas-upgrades-design.md` (Release B, RB1–RB8).

## Global Constraints

- The recipes must draw exactly what they drew before the layout move (their tests and snapshots pass; perf scenes unchanged: icon 48/418,515, wonder 48/407,139, legend 48/418,515).
- No other ship's walk, dive or look changes; `maps.test.ts`, `allInteriors.test.ts`, `registry.test.ts` pass.
- `lib` never imports `components`.
- Walking a giant at the top tier stays at or under the Icon's ceiling (48 draws, 429,751 triangles).
- Screenshots: copy each to `/Users/griggen/dev/code/personal/shipwreck-shots/seas/NN-name.png` (next free number) and append `NN-name.png — what it shows` to `captions.txt`.
- Plain words for children in spots, finds and changelog.

## Review Focus

- The Legend borrows the Icon's map: walking her must not throw in `withInterior`/registry checks and her spots must name nothing only the Icon has.
- A walker on the Wonder's Boardwalk must not walk out through the slot's sides (the towers' inner walls) or into the AquaTheater pool.
- Walking while she lists past 30° (the Poseidon's wave) ends the walk; Like the Poseidon on the Legend (her default story) must not crash the walk.
- Dive finds in a wreck where she breaks: finds on the broken-off piece must still place (or be hidden), never NaN.
- The water park's low coils at walking height must block, not trap, the walker (every area reachable from spawn).

---

### Task 1: the Icon class walk (RB1, RB4, RB5)

**Files:** create `lib/shipwreck/ships/iconLayout.ts`, `lib/shipwreck/walk/iconDecks.ts`, `lib/shipwreck/walk/__tests__/iconMap.test.ts`; modify `components/shipwreck/model/iconRecipe.ts` (read the layout), `lib/shipwreck/walk/registry.ts` (`icon`, `legend` by reference), `lib/shipwreck/walk/README.md`, registry/maps tests.

- [ ] Move the recipe's literals the map needs into `iconLayout.ts`; recipe tests pass unchanged.
- [ ] Map test in the `normandieMap.test.ts` pattern (edge vs hull + overhang, blockers vs the recipe, stairs, reachability, lean flag 30°, random-walk bot).
- [ ] Map, spots, registry; boat promenade per RB5 if the kit takes it.
- [ ] Screenshots walking the pool deck, the water park and the stern; commit.

### Task 2: the Wonder walk (RB2, RB4, RB5)

**Files:** create `lib/shipwreck/ships/wonderLayout.ts`, `lib/shipwreck/walk/wonderDecks.ts`, `lib/shipwreck/walk/__tests__/wonderMap.test.ts`; modify `components/shipwreck/model/wonderRecipe.ts`, `lib/shipwreck/ships/wonder.ts` (`CENTRAL_PARK.toX` 48, `BOARDWALK.deck` per the model; places pins follow), registry, README.

- [ ] As Task 1: Central Park, steps at the arch, the Boardwalk, the AquaTheater's seats to the pool surround; tower tops if cheap.
- [ ] Screenshots: Central Park, the Boardwalk, the AquaTheater; commit.

### Task 3: dive finds (RB6)

**Files:** `lib/shipwreck/dive/finds.ts`, `lib/shipwreck/dive/sites.ts` (`S` sources), `lib/shipwreck/dive/__tests__/data.test.ts` (the no-wreck rule), `components/shipwreck/model/__tests__/findsInModel.test.ts`, `lib/shipwreck/dive/README.md`, `e2e/shipwreck-dive.spec.ts` (one giant case).

- [ ] Four finds each (positions from the layouts/recipes); data and in-model tests; a dive screenshot each; commit.

### Task 4: release

- [ ] 1.42.0 + changelog; e2e walk case(s) for the giants (`e2e/shipwreck-walk*.spec.ts`), dive case; perf check while walking a giant.
- [ ] lint, types, `npm test`, build, touched sims (`lieSims` if finds touch the lie).
- [ ] One combined review; fixes; squash, PR, CI, merge, deploy check.
