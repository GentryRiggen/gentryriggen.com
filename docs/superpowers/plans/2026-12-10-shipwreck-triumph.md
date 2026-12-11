# Shipwreck: the Carnival Triumph (plan)

Spec: `docs/superpowers/specs/2026-12-10-shipwreck-triumph-design.md`
(rulings R1–R20). Branch `feat/shipwreck-triumph`, target 1.43.0.
Screenshots: `/Users/griggen/dev/code/personal/shipwreck-shots/triumph/`
(`NN-name.png`, a line `<file> — what it shows` in `captions.txt` per shot;
`ref-*.png` there are the reference photos).

Fast path: lint, type-check, `npm test`, the build, the Shipwreck e2e for
what changed (Chromium), `npx jest` on the sim files touched. No full
`npm run test:sims`, no every-e2e run locally: CI gates the merge.

## Tasks

1. **Data, sim, plumbing (she exists and plays).** `triumph.ts` (R2, R5,
   R6, R7, R14), `"adrift"` cause (R1) through every switch, `clockLapse`
   and `storyClockS` (R3) in HUD/Timeline/Captions/marks, crossover
   copies (lapse, muster per displacement), every Record/union, basic
   words that compile (refined in task 4), analytics enums + rules +
   tests, sim tests (in `jest.sims.js`). A placeholder model is fine
   (the Concordia's recipe) until task 2.
2. **Model and paints (R15, R16).** `triumphRecipe.ts` and its test,
   liveries, fun paints, ModelViewer, model shots script, perf case and
   budget. Screenshots of the model from every side.
3. **Scene (R4, R7–R10, R18).** The `"days"` light pipeline, the fire,
   the silly bits, tugs and tow line (snap, reconnect), Mobile at night,
   cameras/cinematic shots, sounds. Screenshots of each.
4. **Words and modes (R11–R13, R17).** Captions, end card, help, What if
   "The fire never starts", places, parent line, crossover words, line-up,
   dive site and finds, (walk if time). Screenshots.
5. **Release.** e2e for her story, What if and a crossover; perf; version
   1.43.0 and changelog; combined review; game-release-review; PR; merge
   on green; confirm deploy.

## Wiring checklist (from the 1.39/1.35/1.42 commits)

TS = a missing entry fails to compile; test = a test fails; SILENT =
nothing catches it (falls through to Titanic defaults). Line numbers as of
main 6ba0dbc4.

**Ship data.** `ships/types.ts:12` ShipId (keep her in WreckId);
`ships/triumph.ts`; any new spec field copied in `ships/crossover.ts:75-170`
(SILENT); `ships/index.ts` imports/exports, SHIP_IDS (TS), SHIPS (TS);
`ships/names.ts` SHORT_NAME/SUB_NAME (SILENT), SAILING_TODAY (she sails
today as Carnival Sunrise), isGiant (≥100,000 t displacement);
`ships/funPaints.ts` `cruiseFun()` (`liveries.test` wants ≥5 fun).

**Sim.** `sim/run.ts` per-ship branches are on `cause` only
(:226-271, :327, :382-461, :1719-1873, :2803-2808, :2886, :2911);
`jest.sims.js` lists new sim tests (SILENT); `crossoverRuns.test`,
`storyReplay.test` loop every pair (test).

**Story words.** `story.ts`: STORY_SURVIVED :79 (SILENT), storyOf :150
(SILENT), sinceText :497, captionText :555-590, per-cause moments,
timelineMarks :2035 + mark table :1962-1990, endWords :2606-2620,
crossoverEnd `what` :2995-3013, historyNote :3340 (SILENT), END_NAME
:2250. `help.ts` helpFor :924-935 and liveryLines :39-41 (SILENT).
`whatIf.ts` spotLabel/spotAria :37-79 (SILENT). `places.ts`
PLACES_BY_SHIP :1523 (TS), a `*_PLACE_IDS` list, PlaceId :205.
`components/shipwreck/parentLine.ts` PARENT_LINES (TS).

**Time and scene settings.** `times.ts` REAL :44, REAL_IS :86 (TS);
`scene/settings.ts` SCENE_SETTINGS :741 (TS); `settings.test`.

**Model.** `model/shipModel.ts` recipeFor :247-279 (SILENT), reads :230;
`model/ModelViewer.tsx` ?ship= chain :330-366 (SILENT), SHIP_CAMERAS :108;
`scripts/shipwreck-model-shots.mjs` SHOTS :205 (SILENT).

**Scene.** `scene/cameraMath.ts` hullBoxesFor :347 (SILENT), groundFor
:506, underwaterView :772, cinematicShot :818-850 (SILENT), shotView
:1480+; `scene/CameraRig.tsx` title shot :599-615, bridgeView/sternView
:742-810 (SILENT); `__tests__/storyShotFraming.test.ts` shotsOf :61 +
`PIN_SHOTS_UPDATE=1` (test); `scene/NightScene.tsx` :265-290 per-story set
pieces (SILENT); `xrayGeometry.ts` BUILDERS :1309 (TS); perf:
`e2e/perf.spec.ts`, `e2e/perf-budget.json`.

**UI.** `WreckPicker.tsx` WRECK_CARDS :149, WRECK_FATE :245 (TS);
`Shipwreck.tsx` WRECK_VIEW :149 (TS), cause branches :402-470, :977;
`TitleScreen.tsx` goesLike :126 (SILENT), WHAT_IF :68 Record<cause> (TS);
`EndCard.tsx` :19 cause union (TS), :136 icon by cause; `WhatIfEditor`
wordsOf :148 (SILENT default); `Icon.tsx` new icons; `Captions.tsx` :83;
`HullDiagram.tsx` :116-717; `hullDamageMarks.ts` :90 (TS);
`afternoonEffects.ts` :59-77, :505; `Effects.tsx` :275-850; `ShipRig.tsx`
:73-507; `Torpedo.tsx` :79.

**Audio.** `audio/cues.ts` eventCuesFor :246 (SILENT), LIST_CREAK_SHIPS
:322; `audio/beds.ts` :45-60 (SILENT).

**Line-up.** Data-driven; re-check `labels.ts` thresholds;
`e2e/shipwreck-lineup.spec.ts` CALL_BUDGET.

**Dive.** `dive/sites.ts` DIVE_SITES, `dive/finds.ts` DIVE_FINDS
(`data.test.ts:61`: a site and ≥4 finds per wreck; the Olympic's
"never sank, only a What if" entries are the template); `lieSims.test`
(sims lane).

**Walk.** `walk/registry.ts` SHIP_WALKS (Partial; SILENT).

**Ram.** automatic; `ram/__tests__/ramPairs.test.ts` pins every pair's
fate (test).

**Save.** automatic via SHIP_IDS/isWreckId; a new What-if field parsed
near `save.ts:265` (as `steeringWorks`).

**Analytics.** `lib/analytics/gameEvents.ts` SHIPWRECK_SHIPS :104;
`gameAggregate.ts` SHIPWRECK_SHIP_ORDER :285 (SILENT); `firestore.rules`
:587, :593; `firestore-tests/gameEvents.test.ts` (by hand);
`lib/shipwreck/analytics.ts:44` clamps minutes to 600.

**Release.** `version.ts`, `changelog.ts` (`changelog.test`);
`e2e/shipwreck.spec.ts` a story block.

## Notes for builders

- Clock: `run.ts:2741` keeps `w.realT` and `w.t`; HUD `Hud.tsx:194,346`,
  Timeline `:76,170`, captions/marks via `e.realT` (`story.ts:1949,2069`),
  `Captions.tsx:59,85`. `clockText` is `story.ts:40`.
- Light: fixed per run (`sceneSettingsFor`, settings.ts:1053, cached).
  `Environment.tsx:230-255` picks storm/day/night; the storm light
  (`stormLightAt`, storm.ts:128-141, read in Environment ~1103, Sky 639,
  StormSea 515) and the moon (`Sky.tsx:329`, `Sea.tsx:546`,
  `Environment.tsx:476`) are the only per-frame light values: the
  `"days"` pipeline follows `"storm-dusk"`.
- Tugs: `Convoy.tsx` + `convoyMotion.ts:131` (a pure pose of shown time +
  an instanced mesh) is the template; read her pose from the sampled
  track as `Rammer.tsx:467-472` does. Mount from `NightScene.tsx` by story.
- `headway.path`: `types.ts:675-720`, `headway.ts:158`, run.ts :1840,
  :1916, :1944, :2597, :2613, :2750; the scene draws the body from track
  frames (`ShipRig.tsx:449-475`), the wake from `headway` (:258).
