# Shipwreck: Dive the wreck

Date: 2026-12-05. Status: built for 1.33.0 (PR open); approved for build (no Q&A by request); rulings made without a Q&A (Gentry asked
for none). Branch `feat/shipwreck-dive`, on top of 1.30.0 ("Line them up").

## Why

Gentry's sons (about 6 and 8, on an iPad mini 6) always want more, and
Gentry picked this as the next big feature: once a ship is on the bottom,
take a little submarine with a searchlight down to her, explore her and find
real things. Realism is the game's rule, so the dive must be as honest as
the sinking: she lies where the run put her, the deep is as dark as it
really is, the life is what really lives there, and every object is a real
one, placed where it really lies, with one sourced fact.

## Goals

- A dive after any run that leaves her on the bottom: her own story, any
  What if, any crossover ("any ship in any wreck"). Where she lies, how she
  lies, broken or whole, and how deep, all come from that run's last frame.
- The deep feels real: darkness that grows with depth, the searchlight the
  main light, green coastal murk against abyssal black, an aged wreck (rust,
  rusticles on deep old wrecks, sediment, growth), sea life that fits the
  depth, a few sourced touches (nets on the Lusitania).
- Things to find: a short sourced list per ship, placed where they lie,
  found by lighting them up close; glow, a small card, one fact; saved per
  ship.
- Calm controls a 6-year-old can use: the walk joystick and drag-to-look, up
  and down buttons, a searchlight that follows the look, gentle collisions, a
  slow sub. No timer, no fail state, no scares.
- One clear way in ("Dive to her" on the end card), one small one in the
  scene; the title screen and the top bar stay as they are.
- Smooth on an iPad mini 6: the fog lets us cut draw distance.
- New ships add data only (the Olympic lane will add hers).

## Non-goals

- No dive into her interiors (the sub stays outside the hull; walk mode
  already does rooms).
- No new sim physics; no change to any run's track (the golden tests pin
  them).
- No per-find analytics.
- No collecting, scoring or rewards beyond the found list and its glow.

## Anti-goals

- Human remains, bodies, shoes, skeletons, anything grim or scary: never.
  (Shoes are a well-known Titanic debris-field sight; they are left out on
  purpose because of what they mean.)
- Jump scares, sudden noises, creatures lunging at the window, an oxygen
  timer, warnings, a fail state.
- A wreck that does not match the run the player just watched.
- Made-up objects presented as real, or real ones placed where they are not.
- Clutter on the title screen or the top bar.

## Approaches considered

1. **Dive inside the night scene, at the run's last frame (picked).** The
   same `<Canvas>`, the same posed models (`ShipRig` poses them from the
   track at `t = endT`), the same floor (`floorAt`) and the existing
   under-water fog and submersible lamp; a new `dive` camera like `walk`.
   She lies exactly where the run put her for free, crossovers and
   What-ifs included; no second WebGL context; no model rebuild on the way
   in or out.
2. **A separate dive scene** (its own Canvas, rebuilding the models posed
   from the end frame). Clean separation, a free hand with lighting, but a
   rebuild on the iPad (the README warns of 60–75 ms per model there), a
   second context or a scene swap (the line-up already has to swap), and a
   copy of the posing, floor and break logic that can drift from the run.
3. **A canned seabed per ship** (fixed poses from the surveys). Easy to make
   pretty, but it breaks "where she lies is where the run put her" and
   crossovers. Rejected.

## Rulings

(Numbered for the PR. Each one says what was decided and why.)

- **R1. The dive lives in the night scene at the run's end.** Approach 1.
  Playback stays paused at the end (`t` = the end of the story); a new
  camera `"dive"` (added to `CAMERA_IDS`) is driven by a `DiveRunner` like
  `WalkRunner`, and `CameraRig` stands the camera at its eyes exactly as it
  does for `walk`. The Hud's camera picker (which lists `CAMERA_IDS`)
  leaves `dive` out: the dive is reached only by its own buttons, and the
  saved `settings.camera` never restores it.
- **R2. Who can dive.** A run can be dived once it is done and her outcome
  is `sank` (every part on the floor) or `aground` (resting on the bottom,
  part of her out of the water: the Concordia). `floated` and `capsized`
  (afloat at the end) get no dive and no button. So a ship that does not
  sink in a story (the Olympic in her own, any What if that floats) never
  offers one. One function, `canDive(track, done)`, decides; every button
  uses it. It reads the sim's `track.outcome` (`sank` | `floated` |
  `aground` | `capsized`), not the story's `OutcomeId`: a broken wreck is
  `sank` there (`broke-in-two` is only the end card's word for it). The
  Poseidon's real run floats keel up and then sinks (`sank`, keel up on
  the 4,000 m floor), so she dives; a What if that leaves her afloat keel
  up at her end (`capsized`) does not.
- **R3. The run is the truth.** The wreck in the dive is the run's last
  frame: each part's pose, the break (`breakX`), the floor. Her real run
  matches the surveyed wreck wherever the sim already does (it does for the
  lie of every ship: see "Each wreck"), and where it does not (the
  Titanic's halves land about 780 m apart against the real 600 m; the
  Fitzgerald's sections about 15 m apart at their origins against 52 m
  at their closest) the dive keeps the run's lie, because the player just
  watched them land there, and the card gives the real figure. Moving them
  would mean changing the sim, which the golden tests freeze (Known limits).
