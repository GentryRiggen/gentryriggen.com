# Shipwreck: Legend of the Seas and Wonder of the Seas (design)

## Why

Gentry's sons (about 6 and 8, iPad mini 6) love the Icon of the Seas
(1.35) because she is one of the biggest ships afloat. They asked for two
more Royal Caribbean giants: the **Legend of the Seas** (the third Icon-class
ship, 2026) and the **Wonder of the Seas** (the fifth Oasis-class ship,
2022). Neither has ever sunk, so both follow the Icon's no-wreck pattern
exactly (`ShipSpec.noWreck`, `WreckId`/`WRECK_IDS`, spec
`2026-12-06-shipwreck-icon-design.md`).

Goals: real sizes and honest physics in every wreck, ram mode and Line them
up; a look a kid who knows the ships recognises; the iPad mini 6 frame
rate; plain words that say they are real ships sailing today and every
wreck is pretend.

Non-goals (follow-ups): walking their decks; their own dive finds; a split
Central Park superstructure in the sim (the model draws it).

## Particulars (sources)

### Legend of the Seas (Icon class, third ship)

| Figure          | Value                                                                                                                                         | Source        |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| Length overall  | 365 m (the class's 364.75 m)                                                                                                                  | [MT], [CM-L]  |
| Beam, draught   | the class's: 48.47 m, 9.25 m                                                                                                                  | [WP-IC]       |
| Gross tonnage   | 250,800 GT                                                                                                                                    | [MT], [CM-L]  |
| Decks           | 20 (the class's)                                                                                                                              | [WP-IC]       |
| Service speed   | 22 kn (the class's)                                                                                                                           | [WP-IC]       |
| Entered service | July 2026 (Mediterranean), Meyer Turku                                                                                                        | [WW-L], [RCB] |
| Differences     | interior (shows, casino, cabins); the AquaDome's "Pearl 2.0" multi-colour LED panels; the six Category 6 slides in a different colour palette | [RCB], [CC]   |

No source shows a change to her hull, superstructure or hull art: she is
the Icon's sister in steel.

### Wonder of the Seas (Oasis class, fifth ship)

| Figure           | Value                                  | Source                              |
| ---------------- | -------------------------------------- | ----------------------------------- |
| Length overall   | 362.12 m                               | [WP-W], [BM-W]                      |
| Length waterline | 330 m (the class's)                    | [WP-OS] (class)                     |
| Beam             | 47.42 m waterline, 64 m over balconies | [WP-W], [BM-W]                      |
| Draught          | 9.32 m                                 | [WP-W], [BM-W]                      |
| Gross tonnage    | 236,857 GT                             | [WP-W], [BM-W]                      |
| Decks            | 18                                     | [WP-W], [CH-W]                      |
| Service speed    | 22 kn                                  | [WP-W], [BM-W]                      |
| Displacement     | about 100,000 t (the class's)          | [WP-OS] (class); ours checked by Cb |
| Entered service  | March 2022, Chantiers de l'Atlantique  | [WP-W]                              |

Sources:

- [MT] Meyer Turku, "Legend of the Seas": https://www.meyerturku.fi/en/products/world-class-cruise-ships/legend-of-the-seas/
- [CM-L] CruiseMapper, "Legend of the Seas": https://www.cruisemapper.com/ships/Legend-Of-The-Seas-2113
- [WP-IC] Wikipedia, "Icon-class cruise ship": https://en.wikipedia.org/wiki/Icon-class_cruise_ship
- [WW-L] Wikiwand, "Legend of the Seas (Icon Class)": https://www.wikiwand.com/en/articles/Legend_of_the_Seas_(Icon_Class)
- [RCB] Royal Caribbean Blog, "How is Legend of the Seas different from Icon and Star of the Seas?": https://www.royalcaribbeanblog.com/2026/07/06/how-legend-of-the-seas-different-icon-and-star-of-the-seas
- [CC] Cruise Critic, "Legend of the Seas vs Icon of the Seas": https://www.cruisecritic.com/articles/royal-caribbean-legend-of-the-seas-vs-icon-of-the-seas
- [WP-W] Wikipedia, "Wonder of the Seas": https://en.wikipedia.org/wiki/Wonder_of_the_Seas
- [BM-W] Baird Maritime, "Vessel review: Wonder of the Seas": https://www.bairdmaritime.com/passenger/cruise/vessel-review-wonder-of-the-seas-royal-caribbeans-largest-ship-boasts-6800-guest-capacity
- [WP-OS] Wikipedia, "Oasis of the Seas" (class figures: 330 m waterline, displacement): https://en.wikipedia.org/wiki/Oasis_of_the_Seas
- [CH-W] Cruise Hive, "Wonder of the Seas size": https://www.cruisehive.com/wonder-of-the-seas-size/195397

## Approach

1. **Legend: parameterise the Icon class (picked).** `icon.ts` exports an
   Icon-class builder (`iconClassShip({ id, name, year, liveries })`) that
   both `icon` and `legend` call; every hull, deck, compartment, box, boat
   and mass figure stays in one place. `iconRecipe.ts` takes a per-ship
   look (name letters, slide colours, dome glass) from a small table keyed
   by id. Places, camera boxes and views check "is she Icon class", never
   `=== "icon"`. No copy of the Icon's code.
2. **Wonder: her own spec and recipe from the cruise kit.** `wonder.ts` on
   the Icon's data recipe at her size (form, subdivision, side tanks, KG,
   girder from IACS UR S11), `wonderRecipe.ts` from `cruiseKit.ts` with the
   Icon's recipe as the pattern: the split superstructure is the thing that
   makes her the Wonder.

## Rulings

- **R1 Which ships.** Legend = the 2026 Icon-class ship, not the 1995
  Vision-class ship of the same name (the kids came to her through Icon).
  Wonder = the 2022 Oasis-class ship.
- **R2 No wreck.** Both `noWreck` and in `NO_WRECK_IDS`; `WreckId`
  excludes them. Legend opens on the Poseidon's New Year's wave ("Like the
  Poseidon": a cruise ship's night, and a change from her sister's
  iceberg; the Concordia's rocks were first picked, but Giglio on top of
  her model put that scene at 473k triangles, over the Icon's ceiling); Wonder opens on the Titanic's iceberg ("Like the Titanic").
  No ⭐ on their wreck cards; `wreck: null` in a save means the default
  story, never "her own"; a stored `wreck: "legend"` is dropped.
- **R3 Legend is the Icon in steel.** Same hull, 20 decks, compartments,
  superstructure boxes, 36 boats, 110,000 t (ours, as the Icon's R3), KG,
  girder and 22 kn: no source shows a structural change. Only her id, name,
  year (2026) and paint differ.
- **R4 Legend's look.** The Icon's model with: "LEGEND of the SEAS" in the
  same big navy serif with the crown-and-anchor (drawn by us, as the
  Icon's 1.35.1, by request); her water park's six slides in her own
  palette (sources say the palette differs; colours ours, by eye: red,
  teal, yellow, purple, orange, white); the AquaDome's glass a touch
  warmer for its multi-colour lights (Pearl 2.0). Same navy wave hull art.
- **R5 Wonder's mass and form.** LBP 330 m (the class's waterline length,
  [WP-OS]); displacement about 100,000 t: 330 × 47.42 × 9.32 × Cb 0.67 ×
  1.025 ≈ 100,000 t, the class figure, so it is both cited and consistent.
  KG for an intact GM of about 2.5 m (as the Icon's R3). Girder from IACS
  UR S11 at her size, times the Poseidon's ultimate factor. Upper works
  overhang about 8.3 m a side from deck 8 up (64 m over balconies).
- **R6 Wonder's subdivision and boxes.** The Icon's recipe at her size:
  15 watertight compartments, side tanks in five groups a side; at most 32
  spaces with her boxes (the X-ray's limit), 25 What-if spots. Her
  superstructure as tiered boxes: `lower` (decks 2–7), `upper` (decks
  8–15, one box: the sim does not split Central Park, a volume
  equivalent), `top` (decks 16–18), plus a `bridge` block forward and the
  `aquatheater` open aft. Decks "1"–"18".
- **R7 Wonder's look.** From the cruise kit: a white hull with the blue
  wave hull art sweeping up at her bow; boats in a long recess on deck 5;
  from deck 8 up two long balcony towers with the open-air **Central Park**
  slot down the middle (green trees, lit paths) and the **Boardwalk** open
  aft to the **AquaTheater** (a pool and two high-dive towers at her
  stern); the **Ultimate Abyss** (two long slides spiralling down the
  stern from deck 16 to the Boardwalk); a rounded bridge block forward
  with wings past her sides; **twin funnels**, one on each tower, white
  with a navy top; the pool deck, FlowRiders aft, the Perfect Storm
  slides. Her name "WONDER of the SEAS" and a crown-and-anchor on her
  funnels, drawn by us (as the Icon's, by request). Paints: hers plus the
  cruise fun paints (`cruiseFun()`).
- **R8 Frame rate.** Windows and balconies by texture/instancing
  (`balconyTiers`, `createPanes`), trees and loungers merged into the
  ship's few meshes; quality tiers as the Icon's. `shipwreck-wonder` and
  `shipwreck-legend` perf scenes on the Titanic's calm night (like for
  like with `shipwreck-icon`), held to the Icon's 48 draws / 429,751
  triangles. No other ship's budget may move.
- **R9 Words.** Both in `SAILING_TODAY` with "Sailing today" badges and
  the never-sunk line ("The real … has never sunk: she is sailing today.
  This was pretend."). Line them up calls only the longest ship(s) "the
  biggest ship in the game" (the Icon and the Legend, 365 m); the Wonder
  says "one of the biggest ships in the world, almost as long as the Icon".
  Short names "Legend", "Wonder". Parent lines and help paint notes in
  plain words.
- **R10 Line them up and ram.** Real lengths and heights (the Icon and the
  Legend longest, the Wonder 3 m shorter); both rammer and rammed at 22 kn
  and their mass.
- **R11 Places.** The Legend reuses the Icon's places (the same ship);
  the Wonder gets her own few (Central Park, the AquaTheater, the Ultimate
  Abyss, the bridge, an engine room), from her data.
- **R12 Dive and walk.** Dive works for free (sites by story, finds by
  ship: none of their own). No walk (as the Icon). Both follow-ups.
- **R13 Save.** No shape change: `ship: "legend" | "wonder"` are new values
  of an existing enum; an older build drops an unknown id.
- **R14 Analytics.** `"legend"` and `"wonder"` join the Shipwreck ship
  enum in `lib/analytics/gameEvents.ts`, `firestore.rules` (both events)
  and the dashboard (`gameAggregate.ts`); `npm run test:rules`. Enums only.
- **R15 Release.** 1.40.0 (minor), one changelog entry for both ships.
