# Shipwreck: Icon of the Seas (design)

## Why

Gentry's sons (about 6 and 8, on an iPad mini 6) asked for the Icon of the
Seas because she is one of the largest ships in the world right now. Her
size is the point: next to the Titanic and the rest she must look
enormous, in the game and in Line them up.

The catch: she has never had a wreck. Every ship so far brings her own
night (sea, time, what hit her). The Icon is the first ship with none, so
she plays only the other ships' wrecks (any ship in any wreck, 1.14, with
"Like the …" / "Surprise!" from 1.29), ram mode (1.34) and Line them up
(1.30).

Goals:

- Her real size, from cited sources, with honest physics (hull,
  compartments, mass) so every crossover and ram run is the same sim as
  every other ship's.
- She looks like herself: a very tall white cruise ship, the glass
  AquaDome near the bow, the water park aft, blue-and-white paint, no
  logos.
- The "no wreck" idea added cleanly, never a fake night.
- She keeps the iPad mini 6 frame rate.

Non-goals (follow-ups): walking her decks and rooms; her own dive finds;
a pretend "Icon" wreck card; a split Central Park superstructure in the
sim.

Anti-goals: anything that changes how an existing ship, story or crossover
plays; inventing a wreck for a real ship that is sailing today; company
logos or trademarks on her model.

## Her particulars (sources)

| Figure                 | Value                                                                | Source                                          |
| ---------------------- | -------------------------------------------------------------------- | ----------------------------------------------- |
| Length overall         | 364.75 m                                                             | [WP-IC], [BM]                                   |
| Beam (waterline, hull) | 48.47 m                                                              | [WP-IC], [BM]                                   |
| Draught                | 9.25 m                                                               | [WP-IC], [BM]                                   |
| Gross tonnage          | 248,663 GT                                                           | [BM] (250,800 was the pre-delivery figure [ST]) |
| Decks                  | 20                                                                   | [WP-I], [CD]                                    |
| Service speed          | 22 kn                                                                | [WP-I], [BM], [CD]                              |
| Power                  | six Wärtsilä LNG engines, three 20 MW pods                           | [BM], [ST]                                      |
| Length between perps   | 351.3 m (ours, from a spec sheet; the Oasis class is 330 m on 362 m) | [SS] (low confidence)                           |
| Displacement           | ours, from her block coefficient (no source publishes it)            | R3                                              |
| Entered service        | January 2024 (delivered November 2023, Meyer Turku)                  | [WP-I]                                          |

Sources:

- [WP-I] Wikipedia, "Icon of the Seas": https://en.wikipedia.org/wiki/Icon_of_the_Seas
- [WP-IC] Wikipedia, "Icon-class cruise ship": https://en.wikipedia.org/wiki/Icon-class_cruise_ship
- [BM] Baird Maritime, "Vessel review: Icon of the Seas": https://www.bairdmaritime.com/passenger/cruise/vessel-review-icon-of-the-seas-royal-caribbeans-newest-lng-powered-ship-can-house-5600-guests
- [ST] Ship Technology, "Icon of the Seas": https://www.ship-technology.com/projects/icon-of-the-seas/
- [CD] CruiseDig, "Icon of the Seas": https://cruisedig.com/ships/icon-of-the-seas
- [SS] An unattributed spec sheet (LBP 351.31 m), used only because it sits where the Oasis class's ratio puts it.

## Approaches

1. **A `noWreck` flag on ShipSpec plus a `WreckId` type (picked).** Her
   spec carries `noWreck: { story: "titanic" }`. `WreckId` is every ship
   id with a story (`Exclude<ShipId, "icon">`) and `WRECK_IDS` lists them;
   every map keyed by a story (wreck cards, fates, times, scene settings,
   parent lines, wreck views) becomes `Record<WreckId, …>`, so the
   compiler finds every place that assumed each ship has a wreck.
   `specFor(id, wreck)` sends a no-wreck ship with no wreck (or her own
   id) to her default story. Small, type-checked, nothing faked.
2. **Make every story field on ShipSpec optional.** Honest data, but it
   ripples through the whole sim (`cause`, `realNight`, `clockStartS`,
   `seaDepthM` are read everywhere) and risks every existing ship. Too big
   for the value.
3. **Give her a pretend wreck of her own.** Rejected: the brief says she
   has never sunk and must say so; a fake night is an anti-goal.

## Rulings

