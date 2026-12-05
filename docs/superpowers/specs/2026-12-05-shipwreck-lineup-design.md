# Shipwreck: Line them up

Date: 2026-12-05. Status: built (1.30.0); rulings made without a Q&A
(Gentry asked for none).

## Why

Gentry's sons (about 6 and 8, on an iPad mini 6) want to compare the ships'
sizes: which is the biggest, how big is "big", how a liner compares with
things they know. Gentry said they "def want" it. The game cares about
realism, so the sizes must be true and the words plain and honest.

## Goals

- Every ship in the registry (`SHIP_IDS`), side by side at true scale, from
  the ship data. A new ship (the RMS Olympic is being added in another lane)
  appears with no change here.
- Familiar landmarks at the same scale, with sourced sizes.
- Drag and pinch along the row; tap anything for its name, its size in
  plain words, and a comparison ("almost 3 football fields").
- "Stand them up": each ship on her stern beside the Empire State Building.
- Smooth on an iPad mini 6 with every hull on screen.
- One small, tidy way in from the title screen.

## Non-goals

- No new ship data, no sim, no sound in this view.
- No analytics event in this release (optional per the brief; follow-up).
- No liveries in the row: each ship wears her own real paint.

## Anti-goals

- Wrong or "rounded up for drama" sizes.
- A cluttered title screen (1.25.0 tidied it).
- A second WebGL context alive beside the night scene on an iPad.

## Approaches considered

1. **3D, the game's own models at the low tier, orthographic camera
   (picked).** The ships look like the ones the boys play with. Measured on
   the model viewer (`?model`, low tier): 9 to 20 draw calls and 21k to 90k
   triangles per ship; all seven together about 90 calls and 460k
   triangles, no shadows. An orthographic camera keeps every length exact
   wherever it sits on screen.
