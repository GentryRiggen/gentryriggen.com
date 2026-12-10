# Shipwreck: the Seas upgrades (design)

## Why

Gentry's sons (about 6 and 8, iPad mini 6) love the three Royal Caribbean
ships, the **Icon of the Seas** (1.35), the **Legend of the Seas** and the
**Wonder of the Seas** (1.40), because they are the biggest ships in the
world. Each shipped with follow-ups (PRs #619, #623, #629): the dome that
does not glow at night, the Wonder's missing AquaTheater, zip line and
Boardwalk, names too small in Line them up, cameras that crop them,
Surprise! that seems to do nothing, and no walk or dive finds of their own.
Gentry: "make those upgrades and then get that to prod".

Two releases, each merged and deployed on its own:

- **Release A (1.41.0): looks and fixes.**
- **Release B (1.42.0): walk them and dive them** (section below, written
  when A is live).

Anti-goals: changing how any other ship looks, plays or costs; a fake
flood (a wreck the physics does not give); a scene over the Icon's
ceiling; company trademarks beyond the name and crown-and-anchor already
drawn (by request, 1.35.1).

## Release A

### Approach

Fix each follow-up where it already lives, with no new systems:

1. **Night dome:** a per-pane tint in the existing instanced panes (an
   instance colour, or a tint attribute the pane shader multiplies in), so
   the dome's panes glow purple and pink at night with no new draw call.
   Rejected: a separate glowing dome mesh (a draw call and an overdraw
   layer for one effect); a light (costs every material).
2. **Wonder detail:** more parts in `wonderRecipe.ts`'s existing merged
   meshes (no new materials), held to the Icon's ceiling.
3. **Line-up names:** the screen labels (`lib/shipwreck/lineup/labels.ts`)
   carry the full name for these three. Rejected: painting a bigger name
   on the model for the line-up only (no longer her real size, which is
   the line-up's whole point).
4. **Cameras:** frame the giants by their own size in every story shot
   that stands off the ship, not by a capped ratio to the story's ship.
5. **Surprise!:** measure every wreck she can pick, under the physics;
   keep the physics; make sure each shows something (see R5).
6. **`?scene`:** a `like` parameter that defaults to what the game does.

### Rulings

- **R1 Night dome.** At night the Icon's AquaDome glows purple and pink,
  pane by pane (a fixed pattern by pane index: mostly violet and magenta,
  a few pink); the Legend's warmer and more colourful (magenta, amber,
  violet: her "Pearl 2.0" multi-colour lights, [RCB]). Day look unchanged.
  Other ships' panes unchanged (the default tint is white, so their
  shaders compute the same colour). Every `pow()`/`sqrt()` argument in a
  touched shader is clamped (`max(x, 0.0)`). Checked once on a real GPU
  (the dev server in Chrome) at medium and high.
- **R2 The Wonder's AquaTheater.** The glass roof stays (sources: "a large
  structure that reduces dangerous winds and allows for projections",
  [CIN-W]), lifted and opened at its sides so what is under it shows from
  astern and above: a deep blue pool at the stern, two high-dive towers
  (white frames with platforms, one taller than the other: sources give
  10 m and 18 m, [CIN-W]) beside it, and tiered seats (rows stepping up
  forward, blue) facing aft to the pool and the sea.