- **R1 No wreck of her own.** `ShipSpec.noWreck?: { story: WreckId }`.
  Her own spec still fills the required story fields (the sim's type needs
  them) with the Titanic's sea and time and **no openings**
  (`realNight: []`, `scripted: []`); it is never played: `specFor("icon",
null | "icon")` is `specFor("icon", "titanic")`. Line them up, the model
  and ram mode read her hull, mass and speed from it.
- **R2 `WreckId` / `WRECK_IDS`.** In `ships/types.ts` and `ships/index.ts`.
  `isWreckId` for the save. Story-keyed maps become `Record<WreckId, …>`.
  Host-keyed maps (places on her, X-ray parts, walk, dive finds) stay
  `ShipId`.
- **R3 Mass.** No source publishes her displacement. Ours: LBP 351.3 m ×
  48.47 m × 9.25 m × Cb (about 0.68, in the 0.65–0.72 cruise-ship range,
  the builder states the value) × 1.025, about 110,000 t. KG set for an
  intact GM of about 2.5 m (cruise ships 1.5–3 m, as the Poseidon's R3).
  Girder strength from IACS UR S11 for her size, as the Poseidon's.
- **R4 Subdivision and superstructure.** The Poseidon's recipe at her
  size: watertight compartments under the floodable length, five side-tank
  groups a side; at most 32 spaces in all (the X-ray's limit). Her
  superstructure as tiered boxes, the AquaDome a box near the bow, the
  water park and Thrill Island boxes aft. Decks named "1"–"20". The
  Central Park split is drawn by the model only if the kit makes it cheap;
  the sim treats each tier as one box.
- **R5 Title screen.** Choosing her opens on the Titanic's iceberg with
  "Like the Titanic" chosen (`withShip` to a no-wreck ship sets
  `likeStory: true`). The wreck tray lists `WRECK_IDS`; none of her cards
  wears a ⭐; the wreck button never shows her "real wreck". "Surprise!"
  and What if work in whichever wreck is chosen (the crossover spec, as
  for every other ship).
- **R6 Words.** A badge on her ship chip, "Sailing today" (as the
  Poseidon's "made-up" badge). Her parent line and the end card say
  plainly: she is a real ship sailing today, she has never sunk, and this
  is a pretend wreck. Line them up calls her the biggest ship in the game
  and one of the biggest in the world.
- **R7 Save.** The shape does not change: `ship: "icon"` is a new value of
  an existing enum, so no migration. `wreckOf(save)` is `save.wreck ??
defaultWreckOf(ship)` (her `noWreck.story`), so a missing wreck never
  means "her own" for her; a stored `wreck: "icon"` fails `isWreckId` and
  is dropped. An older build reading `ship: "icon"` already drops it (not a
  known id) and falls back to its default.
- **R8 Ram.** She rams and is rammed at 22 kn and her R3 mass, like any
  ship; she is in both rammer and target lists.
- **R9 Dive.** Allowed: dive sites are keyed by story and finds by ship
  (she has none, `findsFor` returns an empty list), so a crossover that
  sinks her can be dived with no new work. Her own finds are a follow-up.
- **R10 Walk.** None in this release (the game already supports a
  walk-less ship). Her open decks (pool deck, AquaDome, water park) are a
  follow-up.
- **R11 Look.** Built from the cruise kit (`cruiseKit.ts`) on her data:
  white hull and superstructure, a navy blue boot top rising into a wave
  sweep at the bow, the AquaDome (a ribbed glass dome, `glassDome`) high
  forward over the bridge, a water park aft (colourful slide tubes,
  `waterSlide`), pools on the open top deck, balconies by texture. Her
  funnel casing amidships-aft, white with a navy top, no logo. Her name
  only, as the other ships carry theirs. Paints: her own, plus the cruise
  fun paints (`cruiseFun()`).
- **R12 Frame rate.** Windows and balconies by texture or instancing (the
  kit's `balconyTiers`/`createPanes`); a new perf scene
  (`shipwreck-icon`) with its budget written by `PERF_UPDATE=1`; no other
  ship's budget may move.
- **R13 Analytics.** `"icon"` joins the Shipwreck ship enum in
  `lib/analytics/gameEvents.ts`, `firestore.rules` (both events) and the
  dashboard (`gameAggregate.ts`). Enums only.
- **R14 Release.** 1.35.0, a changelog entry in plain words.

## What's left to the builder

Exact hull form constants, compartment boundaries, box heights, KG and
the paint hex values, as long as the numbers above hold and every test
(the ship data tests every ship runs, crossovers, ram pairs, the X-ray's
limit) passes.