- **R4. The finds belong to the hull, the water to the story.** What is on
  her (her name, bell, telemotor, anchors, propellers) is her own ship's
  list, placed in her ship frame and carried by whichever part holds that
  x. The site is keyed by `storyIdOf(spec)` (the story she played; her own
  id when she played her own). What is around her (darkness, colour,
  visibility, life, nets,
  sediment colour, age) is her story's site: a Titanic sunk in the
  Lusitania's story lies in 93 m of green Celtic Sea with conger eels and
  nets over her, not in the abyss. Debris-field finds (china, coal, boilers)
  exist only if her run broke her (they lie between her parts); a whole
  wreck shows the finds on her hull only.
- **R5. Her age is her story's.** The wreck looks as old as the story's own
  wreck is today (the Titanic's site: 114 years at 3,800 m, rusticles; the
  Concordia's: as she lay in 2012–2014, two years of algae, no rust). A
  crossover hull in that story gets the same age. Shown by one 0..1 "age"
  per site plus flags (rusticles yes or no, growth kind).
- **R6. The Concordia is dived as she lay, 2012–2014.** She was refloated
  in 2014 and towed to Genoa to be scrapped, so no wreck is there today.
  The honest dive is the one the salvage divers made: her run's `aground`
  rest on the rocks off Giglio, half out of the water, in clear water over
  the seagrass. Her intro line and every card say so ("She was lifted and
  taken away in 2014. This is how she lay before that."). The sub cannot
  surface beside her (it stays at least 2 m under the sea).
- **R7. The Poseidon is made up.** Her dive is her run's keel-up wreck on
  the floor where her story puts her; her finds are things a liner like her
  would carry (her name, her propellers, which face up on a keel-up wreck,
  her rudder, her bell), and her cards say she is a made-up ship from a
  story. No made-up "real facts". Her site is her story's: the open sea
  where the film sets her loss, 4,000 m of black water (her spec's
  `seaDepthM`), age as her story's (the film's 1972).
- **R8. Ships with no wreck in real life.** The Olympic survived and was
  scrapped (1935–37): in her own story she floats, so no dive (R2). In
  another ship's story she can sink; she then gets her own finds list
  (her hull is the Titanic's: her name, telemotor, anchors, whistles,
  propellers, placed on her model). Added by whichever lane merges second.
- **R9. First person from the sub, with a window rim.** The camera is the
  sub's eyes; the DOM draws a thin round viewport rim at the screen edge
  (no pointer events) so it reads as "inside a little sub". A third-person
  sub would need a chase camera that keeps out of a wreck on her side, a
  sub model and a lot more draw calls for less to see. (Follow-up: show
  the sub from outside on the way down.)
- **R10. The way down is a short lead-in, honest about the real time.** On
  "Dive to her" the sub starts 60 m above the spot it will arrive at and
  sinks to it in about 6 s, the depth gauge counting up, the water going
  from the site's surface colour to its deep colour; a line under the
  gauge gives the real trip, worked out from the site's real depth at
  Alvin's 30–40 m a minute (WHOI) and rounded kindly ("The real trip down
  takes about 2 hours." for the Titanic, "about 3 minutes" for the
  Lusitania). It ends `clamp(0.6 × site visibility, 6, 25)` m off the bow
  (or the bow part), level with her upper deck, looking at her, so the
  first view shows her, not black fog (ruling, Task 7: the Titanic's 20 m
  visibility put a 25 m arrival in 95% fog). R31's Go stops stand off
  their parts the same way. Tap anywhere to skip.
- **R11. The sub's pace.** Full speed 1.0 m/s ahead (2 knots, Alvin's
  top speed; she cruises at 0.5 knot [WHOI FAQ]), 0.6 m/s sideways,
  0.5 m/s up and down, eased in and out over about 0.8 s so it drifts to a
  stop like a sub. Turn and tilt from the drag as walking
  (`WALK_TURN_PER_PX`), pitch limited to ±70°. Getting round a long wreck is
  R31's job, not a faster sub.
- **R12. Collisions are soft.** The sub is a 1.5 m sphere. It is pushed
  out of each part's hull (her stations' half-breadth at the sub's height,
  in that part's frame, so a wreck on her side works) and her
  superstructure boxes, and kept 1.5 m over the floor (`floorAt`) and 2 m
  under the sea. Pushing slides along her; a bump plays a soft thud at most
  once a second. No shake, no damage.
- **R13. The searchlight is the main light.** A spot on the sub (the scene's
  existing `submersible-lamp`, re-aimed) points where the camera looks;
  its reach and the fog come from the site and the depth (below). A faint
  cone of light in the water (one additive mesh) shows the beam. Ambient
  light falls with depth: sunlit green near 30 m, a dim green-blue glow at
  90–120 m, nothing past 200 m except a whisper of fill so a child can see
  the window rim and the lit wreck reads against black.
- **R14. Darkness and murk per site, by depth.** One pure function
  `diveWater(site, depthM)` gives the fog colour and density, the ambient
  level, the sun's share, the lamp's power and reach and the visibility in
  metres. Coastal sites (Lusitania, Britannic, Carpathia, Concordia) are
  green or blue and murky with some daylight left; the Fitzgerald's Lake
  Superior is cold, clear and black (good visibility in the lamp, no light
  from above at 160 m); the abyss (Titanic, Poseidon) is black with marine
  snow. Visibility drives the draw distance (R20).
- **R15. Marine snow.** A few hundred drifting specks around the sub (one
  `Points` draw), lit only near the lamp: the strongest "you are deep"
  cue there is, and nearly free.