- **R3 The Wonder's zip line and Boardwalk.** A zip line: a thin cable
  across the slot (port tower top to starboard tower top, over the
  Boardwalk's forward end, nine decks up, [RCB-W]) with a small platform
  each end. The Boardwalk (deck 6–7): the carousel stays; arcade and shop
  fronts in bright colours along both inner walls at its level, and an
  arch or sign over its forward end. Her stern name bigger: across the
  crossing at the width the crossing allows (the real one is big and
  across the stern's top).
- **R4 Line-up names.** In Line them up, the three carry their whole
  name, on two lines when the row is crowded ("Icon" bold, "of the Seas"
  smaller under it), readable in the full row on an iPad landscape and a
  phone, never overlapping another label. Their painted names stay at
  their real size (they read when you zoom in). Other ships' labels as
  before. Built: the three always carry two lines (not only when
  crowded).
- **R5 Surprise! is honest physics, and always shows something.** The
  physics is unchanged; we add no water the sim does not let in. Built:
  in any crossover run (Surprise!, Like the …, What if) of a ship that is
  `noWreck && isGiant` (the Icon, the Legend, the Wonder), each run's
  openings are drawn on her hull where the sim put them, from each
  opening's time (a seam a long scrape, a torpedo's, mine's, bomb's or
  wave's a ragged hole, a ram's a crumpled dent), with white water
  pouring in at each hole near the surface while its room fills. Her end
  card adds "The sea only filled a small tank behind the hole." (kid
  words, no "double hull") when she floats and every hole only opened a
  side tank. Words on the end card only (the HUD unchanged); a mark's size
  comes from the opening's area, drawn for every giant opening. The
  measured table (each giant × each wreck: outcome, list, trim, water
  aboard) is in `lib/shipwreck/sim/README.md`. Follow-up (physics, every
  crossover): holes as deep as the damage.
- **R6 Cameras.** Story shots that stand off the ship (not on-board, not
  underwater) frame the giants by their own size: her length (and heel or
  trim while sinking) fits the frame with a margin on iPad landscape
  (1180×820) and a phone (844×390 landscape and 390×844 portrait), in
  the hit, the sinking and the end card. Every non-giant ship's shots are
  unchanged (a test pins them).
- **R7 `?scene` and "Like the …".** `/shipwreck?scene` takes `&like=1|0`;
  with none it does what a fresh save does: "Like the …" for any
  crossover (another ship's story), so a no-wreck ship replays her
  default story; a ship in her own story is always physics. The perf
  scenes `shipwreck-icon`, `shipwreck-legend`, `shipwreck-wonder` (and
  `shipwreck-icon-party`) measure the "Like the …" run players see.
  Budgets re-measured; `e2e/perf-budget.json` changes only for these
  scenes; each at or under the Icon's old ceiling (48 draws, 429,751
  triangles), quality tiers respected.
- **R8 Release.** 1.41.0 (minor), one changelog entry in plain words.

### Sources

- [CIN-W] Cruise Industry News, "Sneak peek at AquaTheater on Wonder of
  the Seas": https://cruiseindustrynews.com/cruise-news/2021/02/sneak-peek-at-aquatheater-on-wonder-of-the-seas/
- [RCB-W] Royal Caribbean Blog, "Wonder of the Seas":
  https://royalcaribbeanblog.com/wonder-of-the-seas
- [CM-W6] CruiseMapper, Wonder of the Seas deck 6 (Boardwalk,
  AquaTheater): https://cruisemapper.com/deckplans/Wonder-Of-The-Seas-2165/deck06-6896
- [RCB] Royal Caribbean Blog, Legend vs Icon (Pearl 2.0 lights), as in
  `2026-12-09-shipwreck-legend-wonder-design.md`.
- Photographs: Wikimedia Commons, "Wonder of the Seas (ship, 2022)",
  "Icon of the Seas (ship, 2024)".

### Left to the builder

Exact colours, sizes and positions; how the pane tint gets into the
shader; the camera framing maths; which wrecks (if any) need the R5
damage, from the measurement.

## Release B (1.42.0): walk them and dive them

### Why

The boys can walk the Titanic, the Concordia, the Poseidon and the rest,
but not the three biggest ships in the game. Walking the Icon's water park
or the Wonder's Central Park is the thing a kid who knows them wants to do;
diving to them after a pretend wreck should find something of theirs.

Non-goals: new walk rules; a full interior; walking any other ship
differently. Anti-goals: a slide you can ride (scenery only), a scene over
the Icon's ceiling while walking, rooms that cost more than the templates
give for free.

### Approach

The existing walk kit, as the Poseidon and the Normandie were added: a
deck map per hull in `lib/shipwreck/walk/` (`iconDecks.ts` shared by the
Icon and the Legend by reference, as the Olympic shares the Titanic's;
`wonderDecks.ts`), registered in `SHIP_WALKS` with spots. The numbers the
recipe draws and the map walks move into `lib/shipwreck/ships/iconLayout.ts`
and `wonderLayout.ts` (as `concordiaLayout.ts`: `lib` never imports
`components`), read by both. Finds in `lib/shipwreck/dive/finds.ts` keyed
by ship. Rejected: a generic "cruise deck" map generated from the recipe
(every other ship's map is hand-checked against its recipe; a generator
is a bigger, riskier change for three ships).

### Rulings

- **RB1 Icon and Legend walk (one map, sisters).** The open top decks as
  her recipe draws them: deck 16 (z 58.25) round the pool-deck house (the
  6 m strips each side, sea rails outboard), up stairs to the house roof
  (deck 18, z 63.95: the pools, hot tubs and loungers, the twin funnels'
  feet and the radomes as blockers), aft on deck 16 into the water park
  (x −150..−106: the slide towers, the lowest coils and Thrill Island's
  legs as blockers; scenery, never a ride) and onto the stern towers' tops
  (the FlowRider and the pool), forward on deck 16 to the AquaDome's foot.
  Spawn on the house roof by the big pool. Side rails over lower decks are
  walls; over the sea they are sea rails (jump over). The Legend's walk is
  the Icon's by reference (her `ship` field "icon"; borrowed as the
  Olympic's).
- **RB2 Wonder walk.** Central Park on deck 8 (z 39.95, x −40..48, the
  slot |y| < 9): the path, the hedges and the tree trunks as blockers;
  steps down 2.9 m at the arch (x −43) to the Boardwalk on deck 7's top
  (z 37.05, x −150..−43): the carousel and the stalls as blockers, the shop
  fronts as walls; aft down the AquaTheater's seat rows (a stair per step
  or one stair, z 37.05 → 31.25) to the pool's surround (the pool and the
  dive towers blockers). Spawn in Central Park. The tower tops (deck 16
  and the house roofs, the zip line's platforms) are walked if they come
  cheap from the same layout numbers; otherwise a follow-up. The data's
  `CENTRAL_PARK.toX` (64) and `BOARDWALK.deck` ("6") follow the model
  (48, the top of deck 7): the model is what the kid sees.
- **RB3 No rooms in this release.** The AquaDome's floor is deck 13 (z
  49.7), three decks under deck 16, with decks 13–15 running into it; a
  room there needs those tiers cut back and a teardrop dome in the room
  kit (it draws only ellipses). The Wonder's Royal Promenade needs a deck
  room inside her lower box. Both are follow-ups; the cost table gets a
  row only when rooms land.
