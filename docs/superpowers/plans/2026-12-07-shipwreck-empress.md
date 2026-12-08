# Plan: the Empress of Ireland and the Storstad (1.38.0)

Spec: `docs/superpowers/specs/2026-12-07-shipwreck-empress-design.md`
(rulings R1–R20). Templates: the Olympic release (`git show a23a710d`),
ram mode (`535562a1`), the Arizona (`143c69bf`, a ship with no walk), the
Icon of the Seas (`noWreck`).

Every task: one commit (`feat(shipwreck): …`), type-check and lint clean,
`npm test` green for what it touched; simulation tests go in
`jest.sims.js` and are run by file. No push.

## T1. The Empress's spec and her night (sim; risky)

- `lib/shipwreck/ships/empress.ts` (R1–R5, R7's `rammer` with a
  provisional crush), `ShipId`/`WreckId`/`SHIP_IDS`/`SHIPS`, every
  exhaustive `Record<ShipId|WreckId, …>` filled so types pass (model,
  words, places etc. may take a minimal entry marked for T3/T5).
- `lib/shipwreck/sim/__tests__/empress.test.ts` (sims lane): R5's targets.
- Header records every unsourced number.

## T2. The Storstad's spec, the swap, the ram checks (sim)

- `lib/shipwreck/ships/storstad.ts` (R6, `noWreck: { story: "empress" }`,
  `serviceSpeedKn` 10), ids and maps as T1.
- R7: the Empress's `rammer.crushM`/`approachM` from `ramDamage`, pinned by
  a test (±10%); R5's ram-model under-water hole 20–50 m² in her real spec.
- R8: sims-lane test, the Storstad with her crushed bow floats.
- R9: crossover swap (host = the story's rammer → the story ship strikes).
- Crossovers both ways smoke test (as `olympicCrossovers.test.ts`); the
  new `ramPairs` rows (only the new pairs) into the ram README.

**Review:** one combined spec + quality review of T1+T2 (runs while T3
builds).

## T3. Models and paints

- `empressRecipe` (R11) and `storstadRecipe` (R12), `shipModel.ts`,
  `buildShip.ts`, `funPaint.ts`/`funPaints.ts`, liveries in each spec,
  `ModelViewer`; recipe tests as `arizonaRecipe.test.ts`.
- Screenshots: both models (model-shots script or ModelViewer).

## T4. The scene

- Fog night on the river (R13) in `settings.ts`/`NightScene`/`Effects`;
  the Storstad stand-in in her story (`Rammer.tsx` for a story rammer that
  is a `ShipId`; "bow stays" pose for R10's toggle); camera frames the
  run-in and the blow; her wreck on its side; x-ray geometry entry.
- `e2e/perf.spec.ts` + `perf-budget.json`: `shipwreck-empress-hit`.
- Screenshots: the collision, her on her side.

## T5. Words, What if, UI, analytics, dive

- `story.ts` (rammer name in collision words, R14, R15), `help.ts`,
  `places.ts`, `times.ts`, `parentLine.ts`, `WreckPicker` (her star),
  `TitleScreen`, `EndCard`, `Icon`, `whatIf.ts` + `WhatIfEditor` (R10's
  toggles; `bowStays` save field + `save.test.ts`), sim support for the
  15% gash, line-up labels/landmarks (R16), `RammerPicker` copy,
  analytics enums + `firestore.rules` + dashboard + `npm run test:rules`
  (R19), dive site and finds (R17), audio cue reuse.
- Screenshot: her in Line them up.

## T6. Release and e2e

- `e2e/shipwreck.spec.ts`: an Empress case (her story plays to its end; a
  What if; the Storstad crash crossover) on Chromium.
- `SHIPWRECK_VERSION` 1.38.0 + changelog, sim/ram/scene README rows.
- Quick checks: lint, types, `npm test`, build, touched sims files.

## Paused here (2026-12-07)

- **Done:** T1 (`c387d842`, the Empress's spec and night) and T2
  (`ddd456dd`, the Storstad, the swapped blow, ram checks). Type-check,
  lint, `npm test` and `npm run test:rules` passed; new sims files and only
  the new ram pairs were run by path.
- **Not done:** the combined review of T1+T2 (spec + quality), then T3
  (models), T4 (scene), T5 (words, What if, UI, dive), T6 (e2e, release).
- **Resolved (sim recalibration, after T2):**
  - Bunkers 2 m (Gentry). Her list now comes from the inquiry's
    mechanisms: the starboard bunkers, the open starboard doors above the
    main deck (Nos. 3–9; the engine room's stokehold door shut, as
    [Inq4]), three rows of open scuttles, her main deck's rooms holding
    that water on her low side (`tweenDeck`), the hole 15% open for the
    5 s the Storstad's bow stayed in it [WSk]. Sim: `BulkheadDoor.y` (a
    side door sits lower on a list) and doors open into the tween room
    that holds them; no other ship changes.
  - Result: 14–16° to starboard from 2 to 6 min, lights out at 5.6 min
    (the dynamo rule, through the open No. 6 main-deck door), past 45° at
    11.7, gone at 12.3 (R5's 11–17; history 14), at rest at 67° on the
    40 m floor. Short of history: she is on her side only about half a
    minute and goes down by the head (her bow lands at 10.5 min). What if:
    doors shut 13.7 min, scuttles shut 22, both 50.
  - The Storstad: a shelter deck one 8 ft tween over her 8.74 m upper deck
    (hull top 11.18 m), the collision bulkhead to it, the others to the
    upper deck; displacement and GM unchanged. Struck amidships she sinks
    in 5–9 min (was 1–3); her crushed bow floats her in her own story;
    the Empress strikes her in her default story and she settles, gone at
    101 min.
  - The ram-model hole now reaches 14.4 m (her stem top is her shelter
    deck's sheer; `bowOf` unchanged): 31.8 m² under the water, crush
    6.2 m (re-pinned on the Empress's `rammer`).
  - Ram pairs with either ship rerun: `storstad>empress` now floors her,
    `storstad>icon` no longer sinks the Storstad, `lusitania>storstad` and
    `concordia>storstad` left `LIMITED`.
  - `normandie.test.ts` asserts she follows the Icon.
- **Still open for the review/T5:**
  - `story.ts` treats any non-Hawke rammer as ram mode, so her own story
    shows ram-mode captions until T5.
  - R10's "Storstad backs out" toggle: drop the hole's `t > 0` parts.
- **Untested:** nothing renders correctly yet. The Empress is drawn on the
  Lusitania recipe (her 48 boats) and the Storstad on the Carpathia recipe;
  no screenshots, no e2e, no build. The full `npm run test:sims` was not
  run.
- **Placeholders:** `grep -rn "T3 model\|T4 scene\|T5:" lib components`.
