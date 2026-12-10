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

## Release B

Written when Release A is live.
