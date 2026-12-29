# Shipwreck: the dive's data and rules

Pure TypeScript (no React, no three.js): the sites, the finds, how the
run's wreck lies, and how the water looks. The scene, the HUD and the sub
build on these. The spec is
`docs/superpowers/specs/2026-12-05-shipwreck-dive-design.md` (rulings R2–R7,
R10, R13, R14, R31, R33, R34 and "Each wreck").

## Files

| File           | What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `types.ts`     | `DiveSite` (the water around a wreck, per story), `DiveFind` and `FindWhere` (a real thing on or by her, per ship), `FindLook`, `DiveLife` / `LifeKind`, `DiveWaterLook`, `V3` (walk's).                                                                                                                                                                                                                                                                                                                                                                                                   |
| `sites.ts`     | `DIVE_SITES` (one per story), `siteFor(story, depthM)` (plain dark water for a story without data), `realTripText(depthM)` (the real trip down at Alvin's 35 m a minute, rounded kindly), `DIVE_SOURCES` (every URL cited).                                                                                                                                                                                                                                                                                                                                                                |
| `finds.ts`     | `DIVE_FINDS` (one list per ship, the no-wreck giants' too), `findsFor(ship)` (empty for a ship without one). Each position has a comment saying which file and value it was read from.                                                                                                                                                                                                                                                                                                                                                                                                     |
| `lie.ts`       | `canDive(track, done, ram?)` (R2: done and `sank` or `aground`; a ram run's struck ship on the 20 m floor too, `ramFate` "floor"), `wreckLie(track, spec)` (the last frame's parts, their x extents after the break, the floor under her, her centre), `findPosition(find, lie, spec)` (earth, or null when it cannot be shown: out of the water, or a giant's find buried, `FIND_BURIED_M`; `findSpot` the same before the buried rule), `arrival(lie, spec, visibilityM)` (the lead-in, R10), `partArrivals` (R31's Go), `arrivalOffM` (how far off), `findUp` (which way a find faces). |
| `water.ts`     | `diveWater(site, depthM)` (R13, R14): fog colour and density, ambient, daylight, lamp power and reach, visibility.                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `sub.ts`       | The sub (R11, R12): `stepSub(state, input, dt, world, nowS)` (eased motion, soft collisions, `bumped` for the thud), `subWorld(lie, spec)` (her parts as `HullPiece`s with their x ranges and her superstructure, and `floorAt`), `subAt`, `subOverlapM`, `sectionHalfBreadth`, the `SUB_*` constants.                                                                                                                                                                                                                                                                                     |
| `found.ts`     | Finding things (R21): `findRange(visibility)`, `inBeam`, `createFindTracker` / `stepFinding` (held in the beam half a second; a find with `fromItsSide`, the $1 Yacht's windows, only from in front of it, not through her); the sonar (R22): `nearestUnfound`.                                                                                                                                                                                                                                                                                                                            |
| `fallen.ts`    | The scene's rule for what falls off her and lies on the floor (`fallenState`, `foremastLaysAt`, `funnelFallsAt`, `laysFunnelsOnFloor`, `FUNNEL_TOPPLE_S`, `FUNNEL_SINK_S`, `MAST_LAY_S`), shared by the scene and `findPosition`.                                                                                                                                                                                                                                                                                                                                                          |
| `scatter.ts`   | What lies on and round her (R18, R19), seeded so every dive is the same: `rusticleCount(site)`, `rusticleSpots(spec, part, n, seed)` (on her downward-facing plating), `debrisKinds(spec)`, `debrisSpots(lie, spec, n, seed)` (clumps between a broken wreck's parts, on the floor, never under her; denser near the debris stop), `tearHeap(lie, spec, seed)`, `seededRandom`.                                                                                                                                                                                                            |
| `sights.ts`    | The place's other sights (`DiveSite.sights`, the $1 Yacht's lake: a bus, a car, a helicopter and buoy 9 on its line): placed by her stem and side (`placeSights`, our places), what the sub bumps into (`sightSolids`, `SubWorld.solids`), which one it is told about (`sightInView`) and where Go takes it (`sightStop`). Never finds: not counted, not saved. A buoy is only drawn over the ship it `marks`.                                                                                                                                                                             |
| `life.ts`      | Life on her (R16, R17, R34), seeded and only from her site's lists: `lifeSpots(site, lie, spec, seed)` (schools, floor and hull creatures; `LIFE_SHAPE` maps every `LifeKind` to one of four shapes), `fishAt` / `fishHeading` / `fishSpeed` (a school's slow loop, never over `FISH_MAX_MS`), `growthCount` / `growthSpots` (lumps on her upward faces, none with rusticles), `netMesh` (her site's lost nets as one draped mesh).                                                                                                                                                        |
| `diveInput.ts` | `diveInput.rise` (the up and down buttons), beside `walkInput`'s stick and look, and `resetDiveInput()`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `index.ts`     | Re-exports.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

The scene side: the store's `dive` slice (`startDive`, `leaveDive`, …) in
`lib/shipwreck/playback.ts`, `components/shipwreck/scene/DiveRunner.tsx`
(builds and steps the dive each frame) and `diveCamera.ts` (its pure
pieces, the dive lens); see the scene README's "dive" camera. The UI:
`components/shipwreck/ui/DiveHud.tsx` (Back up, the depth, the found
count and its list with the parts' Go buttons, the stick, the sonar, up
and down, the way down's line), `FindCard.tsx`, `DiveRim.tsx` (the
window), `DiveButton.tsx` (the rail's Dive), the end card's "Dive to
her"; the sound is `components/shipwreck/audio/dive.ts`.

## Frames

- **Ship frame** (the sim's): metres, origin on the keel at midships, `x`
  forward, `y` to port, `z` up from the keel. Finds on her and the nets
  are given in it.
- **Earth frame** (the sim's): `x` along her heading at the first event,
  `y` to port, `z` up, `z = 0` the sea. Everything this folder returns
  (`findPosition`, `arrival`, `partArrivals`, `WreckLie.centre`) is in it.
  Yaw is about `z` from earth `x` (+ turns to port), pitch + looks up,
  as the walk camera's. The scene converts to three.js axes itself
  (`components/shipwreck/scene/cameraMath.ts`).

## How the wreck lies

- `wreckLie` reads the track's last frame (the run is the truth, R3). A
  broken run's stern part holds ship x below `breakX`, its bow part the
  rest; a whole wreck holds all of it.
- A find on `hull` rides the part holding its x. `floor` takes a ship
  point (x, y, z; z 0 by default) through that part and drops it onto the
  floor (`floorAt`): `z` lets a wreck on her side put a thing out past her
  deck, which faces sideways there. `debris` lies between her parts
  (`along` 0 at the stern part's origin, 1 at the bow part's; `side`
  metres to port of that line) and only when she broke. `fallen` names a
  piece (`"foremast"`, `"funnel-0"`) and follows the one rule the scene
  draws it by (`fallen.ts`, called by `funnelWreck.ts`, `mastWreck.ts`
  and `Effects.tsx`): on the floor once the scene has laid it there by
  the run's end (a Britannic funnel after its `funnel-falls` topple and
  sink; the foremast after her landing, only when she ends whole, sunk
  and on her side), hidden while it is still coming down, else standing
  on her at `standing` (or hidden). `WreckLie.fallen` holds each piece's
  state at the end.
- `findPosition` hides (null) a debris find on a whole wreck, a find on a
  part that is not there, a find out of the water (z > 0: the sub
  cannot go there) and a giant's find (`hidesBuried`: the Icon's, the
  Legend's and the Wonder's) buried more than `FIND_BURIED_M` (2 m) in
  the floor (the sub, kept 1.5 m over it, could never reach it: the
  Legend upside down in the Poseidon's wreck, her AquaDome and slides in
  the mud). The older ships' finds never carry the flag, so their dives
  stay as they were; `lieSims.test.ts` lists every find the rule hides in
  every ship's own story and every crossover. The Concordia's rock is out of the water as she lay, so her own
  dive hides it; a Concordia hull sunk in deeper water shows it.
- `arrival(lie, spec, visibilityM)` ends `arrivalOffM(visibilityM)` off
  the bow part's stem (or the whole wreck's): 0.6 of the site's
  visibility, 6..25 m (the R10 ruling: the Titanic's 20 m water put a
  25 m arrival in 95% fog, so the first view was black). It is level
  with her deck edge (or, where that is out of the water, the highest
  point of her stem under the sea), at least `floorRoomM` over the floor
  where there is room (6 m, or half the stand-off nearer in), at most
  4 m under the sea, and `arrivalClearM` clear of every station point
  and superstructure corner of every part (15 m, or 3/4 of the
  stand-off nearer in; if the wanted spot is not clear it moves out,
  sideways and then up, as little as it can). It looks at her stem; the
  lead-in starts 60 m above (at most 3 m under the sea). Her end's point
  is her deck edge, or the first point down her stem or stern post in
  the water and clear of the floor (a stern lying keel up, the
  Fitzgerald's, buries its deck edge). Where no point of the end is
  under the sea (the Concordia's bow, on the rocks), she arrives off her
  side instead: the highest plating under the sea at the station nearest
  that end, out along that side, facing it. Lying nearly flat (the
  Normandie's 79°, her bow out of the shallow river), her side faces up
  or down, so she arrives off her deck edge the way her deck faces.
  `partArrivals(lie, spec, visibilityM)` gives the same for each part of
  a broken wreck (off the stern part's after end, facing it, at
  `STERN_SHARE` 0.6 of the stand-off so her propellers and rudder read) and a stop
  over the middle between them, 5 m over the floor, looking down along
  the line at the floor 12 m ahead (her debris field, `scatter.ts`).

## The sub

- Motion (R11): the stick's forward and strafe move it level, by its yaw
  only (thrusters, not a plane), `rise` is earth up; the velocity eases
  toward the stick (95% in `SUB_EASE_S`), so it drifts to a stop. The
  look turns and tilts from the drag as walking does
  (`WALK_TURN_PER_PX`, dragging down tilts down), pitch held to ±70°.
- Collisions (R12): a 1.5 m sphere, pushed out of each part of her in
  that part's ship frame, so a wreck on her side or keel up works. Her
  hull is her true section over the part's x range (a broken part's ends
  are its break): the keel line, her side up every offset level of the
  stations within the sphere's reach (the widest of them, so a tapering
  bow never lets its rim in), and her deck edge across the top. (A box as
  wide as her section at the sub's own height has corners that move with
  the sub: sliding along a rounded bilge kept knocking it, which made the
  Concordia's heeled bilge at the sea thud every couple of seconds.) Each
  superstructure box runs from its `baseZ` or her deck edge to `topZ`,
  `halfBreadthM` or her footprint. The push takes the shortest way out
  (straight off the nearest point of her section, else sideways, up, down
  or past an end of her box) that keeps it between the floor and the sea;
  a way out that would leave the sea or go under the floor is slid along
  that limit (its level part grows so it still clears her, but never past
  `SLIDE_MAX`, 3, times the push: a nearly straight-up push cut short by
  the sea is not turned into a long slide) rather than swapped for a
  farther one that overshoots. Then it takes away the
  velocity into her, across her side's lean where she tapers, so it
  slides and follows her in. A push never takes it more than 2 × its
  radius from where it was before the step (a deep step never pops it out
  of her far side or past a far end); only a sub placed inside her may
  take any way out. A sub out of reach of her widest half-breadth and
  highest deck edge (or superstructure) does no section work (each
  spec's reach is worked out once). A hull with no height (her deck edge
  at her keel) is kept off as a flat box. Kept 2 m under the sea and 1.5 m over the floor
  (`floorAt`). A blocked move (where the floor leaves no room, the shore;
  no way out of her near by; or squeezed back into her) tries its x part
  alone, then its y part, then only up or down, so a slanting run at a
  wall slides along it; else it stays where it was.
- The thud: `bumped` when it hits her or the floor at 0.25 m/s or more
  a second after the last such hit. A hit without a thud pushes that
  wait on only within `BUMP_QUIET_S` (0.35 s) of the last thud, so one
  bump's knocks are one thud but grinding along her thuds now and then.
- `nowS`, `lastBumpS` and `lastThudS` are the runner's clock; the state
  is plain numbers, new each step, and a step allocates nothing else
  (module scratch).

## The water

Daylight's share falls from 1 at the top to 0 at the site's `lightGoneM`
as the square of the depth still to go; ambient is that plus a whisper
(0.04) so the wreck reads against black; the fog runs from the site's
surface colour to its deep colour as the daylight goes; visibility is the
site's at every depth (it is only known at the wreck), the fog 95% there
at the wreck's real depth (FogExp2), never thicker than lets the arrival
show her (95% at `arrivalOffM / 0.6`, which only thins the Lusitania's
5 m water: her 6 m arrival), and 20% thinner where daylight ends
(`DEPTH_THIN`, `depthCue`), thickening down to the wreck, so sinking
through the black still feels like going deeper; the lamp works harder
as the daylight goes and reaches 1.5× the visibility (at least twice the
arrival's stand-off). A site's `water.lampScale` makes her lamp brighter
(the Lusitania's 3, so her plating and rivets read from 6 m). The scene turns
this into its fog, light and lamp with `applyDiveLight`
(`components/shipwreck/scene/dive/diveLight.ts`).

## Life and finds on her

`life.ts` places only what her site lists (R34): no school in the abyss
(the Titanic, the Poseidon), the Fitzgerald nearly bare (five animals in
all), the Lusitania busy (40+). The first school gathers by each place to
see (where the sub looks as she arrives, then each placed find), in a
smaller loop kept in front of the arrival and inside the murk, so even
the Lusitania's 5 m water shows fish on the way in; the rest loop over
her upper faces. Half the growth patches gather within 5 m of a place to
see. `growth: "algae"` (the
$1 Yacht's fresh lake) is only a green film on her, no lumps. Growth is low rounded lumps; on the Concordia (`growth:
"seagrass"`) the seagrass is the Giglio floor's own and her hull gets
only a little algae (fewer, smaller, green). Every layout is seeded with
`seedFor(base, ship, site)`, so a crossover gets its own. Floor creatures
sit beside her, never under her; a shy fish stays clear of her plating
as it turns from the lamp. Rusticles never reach the floor (their length
is clamped to the clearance under them). A site whose wood is gone
(`woodGone`: the old salt-water wrecks) has the scene hide her wooden
wheelhouse. the Lusitania's
octopus sits by her whistle. A find the ship's model already draws (her
name, anchors, propellers, a fallen mast) is marked `inModel: true`: the
scene only glints and glows it (`components/shipwreck/scene/dive/FindMarkers.tsx`);
`components/shipwreck/model/__tests__/findsInModel.test.ts` checks each
lies within 1 m of a recipe element of its kind in every livery. A find
a livery does not draw (the Olympic's name under her 1918 dazzle) lists
it in `notInLiveries`, and the dive leaves it out in that paint.

The Icon, the Legend and the Wonder of the Seas (seas spec RB6) have no
wreck of their own (`noWreck`) but four finds each, keyed by ship like
every list, so they show in whichever story sank her (Like the …,
Surprise!, What if); the Storstad and the Atlantic Asphalt have none.
They are real ships sailing today: each name card says so. All twelve
are drawn by her model (`inModel`: her name, the AquaDome, a slide tube,
the Wonder's diving towers, a pod's propeller); `findsInModel.test.ts`
measures them against her tubes (`slides`), glass domes (`ballrooms`)
and boxes as well as her plating. Each is placed where the sub can reach
it: the slides at a tube's head, over the sim's deck-16 house; the
Ultimate Abyss at the top of its spiral (lower down it runs inside the
sim's solid block between the Wonder's towers); the diving towers from
astern. No real run breaks a giant, and the Wonder sinks only in the
river stories (the Normandie's, the American Heritage's), where her
slide and towers lie out of the water (hidden): `lie.test.ts` breaks
each by hand, and `lieSims.test.ts` plays the Legend upside down, the
Wonder on her side and the Icon upright.

## The Queen Anne's Revenge: shallow water and a pretend chest (1.88)

- The real water there shows 2 to 10 feet; ours shows 24 m, so a child can
  see her (stated in `sites.ts`).
- A sandbar ship is met off her port side (`beamStop` in `lie.ts`), where the
  broken planks are, not off her bow, which the bar hides.
- `TREASURE_ID` is not a find. `treasureFor(ship)` gives its place and words;
  it is badged "Just pretend!", left out of the count, `foundDive` never
  keeps it, nothing saves it and no sticker needs it. It opens afresh each
  dive (`components/shipwreck/scene/dive/Treasure.tsx`).
- Seas under `SHALLOW_M` use the lake's narrow sun shafts.

## Adding a ship (data only)

1. A site in `sites.ts` under her story id: place, real depth, water
   colours, visibility (say "estimate" in a comment when no source gives
   it), `lightGoneM`, age, rusticles, growth, sediment, life (only what a
   source reports at her wreck, or flagged as nearby water: R34), nets
   (only sourced), `realTripDown: realTripText(depth)`, a plain intro line
   about the place, and full https sources.
2. A finds list in `finds.ts` under her ship id: at least four (at most 32) real things, ids `^[a-z0-9-]{1,48}$` (the save keeps them: never
   rename one), plain words for a 6–8-year-old, one sourced fact each,
   nothing grim, nothing raised placed where it once lay (R33). Read each
   position from her ship data (`lib/shipwreck/ships/`), `places.ts` or
   her model recipe and say where in a comment.
3. Run `npx jest lib/shipwreck/dive`: the data tests check the words and
   ids. Then the sims-lane files (`jest.sims.js`), which play her real
   run: `npx jest lib/shipwreck/dive/__tests__/lieSims.test.ts` places
   every find on her wreck (finite, over the floor, not inside her) and
   checks her arrival; `subSims.test.ts` drives the sub at her.

A ship without data still dives: plain dark water at her story's depth
and no finds.

## Sources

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
- https://www.whoi.edu/what-we-do/explore/underwater-vehicles/hov-alvin/faqs/
- https://www.nsf.gov/science-matters/dive-research-worlds-ocean
- https://oceanliteracy.unesco.org/?p=1884
- https://en.wikipedia.org/wiki/Icon_of_the_Seas
- https://www.bairdmaritime.com/passenger/cruise/vessel-review-icon-of-the-seas-royal-caribbeans-newest-lng-powered-ship-can-house-5600-guests
- https://www.royalcaribbeanblog.com/2026/07/06/how-legend-of-the-seas-different-icon-and-star-of-the-seas
- https://en.wikipedia.org/wiki/Wonder_of_the_Seas
- https://royalcaribbeanblog.com/wonder-of-the-seas
- https://cruiseindustrynews.com/cruise-news/2021/02/sneak-peek-at-aquatheater-on-wonder-of-the-seas/

## The Arabia: dug up, not dived to (1.102)

- In her own story she lies under a cornfield, so `isDigSite` sends the dive's
  buttons to the dig (`components/shipwreck/scene/README.md`, "The dig"). Her
  site in `sites.ts` is for the river she sank in, for guests.
- Her twelve finds are real things from the museum's collection; how each one
  looked (its colour, its shape) is ours.