- **R16. Sea life fits the depth and the place.** From the site's list:
  schools and single fish (instanced, two simple low-poly fish shapes, one
  draw each), anemones and growth on the hull (instanced on her upward
  faces), and floor creatures. Shallow wrecks are busy (the Lusitania and
  the Britannic: shoals, anemones, congers); the Fitzgerald is almost bare;
  the abyss has a rattail or two, squat lobsters and brittle stars. Fish
  never swim at the window fast; they drift and turn away from the light.
- **R17. Nets where they are sourced.** The Lusitania is draped in lost
  fishing nets (sourced); a few net meshes hang over her upper side. No
  other ship gets nets unless a source says so.
- **R18. The aged look.** A shared "wreck" chunk in the model's materials
  (the existing `onBeforeCompile` chain), a uniform `uWreck` 0..1 that is 0
  everywhere outside the dive, so no other scene changes and nothing
  recompiles on the way in: rust and dark streaks mixed by a cheap noise,
  sediment on faces that point up (in earth space, so it follows how she
  lies), lit panes off. Rusticles (deep, old sites only) are instanced thin
  cones hanging from her lower edges and rails (one draw). The site's age
  sets the amounts.
- **R19. Fallen decks where the run broke her.** At each torn end, a heap of
  torn plating and fallen deck sits on the floor (a few instanced plates,
  one draw), and the debris field between the parts (coal, plates, small
  china pieces, the boilers if her data has them) is scattered along the
  line between her parts by a seeded rule (instanced, one or two draws).
  A whole wreck gets neither. (The model's tear already opens the decks at
  the break.)
- **R20. Draw distance from the fog.** While diving, the camera's far plane
  is the site's visibility times 3 (at least 120 m), and the sky, the sea
  surface's reflection and anything beyond are not drawn (their objects'
  `visible` toggled, never unmounted, so nothing rebuilds); the fog hides
  the cut. Budgeted in `e2e/perf-budget.json` (new dive scenes, below).
- **R21. Finding things.** A find is found when it is within its range
  (12 m, or less in murky water: never more than the visibility) and inside
  the searchlight's cone (20° of the look) for half a second. Before that
  an unfound find gives a faint glint when the lamp is on it, so a child
  can spot it. On finding: it glows softly (a pulse, then a steady glow),
  a chime plays, and a card slides up with its name, one plain line and one
  real fact; it stays until tapped away or the sub moves on 20 m. Found
  finds keep their glow on later dives.
- **R22. The sonar.** A round sonar button pings (a soft ping) and shows an
  arrow on the window rim toward the nearest unfound find on this wreck,
  with how far it is ("40 m"), for 4 s. It is the way across the Titanic's
  long gap between her halves without a map. With everything found it says
  "You found them all!".
- **R23. The HUD.** Over the view, padded by the safe areas: Back up (top
  left, returns to where you were), the depth gauge (top centre: "93 m"),
  the found count (top right: "★ 2 of 6", tap for the list: found ones
  named, the rest "?"), the joystick (bottom left), the sonar and the up
  and down buttons (bottom right, 64 px). The night's Hud (timeline,
  speed, top bar) is hidden while diving.
- **R24. Ways in.** "Dive to her" on the end card, the first button when
  she is on the bottom ("Look at the wreck" stays, second). After "Look at
  the wreck" a round Dive button sits on the right rail where the Walk
  button sits (the Walk button is not shown once the story is over and she
  rests on the floor; walking her deck under 93 m of water is not a walk).
  Nothing on the title screen or the top bar.
- **R25. Leaving returns you to where you were.** Back up from a dive
  started on the end card shows the end card again; from the rail button,
  the free camera at the wreck view. Playback stays paused at the end
  throughout.
- **R26. The save goes to v2.** `ShipwreckSave.v` becomes 2 and gains
  `found?: Partial<Record<ShipId, string[]>>` (find ids per ship, each
  `^[a-z0-9-]{1,48}$`, at most 32 per ship, no duplicates; unknown ids are
  kept: whether a ship has them is the game's to check). A v1 save is
  migrated on load by adding nothing (its fields are all still valid) and
  written back as v2. Why a version bump and not just an optional field: an
  older build (another tab, or a cached page) reads unknown fields away and
  writes back, which would silently lose found items; it reads `v > 1` as
  newer and never overwrites it, so the finds are safe. Unreadable saves,
  backups and the newer-build rule are unchanged. Found items are written
  the moment they are found (`persist`).
- **R27. Analytics: one enum value.** A dive counts as `shipwreck_camera
{ camera: "dive" }` (the schema's camera list is `CAMERA_IDS`; the rules
  and the rules tests take the new value; the dashboard reads the schema).
  No per-find event: it would need every find id as an enum in the rules,
  for little use.
- **R28. Sound.** On the night's buses, through `useResilientAudio`: a low
  under-water hum (filtered noise), the sub's motor (a soft tone whose
  pitch and level follow its speed), the sonar ping, a gentle chime on a
  find and a soft thud on a bump. All well under 0.2 gain, rate-limited,
  silent when sound is off. No music, no alarms.
- **R29. Reduced motion.** No camera drift or bob, no glow pulse (a steady
  glow), the card fades instead of sliding, the lead-in is a quick fade.
- **R30. Test hooks.** `startDive()`, `leaveDive()`, `setDiveInput(forward,
strafe, rise)`, `placeDive(x, y, z, yaw, pitch)` (earth frame),
  `getDive()` (position, depth, site, visibility, found ids, nearest unfound
  and its distance, whether diving), through `createTestHooks` as the
  rest.