- **RB4 Lean and the wave.** They play any story, the Poseidon's wave
  included, so the deck flags are the Poseidon's: walking ends at 30° of
  heel.
- **RB5 Jump and boats.** Jumping over a sea rail works as on every ship
  (the kit). Boarding: the boat recess on deck 5 leaves about 2.05 m (the
  Icon) and 1.65 m (the Wonder) between the boats and the recess wall,
  enough for a walker (0.3 m body), so each gets a boat-deck promenade each
  side with stair towers from the top decks (the Concordia's pattern:
  `boatDeck`, `boatBlockers`, doors in the recess wall) and boarding by
  `boatSpot`, if the kit takes it as is; otherwise a follow-up. No recess
  is deepened (that would change her look).
- **RB6 Dive finds.** Four each, of their own, in any wreck that sinks
  them (Like the …, Surprise! or What if): the Icon — her name on the bow,
  the AquaDome, the water park's slides, a pod's propeller; the Legend —
  her own name, her own-coloured slides, the AquaDome (Pearl 2.0 lights),
  a pod; the Wonder — her name, the Ultimate Abyss, the AquaTheater's
  diving towers, a pod. Positions from their recipes (`findsInModel`);
  facts in plain words, sources below. The rule that a no-wreck ship has
  no finds (`dive/__tests__/data.test.ts`) changes to "a no-wreck ship's
  finds are her own, never her story's".
- **RB7 Words, analytics, save.** No schema change: walk and dive are
  camera ids already counted by `shipwreck_camera`; the ship enum already
  holds all three. The save does not change.
- **RB8 Release.** 1.42.0 (minor), one changelog entry.

### Sources (Release B)

- Icon class: Wikipedia, "Icon of the Seas":
  https://en.wikipedia.org/wiki/Icon_of_the_Seas ; Baird Maritime, "Vessel
  review: Icon of the Seas":
  https://www.bairdmaritime.com/passenger/cruise/vessel-review-icon-of-the-seas-royal-caribbeans-newest-lng-powered-ship-can-house-5600-guests
- Legend: Royal Caribbean Blog, "How is Legend of the Seas different":
  https://www.royalcaribbeanblog.com/2026/07/06/how-legend-of-the-seas-different-icon-and-star-of-the-seas
- Wonder: Wikipedia, "Wonder of the Seas":
  https://en.wikipedia.org/wiki/Wonder_of_the_Seas ; Royal Caribbean Blog,
  "Wonder of the Seas": https://royalcaribbeanblog.com/wonder-of-the-seas ;
  Cruise Industry News (AquaTheater):
  https://cruiseindustrynews.com/cruise-news/2021/02/sneak-peek-at-aquatheater-on-wonder-of-the-seas/

### Left to the builder

Outline points, stair places, blocker sizes, spot names and icons (from
the kit's set), each find's words, and whether the Wonder's tower tops and
the boat promenades come cheap enough for this release.
