# Shipwreck: Legend and Wonder of the Seas (plan)

Spec: `docs/superpowers/specs/2026-12-09-shipwreck-legend-wonder-design.md`.
Precedent: the Icon of the Seas (1.35.0 #619, 1.35.1 #623); the Storstad
and the Atlantic Asphalt as other `noWreck` ships. Branch
`feat/shipwreck-seas`. One implementer at a time, one commit per task;
squashed at the end.

## Task 1: the Icon class, parameterised, and the Legend

- `lib/shipwreck/ships/icon.ts`: an Icon-class builder
  (`iconClassShip({ id, name, year, liveries, noWreck })`) used by `icon`
  and a new `legend.ts`; exports `ICON_CLASS` / `isIconClass(id)`.
- `ShipId` + `"legend"`, `WreckId`, `SHIP_IDS` (after `"icon"`),
  `NO_WRECK_IDS`, `SHIPS`; `noWreck: { story: "concordia" }` (R2).
- `iconRecipe.ts`: a look table by id (name letters, slide colours, dome
  glass, R4); `shipModel.ts`, `ModelViewer.tsx` (`&ship=legend`).
- Everything keyed `=== "icon"` that is about her shape: `cameraMath.ts`
  (hull boxes, views), `CameraRig.tsx`, `xrayGeometry.ts`, `places.ts`
  (Legend reuses the Icon's places), `names.ts` (`SHORT_NAME`,
  `SAILING_TODAY`), `parentLine.ts`, `help.ts` (her paint note),
  `lineup/words.ts` (R9: "biggest in the game" only for the longest).
- Analytics: `"legend"` in `gameEvents.ts`, `firestore.rules` (both
  events), `gameAggregate.ts` and their tests; `npm run test:rules`.
- Tests: data test (Legend equals the Icon in steel, differs in id, name,
  year, paint), recipe test, crossover/ram/save/title tests as the Icon's.
- Screenshot her model (`scripts/shipwreck-model-shots.mjs` or the model
  viewer) to the shots folder.

## Task 2: the Wonder's data

- `lib/shipwreck/ships/wonder.ts` (R5, R6) on the Icon's data recipe at
  her size, cited; `noWreck: { story: "titanic" }`; ShipId and lists as
  Task 1; `sim/README.md` section with sources and assumptions.
- `places.ts` (R11), names/words/parent line/help, ram lists, analytics
  `"wonder"` (enum, rules, dashboard, tests).
- Tests: `wonderData.test.ts` (dimensions, displacement by Cb, GM, ≤32
  spaces, ≤25 What-if spots, floats intact), crossover runs in a couple of
  wrecks (fast lane) and ram pairs.

## Task 3: the Wonder's model

- `components/shipwreck/model/wonderRecipe.ts` from the cruise kit (R7),
  `shipModel.ts`, `ModelViewer.tsx`, camera hull boxes and bridge/stern
  views, README notes; recipe test.
- Perf: `shipwreck-wonder` (and `shipwreck-legend`) scenes in
  `e2e/perf.spec.ts`, budgets via `PERF_UPDATE=1`, at or under the Icon's.
- Screenshots: her model, next to a reference if any.

## Task 4: release

- `SHIPWRECK_VERSION` 1.40.0, one changelog entry (plain words).
- e2e: a new case in `e2e/shipwreck.spec.ts` for both (badge, default
  story, no ⭐), line-up and ram lists updated.
- Screenshots: each in a wreck, both in Line them up next to the Icon.
- Checks: lint, type-check, `npm test`, build, touched sims files, the
  Shipwreck e2e cases on Chromium. One combined review of the ShipSpec/sim
  change. Squash, push, PR.