- **R31. Places to go.** The found list also lists the wreck's parts (Bow,
  Stern, Debris field, or Wreck for a whole one) with a Go button: a short
  dark fade and the sub is at that part's arrival point (as R10's end,
  for that part), with a line saying how long it would really take at full
  speed ("About 13 minutes at full speed."). It is how a child gets across
  the Titanic's gap without a long, dull drive; the sonar (R22) still
  points the way for anyone who wants to drive it.
- **R32. Look, never take.** Nothing is ever picked up or raised: finding
  is seeing, and the card says what it is. The wrecks are protected (the
  Lusitania by Ireland's National Monuments Service, the Britannic by
  Greek law, the Fitzgerald by the Ontario Heritage Act), and the copy
  says so where it fits.
- **R33. Recovered objects are not placed as if still there.** The
  Titanic's crow's-nest bell (raised 1987) and whistle (1993), the
  Lusitania's three raised propellers (1982), her bow anchors and bridge
  telegraphs, the Britannic's bell (2025) and the Fitzgerald's bell (1995)
  are not finds where they once lay. Where a copy or the rest still lies
  there (the Fitzgerald's copy bell on her pilothouse roof, the
  Lusitania's last propeller and her anchor chain), that is the find, and
  its card says where the rest went.
- **R34. Only sourced life and growth.** Each site's life list holds only
  what a source reports at that wreck (or, flagged in the data, in that
  water near it). The brief's "anemones on the Lusitania" is not in any
  source found, so she gets unnamed encrusting growth, small fish, her
  octopus by the whistle and a crab; no named anemones. Where nothing is
  reported (the Carpathia, the Britannic's species) the data uses generic
  "small fish" and says so in a comment. Estimated visibilities are
  marked as estimates in the data.

## How it fits together

### Data (`lib/shipwreck/dive/`, pure, no React or three.js)

- `types.ts`: `DiveSite` (per story id) and `DiveFind` (per ship id).
  - `DiveSite`: `place` (words: "off the Old Head of Kinsale, Ireland"),
    `realDepthM`, `water` (surface colour, deep colour, visibility m at the
    wreck, `lightGoneM` depth where daylight is gone), `age` 0..1,
    `rusticles` boolean, `growth` ("anemones" | "sparse" | "none" |
    "seagrass"), `sediment` colour, `life` (a short list: kind, count,
    where: "school" | "hull" | "floor"), `nets` (ship-frame spots, usually
    empty), `realTripDown` (words), `sources`.
  - `DiveFind`: `id`, `name`, `line` (what it is, plain words), `fact` (one
    real fact), `where`: `{ on: "hull", x, y, z }` (ship frame, the part
    holding x carries it) or `{ on: "debris", along, side }` (a share of
    the way from her stern part to her bow part, and metres to one side;
    only when broken) or `{ on: "floor", x, y }` (ship frame projected to
    the floor beside her: an anchor chain, a fallen funnel's spot),
    `look` (which marker model: "anchor" | "propeller" | "bell" | "wheel" |
    "whistle" | "cup" | "plate" | "porthole" | "boiler" | "name" | "rock"
    | "pellets" | "telegraph" | "davit" ...), `source`.
- `sites.ts`, `finds.ts`: the data, one entry per ship (below). A ship
  without an entry dives with a generic site (her story's depth, a plain
  dark sea) and no finds, so a new ship never breaks the dive.
- `lie.ts`: `canDive(track)`, `wreckOf(track, spec)` (each part's pose, its
  x extent after the break, the floor depth under her, her deepest point),
  `findPosition(find, lie)` (earth position or null: a debris find on a
  whole wreck, a hull find on a part that is not there), `arrival(lie)` (the
  lead-in's start and end).
- `water.ts`: `diveWater(site, depthM)`.
- `sub.ts`: `stepSub(state, input, dt, world)` (the eased motion, R11; the
  collisions, R12, reusing `walk/slope.ts`'s frames and the hull section
  logic beside `walk/swim.ts`'s), `inBeam(sub, point, range)`.
- `found.ts`: the finding rule (R21) and the sonar's nearest unfound (R22).

### Store and flow

- `playback.ts`: a `dive` slice (`off` | `down` (the lead-in) | `on`, a
  `seq`, and `from`: "end" | "wreck"), `startDive(from)` (no-op unless
  `canDive`), `leaveDive()`. Starting a dive leaves any walk, X-ray or
  place; seeking or a new run ends it.
- `Shipwreck.tsx`: the end card's `onDive`, the rail button, R25's return,
  the found list from the save, `persist` on each find.

### Scene (`components/shipwreck/scene/` and a new `dive/` folder)

- `DiveRunner.tsx`: reads `walkInput` plus the rise buttons, steps the sub
  in real time, writes `runtime.walker` (the eyes) and `runtime.dive` (the
  site, depth, visibility, lamp aim, found state for the markers).
- `CameraRig`: `dive` is handled with `walk` (eyes, no controls, no bounds),
  plus the far plane (R20).
- The four environments (night, afternoon, storm, Giglio) take their
  under-water fog, ambient and lamp from `diveWater` while `runtime.dive` is
  set; outside the dive nothing changes.
- `dive/MarineSnow.tsx`, `dive/SeaLife.tsx`, `dive/Nets.tsx`,
  `dive/Debris.tsx`, `dive/Rusticles.tsx`, `dive/FindMarkers.tsx`,
  `dive/LightCone.tsx`: each mounted only while diving, each one or two
  draws.
- The model's materials: the `uWreck` chunk (R18) in
  `components/shipwreck/model/materials.ts`.

### UI (`components/shipwreck/ui/`)

- `DiveHud.tsx` (R23), reusing `WalkJoystick` and `WalkLookLayer`; the up and
  down buttons write `diveInput.rise`; `DiveButton.tsx` (the rail);
  `FindCard.tsx`; the viewport rim. `EndCard` gains `onDive`.

### Sound

- `components/shipwreck/audio/`: dive beds and cues (R28), driven from
  `runtime.dive`.

## Performance

The iPad mini 6 holds the night scenes at about 40–90 draws and 90k–300k
triangles (`e2e/perf-budget.json`). The dive's view is a wreck in fog: the
far plane at 3× visibility (R20) drops the sky and the sea surface, and the
models stay as built. The dive adds at most: snow 1, light cone 1, fish 2,
growth 1, rusticles 1, nets 1, debris 2, markers about 6 (shared geometry,
one draw per marker kind present) — about 15 draws and under 40k triangles.
`e2e/perf.spec.ts` gets dive scenes (`shipwreck-dive-titanic-bow`,
`shipwreck-dive-lusitania`, `shipwreck-dive-fitzgerald`), the budget is
written with `PERF_UPDATE=1` and committed. The perf budget applies: the
dive scenes join it.

## Each wreck

The run's lie is her real run's last frame (`simulate(spec, spec.realNight)`,
checked 2026-12-05). Positions are given in words; the builder reads each
ship-frame point from her ship data, `lib/shipwreck/places.ts` and her
model recipe (bridge x, funnel x, deck heights, propeller and anchor
positions) and records it in the data with a comment. Every find's card
holds `name`, `line` and `fact`; facts below are the source's, to be put
in a 6–8-year-old's words. "W" is Wikipedia's "Wreck of the Titanic" etc.

### Titanic (site: North Atlantic, 3,800 m)

- **Run:** `sank`, broken at x = −27.1 m; stern upright (roll 2.9°), bow
  upright (pitch 4.7° bow down), about 780 m apart, on the flat 3,800 m
  floor.
- **Real:** two pieces about 600 m apart (630 m; NatGeo "about 0.5 km");
  bow upright, dug about 20 m into the mud to the base of her anchors;
  stern badly wrecked, decks pancaked; two debris fields 600–800 m long,
  about 5 km² [W "Wreck of the Titanic"; nationalgeographic.com
  titanic-lost-found].
- **Site:** no sunlight below about 1,000 m [NOAA light_travel]; near
  freezing (2–4 °C); age 1 (114 years), rusticles yes (about 650 t on the
  bow; microbes eat about 180 kg of her a day [W]); grey-brown sediment.
  Visibility in the lamp: 20 m (clear abyssal water; the limit is the
  lamp).
- **Life:** rattail fish (up to 0.9 m), white squat lobsters (more common
  on the wreck than nearby), brittle stars, sea cucumbers, a few anemones
  and starfish [W; discoverwildlife.com titanic-animals]. Floor and hull
  only, a handful each; no schools.
- **Finds:**
  1. `anchors` — her anchors at the tip of the bow, hull, low on the bow
     at the hawse pipes: "She hit the mud so hard she sank in right up to
     her anchors." [W]
  2. `telemotor` — the bronze telemotor (wheel stand) on her bridge, boat
     deck, bow part: "The wooden wheel is gone, eaten by sea creatures.
     Its bronze stand still stands where the wheel was."
     [oceanexplorer.noaa.gov titanic_collection]
  3. `foremast` — her foremast, fallen back across the forward well
     deck: "The lookouts' crow's nest was up this mast. Its bell was
     brought up in 1987 and is in a museum." [W; rmstitanicinc.com]
  4. `boilers` — debris, near the stern part's end (along ≈ 0.1): "Five
     of her giant boilers lie here, where she broke. They boiled water
     into steam to drive the ship." [W]
  5. `china` — debris, mid-field (along ≈ 0.5): "Plates and cups still lie
     on the sea floor, some of them the right way up." [rmstitanicinc.com;
     whoi.edu 1986-images-from-the-debris-field]
  6. `propellers` — the stern part's two wing propellers: "Two of her
     three giant propellers still stick out of the mud. The middle one is
     buried." [W]
- **Not used:** the crow's-nest bell and the whistle (raised, R33); her
  name (hidden under rusticles; only a forum source says letters were
  seen).

### Lusitania (site: Celtic Sea, 18 km off the Old Head of Kinsale, 93 m)

- **Run:** `sank`, whole, on her starboard side (roll 74.9°) at 93 m.
- **Real:** on her starboard side, collapsing onto herself, her breadth
  squashed to about half; all four funnels gone; boilers on their sides;
  bridge collapsed onto the seabed; counter stern gone [irishexaminer.com
  arid-41480002; advanceddivermagazine.com lusitania;
  tankedupmagazine.co.uk issue4]. (Some dive reports give her heel as
  30–40°; the game's survey rule rests her at 75°: Known limits.)
- **Site:** "very dark" at the wreck, visibility 3–8 m (about 5 m)
  [irishexaminer; m.blog.hu 2023 paper; tankedup; numa.net]; 10–12 °C;
  green-grey water (coastal water is green from plankton [UNESCO ocean
  literacy]); a little daylight left (1% at 100 m [NSF]). Age 0.95,
  rusticles no, growth: encrusting (unnamed). Nets: yes, lost fishing nets
  over her forecastle ("festooned", Ballard 1993 [pbs.org lostliners]) and
  a big pile at her stern [dvtenacious.com rms-lusitania].
- **Life:** small fish of various kinds over the wreck [numa.net], an
  octopus by her steam whistle and a crab in a pipe [dvtenacious], pollack
  (flagged: an angling-forum recap only).
- **Finds:**
  1. `propeller` — her last propeller, on her starboard (lower) side aft:
     "She had four propellers. Three were lifted out in 1982; one is in a
     museum in Liverpool. This one is still here." [irishexaminer;
     liverpoolmuseums.org.uk]
  2. `name` — her name on the bow (outline seen in 1993): "You can still
     trace the shape of her name on her bow." [pbs.org lostliners]
  3. `anchor-chain` — anchor chain and winch on her foredeck: "Each link
     of her anchor chain is bigger than your hand. Her anchors were taken
     away in the 1980s." [advanceddivermagazine; divernet.com
     the-shock-of-the-lusitania]
  4. `whistle` — her triple-chime whistle, half in the sand just aft of
     where the bridge was, on the floor on her lower side: "An octopus
     lives by her big whistle." [tankedup; dvtenacious]
  5. `boilers` — her boilers amidships, rolled on their sides (floor,
     under her middle): "Her boilers rolled over onto their sides."
     [irishexaminer; dvtenacious]
  6. `porthole` — a porthole on her upper (port) side aft of the first
     funnel's place [tankedup]: "Portholes were her round windows. Brass
     ones still shine in a diver's light."
- **Not used:** the three raised propellers, the anchors and the bridge
  telegraphs (R33).

### Britannic (site: Kea Channel, Greece, 120 m)

- **Run:** `sank`, whole, on her starboard side (roll 89.9°) at 120 m; the
  model's bent bow; funnels and foremast laid on the floor by
  `funnelWreck.ts` and `mastWreck.ts`.
- **Real:** on her starboard side on clean white sand, bow to the south,
  well preserved; the bow struck first and is heavily deformed; funnel 1 a
  few metres from the boat deck, 2–4 off the stern; found by Jacques
  Cousteau on 13 November 1975 [W "HMHS Britannic"; divernet.com
  project-britannic; divernet britannic-wreck-truth].
- **Site:** "muted but clear blue" [dan.org back-to-britannic]; the hull
  seen from about 20 m above [divernet project-britannic]: visibility
  20 m; a little blue daylight left; about 20 °C at the surface; protected
  by Greek law in a no-fishing marine area [visitgreece.gr]. Age 0.95,
  rusticles no, growth: encrusting, "covered in marine life" (no species
  named) [divessi.com diving-the-hmhs-britannic]; white sand.
- **Life:** generic small fish (no species list found: comment in data).
- **Finds:**
  1. `bow` — her crumpled bow: "Her nose hit the sea floor first and
     crumpled like a can." [divernet britannic-wreck-truth]
  2. `crows-nest` — the crow's nest on her bent foremast beside the wreck
     (floor, `mastWreck.ts`'s spot): "A lookout sat up here. Its bell lay
     just below it for over 100 years, and was lifted in 2025 for a museum
     in Greece." [W; archaeology.org 2025-09-22]
  3. `funnel` — funnel 1 on the sand by her boat deck (`funnelWreck.ts`'s
     spot): "Her giant funnels fell off and lie on the sand." [W]
  4. `propellers` — her three propellers at the stern: "Her three
     propellers are like Titanic's: she was built as Titanic's sister."
     [divessi; hydro-international.com ghostly-images]
  5. `telemotor` — her bridge's telemotor and telegraphs, filmed in 1998:
     "This stand held the steering wheel." [W]
  6. `plaque` — Cousteau's bronze plaque, on the way toward her bow:
     "A famous ocean explorer, Jacques Cousteau, found her in 1975."
     [divessi]
- **Not used:** the bell (raised 2025, R33).

### Edmund Fitzgerald (site: Lake Superior, 160 m)

- **Run:** `sank`, broken at x = 17.9 m; bow upright (roll 0.1°) in the
  clay, stern upside down (roll 180°), about 15 m apart at their origins.
- **Real:** bow about 84 m long, upright, driven into clay; stern about
  77 m, upside down, about 50° to the bow, 52 m away (1976; 78 m in
  1994); taconite and wreckage between; hatch covers 2 and 3 near the
  stern [W "SS Edmund Fitzgerald"]. Protected under the Ontario Heritage
  Act since 2006 [W].
- **Site:** fresh water, black below about 90 m, lamps only; 1–4 °C;
  clay "moonscape" [yahoo.com divers-tell-decades-ago-visits; earthsky.org].
  Visibility in the lamp: 15 m (estimate: dark but clear in the lights).
  Age 0.4 (51 years, cold fresh water), rusticles no, growth: none
  ("nothing's growing on it, or very little" [earthsky]); grey clay.
- **Life:** almost none: fish "scattered as the sub came in" [yahoo];
  a deepwater sculpin or two on the clay (Lake Superior's deep fish
  [usgs.gov lake-superior-fish-community-2019]; flagged: not reported at
  the wreck itself).
- **Finds:**
  1. `name` — her name on the bow: "Her name is painted big on her bow,
     still easy to read." [us-data.org USCG report]
  2. `bell` — the copy bell on her pilothouse roof: "Her real bell was
     brought up in 1995 and is in a museum at Whitefish Point. A copy was
     left here." [wxyz.com; ssedmundfitzgerald.org expeditions]
  3. `pilothouse` — her pilothouse windows: "The windows of her wheelhouse
     were still unbroken when divers saw them." [ssedmundfitzgerald.org]
  4. `taconite` — taconite pellets (debris, near the stern part): "She
     carried iron-ore marbles called taconite. Some spilled on the lake
     floor." [ssedmundfitzgerald.org; yahoo]
  5. `propeller` — her propeller and rudder on the upturned stern: "Her
     stern is upside down, so her propeller points up." [W]
  6. `hatch-cover` — a twisted hatch cover between the halves (debris,
     along ≈ 0.3): "Big lids like this one covered her cargo holds." [W]
- **Tone:** every card is calm; her intro line says she is protected and
  is a place to remember her crew (no inscription, no numbers).

### Carpathia (site: Celtic Sea, about 190 km west of Fastnet, 157 m)

- **Run:** `sank`, whole, upright (roll −4°, pitch 4.3° bow down), bow
  into the floor.
- **Real:** found 2000 (NUMA, Cussler), "standing upright and unbroken"
  [W "RMS Carpathia"; marinelink.com carpathias-confirmed]; one source
  (ShipwreckWorld) says the superstructure has collapsed, the bow is
  buried and bent, the stern on an even keel with propellers and rudder
  showing, many portholes intact, and "tons of fishing nets" (flagged:
  single source).
- **Site:** depth 514 ft ≈ 157 m [marinelink]; no visibility figure found:
  8 m (estimate, Celtic Sea offshore: clearer than the Lusitania's coast);
  age 0.95, rusticles no, growth: encrusting; nets yes (flagged).
- **Life:** generic small fish (none reported: comment).
- **Finds:**
  1. `propeller` — a propeller at her stern, filmed in 2000: "She raced
     through the night to rescue 705 people from the Titanic's lifeboats." [marinelink; W] (Keep the "705" to the W figure.)
  2. `rudder` — her rudder at the stern: "Her rudder steered her." (single
     source: ShipwreckWorld, flagged in data)
  3. `winch` — cargo winches on her deck, filmed in 2000: "Winches lifted
     cargo in and out of her holds." [marinelink]
  4. `porthole` — one of her many intact portholes [shipwreckworld]:
     "Many of her round windows are still there."
- **Not used:** telegraphs, portholes and china raised in 2007 are not
  placed as loose objects (R33); the bell (never found).

### Costa Concordia (site: Giglio, Tuscany, 2012–2014; R6)

- **Run:** `aground`, on her starboard side (roll 65°), half out of the
  water, on the rocks; floor about 21 m under her.
- **Real:** heeled about 65–70° to starboard in about 20 m of water, bow
  and stern on two rock spurs, the bottom dropping to about 88 m a few
  metres away; a boulder lodged in the gash in her side; inside the
  Tuscan Archipelago National Park; parbuckled 16–17 September 2013,
  refloated 14 July 2014, scrapped in Genoa by 2017 [W "Costa Concordia
  disaster"; cbsnews.com fears-wrecked-cruise-ship;
  scientificamerican.com crippled-costa-concordia-upright].
- **Site:** clear blue Tyrrhenian water (no figure found outside her
  hull: visibility 20 m, estimate); the seabed Posidonia seagrass with
  noble pen shells (the existing Giglio shelf draws the seagrass); age
  0.05, rusticles no, growth: seagrass and a little algae.
- **Life:** Giglio's fish (morays, groupers in the rock cracks; flagged:
  island waters, not reported at the wreck [maregiglio.it]).
- **Finds:**
  1. `rock` — the boulder stuck in the gash in her side: "A piece of the
     rock she hit was still stuck in her side." [W]
  2. `name` — her name on the bow: "She was lifted and towed away in 2014.
     This is how she lay before that."
  3. `fan-mussel` — a fan mussel in the seagrass beside her: "Divers
     carried about 200 of these big shells to safety before she was
     moved." [W; nationalgeographic.com costa-concordia-seagrass]
  4. `ledge` — the rock spur under her, where the floor drops away: "She
     rested on a ledge. Just past it, the sea floor drops to about 88 m."
     [cbsnews]
- **Not used:** her bell (taken in 2012, never found); the chapel's statue
  (recovered).

### Poseidon (site: made up, 4,000 m; R7)

- **Run:** `sank` after floating keel up; keel up (roll 180°) on the
  4,000 m floor.
- **Real:** none. The 1972 film has her sailing New York to Athens when an
  undersea earthquake's wave turns her over; the 1969 novel has a
  Christmas cruise from Lisbon; neither gives a depth [W "The Poseidon
  Adventure (1972 film)", "(novel)"].
- **Site:** the abyss as the Titanic's, but age 0.3 (her story's 1972),
  rusticles no; a few deep-sea floor creatures (as the Titanic's site,
  marked "like the deep sea anywhere").
- **Finds (every card says she is made up, from a story):**
  1. `name` — her name on the bow (upside down).
  2. `propellers` — her propellers, facing up on a keel-up wreck.
  3. `rudder` — her rudder, up above her.
  4. `bell` — the bell a liner like her would carry, on her forecastle.

### Olympic (R8)

Real: scrapped at Jarrow (1935–37) and Inverkeithing (1937); no wreck
[ncl.ac.uk Highlights-TITANIC-and-OLYMPIC; W "Thos. W. Ward"]. Her own
story (the HMS Hawke, 1911, 1.32.0) floats, so no dive; a What if there,
or another ship's story, can sink her. Site (her story): the Solent off
Cowes, 20 m (her spec), green-brown inshore water, visibility 4 m
(wightspirit dive logs: 2–8 m inshore), congers, crabs, pollack and small
fish (same logs). Finds, on her hull only, at her sister's positions (her
model is the Titanic's recipe): `name`, `anchors`, `telemotor`,
`propellers`, `foremast`; every card says the real Olympic never sank
(Old Reliable, the Hawke crash mended with the Titanic's shaft, broken up
in 1935) [W "RMS Olympic"].

### Sources (URLs)

- https://en.wikipedia.org/wiki/Wreck_of_the_Titanic
- https://www.nationalgeographic.com/culture/topics/reference/titanic-lost-found/
- https://oceanservice.noaa.gov/facts/light_travel.html
- https://oceanexplorer.noaa.gov/gallery/cultural/titanic_collection.html
- https://rmstitanicinc.com/titanic-artifacts/
- https://www.whoi.edu/ocean-learning-hub/multimedia/1986-images-from-the-debris-field/
- https://www.discoverwildlife.com/animal-facts/marine-animals/titanic-animals
- https://www.irishexaminer.com/news/arid-41480002.html
- https://advanceddivermagazine.com/articles/lusitania/lusitania.html
- https://tankedupmagazine.co.uk/archive/issue4/lusitania/index.php
- https://dvtenacious.com/rms-lusitania/
- https://numa.net/2022/03/political-posturing-looms-after-lusitania-loss/
- https://www.pbs.org/lostliners/lusitania.html
- https://divernet.com/features/the-shock-of-the-lusitania/
- https://liverpoolmuseums.org.uk/artifact/port-side-propeller-4-bladed-and-cone-wreck-of-rms-lusitania
- https://en.wikipedia.org/wiki/HMHS_Britannic
- https://dan.org/alert-diver/article/back-to-britannic/
- https://divernet.com/scuba-diving/general-wrecks/project-britannic/
- https://divernet.com/scuba-news/wrecks/britannic-wreck-truth/
- https://www.divessi.com/en/blog/diving-the-hmhs-britannic-1517
- https://archaeology.org/news/2025/09/22/artifacts-from-wreck-of-titanics-sister-ship-recovered/
- https://www.hydro-international.com/content/article/ghostly-images-of-hmhs-britannic
- https://www.visitgreece.gr/en/experiences/activities/sport-activities/the-underwater-world-of-kea
- https://en.wikipedia.org/wiki/SS_Edmund_Fitzgerald
- https://www.yahoo.com/news/articles/divers-tell-decades-ago-visits-090436470.html
- https://earthsky.org/human-world/sinking-of-the-edmund-fitzgerald-never-gives-up-her-dead/
- https://ssedmundfitzgerald.org/expeditions
- https://www.wxyz.com/news/the-story-of-how-crews-worked-to-salvage-and-raise-the-edmund-fitzgeralds-200-pound-bronze-bell
- https://us-data.org/mi/glm/report/uscg/edmund-fitzgerald-1977/uscg-report-pp48.txt
- https://www.usgs.gov/publications/status-and-trends-lake-superior-fish-community-2019
- https://en.wikipedia.org/wiki/RMS_Carpathia
- https://www.marinelink.com/news/carpathias-confirmed319704
- https://www.shipwreckworld.com/maps/rms-carpathia
- https://en.wikipedia.org/wiki/Costa_Concordia_disaster
- https://www.cbsnews.com/news/fears-wrecked-cruise-ship-could-slip-underwater
- https://www.scientificamerican.com/article/crippled-costa-concordia-upright/
- https://www.nationalgeographic.com/adventure/article/1300919-costa-concordia-seagrass-italy-environment
- https://maregiglio.it/en/lily-island/lily-island-diving-paradise/
- https://en.wikipedia.org/wiki/The_Poseidon_Adventure_(1972_film)
- https://en.wikipedia.org/wiki/The_Poseidon_Adventure_(novel)
- https://www.ncl.ac.uk/mediav8/engineering/files/Highlights-TITANIC-and-OLYMPIC.pdf
- https://www.whoi.edu/what-we-do/explore/underwater-vehicles/hov-alvin/faqs/
- https://www.nsf.gov/science-matters/dive-research-worlds-ocean
- https://oceanliteracy.unesco.org/?p=1884
- https://en.wikipedia.org/wiki/RMS_Olympic
- https://wightspirit.co.uk/

## Known limits

- The Titanic's halves lie about 780 m apart in her real run (the 1.0
  sim's glide), the real wreck about 600 m. The goldens freeze her track;
  the dive keeps the run's lie (R3).
- The Fitzgerald's sections are about 15 m apart (origins) in her run,
  52 m at their closest in the real survey (R3).
- The Lusitania rests at 75° (the game's survey rule, 1.1); some dive
  reports give her heel as 30–40°. Sources differ; the run's lie stands.
- The Titanic's name is not a find: it is under rusticles.
- Not checked on an old iPad or old WebKit unless the PR says so.

## Left to the builder

- Marker shapes and exact glow look, the fish shapes, the sediment and rust
  noise, the cone's look, the exact HUD layout within R23, tuning numbers
  (within the rulings), the descent's exact curve.