2. **2D SVG side profiles** (the title chips' `ShipPicture`, scaled up).
   Cheapest and crisp, but flat and unlike the ships in the game; the
   landmarks would be clip-art.
3. **3D with a perspective camera.** Prettier depth, but nearer things look
   bigger: dishonest for a size comparison. Rejected.

## Rulings

- **R1. 3D at the low tier, orthographic.** The real models
  (`createTitanicModel(spec, { quality: "low" })`), no shadows, no bloom,
  `frameloop="demand"` (a still picture costs nothing; it draws only when
  the view moves or the ships stand up). Built one ship per frame so they
  pop into the row and the first frame is quick.
- **R2. Camera 10° above broadside, from her starboard side, bow to the
  right.** Lengths along the row are exact; heights read 1.5% short
  (cos 10°), the same for every ship and landmark, so all heights still
  compare exactly with each other. The small tilt shows the decks and the
  football field as a field, not a line.
- **R3. The row, left to right:** on land, the football field, the school
  bus and the Empire State Building at the water's edge; in the sea, the
  blue whale, then every ship from longest to shortest (ties keep the
  registry order). Longest first puts the biggest ships next to the
  skyscraper, which is what "Stand them up" compares. Ships float at their
  own draught, so the water hides as much of each hull as it really
  would; the sea's front is see-through, so the hull below the waterline
  still shows.
- **R4. Landmarks (sources):**
  - Empire State Building: 381 m (1,250 ft) to the roof, 443 m (1,454 ft)
    to the tip of the mast (esbnyc.com, Facts & Figures). The shape is
    simplified (base, shaft, setbacks, mast); the heights are true.
  - American football field: 360 ft x 160 ft (109.7 m x 48.8 m) with end
    zones; 100 yards (91.4 m) goal line to goal line; goalposts on the end
    lines, crossbar 10 ft, uprights 35 ft above it (NFL Rulebook, Rule 1).
    Comparisons use the 100 yards, as people mean by "a football field".
  - School bus: a full-size Type C (71 passengers), about 12.1 m (476 in)
    long, 3.1 m tall (Florida DOE school bus specifications).
  - Blue whale: about 30 m (98 ft), the longest reliably measured (29.9 m;
    Britannica, NOAA Fisheries gives "up to" figures near 100 ft). The card
    says "the biggest blue whales grow this long", not that every blue
    whale is 30 m.
- **R5. Stand them up: yes.** It earns its place: the Empire State
  Building is the classic Titanic comparison and nothing else shows a
  ship's length as a height a child knows. One button toggles; every ship
  turns up on her stern (staggered, about a second) and slides to stand in
  a row beside the skyscraper, tallest nearest, decks toward it. Reduced
  motion: no animation, they are simply standing. Only ships stand; the
  landmarks stay as they are.
- **R6. Moving around:** drag to slide along the row (and up and down
  when zoomed in), pinch or mouse wheel to zoom, from the whole row down
  to about 40 m across. A "See them all" button frames everything again.
  The view never leaves the row, and the row is framed between the top bar
  and the bottom dock. A wide screen opens on the whole row; an upright
  iPad or a phone would see it as a thin strip, so it opens closer, by the
  skyscraper, the row's full height in view, and the child drags along.
- **R7. Tapping:** a tap (moved under 10 px) picks the ship or landmark
  under the finger from its box in the layout (pure maths, no raycast). A
  card shows its name, its size in metres and feet, and one or two
  comparisons in words, under the top bar (the row sits low, so the card
  never hides what was tapped). Tap empty sky or the card's close button
  to close. Names float over anything big enough on screen to carry one and
  never overlap (the bigger thing keeps its name). While the ships turn,
  names hide and taps wait, so nothing points at empty sea.
- **R8. Words:** metres first, feet in brackets ("269 metres (883 feet)
  long"). Comparisons round to the nearest half, said the way a child
  would hear them: "as long as 3", "almost 3", "a bit more than 2 and a
  half". Ships compare with football fields and school buses; standing,
  the card says how tall she would stand and the skyscraper's roof height.
  The Poseidon is made up (a film's ship): her card says so and that her
  size is the game's.
- **R9. Scale bar:** a ruler in the corner (10, 20, 50, 100, 200, 500 m or
  1 km, whichever fits) so the picture itself is honest at any zoom.
- **R10. Way in:** one small "Line up" pill in the title's top band, on the
  left, balancing "What's new" on the right (same size and style). Nothing
  added to the bottom dock.
- **R11. One WebGL context at a time:** the night scene is unmounted while
  the line-up is open and mounts again on the way back (the title's
  preview restarts, as after a reload). The line-up never sits beside it.
- **R12. Light and dark:** light mode is a pale day sky with full sun;
  dark mode is a deep dusk sky with softer light and the ships' windows
  lit. Labels and the scale bar switch colour with it; the dark glass
  panels read on both, as elsewhere in the game.
- **R13. Draw-call budget:** e2e checks the whole row (both modes) under
  160 draw calls through a test hook. Off-screen ships are culled by
  three.js when zoomed in.
- **R14. Analytics:** none this release.
- **R15. Version:** a minor bump (next free minor above origin/main) with
  a plain changelog entry.

## Constraints

- Static export, Safari 15 (compat helpers, no newer APIs), GameShell,
  safe areas (`SAFE_*`), 64 px targets where a child taps, no hover, no
  page scroll at 744, 1133 and 390 px.
- `public/shipwreck-sw.js` is generated; never edited by hand.

## Shape of the code

- `lib/shipwreck/lineup/landmarks.ts`: the landmarks' sizes and sources.
- `lib/shipwreck/lineup/layout.ts`: items from `SHIP_IDS` and the
  landmarks, their boxes lying and standing, the row's bounds, hit test.
- `lib/shipwreck/lineup/view.ts`: the orthographic view (centre, half
  width), screen to world, pan, zoom about a point, clamping, fit, scale bar.
- `lib/shipwreck/lineup/words.ts`: the card's words.
- `components/shipwreck/lineup/LineUp.tsx`: the screen (buttons, card,
  labels, scale bar, gestures) over `LineUpScene.tsx` (the canvas, models,
  landmark meshes from `landmarkMeshes.ts`, water, land, light).
- `TitleScreen.tsx`: `onLineUp` and the pill. `Shipwreck.tsx`: a `lineup`
  screen.
- Test hooks: `window.__shipwreckLineup` (dev and e2e builds only).

## Left to the builder

- Exact colours, label sizes, the ESB's setback proportions, the whale's
  shape, the animation's easing.

## Addendum: paints in the line-up (1.31)

The boys asked to change the ships' colours in the row. Rulings:

- **P1. Where:** her card. Tapping a ship opens her card as before; under
  her words sit her paints, the game's paint tray rows (`PaintRows`, lifted
  out of `LiveryButton.tsx`): real paints by the anchor, fun ones by the
  sparkle, 56 px chips (the tray's size), the one she wears outlined, and
  what a tapped paint is. Landmarks have no paints.
- **P2. At once:** a chip repaints her in the row on that tap
  (`handles.setLivery`, a copy of colours, never a rebuild). The card stays
  open to try another. The scene draws one frame per change and none
  otherwise.
- **P3. One paint per ship:** the line-up reads and writes the save's
  `liveryByShip`, the same paint the game's brush sets. Picking one in the
  line-up repaints her in the game too, and the line-up starts each ship
  in the paint the save gave her (an unknown id, or none: her real paint).
  The save's shape is unchanged: no migration.
- **P4. Lazy:** a fun paint is made the first time a ship wears it (at her
  build if the save already has her in it), as in the game. On the low
  tier that costs a few ms (a first tap and a repeat tap measured the same
  in e2e), so the line-up does not warm paints up front. Five ships in fun
  paints draw 96 calls with the whole row in view (budget 160).
- **P5. Short screens:** on a phone on its side (`short:`) her words and
  her paints sit side by side so every paint shows; elsewhere the card is
  30 rem wide. It never runs under the bottom dock: past that its insides
  scroll and the cross stays put. Tapping the paint she already wears
  saves nothing.
- **P6. Analytics:** none (as for the game's brush, R27).
