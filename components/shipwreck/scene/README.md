# Shipwreck scene

Each ship's last hours in three.js: the Titanic's night of 14–15 April 1912
(a moonless sky, a glassy sea), the Lusitania's afternoon of 7 May 1915
(sun, haze, the Cork coast, 93 m of green water), the Carpathia's morning
of 17 July 1918 (the open Atlantic, the sun in the east, 150 m of blue
water: "The Carpathia's morning" below) and the Edmund
Fitzgerald's November storm on Lake Superior, 10 November 1975 (grey 3:30
PM light to black night, the sim's own storm waves, snow, spray, 162 m of
cold fresh water: "The Fitzgerald's storm" below), the ship posed from the
sim's track every frame, the effects, the cameras, the X-ray cutaway and
the place pins. `settings.ts` picks the scene per ship. Everything moves
from one **playback store** (`lib/shipwreck/playback.ts`); the DOM UI
(Task 5) reads and drives the same store.

## Files

| File                     | What                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `settings.ts`            | `SCENE_SETTINGS` per ship (time of day, sun, fog, under-water colour, coast, iceberg, a daylight ship's own colours `daylight`; the Titanic's are 1.0's constants), `LUSITANIA_DAYLIGHT`, `sunPosition` (NOAA), `sunDirection`, `LUSITANIA_HIT` and `CARPATHIA_HIT` (place, time, heading).                                                                                                                      |
| `Coast.tsx`              | The south Cork coast from Galley Head to Ballycotton from real coordinates, the Old Head and its lighthouse (heights ×2.5). One draw.                                                                                                                                                                                                                                                                            |
| `Torpedo.tsx`            | Each torpedo's bubble track (square to her course on the side it struck, from 700 m out, bubbles 1.6 s behind the torpedo, shown from `RUN_IN_S` before its own hit, fading over 150 s). One draw a track.                                                                                                                                                                                                       |
| `NightScene.tsx`         | The `<Canvas>`: renderer, quality tiers (PerformanceMonitor), bloom + ACES tone mapping, the frame driver, `RenderInfoProbe`.                                                                                                                                                                                                                                                                                    |
| `ShipRig.tsx`            | Samples the track at `t`, poses the model; builds the whole ship and the two halves up front, warms the halves, swaps them at the break.                                                                                                                                                                                                                                                                         |
| `Sky.tsx`                | Star dome (6,000 stars, twinkle, Milky Way, horizon glow); `DaySky`: blue to haze, the sun's glow and disc. Follows the camera.                                                                                                                                                                                                                                                                                  |
| `Sea.tsx`                | One quad: procedural ripples, Fresnel, planar reflection at the high tier (mirrored camera, half-res target, mip blur), seen from below. By day (`DAY` define): sun glitter, lit water, Snell's window, her wake (centre and Kelvin arms, from `runtime.wake`).                                                                                                                                                  |
| `Environment.tsx`        | Night: starlight, night fog, under-water fog by depth, the mud floor, the lamp. Afternoon: the sun (directional) and sky light, haze, green water dimming with depth, light shafts, sand and shingle with caustics.                                                                                                                                                                                              |
| `Effects.tsx`            | Lifeboats (swing out, lower, row away, lanterns), steam/smoke, rockets, funnels falling, break sparks, white water. One `Points` draw. By day a second, blended `Points`: smoke from four funnels (thinning with her steam), steam, the hit's water column and the second explosion, rockets' smoke (no stars or flash by day); boats hang plumb from their falls (starboard far out, port in against her side). |
| `DamageFx.tsx`           | The damage made visible (`damageFx/`, below): one blended `Points` draw for the holes' jets, the hits' bursts, air bursting out, the bow wave and wake, the whirl where she goes under; kicks the movie camera's `runtime.shake` at each hit. Hidden in X-ray, inside her, diving, once `shipGone`.                                                                                                              |
| `damageFx/`              | `fxFrame.ts` (the shared frame, `FxBuffer`, `FX_BUDGET` per tier), `holeJets.ts`, `hitBursts.ts`, `airBursts.ts`, `wakeFx.ts`, `plungeWhirl.ts`: one class each with `update(frame, buffer)`, pure mappings exported and tested.                                                                                                                                                                                 |
| `FloatingWreckage.tsx`   | Planks, deck chairs, crates and lifebuoys left floating where she went under, drifting (`wreckageAfloat.ts`, pure). One instanced draw, left out of the reflection.                                                                                                                                                                                                                                              |
| `HullDamage.tsx`         | A giant's holes on her side (Seas upgrades R5): every mark's pieces in one instanced mesh (a scraped rim and a dark core each), a child of her whole model's group, shown from each opening's time; none in the X-ray, from over the sea while all are under it, or in the sea's reflection (`runtime.unmirrored`). One draw while shown.                                                                        |
| `hullDamageMarks.ts`     | Pure: `showsHullDamage` (the Icon, Legend, Wonder), `hullDamageOf` (a run's openings as scrapes, holes and dents, laid in pieces on her plating), `shownDamageCount`, `anyOverSea`. (The water at the holes is `damageFx/holeJets.ts`, for every ship.)                                                                                                                                                          |
| `XRay.tsx`               | Ghost hull, compartment water cut at the sim's level, bulkheads, red openings, place blockouts and the pins.                                                                                                                                                                                                                                                                                                     |
| `PlacePins.tsx`          | The place pins: DOM buttons over the canvas, shown in X-ray or at a place (XRay moves them each frame and writes the live water depth).                                                                                                                                                                                                                                                                          |
| `Iceberg.tsx`            | The procedural iceberg, off the starboard bow at the collision, drifting astern (`icebergPlace.ts`: by the ship's size; clear of a boat it would swallow).                                                                                                                                                                                                                                                       |
| `xrayGeometry.ts`        | The water lofts, bulkhead lines, opening quads and the four places' blockouts.                                                                                                                                                                                                                                                                                                                                   |
| `CameraRig.tsx`          | The free camera (OrbitControls, double-tap fly-to, rides with the ship, bounds) and the presets/cinematic shots.                                                                                                                                                                                                                                                                                                 |
| `cameraMath.ts`          | Pure camera maths: `shipToThree`, `dampSpring`, `pushOutOfHull`, `clampAboveFloor`, `nearFor`, `cinematicShot`, `shotView`, `frameBySize`, preset views.                                                                                                                                                                                                                                                         |
| `WalkRunner.tsx`         | Walking (camera `walk`): places the walker on `walk.seq` changes, steps them on her deck or the swimmer in the sea (real time), WASD/arrow keys into `walkInput`, writes `runtime.walker`.                                                                                                                                                                                                                       |
| `walkCamera.ts`          | Pure: the walker's eyes (`deckEyes`, `waterEyes`, `bob`), `followShipPitch`, and Look under's numbers (fog, hull light floor, the ambient lift).                                                                                                                                                                                                                                                                 |
| `DiveRunner.tsx`         | The dive (camera `dive`): builds it from the run's last frame on `dive.seq` changes, the 6 s way down, steps the sub (`stepSub`) from `walkInput` and `diveInput` in real time, the finding rule (`stepFinding` → `foundDive`), writes `runtime.walker` (the sub's eyes) and `runtime.dive`.                                                                                                                     |
| `diveCamera.ts`          | Pure: `buildDive` (lie, site, placed finds, the sub at the way down's top), `leadIn`, `subEyes`, `subSpeed01`, the dive lens (`DIVE_NEAR_M`, `DIVE_FOV`, `diveFar`).                                                                                                                                                                                                                                             |
| `HideWhileDiving.tsx`    | Its children (the sky; the sea, `nearSurface`) not drawn while diving, `visible` toggled; `shownWhileDiving` is the rule.                                                                                                                                                                                                                                                                                        |
| `dive/diveLight.ts`      | The dive's light: `applyDiveLight` (fog, background, ambient, sun and lamp from `diveWater`), `placeDiveLamp` (over the window, along the look), `setLampShape`, `DIVE_LAMP`.                                                                                                                                                                                                                                    |
| `dive/MarineSnow.tsx`    | Marine snow round the sub (one `Points` draw, while diving).                                                                                                                                                                                                                                                                                                                                                     |
| `dive/LightCone.tsx`     | The searchlight's beam in the water (one additive mesh, while diving).                                                                                                                                                                                                                                                                                                                                           |
| `dive/Rusticles.tsx`     | Rusticles hanging from her downward-facing plating where her site says (`rusticleSpots`; one instanced draw, up to 400 open five-sided cones, while diving).                                                                                                                                                                                                                                                     |
| `dive/Debris.tsx`        | A broken wreck's debris field between her parts and the heaps off each torn end (`debrisSpots`, `tearHeap`; two instanced box draws on one material, while diving).                                                                                                                                                                                                                                              |
| `dive/SeaLife.tsx`       | Her site's life (`lifeSpots`, `growthSpots`): fish and long fish (one instanced draw each), stars, and one draw for growth lumps and lump creatures; fish loop and shy from the lamp, slower with reduced motion.                                                                                                                                                                                                |
| `dive/Nets.tsx`          | Her site's lost nets (`netMesh`), one alpha-cut mesh, only where listed (the Lusitania).                                                                                                                                                                                                                                                                                                                         |
| `dive/FindMarkers.tsx`   | Every placed find: a shape per look (one instanced draw per look present), a steady glow once found (one pulse, none with reduced motion), a soft glint when the lamp is on an unfound one (one additive draw), and empty `dive-find-<id>` anchors for tests.                                                                                                                                                    |
| `dive/findShapes.ts`     | `buildFindShape(look)` (every `FindLook` under 2,000 triangles), `buildGlint`, `lampOn`, `findGlow`, `FIND_COLOR`.                                                                                                                                                                                                                                                                                               |
| `dive/useWarmProgram.ts` | `useWarmProgram(object)`: compiles a hidden dive piece's program with the scene's lights and fog, into a linear render target as the composer draws, when it mounts, so the way in compiles nothing new (`e2e/shipwreck-dive.spec.ts` checks `programs`).                                                                                                                                                        |
| `runtime.ts`             | The per-frame values the scene's parts share (sampled frame, visible parts, flash).                                                                                                                                                                                                                                                                                                                              |
| `sceneHooks.ts`          | The `window.__shipwreck` test hooks for a store.                                                                                                                                                                                                                                                                                                                                                                 |
| `SceneCheck.tsx`         | `/shipwreck?scene` (dev and e2e builds only): the real night with no UI. `&quality=high\|medium\|low` pins a tier; `&ship=lusitania\|fitzgerald` picks her.                                                                                                                                                                                                                                                      |

The Fitzgerald's storm adds (see its section):

| File              | What                                                                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `storm.ts`        | Pure data: her 3:30 PM place (the scene's origin), `stormSun` / `stormDaylight`, `snowAt` (the squalls), `geoToScene`, Whitefish Point, the Anderson astern, `STORM_PARTICLES`. |
| `seaWaves.ts`     | The sea shader's waves: `seaFieldOf(track)` (`waveField` of the track's storm), `packSeaWaves` (phases about the mesh's centre, float64), `SEA_WAVES_GLSL` and its TS mirror.   |
| `StormSea.tsx`    | The storm's sea: a disc of rings round the camera displaced by `seaWave`, foam, her lamps on the water, no mirror. One draw.                                                    |
| `stormRide.ts`    | `ridePose`: the sim's `waveRide` × `rideWeight` on her whole hull's pose (the plan's `stormMotion`).                                                                            |
| `stormEffects.ts` | Snow, spray where the sea meets her deck edge, her funnel's torn smoke (tiered), into the blended points.                                                                       |
| `GreenWater.tsx`  | The sim's green water on her deck (`SimFrame.deckWater`) at the sim's level. One draw.                                                                                          |
| `Wreckage.tsx`    | The broken middle and spilled taconite between her parts on the floor. Two draws.                                                                                               |

The Britannic's morning adds (see "The Britannic's morning" below):

| File             | What                                                                                                                                             |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `funnelWreck.ts` | Her fallen funnels: each sinks from where it toppled to its spot beside her wreck (funnel 1 by the boat deck, 2–4 off her stern) and lies there. |
| `Coast.tsx`      | Per ship: the Cork coast (the Lusitania) or the Kea Channel (Kea, Makronisos, Attica, Port St Nikolo light).                                     |

The Concordia's night adds (see "The Concordia's night" below):

| File        | What                                                                                                                                                                               |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `giglio.ts` | Pure: Giglio's land (SRTM) and her floor (`floorAt`) as one grid, Le Scole and the struck rock, the island's lights, seagrass places, the strike's white water, her boats' way in. |
| `Coast.tsx` | A third coastline: `GiglioCoast` (the land in one draw, the lights in another).                                                                                                    |

Frame loop order (R3F priorities): driver −3 (pump the runner, advance `t`),
ship rig −2, effects, the walk runner and the dive runner −1.5, camera −1, X-ray −0.9,
environment −0.8, sky −0.7, sea reflection −0.5, then the composer renders
(1).

## Using it (Task 5)

```tsx
import { playback } from "@/lib/shipwreck/playback";
import NightScene from "@/components/shipwreck/scene/NightScene";

playback.getState().start(titanic, titanic.realNight); // or What-if openings
playback.getState().play();
<NightScene store={playback} />; // DOM UI on top, subscribing with useStore
```

`NightScene` pumps the runner (6 ms a frame) and advances time itself; the
UI only calls actions. Read state in React with
`useStore(playback, (s) => s.t)` (zustand), never per frame in a loop.

## The playback store

State (`PlaybackState`):

| Field                           | Meaning                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ship`                          | The ship on the stage (`ShipId`). `start` sets it; `setShip` changes it and drops the run. The scene builds this ship (the rig is keyed by ship: the old model is disposed).                                                                                                                                                                                                                                                                    |
| `track`                         | The `SimTrack` so far (null before `start`). A new object each pump.                                                                                                                                                                                                                                                                                                                                                                            |
| `openings`                      | The holes this run started with.                                                                                                                                                                                                                                                                                                                                                                                                                |
| `preview`                       | The title's stage (`start(..., { preview: true })`): the storm's sea and her ride run on the wall clock while paused.                                                                                                                                                                                                                                                                                                                           |
| `computedT`, `done`, `progress` | How far the runner has got (`computedT` = last frame's shown time). Show computed vs not on the timeline.                                                                                                                                                                                                                                                                                                                                       |
| `t`                             | Shown seconds after the collision (11:40 PM). The clock is `(CLOCK_START_S + t) mod 86400`.                                                                                                                                                                                                                                                                                                                                                     |
| `realT`                         | Real seconds after the collision at `t` (from the sim's frames). Differs from `t` during the way down (×6): show the real clock from it.                                                                                                                                                                                                                                                                                                        |
| `playing`, `speed`              | Play state and the chosen speed (1, 10, 30, 100). Playback stops at the end of a finished track.                                                                                                                                                                                                                                                                                                                                                |
| `slowMo`                        | True while a window holds a slower speed, begun on the cinematic camera and kept to the window's end if another camera takes over; a speed picked in a window ends it (`speedTouchedT`); the HUD lights `shownSpeed` (`slowMoSpeed` from `slowMoWindows`: ×1 around the hit, each funnel's fall, the break, the plunge and keel up; a storm ship also from her big seas through bow-under, and ×½ as her parts fall; `speed` keeps the choice). |
| `movie`                         | Movie mode ("Watch the movie", 1.49): the cinematic camera with the HUD tucked away, letterbox bars and chapter cards (`ui/MovieOverlay.tsx`). `setMovie(on)`; off by itself whenever the camera is not cinematic (a touch hands control back).                                                                                                                                                                                                 |
| `camera`                        | `CameraId`: `orbit` (free), `bridge`, `stern`, `lifeboat`, `underwater`, `cinematic`, `walk`, `dive`. Starts `orbit`. `dive` only through `startDive` (`setCamera("dive")` is ignored; the picker leaves it out).                                                                                                                                                                                                                               |
| `dive`                          | The dive: `phase` (`off`, `down` the way down, `on`), `from` (`end` or `wreck`: where Back up returns), `seq` (bumped per dive: the runner rebuilds), `found` (her ship's found ids), `lastFound` (`{ id, n }`, `n` counting this dive's finds).                                                                                                                                                                                                |
| `quality`                       | `high` / `medium` / `low`. Starts `medium`; the PerformanceMonitor steps it (reflection only at high; never up on touch devices). The ship models are always built at `MODEL_QUALITY` (`ShipRig.tsx`), so a step never rebuilds them.                                                                                                                                                                                                           |
| `xray`                          | The cutaway on/off.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `place`, `placeWaterM`          | The selected place and the water over its floor (m, live, ±5 cm; `waterHereText(m)` words it).                                                                                                                                                                                                                                                                                                                                                  |
| `snapId`, `flyId`, `flyView`    | Internal: bumps the camera rig reads.                                                                                                                                                                                                                                                                                                                                                                                                           |
| `speedTouchedAt`                | When the player last chose a speed (wall seconds).                                                                                                                                                                                                                                                                                                                                                                                              |

Actions: `start(spec, openings, { portholesOpen? })`, `setShip(id)`,
`pump(budgetMs?)`, `tick(dt, nowS)`,
`play()`, `pause()`, `setSpeed(speed)`, `seek(t)` (clamped to computed,
camera snaps), `setCamera(id)`, `takeControl()` (free camera from the
current view, no jump), `setQuality(tier)`, `setXray(on)`,
`flyToPlace(placeId | null)` (free camera, X-ray on for interior places),
`flyToView({ target, cam, snap? })` (ship-frame points, e.g. "Look at the
wreck"), `startDive(from, found)` (false unless `canDive(track, done)`;
else the dive camera, the way down, paused at the run's end, walk, X-ray
and place left, the controls zeroed), `diveArrived()`, `skipDiveDown()`,
`foundDive(id)`, `leaveDive()` (the orbit camera, controls zeroed); a seek,
`start`, `setShip`, `reset`, `play`, another camera, `takeControl`,
`flyToView` or `flyToPlace` ends a dive. `setLivery(id | null)` (her paint, `livery` in the state; nothing
else changes; `ShipRig` repaints the built models live: model README,
"Liveries"; `setShip` puts it back to null, her default), `reset()`.

Helpers: `phaseAt(track, t)` (`settling`, `lifeboats`, `final-plunge`,
`breakup`, `descent`, `wreck`, `afloat`), `eventsSeen(track, t)`,
`realTimeAt(track, t)`, `effectiveSpeed`, `inSlowMoWindow`,
`slowMoWindows`.

**Slow motion at the big moments (every ship).** The cinematic camera
plays the night faster than real, but drops to ×1 around its big moments
and then goes back to the chosen pace. `slowMoWindows(track, run)` lists
them, each with its reason. The hit is 20 s before the first event to
20 s after it (or after the last torpedo's hit), on any ship whose hole
opens with that first event: an iceberg, torpedo, mine, rocks, collision
or bomb. A ship with her own hit times (the Carpathia, the Arizona) gets a
window round each one instead. Each funnel's fall: 6 s before to 10 s
after. The break: 30 s before to 45 s after; the plunge: 45 s before to
15 s after. Keel up: 30 s before to 8 s after (a wave ship's roll starts
at her wave). A storm ship adds her big seas at ×1 and her parts' fall at
×½. Where windows overlap, the slowest wins. Stories with no hole at
their start (the Carnival Triumph adrift, the Endurance's slow squeeze, a
title preview) get no hit window, so a days-long story is never held at
×1 for long. A speed the player touched in the last 10 s always wins, and
other cameras play at the chosen speed. Only the shown time's pace
changes: the sim, the track and the runner are never touched.

Lists for buttons: `CAMERA_IDS` (`lib/shipwreck/types.ts`),
`PLACES_BY_SHIP[ship]` and `placeFor(ship, id)` (label, fact, position;
`lib/shipwreck/places.ts`; both ships have a `bridge`, so look places up
with the ship), `SPEEDS`.

Every time the scene shows or computes comes from the track: events carry
`t` and `realT`, `brokeAtT` / `sankAtT` are the sim's, never a fixed clock.

### A ram run (ram mode, R19)

`start(spec, openings, { ram: { kind, choice } })` with a ship of the game
in the Hawke crash (not HMS Hawke, not her own ship; never a preview) is a
ram run: `ram` in the state is `{ kind, choice }` for the whole run, and
`stageSpec(s)` gives `ramRun(ship, kind, choice).target` (her ram holes,
her way, `rammer` with `path: "straight"`, `bowXM`, `crushM`).
`stageRammerSpec(s)` is the rammer's own spec (`ramRun(...).rammer`).
Callers that pick fields pass `ram` too: `stageSpec({ ship, wreck, ram })`.

The rammer's sim runs beside hers (`lib/shipwreck/sim/ramRunner.ts`):
`s.rammerTrack` is her `SimTrack` (same shown time, contact at 0; a new
object each pump, null for any other run). Per frame, read it from
`store.getState()` and `sampleTrackInto(s.rammerTrack, s.t, scratch)` for
her height, pitch and roll after the blow (R14; her place and heading stay
`rammerPose`'s). Her track may end before `computedT` (sampling holds her
last frame). `done` waits for both sims; `computedT` is held back to the
rammer's while hers is still computing, and once done runs to the later of
the two tracks. The end card opens at `runEndT` (the later of the two
ships' story ends), records a struck ship on the floor as sunk
(`ramOutcomeOf`), and she can be dived (`canDive(track, done, ram)`). A
collision-story run settled (`steady`) by the shelter's time ends there
(`settledAtShelter`, `sim/run.ts`).

The scene: `ShipOnStage` builds her model from `specFor(ship, wreck)` (the
ram spec would rebuild it per choice) but takes her pre-roll and wake from
the ram spec's `headway` (`way`), so a stopped target sits still. The
rammer is her full model (1.54; the Atlantic Asphalt and the American
Heritage set back by their crush, every other ship's bow crushed) in the
paint saved for her ship (`ram.livery`), posed by `rammerBody` (her sim's
height, pitch and roll), her bow crushed by `crushM` (details in
`lib/shipwreck/ram/README.md`).
`/shipwreck?scene&ship=<id>&wreck=olympic&rammer=<id>` checks one
(`&side=port`, `&stopped=1`, `&hit=<room>`, `&livery=<id>`), with the ram
run's holes as the game starts it.

## Test hooks (`window.__shipwreck`, dev and e2e only)

`seek(t)`, `play()`, `pause()`, `setSpeed(s)`, `setCamera(id)`,
`setXray(on)`, `flyToPlace(id | null)`, `flyToView(target, cam, snap?)`,
`setQuality(tier)`, `getEvents()`, `getState()` (`t`, `realT`, `phase`,
`eventsSeen`, `quality`, `camera`, `xray`, `place`, `playing`, `speed`,
`slowMo`, `done`, `computedT`, `progress`), `getRenderInfo()` (last frame's
draw calls and triangles over every pass, the camera position, its
vertical `fov` and `programs`, the shader programs the renderer holds:
a dive that compiles one shows it grow).
`window.__shipwreckRenderInfo` has the same plus the tier and DPR. Walking:
`startWalk()`, `setWalkInput(forward, strafe)`, `turnWalk(yawRad)`,
`tiltWalk(pitchRad)` (positive looks up), `setLookUnder(on)`, `getWalk()` (phase, part, x, y, slope, depth, look under,
area, inside; read from the runtime's `walkInfo`), `placeWalk(area, x, y,
yaw)` (stand the walker in any walk area, a room inside included, via
`runtime.walkPlace`), `enterDoor(id?)` and `goOutside()` (as the door
buttons: `walkInput.door` / `.outside`). Diving: `startDive()` (her ship's
finds from the save), `skipDiveDown()`, `setDiveInput(forward, strafe,
rise)`, `placeDive(x, y, z, yaw, pitch)` (earth frame, via
`runtime.divePlace`), `getDive()` (phase, the sub's earth x, y, z, depth,
the floor's depth under her (`floorM`), site, visibility, found ids, the nearest unfound and how far, the placed
targets), `leaveDive()`. `pump(ms)` computes ahead (e2e). The
game's own: `setLivery(id)` and `livery()` (her paint, as the paint button). Installed
with `installTestHooks(getScreen, undefined, sceneHooks(playback, runtime))`.

## Cameras

Presets stand further back on portrait screens (`portraitPullBack`), so a
shot framed for landscape still fits the ship.

- **orbit** (free): one finger orbits, pinch / wheel zooms 3 m–3 km, two
  fingers or right/shift drag pan, double-tap the ship to fly 26 m from that
  spot. Damped. Rides with the part it looks at (the target is kept in that
  part's frame, handed to the right half at the break), never under the
  floor, pushed out of the hull boxes unless X-ray is on. Touching the scene
  on any other camera switches to orbit from the current view.
- **lifeboat**: 2 m above the water about 420 m off the port quarter,
  drifting; looks a little above the ship so rocket bursts are in frame.
- **underwater**: follows the bow down, then circles the wreck.
- **bridge** / **stern**: on the starboard bridge wing looking aft; on the
  poop looking forward (both ride with their part).
- **cinematic**: shots keyed to the track's events (`cinematicShot`):
  establishing, along the hull, the lifeboat view from the first rocket,
  wide starboard after the last boat, the break, the plunge from the boats,
  follow the bow, the wreck. After the hit (the iceberg drawn,
  `ShotContext.iceberg`) the establishing shot stands off her port bow,
  the berg's far side, turning only with the night (not the wall clock),
  so the berg (off her starboard bow, slipping astern) never hides her;
  the title's calm ship (no berg) keeps the starboard view and its slow
  drift. Shots cut, never drift (`movieCamera.ts`,
  `stepCut`): a new shot dips to black and back in `CUT_DIP_S` (0.35 s,
  wall time, `runtime.movieDip`, drawn by the movie overlay); the old shot
  keeps tracking her until the darkest moment, then the camera jumps
  (springs and the giant's pull-back reset). Another change mid-dip cuts
  to the latest shot once, or turns the dip round from its darkness: no
  flicker. A seek, reduced motion and the Poseidon's keel-up hand-over cut
  plainly (a seek mid-dip clears the black at once). A paused movie
  holds its shot: the shots' own wall-clock drifts stop with it
  (`pausedWall`), only the bounded move below lives on. Within a shot the camera is critically damped toward it (her
  moving) and lives a little (`shotKind`, `shotMove`, wall time since the
  cut, bounded so the paused title never wanders): `establishing` (each
  story's opening) pushes in up to 10% over 20 s; `along` (along-hull)
  slides with her camera and target up to 10% of the distance (≤ 30 m)
  toward her bow; `wreck` (the wreck, on-floor, `*-wreck`, `*-under`,
  `*-floor`, dives, any camera under the sea) swings ±10° round its
  target over 50 s at its own height; `water` (lifeboat, boats, any
  camera within 8 m above the sea) pushes in 5% and sways as if held in a
  boat (≤ 12 cm up, 8 cm across, the aim ±0.14°, 0.2–0.5 Hz); `aboard`
  (deck, astern) only sways; any other shot pushes in 6% and cranes up
  3% (≤ 4 m). A giant's framed view holds its distance (no push, no
  pull-back on top of its framing; it slides 3%, swings ±5°). Each moved camera keeps
  over the floor (3 m), on its own side of the sea's surface (a storm's
  local waves, `runtime.seaY`) and out of
  her hull boxes (1 m margin); where it would not, the move stops at the
  edge (`settleMove`) and grows back at 25%/s. An impact
  (`runtime.shake(0–1)`) kicks the camera up to 25 cm and its aim up to
  0.23° (× strength²), dying away linearly in 0.5 s; the kick is dropped where it would
  go into her, the floor or the sea (the aim's jitter stays). Reduced motion: no
  dip, no moves, no sway, no shake.
  In a crossover a story's shots stand back by `crossoverScale` (her size
  over the story ship's, at most 2.2). The giants (the Icon class and the
  Wonder, `framesBySize`) are framed by their own size instead
  (`frameBySize`, seas upgrades R6): each shot off her (not on board, not
  under water) keeps its target and its way, and stands back until what
  of her is above the sea (`framePoints`: her hull boxes and funnel tops
  under each body's pose, so her list, trim, break or keel-up pose) fills
  at most 86% of the screen's width and 78% of its height (`FRAME_FILL`)
  at the screen's own shape (`ShotContext.lens`); never closer than the
  story's shot, at most 3 km (`FRAME_MAX_M`; in the Empress's fog 80% of
  its visibility, `lens.clearM`, so she is never lost in it), never inside her. A target
  far off her (she would fit only 1.5× further back than from her middle)
  moves to her middle. Framed shots skip the portrait pull-back (the
  rig eases between framed and story shots). Every other ship's shots are
  pinned (`__tests__/storyShotFraming.test.ts`).
  Portrait (`portraitFit`, cinematic camera, screens narrower than
  square, shots above the sea and off her deck): a wide shot (all of
  what of her is above the sea, plus what struck her while drawn, inside
  the shot on a landscape iPad, `WIDE_REF_ASPECT`) turns its aim up to
  12° to put her in the middle across and stands back across (its height
  kept) just until her furthest point is 95% of the way to the frame's
  edge (`PORTRAIT_FILL`) at the closest its move comes (`moveReach`:
  establishing 10%, default 6%, water 5%); 1–2.8×, in fog no further
  than the fixed pull-back or the fog's `clearM`. So she spans about
  82–84% of the width at the cut and 92–93% at the end of a push-in
  (the Titanic's establishing, phone and iPad upright; 56–76% before),
  never cropped. Re-fitted 4× a second, eased (2.5/s), jumping only at a
  cut or a seek. A close shot that crops her by design, a shot on her
  deck, under the sea, or a landscape screen: the fixed
  `portraitPullBack` as before (the Fitzgerald's wide shots that are not
  wide by that test keep her `fitAcross` rule). Giants' framed shots: no
  pull-back at all.
  The Lusitania's (`cinematicShot(track, t, "lusitania", hit)`): `afternoon`
  (no hole: the title), `hit` (0–40 s, low off the starboard bow), `list`,
  `boats` / `port-boats`, `bow-down`, `grounded` then `grounded-below` (bow
  on the floor, stern up), `on-floor`. Her shots stand at `levelToThree`
  points (her heading, not her list), so a list never tips them under.
  The cinematic camera plays her hit at ×1 from 20 s before to 20 s
  after (`slowMoWindows`). Her boat camera is off the starboard quarter (her boats
  got away from that side); bridge and stern views are hers.
- **Movie mode** (1.49, "Watch the movie" on the title's dock): the real
  night on the cinematic camera with `playback.movie` on. The HUD is
  hidden; `ui/MovieOverlay.tsx` draws letterbox bars (8vh plus the
  safe-area inset on each edge in landscape; in portrait only the inset
  plus 1.5rem) and a chapter card at each story beat, just above the
  bottom bar (or the control bar while it is up)
  (`movieChapters` in `lib/shipwreck/movie.ts`: the clock plus 1–5 big
  plain words, only where the story's own caption speaks of that event,
  at least 30 shown s apart, 10 s inside a slow-mo window, at most 8; in
  0.4 s, held 2.5 s, out 0.6 s; no fade with reduced motion; a hidden
  " — " reads it as one line). A card is timed on drawn frames
  (`runFrameClock` in `ui/MovieControls.tsx`, each frame counting at most
  250 ms), not wall time: the night's first seconds can stall the page
  for seconds (the scene's build, shader compiles), and a wall-clock
  timer spent the first card's whole life on undrawn frames. A seek
  (`snapId` bumps, `t` goes back or jumps on 90 s) drops the card; only a
  chapter right where it lands shows. `ui/MovieControls.tsx` is a slim
  bar over the bottom letterbox bar (padded by the bottom and side
  insets): play/pause, the ×N speeds and the timeline (`Timeline` with
  `marks={false}`). It starts shown, fades after 3 s of drawn frames with
  no touch while playing (stays while paused), and its strip, the full
  width of the bottom, always takes touches: a tap there brings it back
  and never ends the movie (a mouse moving over the picture shows it
  too). In movie mode the chosen speed is the base pace: the slow-mo
  windows always drop to ×1 (`effectiveSpeed` ignores the
  SPEED_TOUCH_HOLD_S hold while `movie`), the chosen speed stays picked
  and a "Slow motion" label shows (`playback.slowMo`). A transparent layer
  over the rest takes any touch (or Escape) and calls
  `takeControl()`: the free camera, the HUD back, movie off. The end card
  turns movie off. `CutDip` (the same file) draws `runtime.movieDip` over
  the canvas (the title and the night; not the line-up). Every story ship's real night gives at
  least 3 chapters (`lib/shipwreck/__tests__/movieNights.test.ts`, sims
  lane).
- **walk** (first person, the Titanic and the Lusitania): the eyes 1.6 m
  over her deck (straight up from the feet, so a list never tilts the
  view; yaw and pitch are the player's look only, no roll, no head bob),
  or 0.3 m over the sea on a 0.25 m, 7 s swell when floating (the sea quad
  is flat: the swell is the camera's own), or 1 m under to **Look under**.
  `WalkRunner` writes `runtime.walker`; the rig stands the camera there,
  turns OrbitControls off, skips the bounds and the anchor, uses
  `nearFor(0.5)`, and ignores double-tap fly-to. Look under clears the
  water (night fog 0.0018; by day 0.35 of its own), keeps her hull lights
  at ≥ 0.5 power (`LOOK_UNDER_MIN_POWER`) and tilts down to keep her nearest piece in frame while
  she is within 600 m; paddling comes back up. On deck the ambient light
  is lifted ×1.25. The rules are `lib/shipwreck/walk/` (see its README).
  Keys: WASD or the arrows (the HUD's ←/→ seek is off while walking).
  **Inside her** (1.15, the Titanic): `WalkRunner` passes the rooms'
  water and `interiorsOpen` (whole only) to the walker and writes
  `walkInside`, `walkRoom`, `walkCameInBy` and `walkLift`; inside at the
  break, or washed out, is the usual splash into the sea. The view widens
  to 65° inside (`insideFov`, 0.4 s; restored to the Canvas's 42° when walk
  ends) and the eyes ease 0.12 s through a deck door (`easeEyes`). The
  rooms are drawn by `components/shipwreck/interior/` (see its README).
  The sea skips its planar reflection pass while `walkInside` (it is only a
  porthole glimpse): the two interior perf scenes are about half the cost.
  **Inside the Concordia** (1.18): the same runner, keyed on her rooms'
  flags (`seep`, `closeAtHeelDeg`, `emergencyFlicker`) and her map's
  `lifts`. Her low rooms fill slowly (`seep`); at 30° her rooms close and
  the walker is put back out on deck through the lift's dark wipe (riding
  or not); a landing's door into a glass car stays shut (`seamShut`) until
  the car Interior draws (`walkLiftCarZ`) is at that stop; her emergency
  lights flicker more as she leans
  (`runtime.interiorEmergency`); the ▲ ▼ buttons ride her glass lifts
  (`walkRide`, `walkLiftDirs`). Perf: `shipwreck-walk-concordia-atrium`
  (riding up through the atrium) and `shipwreck-walk-concordia-cabin` (the
  low lobby flooding at 23:05).
- **dive** (first person from the sub, spec R1, R9, R20): `DiveRunner`
  writes the sub's eyes to `runtime.walker` (three.js axes from the sub's
  earth position; its yaw and pitch, `viewDirection` honours the pitch)
  and the dive to `runtime.dive`. The rig stands the camera there as for
  walk (controls off, no bounds, no anchor, no fly-to) with its own lens:
  near 0.3 m, fov 60°, far `max(120, 3 × visibility)` (`diveFar`), and
  puts the scene's own lens back when the dive ends (`SCENE_LENS` in
  `cameraMath.ts`, the Canvas's: fov 42°, near 0.5 m, far 42 km; not the
  lens the dive began with, which after a walk was the walk's).
  While diving the sky is hidden, and the sea too unless its surface is
  within 1.5× the water's visibility of the sub (a shallow wreck like the
  Concordia's keeps her waterline) (`HideWhileDiving.tsx`, used by
  `NightScene`: `visible` toggled, never unmounted), and the sea skips its reflection
  pass. The run's track is never touched.
- **The deep's light** (spec R13, R14, R15): while `runtime.dive` is set,
  each environment (night, afternoon, storm, Giglio's night) lights the
  water from `runtime.dive.water` (`applyDiveLight` in
  `dive/diveLight.ts`): the fog and background the site's water colour
  and density at the sub's depth, ambient a whisper in the abyss, the sun
  daylight's share (the afternoon's; the night and storm have none), and
  the `submersible-lamp` the dive's shape (`DIVE_LAMP`: 10 cd at full
  power, decay 0.7, a 0.62 rad cone with a wide soft edge, reaching the
  water's `lampRangeM`), hung 0.5 m over the window and pointed along
  the look (`placeDiveLamp`, which the cone and the snow use too), so the
  beam's middle is the window's middle at every distance. Tuned so
  her paint keeps its colour and texture 2–4 m off (the 1.0 lamp washed a
  hull to white) and the dark stays dark past the beam; the global tone
  mapping is untouched. Each environment puts its own lamp shape back
  when not diving. `dive/MarineSnow.tsx` (520 specks in an 18 m box round
  the camera, placed in the shader, lit by the beam and a little by
  daylight, one `Points` draw; no twinkle with reduced motion) and
  `dive/LightCone.tsx` (the beam in the water, one additive cone, steady)
  are mounted with the scene and hidden outside a dive, so their programs
  are compiled before it (`useWarmProgram`).
- **The aged wreck** (spec R18, R19): while diving, `DiveRunner` ages her
  models through the shared `uWreck` uniforms (`setWreckLook` in
  `diveCamera.ts`: her site's age, its sediment as the silt, its growth
  kind as `GROWTH_LOOK`, none where she grows rusticles, and the noise
  measured from her middle) and puts them back to 0 when the dive ends;
  the look itself is the model's (`components/shipwreck/model/README.md`).
  `dive/Rusticles.tsx` hangs rusticles where her site has them (the
  Titanic; none in the Britannic's Aegean or on a young wreck) and
  `dive/Debris.tsx` lays a broken wreck's debris field and torn-end heaps,
  their colours silted by her age. Both are mounted with the scene
  (keyed by ship), hidden outside a dive, filled once per dive (when
  `runtime.dive` changes) and warmed by `useWarmProgram`. The fills are
  staggered one piece a frame over the first frames of the way down
  (`dive/buildClock.ts`, `DIVE_BUILD_FRAME`: rusticles, debris, life,
  growth), so no frame does more than about 8 ms of placing (Chromium:
  the Titanic's rusticles 6.4 ms, the Lusitania's growth 7.3 ms).
  Where her site's wood is gone (`woodGone`), `DiveRunner` hides her
  wooden wheelhouse while diving (`setWoodGone` on her model's handles:
  a draw range and an instance count, no new draw or program), so the
  Titanic's telemotor stands in the open as it does on the real wreck. Together they
  add at most 3 draws and about 7k triangles (Titanic anchor, high tier:
  42 draws, 96k triangles; debris stop 29, 19k).
- **Life and finds** (spec R16, R17, R20, R21, R34): `dive/SeaLife.tsx`
  draws only her site's life (`lifeSpots`, `growthSpots` in
  `lib/shipwreck/dive/life.ts`): small fish and long fish in slow loops
  that ease out of the beam (at most 1.2 m) and turn away when the lamp
  falls on them close, at half speed and never darting with reduced
  motion; stars on the floor; growth lumps (low rounded mounds, 40
  triangles each, their colour mixed per lump between the site's two
  `GROWTH_LOOK` colours, `color` and `other`) and lump creatures (crabs,
  anemones, the octopus) in one draw. Life and growth are seeded from
  the ship and the site (`seedFor`), so the Titanic in the Lusitania's
  water does not wear the Lusitania's layout. `dive/Nets.tsx` drapes her site's
  nets. `dive/FindMarkers.tsx` draws each placed find (a find her model
  already draws, `inModel`, gets only the glint and glow): unfound it is
  dark but for a soft glint while the lamp is on it (faded by the water,
  depth tested so it never shows through her hull); found it glows
  steadily, with one pulse the moment it is found. All are mounted with
  the scene (keyed by ship), hidden outside a dive, filled once per dive
  and warmed by `useWarmProgram`. High tier, 744×1133: Lusitania arrival
  50 draws, 159k triangles; Titanic bow (telemotor) 45–48, 96–99k
  (was 39, 91k at arrival); Britannic arrival 52, 170k (was 48, 161k).
- **Bounds per ship**: `hullBoxesFor(ship)`; `keepClear` pushes the free
  camera out of the boxes through a face that leaves it above the floor (a
  wreck on her side has a face on the floor).

## The Fitzgerald's storm

- **One sea.** The sea drawn is the sim's: `seaFieldOf(track)` is
  `waveField(track.storm, track.stormScale)` (the field as the run used
  it, its three sisters re-locked on her real path; rebuilt when the
  storm object changes), drawn as `boardingElevation` (the second-order
  crests her deck openings see). `waveShader.test.ts` checks the shader's
  surface (its TS mirror, in float32) against the sim's at 20 points,
  also 76–101 km out, and its slope.
- **Precision (trap 1).** She is 76 km from the origin by evening: each
  frame the CPU works out every component's phase (and the groups'
  envelope) at the mesh's centre in float64 and the shader adds only the
  vertex's offset. The chop's noise runs about an anchor near the camera.
- **Time (trap 2).** The sea's time is the frame's real time (hers plays
  at ×1 to the floor); on the title's stage (`playback.preview`, set by
  the title and the editor) the sea and her ride run on the wall clock
  so the stage is alive while the playback waits (no green water there).
  The shaders get it continuous (no wrap, no jump). Their noise drifts
  with it to about 12,000 lattice cells by 7 PM, past where a float32
  hash of the cell keeps its fraction, so each storm shader's hash takes
  the cell mod 289 first (exact for whole floats; the pattern repeats
  every 289 cells, about 1.4 km for the chop).
- **Speed (fix round 1).** Her run starts at ×10 at most (`startSpeed`;
  at ×30 her sea is a time-lapse). On the cinematic camera
  (`slowMoSpeed`) the big seas play at ×1 from 30 s before the three
  sisters through her bow going under, joined to the break's window, and
  her fall to the floor at ×½ (from 3 s before the bow strikes to 3 s
  after the stern lands: the stern's roll lasts about 3 s). The liners'
  windows are unchanged.
- **Her ride** (`stormRide.ts`): exactly the sim's `waveRide` ×
  `rideWeight` (faded from the `bow-under` event's real time), added to
  her whole hull's pose in the ship rig; `runtime.frame` carries the
  ridden pose, so the camera, X-ray and effects see it. No extra heave:
  the green water on screen is the sim's. Her list (the sim's roll)
  shows all afternoon.
- **The mesh**: rings round the camera, 256 × 1.5 m (high), 160 × 2.5 m
  (medium), 112 × 3.5 m (low) finest, geometric outward to 6 km, a flat
  skirt to 30 km; a component too short for the local spacing fades out.
  About 122k triangles high, 50k medium, 25k low. No reflection pass
  (trap 3).
- **The camera (trap 4)**: every camera stays 1.5 m clear of the local
  wave surface on its side of it (`aboveWaves`; `runtime.sea.atCamera`,
  `runtime.underwater` against it), and above the 162 m floor. Her hull
  boxes come from her data (`FITZGERALD_HULL_BOXES`: after house, open
  deck, forecastle). Her cinematic shots: `storm` (high on the starboard
  quarter), `storm-beam` and `deck` (over her after house looking
  forward), 15 minutes each in turn; `sisters` from 7 PM; `going`,
  `dive`, `strike` (low on the clay ahead of her bow, the hull rising
  behind), `stern-roll` (off the stern quarter, a little below), `parts`
  (both parts and the gap), the under-water ones 60–90 m off; `astern`
  (from the pilothouse aft at the Anderson's lights) in the dark between
  squalls (5:50–6:05, 6:34–6:40). The `storm` shot stands 26–43° off
  dead astern at 65 m (nearer astern her square house and long side read
  as a kink). Portrait: her wide shots stand back until 1.15 × her length
  fits across (`fitAcross`, at most 2.8×); under water the pull-back is
  at most 1.2 (both her and the Lusitania). Bridge: her pilothouse's
  wing; stern: her after house by the funnel; boat: off her starboard
  quarter, 17 m up. `WRECK_VIEW.fitzgerald` looks at her bow toward the
  gap.
- **Light**: `stormDaylight(t)` from the sun's height at her place (NOAA,
  `sunPosition`): grey at 3:30 PM (sun 13° up behind the cloud), sunset
  about 5:10, black by about 5:45. No sun disc or shadows; an overcast
  hemisphere light, her two deck floodlights (the night's lamps, 260),
  her windows at full power, and six more deck lights along her hatches
  (`deckLightsOf`: an assumption, a laker's deck lights stood on the
  hatch crane's rails and the deck-edge posts) that only the sea, spray,
  snow and green water read (`runtime.lamps`, up to 8; no three.js
  lights). At night white things (foam, spray, snow, the green water's
  churn) keep `STORM_NIGHT_WHITE` (0.18) of their day light: her lights
  scattered by the snow and cloud (a look, not physics, as the 1.0
  night's starlight). The sea foams where it meets her hull and where it
  stands over her deck. Under water: cold fresh water, clear below the
  storm's murk (about twice the 1.0 night's water light), a light grey
  clay floor that follows the camera (she ends 76 km out), the lamp.
- **Far lights** (`StormSky`): the Anderson's masthead, range and side
  lights about 17 miles astern at 3:35 closing to 10 by 7 PM, 1.5° off
  her centre line to starboard (an assumption: dead astern her mast and
  funnel hide them), 6 px with a halo, seen only in the dark when the
  snow is thin (`snowAt`); Whitefish Point's light
  ahead is out in her real run (reported out that evening) and lit, a
  flash every 20 s, only in a calmer What-if storm (the builder's call).
- **Snow squalls** (`SQUALLS`): thin snow all afternoon, squalls about
  4:10, 5:15, 6:10 and 6:45–7:16 PM (an assumption but for the last,
  which the Anderson reported), clearing about 7:20; the fog thickens
  from about 6 km to under 2 km in a squall.
- **Particles** (`STORM_PARTICLES`, tiered; iPads start at medium):
  snow 2000 / 1100 / 600 (×0.25–1 by `snowAt`; within 30 m each flake
  streaks along the wind), far snow 700 / 380 / 200 (a squall's curtain,
  large and faint, only in the snow), spray 900 / 500 / 280, smoke
  220 / 120 / 70, clay plume 360 / 200 / 110, pool 5000 / 2800 / 1500
  (the liners keep their own pool), max size 120 / 80 / 56 px. A storm
  particle under 2 px on screen fades out instead of becoming a 1.5 px
  pinpoint (`STORM_MIN_PX`; the afternoon's are unchanged). Spray rises
  where the sea (`runtime.seaY`, the sim's) comes within 1.6 m of her
  deck edge, at 28 points along her sides and her stem. Soft particles
  fade out near the lens. The green water's foam lingers about a second
  of wall time after the sim's runs off (a look).
- **The floor**: once her bow strikes, the broken middle (140 plates,
  frames and hatch covers, one instanced draw) and a spill of taconite
  between her parts' torn ends; a plume of grey clay where each part
  lands (`bow-lands`, `stern-lands`; 45 s, by shown time).
- **Quality.** The frame-rate monitor's step down is ignored while the
  run is still computing in the browser (`stepQuality`: her run takes
  about three times the Titanic's), so the start never locks a touch
  device at a lower tier.
- **No per-frame allocation**: the ship rig samples the track with
  `sampleTrackInto` (one frame, its arrays reused, `deckWater` too);
  `stormSun` keeps its last answer; `sunDirectionInto`; the wind is
  worked out again only for a new field.
- **Ruling R16**: no "New ending found!" on her real run
  (`showsNewEnding`, story.ts); her What-ifs keep it.

## The Carpathia's morning (Task 6, the MVP cut)

The Lusitania's daylight pipeline (`timeOfDay: "afternoon"`, a 1.1 name
kept so the other ships' settings stay deep-equal) with her own place,
sun and colours. Added nothing beyond what she needs to read right.

- **Place and sun** (`CARPATHIA_HIT`, spec R6): her wreck's surveyed
  position, 49°30.03′ N 10°43.04′ W, at 9:15 AM BST = 08:15 GMT on 17
  July 1918: the sun 29.93° up at 91.60° (due east, low-ish). Read as GMT
  it would be 39.56° at 103.95°. Heading 270° (west for Boston; the great
  circle leaves at about 284°, the rhumb line at 260°; no source gives
  her course: ours), so her port side faces south and the sun is nearly
  astern. No coast, no iceberg.
- **Look** (`SceneSettings.daylight`, R7 visual only): a greyer haze
  (`#b3bcc4`, density 0.000055 against the Lusitania's 0.000027) and a
  paler, greyer sky overhead for the cloudy-bright morning; a deep blue
  sea, its ripple about twice the Lusitania's (0.75, a define in the sea
  shader: a moderate sea breaking up the reflections; the Lusitania's
  program is unchanged); broken cloud and small whitecaps (below). Under water:
  blue (`#1e5a82`) darkening to `#04121f` at her 150 m floor, exp² 0.0062
  to 0.0082 (clearer open-ocean water than the Celtic Sea's, so she is
  seen about 120 m off on the way down and on the floor), blue shafts,
  a grey-brown floor tint over the sand texture, the sun's ripples on it
  all but gone (0.035).
- **Light** (`daylight.sunColor`, `sunIntensity`, `skyColor`,
  `skyGround`, `skyIntensity`, named as the Britannic branch's `DayLook`;
  the Lusitania's are 1.1's 0xfff0d8 × 4 and 0xa9c8ee / 0x2f4a4c × 0.75):
  the low sun nearly astern left her port side in shade and the dazzle
  read near black, so her sky fill is stronger (× 1.5, a grey-blue sky
  over light off the sea, 0x7c8d9a) and her sun a little softer (× 3.6,
  broken cloud): the dazzle reads black, white and grey from port, the
  sunnier side not washed out.
- **Torpedoes** (`PlaybackState.torpedoes`, from `torpedoHits` in the
  game and in `?scene`): each track lands at its own time on the side it
  struck: hers from port (`trackSideY`: her half-breadth plus 0.05 m,
  9.9 m) at 0, 8 and 5700 s; each shows from `RUN_IN_S` (40.5 s) before
  its hit, so the 10:50 AM wake runs in then, not at 9:15. `preRollS:
40` on her spec (scene only) plays the first two running in; a run with
  no hit at the first moment (the U-boat alone) has no pre-roll. The hit
  columns (`columnOpenAt`, `columnSideY`: 10.1 m to port) rise at each
  hit's time. She has no second explosion (no `explosion` event), so no
  coal-dust cloud or steam; her one funnel's smoke thins as her steam
  fails (the existing headway rule, her 60 s half-life). The Lusitania's
  tracks and columns are 1.1's (13.4 / 13.6 m to starboard, `hitTimeS`).
- **×1 at each hit** (`PlaybackState.hitTimesS`, `inOwnHitWindow`): on
  the cinematic camera her hits play at ×1 from 20 s before to 20 s after
  each, the 10:50 AM one too. The Lusitania keeps `inHitWindow`.
- **Boats**: port boats 8 and 10 (`wreckedAtT` in `CARPATHIA_BOATS`,
  carried on `BoatRecipe.wreckedAtT`) are hidden from the engine-room hit
  at 8 s (`boatWreckedAt`: a torpedo at that time on that side within
  8 m); a What if that spares the engine room spares them.
- **Cameras** (`carpathiaShot`, `carpathiaView`): `run-in` high off her
  port side beside the track's far end, looking in at the hit (again for
  the 10:50 AM torpedo, `torpedoInView`), `hit` low off her port bow,
  `list`, `boats` (high off her port quarter) / `port-boats` (her
  starboard side's), `list` again once all are away, `bow-down`,
  `grounded` (her stern up, off the port quarter), `grounded-below`
  (under water off her port beam as she swings down, R22: from 3 s after
  stern-under to 8 s after `stern-lands`, 16 s after `bow-lands`),
  `on-floor` (circling the upright wreck off her port side). Bridge: her
  port wing; stern: over her stern deckhouse; boat: low off her port
  quarter. `CARPATHIA_HULL_BOXES` from her data. Every view stays above
  −150 + 2 m and outside her boxes (tested over her whole run).
- **The white water** where her stern goes under is 10 m in from her
  stern (`max(-100, sternX + 10)`; the other ships' stay at −100).
- **Rockets by day** (R13; GOL: fired to call the patrol vessels;
  `dayRocketParticles` in `afternoonEffects.ts`): in daylight a socket
  signal's stars barely show, so any daylit ship's rockets draw no stars
  and set no `runtime.flash` (`rocketFlash(age, true)` is 0). From her
  starboard bridge wing (her `bridge` place, half her beam out; where she
  was at launch, kept per run): a thin white-grey smoke trail up 200 m
  in 4 s (laid evenly in height, each bit widening and drifting from when
  it was laid, gone 16 s later), a pop at the top (six additive points
  for 0.25 s, drawn into the night buffer from `AfternoonEffects.pops`),
  then a grey-white puff (shaded underneath) that spreads, drifts the
  way her smoke does when she lies stopped (1.5 m/s astern, 0.25 m/s
  across) and fades over 20 s. Particles per tier like `DAY_PARTICLES`
  (110 trail and 150 puff at high, × the tier's share), in the two
  existing point buffers: no new draws. The Titanic's night rockets and
  the rocket sound are unchanged.
- **Her convoy** (R12; `convoyMotion.ts`, pure, and `Convoy.tsx`): the
  escort left early on 17 July and the convoy split; she was commodore
  ship of the remaining seven (thegreatoceanliners.com, Wikipedia), so
  six other steamers. After the first torpedo "the convoy scattered at
  full speed" (GOL). No source gives their names, stations, paint,
  speeds or courses: all ours. Three columns 3 km apart, she at the head
  of the centre one, ships 2–2.6 km apart in a column (an open order,
  wider than a close convoy's 3–5 cables: the escort had gone), 2.2–4.4
  km from her; at her 10 knots (R9) until the first hit's time (the
  run's first torpedo, `scatterAtOf`; a What-if starts them later), then
  each, 40–110 s after it, turns at 1°/s (a steamer with the helm hard
  over) 35–115° away from her and works up (0.012 m/s²) to its full
  speed of 11.5–13 knots, the two astern of her sheering off to
  starboard past her stopped hull. Everything is a function of the shown
  `t` (seeking is right; tested: continuous, never within 1.2 km of her
  or 800 m of each other). By 10:00 AM all are more than 12 km off; they
  fade into her haze from 22 km (at 28 km it leaves under a tenth of
  their contrast) and are not drawn past 28 km, all of them by about
  10:30, well before the third torpedo. They sit lower with the earth's
  curve beyond the camera's horizon (`hullDownM`, 7/6 of the earth's
  radius for refraction). One low-detail steamer shape (about 350
  triangles: hull with raised forecastle and poop, midships house and
  bridge, one raked funnel, two masts thickened to hold a pixel)
  instanced six times, scaled to 110–135 m; paint per ship in the shader:
  plain battle grey, a darker grey, or one of two dazzle patterns (bold
  black, white, blue-grey and grey bands whose angle flips along her and
  differs side to side), British merchant style of 1918. Their smoke: one
  camera-facing ribbon each (75 s of drift on the wind less their way,
  rising 34 m and widening to 45 m, heavier at full speed). Two draws
  (hulls, smoke), four with the high tier's reflection; none at the low
  tier or under water.
- **Broken cloud and whitecaps** (R7, from the sinking photograph:
  `DaylightLook.clouds` 0.5, `whitecaps` 0.03; shader defines, so the
  other ships' sky and sea programs are unchanged; no new draws). The sky:
  value-noise cumulus on a layer, half the sky covered, grey underneath,
  lit at the edges toward the sun, thinning into the haze at the horizon;
  cloud over the sun hides its disc. The sea: small whitecaps in 14 m
  cells breaking in groups (where a 140 m noise is high), each a ragged
  crest across the wind that flares in a second, spreads downwind and
  fades over a few (a 7–12 s cycle per cell); past 700 m only their
  average whitening is left, so they never flicker as pixels.
- **A faint sea mirror** (`DaylightLook.mirror` 0.2, the `DAY_MIRROR`
  define; Task B4): at the high tier the planar reflection is blended at
  a fifth over the sea's own sky gradient, so her moderate, wind-broken
  sea no longer mirrors the clouds and her hull like a calm one (the
  sinking photograph's sea is grey and broken, with no reflections; the
  other ships keep the full mirror, and no draws change).
- **Not in this cut** (follow-ups): steam from her waste pipe.

## Performance (see the task 4 report for numbers)

- The planar reflection is a second scene render at 1024² (high only).
- Bloom at half (high) or 0.35 (lower) resolution; MSAA 4× at every tier (changing it rebuilds the composer).
- The models are built once at `MODEL_QUALITY` (high detail: rigging and rails), never per tier.
- Double-tap fly-to raycasts the hull boxes (`HULL_BOXES`) in each part's frame, not the meshes.
- A place pin's camera is lifted to stay 2.5 m above the sea, so it never sits inside the flooded water.
- Hidden models (whole after the break, halves before it) cost no draws.
- X-ray adds about 5–10 draws (water, lines, gashes, blockouts).
- DPR: high 2, medium 1.5, low 1 (capped by the device).
- The Fitzgerald (task 6 report): 36–42 draws, about 190k triangles at
  the top tier; 36–42 draws, about 120k at medium.
- The afternoon adds about 3–5 draws (day sky instead of stars, coast,
  torpedo track, day particles; shafts and floor only under water). No
  shadow maps (they would pass the ship again). Bloom threshold 1.6 by day
  so sunlit paint does not glow. Her lights and lamps run at 2.5 %.

## The Britannic's morning (1.4)

- **Settings** (`SCENE_SETTINGS.britannic`): `timeOfDay: "morning"`, drawn
  as the afternoon is (`isDaylit`) with its own look (`DAY_LOOKS.morning`:
  a warm low sun, the Aegean's deep blue, clear blue water, a pale sand
  and mud floor; the afternoon's look is 1.1's constants exactly). The
  scene's origin is her place at the mine (`BRITANNIC_MINE`, 37.6886 N
  24.2388 E), worked back from her wreck (37°42′05″ N 24°17′02″ E [WP])
  along the sim's real run (4.2 km, most of it east-north-east after her
  turn): about 3.8 nmi N 70° W of Port St Nikolo light (sim README: [FI]
  3 miles N 48° W, Divernet 4 nmi). Her heading there (the scene's +x) is
  N 18° E (`BRITANNIC_HEADING_DEG`), her course up the channel.
- **The sun**: NOAA's algorithm (`sunPosition`, from Meeus) at 08:12 EET
  (06:12 UTC, the sources' clock) on 21 November 1916 at the mine:
  **9.97° up, azimuth 124.87°** (south-east by east). After her turn
  (heading about 88°) it is on her starboard bow, behind Kea.
- **The coast** (`Coast.tsx`, one draw): Kea and Makronisos from
  OpenStreetMap's outlines (simplified to about 300 m), Kea rising to
  Profitis Ilias (568 m), Makronisos to about 280 m; Attica from west of
  Cape Sounion to Porto Rafti from the chart (about 300 m). Heights true
  (`KEA_HEIGHT_SCALE` 1; it was ×1.5 to read at 6–12 km, but at true
  height Kea still stands clear on the horizon in the turn and in the boats
  shots), and a share of the hills' own colour as light (`vColor × 0.3`) so their shaded side,
  between her and the low sun, reads brown-green. Port St Nikolo light as
  a small white tower. No temple, no people. Kea lies ahead to starboard
  once she has turned, Attica and Makronisos low and hazy to port.
- **The mine** (`afternoonEffects.ts`): a white column at her starboard
  side by the hole (`realNight[0].x`, 84.3 m: hold 3 against the hold 2/3
  bulkhead, under the forward well deck), at the waterline, at the sim's
  `explosion` (`hitColumnTimes`; a What-if's other mines 3 s apart), no
  track (`hasTorpedoTrack`), no second explosion (`hasSecondExplosion`).
  The column rides with her while it stands (a look: at 20 knots the real
  spray fell astern of the hole) so it reads where the mine struck. The
  playback keeps a mine ship's hits (the HUD's "the mines").
- **Smoke** from her three working funnels (the fourth a dummy) thins
  with her speed: 0.25 + 0.75 × her track's speed over 20 knots (the sim's
  `speedAt` profile as run, so a What-if with her engines stopped thins
  too).
- **The turn and her wake**: the rig poses her yaw from the track; her
  wake follows her stern's path (`runtime.wake.path`, 8 points 20 s apart,
  a polyline the morning's sea shader measures; `WAKE_PATH` define, the
  morning only). Its "stern up" test uses her waterline aft (the liners'
  keel test hides their wake once hit: a follow-up, left as it is).
- **Boats** (R15): stowed in their chocks or gantries until their
  `boat-lowered` event, swung out (15 s; an inboard Welin boat on its
  outboard partner's davits), lowered (60 s), then pulled out from her
  side and a little ahead of the beam (`mineBoatAt`), never aft toward her
  screws, coming to rest 60–170 m off her side, a set's boats fanned
  further ahead and further out so none share a spot. Fun over realism:
  they keep station off her while she has way (`mineBoatHoldUntil`: her
  stop at 8:50, or her bow on the floor if sooner), as if lying off her,
  though 2 knots is more than a boat could pull; otherwise her way left
  the first boats 300–750 m astern and out past the boats camera (165 m
  off her side) by 8:45, and only two or three showed. From her stop they
  lie where they are and she leaves them astern when she goes ahead
  again, 40 m or more out from her side by the time her stern passes
  (`afternoonEffects.test.ts`, which also checks every boat down by 8:45
  is afloat, apart and near her).
- **The bent bow** (R12) bends about the line through the hinge that is
  upright in the sea for her pose (`applyBowBendAbout`), so the bow lies
  on the floor where the sim puts it (within 0.5 m: `bowBend.test.ts`):
  on her side it is the stem bent up from her keel line.
- **Funnels on the floor** (`funnelWreck.ts`): after the sim's
  `funnel-falls` and the topple, each sinks (40 s) to its spot beside the
  wreck's last pose and lies there; the model's own funnel groups (no
  new draws).
- **The foremast on the floor** (`mastWreck.ts`) [WP]: once her bow lands
  (the strike that bends it), if she ends whole, sunk and on her side,
  the foremast (`handles.foremast`) comes down over 30 s to lie bent
  (about 30°, toward her bow) on the floor beside her forward end, its
  wires hidden. Where she floats, breaks or lands upright it stays on
  her. Its own mesh (one draw); bent in place on the CPU (a few hundred
  vertices, only while it moves).
- **Camera**: `BRITANNIC_HULL_BOXES` (the Titanic's on her 94 ft beam);
  her cinematic shots are the Lusitania's (hit, list, boats, port boats,
  bow down, grounded above and below, on the floor) with `turn` (40 s–5
  min, high off her port quarter, Kea ahead) and `morning` (the title).
  Floor 120 m; `keepClear` is tested with her wreck's pose (on her side,
  turned 70°). `WRECK_VIEW.britannic` looks along her from over her port
  side and off her deck side (funnel 1 on the floor there).
- **X-ray places**: the wheelhouse; hold 2's stores and the torn plating
  of the hole; boiler room 6's boilers inside the inner skin; the open
  E-deck portholes; the gantry's motor and drum; the low-pressure
  turbine and its condensers.
- **Perf**: three scenes (`shipwreck-britannic-blast`, `-boats`,
  `-grounded`) at the top tier, hospital paint (Task 6 report).

## The Concordia's night (1.9)

- **Settings** (`SCENE_SETTINGS.concordia`): the Titanic's night look
  (`timeOfDay: "night"`, the same starlight and fog) with the island
  (`coast: true`), her heading 350° (`CONCORDIA_NIGHT`: 42.36° N 10.92° E,
  21:45:07 CET = 20:45:07 UTC [MIT §3]), a thin broken cloud
  (`clouds` 0.3: "partly cloudy" [MIT §2.3]), a light north-east chop on
  the sea shader (`chop` 0.4, short waves running toward 225°: the wind
  E-NE 17 kn, "rough sea NE 4" [MIT §2.3]; a look only, the sim's water is
  still) and her own darker blue water under the surface. Every other
  ship's settings deep-equal what they were (`settings.test.ts` against a
  fixture written before her night was added).
- **The moon** (`moonPosition`): the Astronomical Almanac's low-precision
  lunar formulas (about 0.3°), topocentric, at the shown clock (the
  frame's real seconds after 21:45:07). At the strike it is 4.5° under
  the eastern horizon; it rises at about 22:05 at 91° (timeanddate.com:
  moonrise at Rome 21:59 CET at 91°, Giglio 1.58° further west, about
  6.5 minutes later); at her rest (00:41) it stands about 25° up at 119°,
  a waning gibbous about 76% lit (timeanddate: 83.9% on the 13th, 74.5% on
  the 14th). So her lit run and the strike are moonless; from 22:05 the
  moon (disc, glow, its path on the chop, a faint blue-white directional
  light) is in the east, over the sea, away from the island. The disc is
  drawn round (no phase shape: a gibbous reads round at its size).
- **The island** (`giglio.ts`, `Coast.tsx`, one draw): one grid over land
  and sea (10 m where she sails, drifts and lies; 60–300 m out to the
  edges). Offshore every vertex is her seabed's `floorAt` (the sim's own
  floor: `giglio.test.ts` checks every floor vertex to 0.2 m); inland of
  the same traced shoreline (`shoreDistance` < 0, [OSM]) the land climbs
  from the shore at the profile's own slope, then the granite coast's
  (never lower than that rise up to 70 m: SRTM's 200 m lattice carried
  its sea-level samples a cell inland and drew flat sheets there), into
  SRTM's heights 30–200 m in [SRTM: 1″ (30 m), sampled every
  0.002° over 42.335–42.395° N, 10.870–10.934° E through OpenTopoData's
  `srtm30m`], with ±6 m of hashed roughness (ours). So the drawn waterline
  is the sim's shore (within 5 m along the fine grid's edges: tested).
  South of where the traced shore begins (south of Giglio Porto) the land
  slopes into the sea by the grid's edge, about 2 km short of the real
  south cape (not drawn: never in her shots). Heights true: Poggio della
  Chiusa 485 m, Giglio Castello about 400 m on the ridge [OSM]. Colours:
  dark macchia over grey granite, bare granite at the shore [WC], with a
  little of their own colour as light (×0.06) so the hill reads against
  the stars.
- **Le Scole** (`rockArrays`): each islet of her seabed as a granite lump
  over its bump, standing out of the sea (`isletHeight`: 1.5 m + a quarter
  of its radius, at most 10 m; not surveyed in any source we have, so
  ours, to read from her decks at night). The rock she struck: the sim's
  islet is a round bump (57.5 m deep under her side at the strike), but
  the real rock reached her below the waterline [MIT §3, §4.7.2], so a
  ridge runs from Scola piccola to her port side at frame 124, its face
  0.3 m off her plating (`STRIKE_GAP_M`) from 1.5 m under the sea down to
  the floor: it meets her as she passes and never goes into her. A look,
  not physics (the sim's floor is unchanged). The rock left in her side
  is the model's (from 7 s, in a run that opens WTC 4).
- **Under water** (`Environment.tsx`): the grid's floor mesh (its own
  draw, only from under the sea) coloured by depth: granite above 6 m,
  Posidonia meadows broken by sand and boulders to about 35 m, sand and
  mud below [WPP, MIT; Posidonia oceanica grows to about 35–40 m in clear
  water, WP "Posidonia oceanica"; the meadows round her wreck, WPS
  "environmental concerns"]; the spurs (`SPURS`) as granite lumps; and
  about 2,600 seagrass clumps (five narrow blades, about a metre) as one
  instanced draw on the meadows round where she lies. The submersible
  lamp is full on from 4 m down and the ambient light under her is 0.6
  (the Titanic's 0.25) so the shallow shelf reads.
- **Reflections**: her night's sea takes four more taps of the planar
  reflection, stretched up and down the water (`SOFT_MIRROR`), so the
  harbour's small bright lights do not show the mips' squares.
- **The lights** (`giglioLights`, one draw of points): Giglio Porto's,
  Arenella's and Giglio Castello's houses [OSM building outlines' centres:
  a third of the Porto's, a quarter of the Castello's], one to three lit
  windows each (one, at under half the brightness, in Giglio Castello, whose
  close-packed houses 1.5 km off otherwise ran together into one glow),
  warm (a few cool); sodium lamps every 30 m along the harbour's
  quay; the two mole lights [OSM seamarks]: E 1488 on the Molo Rosso
  (the eastern breakwater), flashing red every 3 s (0.5 s on), 9 m, 7
  nmi, and E 1490 on the Molo Verde (the northern one), flashing green
  every 3 s, 9 m (Lighthouse Digest: a green conical tower). Their towers
  are small red and green columns in the land's draw. No people.
- **Her rails** are unlit lines in their paint's colour (white): for a
  ship with a blackout they dim with her lights (`dimRails`), to her
  emergency level after `lights-out`, so they do not glow.
- **Her lights** (`ShipRig.tsx`): lit end to end until the sim's
  `lights-out`; then a 2.5 s flicker (`blackoutFlicker`) and only her
  emergency panes, the model's fixed mask at `blackout.emergencyLight`
  (`setEmergency`; 0 before `lights-out`, so a seek back before it, or
  another ship, has none), her deck lamps at a quarter of that level.
- **The strike** (`strikeSpray`, `Effects.tsx`): from the first
  `collision` until the rock lodges, white water thrown up and trailing
  aft along her port side at the waterline, where the rock is (it stays
  put while she runs on past it: frame 124 less how far she has run,
  never aft of frame 52). It lodges (`rockLodgedT`) when Le Scole's tip
  reaches frame 52 along her side, about 13 s in at her sim's 8.3 kn (the
  gash's 7 s assumes her 15.5 kn); the model's rock shows in her side
  from then, so it is the islet's. Once a run; none without a collision
  (no spots: she sails past).
- **Her boats** (R19): lowered as the sim's `boat-lowered` events say
  (starboard first from 22:55, then port; three port boats stay), then
  motoring in to Giglio Porto (`boatRoute`: out from her side, a port
  boat round her bow, to a fan of slots off the harbour mouth between the
  mole lights) at a lifeboat's 6 knots by the run's real time (`realT`:
  18 shown m/s on the aground clock's sixth of real time, 3 m/s blown out
  to sea), each with a small white lamp. No people.
- **Camera**: `CONCORDIA_HULL_BOXES` (the Carpathia's rule on her data:
  her hull and superstructure blocks, deck 14 at 50.6 m). The ground
  (`groundFor("concordia")`: the island's land and her sloping floor)
  replaces the flat floor for the camera's clamp (`clampAboveGround`) and
  for `keepClear`'s faces, so no camera goes under her floor, into the
  island, or into her lying at 65° (`cameraMath.test.ts`: 720 orbit
  points round her rest). Her cinematic shots: `giglio` (the title and
  her lit run past the island, from her starboard bow on the sea side),
  `giglio-strike` (0–40 s, low on her port quarter: the white water and
  the rock), `giglio-drift` (out to sea from her, looking in: Giglio
  Porto behind her), `giglio-boats` (between her and the harbour, to
  seaward: the boats going in), `giglio-aground` (from the sea off her
  port side: her bottom half out of the water, the harbour's lights
  beyond). Her underwater view: when a spur lies under her, low across
  the shelf at its granite with her starboard side lying on it (60–75 m
  off, the first clear bearing round from her starboard beam toward her
  stern); else ahead of her bow, looking aft at her starboard bilge. Bridge: her starboard wing on deck
  8; stern: the aft terraces on deck 9.
- **The other outcomes**: no spots (no `collision`) sails past lit, no
  white water; four compartments rest at about 17° on the shelf; "blown
  out to sea" sinks stern first in 146–150 m (the profile 2 km out),
  where the floor mesh is deep and coarse: no island floor under her.
- **Perf**: three scenes (`shipwreck-concordia-salute`: lit, passing the
  island before the strike; `-drift`: 22:33, after the blackout, listing
  about 10°, the harbour behind; `-aground`: on her side, the harbour's
  lights) at the top tier (Task 6 report). The island (grid, normals, rocks, lights,
  seagrass and its instance matrices) is built a step at a time
  (`giglioBuild`, a generator: 762 steps, the longest 1.5 ms in node, 44 ms
  in all) by `GiglioBuild` each frame, 1.5 ms while her night computes and
  6 ms after, so no frame is blocked; the island and its floor appear when
  it is done (about a second in) and the CPU arrays are kept for the page
  (the GPU copies are disposed with the components). The camera's ground
  (`concordiaGround`) costs about 0.5 µs a call (the seabed's per-cell
  shore candidates), about 0.01 ms a frame.
- **Attribution**: coastline, buildings, harbour lights and place names
  © OpenStreetMap contributors (ODbL), https://www.openstreetmap.org/copyright.
  Heights: NASA SRTM (public domain), through OpenTopoData.

## The Poseidon's night (Task 9)

She is made up (spec "Her first-ship-made-up rule"): everything in her
scene that is not the sim's is ours and is a look, named so below. The
sim's numbers (the wave's size [DRA] [QE2] [ROG], her swell [ATL], her
blackout's angle [SOL]) are cited in `lib/shipwreck/sim/README.md`, "The
Poseidon".

The Poseidon's night adds:

| File                 | What                                                                                                                                                                       |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `poseidonShots.ts`   | Pure: her cinematic shots (party, wave, roll, keel, dome, dive, floor), her bridge and stern views, `orbitOnceCapsized`.                                                   |
| `poseidonEffects.ts` | Pure of three.js: the spray sheet at the hit, the white water where she rolled (`runtime.foamPatch`), air bubbling from her smashed openings keel up. Into blended points. |

- **Settings** (`SCENE_SETTINGS.poseidon`, R12): the storm's pipeline held
  at night (`timeOfDay: "storm-dusk"`, `storm: true`, `stormLight: 0`),
  so the sea is her track's own waves: her winter swell (Hs 3 m, 12 s, from
  her port beam [ATL]) and the rogue wave's group (`StormSea`). Over it a
  **clear starry sky with no moon** (`stars: true`: the night `Sky`, the
  Titanic's 6,000 stars, no `moon`: a made-up date has none to work out),
  the 1.0 night's horizon haze (`NIGHT_FOG`, density 0.00011: no snow),
  no coast, no iceberg, and under the surface the deep Atlantic's dark
  blue (`#04203a`), black toward her 4,000 m floor [ATL]. **By day** (the
  time button's "The big wave by day", `sceneSettingsFor(…, "storm-day")`):
  the stars dropped and a grey winter overcast (`POSEIDON_DAY_LOOK`, ours)
  on the storm's own daylight. Every other ship's settings, at every hour
  the button offers, deep-equal 1.10.0's (`settings.test.ts` against
  `fixtures/otherShipsTimes.json`, written from 1.10.0's `settings.ts`).
- **Starlight** (`STARLIT`, `Environment.tsx`): a hemisphere light of
  0x8a96b4 over 0x1a2028 at 1.9 (the Titanic's starlight is 0x4a5c86 at
  0.9). A look, not physics: a moonless open ocean is darker than that,
  but a young player must see her lit decks, the wave's dark wall and,
  after the blackout, her red bottom keel up (placeholder Task 7 shot 23
  was nearly black). The sea reflects the night horizon's haze low and a
  near-black sky overhead (`STAR_SEA`), and white water keeps 0.3 of its
  daylight brightness at night (the storm's `STORM_NIGHT_WHITE` is 0.18).
- **Her lights** (`ShipRig.tsx`): a party night, lit end to end (no
  people) until the sim's `lights-out` (9.4 s, past 60° of roll [SOL]);
  then the Concordia's 2.5 s flicker and only her emergency mask from the
  cruise kit (`blackout.emergencyLight` 0.25). Two floodlights over her
  top deck (forward of the ballroom, aft by the sun deck; the liners'
  strength) light her and the swell; her window rows on decks 3–6 as six
  lamps three a side just outboard (`deckLightsOf`) put her light on the
  water (`runtime.lamps`, the storm sea's lamp slots; no three.js lights).
  After the blackout, her emergency lights **glow up through the water
  round her hull** (`runtime.underGlow`, the storm sea's `uUnderGlow`:
  ours, a look) while she floats keel up, so her silhouette reads on a
  dark sea. Lit panes under the water keep the model's own dimming
  (`setDeckPower`), as every ship.
- **The wave on screen** (R10, looks only; the sim's sea, her ride, her
  flooding, the camera's and the spray's heights all read
  `boardingElevation`, unchanged). The sim's linear packet looks like a
  smooth 30 m hill, so for a group with `ride: false` (her rogue wave,
  and only it: `rogueLookOf`) the shader adds a Gerstner-style horizontal
  shift toward its crest (Q so that k·a·Q = 0.75 at the crest,
  `ROGUE_SHARPEN_MAX`: under 1, so the surface never folds; the slope is
  divided by the squeeze 1 − Q·k·a·cos p, never under 0.25), its crest
  leaning forward (0.35 m per m of crest height, `ROGUE_LEAN`), and a white
  breaking lip along the crest, stronger on its front face, from 8 s
  before her (full from 4 s, about 150 m at its 23 m/s phase speed) until
  10 s after (`rogueLipAt`). Its face is a dark wall: the whitecaps read
  the sea's height without the rogue's own (`vRogue`, with its
  second-order part), so only its lip is white. Every other group (the
  Fitzgerald's "three sisters") packs zeros, so her sea draws exactly as
  before (`seaWaves.test.ts`: the same uniforms, the look all zeros).
- **Spray, foam and bubbles** (`poseidonEffects.ts`, in the storm's
  blended points: no draw call of their own). At the hit (`collision`,
  once, 6 s) a sheet of spray thrown up her port side from the waterline
  where she was at the hit (16–38 m/s up: to her top decks and over them,
  4–18 m/s across her to starboard, ballistic), catching her deck lights
  until they go out. White water on the sea round her from the hit
  (`runtime.foamPatch`: 90 m growing to 260 m, strong while the wave
  breaks over her and she rolls, thinning over the minutes she floats
  keel up, gone a minute after she is under). From `capsized` until 40 s
  after `stern-under`, air bubbling out of every opening the wave smashed
  that is under the sea, in wobbling columns to the surface (rising about
  a metre a second: a look); from above the sea only the fizz where they
  break it. Her side spray (`StormEffects`, the Fitzgerald's deck-edge
  spray) stops past 40° of roll (on her side or keel up every edge is
  under the sea), there is no snow (`snow` is the Fitzgerald's), and her
  funnel's exhaust stops at `lights-out` (her diesels stop). Counts per
  tier: `POSEIDON_PARTICLES` (spray 2,200 / 1,300 / 650; bubbles 420 /
  240 / 120).
- **Camera** (`POSEIDON_HULL_BOXES`, `poseidonShots.ts`): her hull and
  tiers by the Carpathia's rule on her data, plus a box over the
  ballroom's for the dome's crown (9.5 m over deck 14). The free camera
  keeps out of them in her own frame, so they hold at any roll
  (`cameraMath.test.ts`: sampled orbits at 0°, 90° and 180°, afloat and on
  the floor, never inside her and never under the floor). Her cinematic
  night: the lit ship on the swell (a slow circle, 430 m out), the wave
  coming (from 28 s before it, off her starboard quarter, low, the wave
  rising behind her across her port side), the roll-over from ahead, keel
  up from off her stern quarter (her red bottom, propellers and rudders in
  the air; 70 s), then under water beside and below the ballroom's dome
  facing the deep, the dive (from 15 s before `bow-under`), and keel up on
  the floor (a slow circle, 230 m out, 70 m over her). The bridge (her
  starboard wing on deck 9), the stern (her sun deck) and the lifeboat
  cameras hand over to the free camera from her keel-up shot at
  `capsized` (`orbitOnceCapsized`): no camera upside down in her flooded
  bridge. A run that never rolls over keeps them.
- **X-ray** (`XRay.tsx`, `boxWaterGeometry`): her compartments' water as
  every ship's, and her named superstructure boxes' water
  (`SimFrame.boxWater`) as blocks, the ballroom as a 24-sided drum, cut
  at each box's level (`waterLevel` over `boxSamples`: level with the
  earth at any pose, so right upside down: tested at 0°, 90° and 180°).
  "Water here" at her bridge, ballroom and lobby (`Place.boxId`) reads
  their box's water from the floor, or keel up from the roof that is then
  underneath, never more than the room is tall (`boxDepthAt`). The in-run
  hull diagram draws her boxes' water too (`HullDiagram`'s `boxWater`).
  Blockouts: the bridge's wheel and telegraphs, the ballroom's round
  floor, dance floor and chandelier, the lobby's floor and glass lift
  shafts, the generator room's four diesel sets (ours).
- **GLSL guards** (1.8.2's lesson: NaN is a black screen on real GPUs and
  invisible in SwiftShader): every `pow`/`sqrt`/`log` argument in the
  storm sea's shaders and wave function is clamped and every division is
  by a literal or a `max(…)` (`shaderGuards.test.ts` scans them; the
  Fitzgerald's output is the same: only zero-distance cases change).
- **Perf** (the top tier, `e2e/perf-budget.json`): `shipwreck-poseidon-party`
  (lit on the swell, the wave rising behind), `-wave` (the crest at her,
  the spray, the roll starting), `-keelup` (keel up, propellers in the
  air, bubbles): 34 draw calls and 285k triangles each (her model 28 calls
  and 166k at night; the storm sea's rings, the sky's two draws, the
  points). The spec's ceilings are 160 and 450k. The three are identical
  although the seeks do take effect (checked: `getState().t` moves to -35, 2
  and 55 s): spray, foam and bubbles are points in a buffer that is drawn
  whole every frame, so the counts do not move with the night.

## The Olympic's afternoon (the Hawke crash)

HMS Hawke strikes the Olympic's starboard quarter off Cowes at 12:46 PM
GMT on 20 September 1911 (spec R10–R12, R20). The rammer's data, path
and the ram-mode seam are in `lib/shipwreck/ram/README.md`.

| File                     | What                                                                                                                                                                                                                                                 |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Rammer.tsx`             | The ship that struck her (`spec.rammer.kind`; the Hawke's model is `model/hawkeGeometry.ts`, one draw call; every ship of the game her full model, 1.54, `rammerCrush.ts` crushing her bow but the river pair's), posed by `rammerPose` every frame. |
| `model/hawkeGeometry.ts` | HMS Hawke: grey hull with a ram forefoot, two funnels, two masts, gun shields fore and aft, boats. About 506 triangles, one geometry with an `aPart` attribute.                                                                                      |

- **Settings** (`SCENE_SETTINGS.olympic`): the Lusitania's daylight
  pipeline and haze colours, the sun worked out for the place and time
  (`OLYMPIC_HIT`, about 40° up at 195°), heading 100° down the Solent, no
  coast and no iceberg. The squally rain is not drawn.
- **The Hawke** (`Rammer.tsx`, `useFrame` priority −1.6: after the ship,
  before the effects and the camera): hidden behind the title and until
  the run's first frame. It works out the hit point once per run
  (`rammerHitXFor`: a What if moves it), the struck ship's half-breadth at
  the ram's depth there from the run's own hull (a crossover's, not the
  Olympic's), and poses her from shown time. Her bow crushes back 5 m,
  bends 2.4 m away and sags, darkening to scraped rust, over the second
  after contact. She heels away from the blow. She writes
  `SceneRuntime.rammer` (place, bow, heading, speed, hit x, shown). At the
  high tier the sea's reflection draws her too.
- **Effects** (`Effects.tsx`): at contact, for 4 s (`rammerSpray`), a
  burst of white spray at the hit on her side (the rocks' droplets, 1.6×
  the size, thrown higher and outward). The Hawke's own bow wave and wake
  (70 + 130 blended particles) while she has way on. In
  `afternoonEffects.ts` a `collision` cause shows no torpedo column and
  never swings her boats out (she never needed them).
- **Camera** (`cameraMath.ts`, `olympicShot` / `olympicView`): the run-in
  from high off her starboard quarter with the Hawke between (shown time
  below 0), the hit close and low by the quarter (to 12 s), the Hawke
  falling astern with her stern in frame (to 55 s), then her afternoon
  circle and a low stern view showing her settled by the stern. A What if
  that sinks her uses the Lusitania's shots from 60 s before she goes.
- **Sound** (`audio/cues.ts`, `beds.ts`): the collision is the Titanic's
  iceberg crunch; no rockets, no davits. Her bed is a day bed whose
  engines follow her way.
- **Captions** (`lib/shipwreck/story.ts`): two run-in lines, "She steams
  past the town of Cowes…" and, from `rammerTurnAtS`, "HMS Hawke turns
  toward her!".
- **Dev check page**: `/shipwreck?scene&ship=<any id>&wreck=<id>` renders
  any ship, or a crossover (`&wreck=`), with the scene alone.
- **Numbers** (high tier, run-in): about 68 draw calls and 295k
  triangles; the Hawke adds one draw and its reflection. Ram mode
  (`shipwreck-ram-hit`, the Fitzgerald into the Titanic at the blow): 74
  draws, 298k triangles.

## The Normandie's night at Pier 88

The fire at Pier 88, 9 February 1942 (spec R3, R5, R13, R14, R21): she
lies bow east toward Manhattan with the pier on her **starboard** side and
the slip, the river and the fireboats on her **port** side; she lists and
rolls to port, toward the river. Everything here that is not the sim's
(her list, roll, water and hoses' flow) is a look, named so below.

| File                      | What                                                                                                                                                                                                   |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `fireEffects.ts`          | Pure of three.js: the fire's timeline, where it burns (`fireBoxesOf`, `fireSpots`) and when each spot catches, the hoses' arcs (`arcPlans`, `arcPoint`), the fireboats, the wind, the counts per tier. |
| `FireAtPier.tsx`          | Flames, smoke and steam (instanced billboards, one material each), the hose arcs (one ribbon mesh), the fireboats (one merged mesh) and the fire's glow (one point light).                             |
| `pierLayout.ts`           | Pure: Pier 88's size and place from her data, the ground the camera keeps above, Manhattan's blocks and landmarks.                                                                                     |
| `Pier88.tsx`              | The pier, its shed and the land (one mesh), the shed's windows and lamps (one), Manhattan (one shader mesh), the pier's lamp light.                                                                    |
| `normandieShots.ts`       | Pure: her cinematic shots (pier-fire, pier-hoses, pier-night, pier-roll, pier-rest), her bridge and stern views.                                                                                       |
| `lib/shipwreck/moored.ts` | The playback holds her earth x, y at the pier (below).                                                                                                                                                 |

- **Effects place themselves from the ship**: the burning boxes are the
  ones her hoses' `into` lists name (else her top three boxes), so a
  crossover (another ship in her story) burns along its own upper decks
  and the arcs land on its own sides; the pier and fireboats stand off
  its own beam. `fireEffects.test.ts` checks every ship's spots lie on her.
- **The fire** (the story's numbers): starts amidships on the promenade
  deck at 2:30 PM (shown 0), spreads forward with the NW wind through the
  three upper decks (`SPREAD_FORWARD_S` 3000 s; aft at 0.35 of that;
  each deck up 480 s later), at its height by about 1 h (`FIRE_FULL_S`),
  under control about 5:45 PM (`FIRE_CONTROL_S` 3.25 h, then damped over
  15 min to a smoulder of 0.25), out when the hoses stop (`fireOutT`:
  the hoses' last `toT`, 5.5 h, 8 PM). Smoke lingers 30 min after.
- **The wind** (`WIND_FROM_DEG` 315, NW): the smoke drifts 5 m/s
  downwind (toward her bow and the pier) and rises 3.2 m/s. A look.
- **The hoses** (`arcPlans`): drawn only while the sim's `hoseM3s` is on,
  their width and brightness from it (`hoseStrength`). Port: each
  fireboat's monitors (two at the top tier) onto her port decks.
  Starboard: from the shed roof and the apron, alternating, onto her
  starboard side. Steam puffs where they land. The fireboats (36 m,
  `FIREBOAT`) stand 26 m off her port side and back off 160 m over 30 min
  once she leans past them (`fireboatAway`), then are hidden.
- **Counts per tier** (`FIRE_COUNTS`, high / medium / low): flames 180 /
  120 / 64, smoke 110 / 72 / 40, steam 18 / 12 / 6, pier arcs 5 / 4 / 2,
  fireboats 3 / 3 / 2, monitors 2 / 1 / 1, arc segments 20 / 14 / 10,
  city blocks 340 / 230 / 140.
- **Pier 88** (`PIER`, a look at the right size): 335 m long, 46 m wide,
  deck 3 m, shed 15 m (ridge 18 m), its head 28 m past her stem, a 2.5 m
  gap to her side, lamps every 24 m.
- **Manhattan** (`skylineBlocks`): 340 hashed blocks over 3 km east of
  the pier head, tallest and nearest first, so a lower tier draws fewer
  (a draw range). Three landmarks as stacked tiers: 30 Rockefeller Plaza
  (259 m), the Empire State (381 m), the Chrysler (319 m). Windows are
  drawn in the shader, each block with its own share lit (4–20%: offices
  dark at night); far off, a window under a pixel becomes its block's
  average glow, so nothing shimmers.
- **Settings** (`SCENE_SETTINGS.normandie`): night, no sun, the night fog,
  her heading 119° (Manhattan's grid), chop 0.12, cloud 0.45. **The
  Hudson** (`Environment.tsx`): murky green-brown under water
  (`#17231c`), the fog 2.5× thicker (`HUDSON_MURK`), and a city-lit sky
  light (`HUDSON_SKY`, 0x8a8088 over 0x1c1814 at 1.7) so her rest on her
  side reads at night.
- **Moored** (`lib/shipwreck/moored.ts`): the sim lets every floating
  ship drift to port at 2 cm/s, which over her twelve hours would carry
  her about 870 m into the river. Her mooring lines are not modelled, so
  the playback (`mooredRunner`) holds every body's earth x, y at the
  first frame's; her z, list, trim and water are untouched. A look until
  the sim moors her.
- **Cameras** (`normandieShots.ts`): every shot stands on the river (port)
  side or off her ends. While the fire burns, 20 min of the wide shot
  over the river (the fireboats below, the pier beyond, Manhattan behind
  her bow) then 20 min over the fireboats with the arcs; after 8 PM the
  night from astern; from 30 min before she reaches the mud, her roll
  from off her port side; 10 min after she rests, a slow high drift over
  the slip. The wreck view (`Shipwreck.tsx`) looks down from over the
  river with the pier beyond her.
- **Sound** (R21, `audio/cues.ts`, `beds.ts`): no collision, rockets or
  boats; the fire bed (a brown-noise roar and a crackle) follows the
  flames, the hose bed (band-passed hiss) plays while a hose runs, and
  her list creaks as the Concordia's.
- **Numbers** (high tier, the fire at its height with the hoses on,
  `shipwreck-normandie-fire`): 76 draw calls, 304k triangles (the
  Titanic at 11:45 PM: 74 / 296k; the Concordia 50 / 375k). Her rest:
  68 / 302k.

## The Arizona's morning

Pearl Harbor, 7 December 1941 (spec `docs/superpowers/specs/2026-12-07-shipwreck-arizona-design.md`,
R10–R14). She lies moored along Ford Island, the island on her
**starboard** side and the repair ship Vestal alongside to **port**, in
calm morning water. Planes and bombs are shown, never people: the planes
are plain dark silhouettes with no markings, nothing shoots at them, and
none is shot down.

| File                            | What                                                                                                                                                                                                                                           |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `raidMath.ts`                   | Pure of three.js: where each plane of each pass is (`planeAt`, threes in a vee, `bomb.passes`), each bomb's fall and splash (`impacts`: the near misses, and the big bomb's hit or, What if, its splash), the counts per tier (`RAID_COUNTS`). |
| `AirRaid.tsx`                   | Six draws: the planes (one instanced mesh), the bombs, the puffs (splash columns, the fireball's dark rolls and the black smoke tower, blended), the flames (flash, fireball, deck fires, additive), the oil sheen, one point light.           |
| `pearlMesh.ts`, `pearlShots.ts` | Pearl Harbor's geometry (Ford Island and the hills, the Vestal, the memorial, each one mesh) and the Arizona's own movie shots, all from her sunlit port side.                                                                                 |
| `PearlHarbor.tsx`               | Ford Island and the hills (one mesh), the Vestal (one), and today: the memorial across her middle, her outline under the water, turret 3's barbette, the flag on its pole by her mainmast.                                                     |

- **Time** is her real time (`SimFrame.realT`); only flicker and the
  flag's wave use the wall clock. The big bomb's swing in the cinematic
  camera is at `bomb.hitT` (`hitTimesS`, ×1 slow motion either side).
- **The foremast tips forward** 14° over 5 s after the explosion
  (`poseForemast`, `mastWreck.ts`): her foremast is its own part
  (`apartMasts`), as the Britannic's.
- **Today** (`memorialRealT`, `lib/shipwreck/story.ts`): two minutes
  after she rests on the bottom, the raid fades out over
  `MEMORIAL_FADE_S` (20 s) and the memorial fades in. Past halfway
  `runtime.shipGone` hides her model (and its funnel smoke, `Effects.tsx`),
  so her reflection goes too; never while walking or diving, where she is
  the stage. The oil sheen thins to a faint slick, her "black tears".
- **Only her own story** has the harbour and today; another ship in her
  wreck gets the raid (`spec.bomb`, moved by the crossover) in open
  water. The afternoon's torpedo column and second explosion
  (`afternoonEffects.ts`) are off for the bomb cause.
- **Draw calls** (high tier, iPad budget): about 56–60 during the raid
  (98k triangles), 44 at the memorial (5.7k); `e2e/perf.spec.ts` holds
  her raid scene.

## The Empress's foggy night

The Storstad strikes the Empress of Ireland's starboard side in fog on
the St. Lawrence off Rimouski, 1:55 AM on 29 May 1914 (spec R7, R8, R10,
R13). The rammer's data and path are in `lib/shipwreck/ram/README.md`.

| File              | What                                                                                                                                                                                                      |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `empressShots.ts` | Pure: her cinematic shots (`empressShot` by shown time and her events, `empressView`), all on the struck side and within 100–260 m of their target, so the fog never swallows a ship from a story camera. |

- **Settings** (`SCENE_SETTINGS.empress`): the Titanic's night light and
  starlight under fog, `mist: { visibilityM: 600 }` (`EMPRESS_MIST`,
  ours): `Environment` pushes the night fog above the water to
  `mistDensity` (exp², a dark hull keeps 2% of its contrast at 600 m:
  a fifth lost at 150 m, about 60% at 300 m) in the fog's colour
  (`#262b31`, a shade over the clear night's horizon, so the dark
  Storstad stands out against it), and sets the background to it. No
  `Sky` is drawn (no stars through fog: two draws fewer); the sea's sky
  colours are the fog's (uniforms only, the night program unchanged). A
  calm river (`chop` 0.1), and under it the estuary's dark green-grey
  water (`#0a2224`, ours) over the mud 40 m down. The time button's other
  hours drop the fog.
- **The Storstad** (`Rammer.tsx`): any rammer that is a `ShipId` draws
  as her full model (1.54; her stand-in before) in her real paint (the
  save's `ram.livery` only in ram mode), her bow crushed, posed by
  `rammerPose`
  (straight in at 10 kn, 79°, the Empress stopped) and `rammerBody` with
  no sim (R8: at her laden waterline). Her bow stays in the side 5 s
  (`holdS`) and she then drifts out into the fog (`driftMs`). In the
  Storstad crash (the Storstad's own default story, R9) the Empress's
  model strikes her. A story rammer needs no ram run: `ramRammer`
  (`Shipwreck.tsx`) only makes a ram run in the Hawke crash.
- **Effects**: the blow's spray (`rammerSpray`) and the rammer's bow wave
  and wake (dim at night) as in the Hawke crash; no new shader.
- **Camera** (`empressShots.ts`): from just off her starboard bridge wing
  the Storstad coming out of the fog (to 10 s before; the target a few
  metres along the look, so a portrait pull-back stays outside her
  side); a wide shot off her starboard bow holding both as the collier
  closes; the blow close and low (to 12 s); the Storstad backing off
  beyond the gash (to 60 s); her list from her starboard bow, sweeping
  between nearly ahead and her beam (the Storstad drifting off astern of
  the shot); her bow going under from her starboard bow; on her side
  with her stern up from her starboard quarter (from 4 s before her bow
  lands); then her wreck under water off her deck side (also the
  underwater camera, `underwaterView`). "Look at the wreck"
  (`WRECK_VIEW.empress`) stands under water off her deck side, below her
  port side (only 20 m down as she lies at 67°).
- **Sound**: the Titanic's cues (`EVENT_CUES`: the collision scrape) until
  T5's words and cues.
- **Numbers** (`shipwreck-empress-hit`, high tier, 1.5 s after the blow):
  62 draws and 198,651 triangles (the Olympic's run-in about 68 and 295k;
  ram mode's hit 74 and 298k): her model is lighter, the Storstad adds one
  draw and its reflection, and the fog drops the sky's two.

## The American Heritage's afternoon

The Atlantic Asphalt strikes the American Heritage's port side at the
Thalia Street Wharf, New Orleans, at 12:28 PM CST on 13 November 2026
(spec R2–R4, R12). The blow's data are in `lib/shipwreck/ships/heritage.ts`
and `lib/shipwreck/ram/README.md`; every size below is ours (a look at the
right size, tuned on screenshots against her photographs).

| File               | What                                                                                                                                                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pierLayout.ts`    | Pure: a wharf's sizes (`WHARVES`: Pier 88, a finger pier; the Thalia Street Wharf, a marginal wharf along the bank) placed beside her on either side, its edge at `wharfFaceY`; the camera's ground. |
| `riverfront.ts`    | Pure: downtown's plain blocks, the west bank's trees, the twin truss bridge's members, the counts per tier, the river's ground.                                                                      |
| `ThaliaWharf.tsx`  | The wharf, its piles and fenders, the shed, the land, both banks and downtown (one vertex-coloured mesh, a draw range per tier) and the bridge (one instanced box). Two draws; daylight materials.   |
| `heritageShots.ts` | Pure: her cinematic shots (`heritageShot`, `heritageView`), her bridge and stern views and the tanker's.                                                                                             |

- **Settings** (`SCENE_SETTINGS.heritage`): the afternoon pipeline, her
  own sun (about 40° up in the south), her bow upstream at 215° true
  (`THALIA_HEADING_DEG`: the riverfront runs south-west to north-east),
  and `THALIA_DAYLIGHT`: a light city haze, the river's silty brown-green
  water (the sea's body, scatter and under-water light; the sky's
  reflection weaker over it, `DAY_FLOW`), opaque a few metres down (about
  6 m to the last trace in the scene, so the under-water camera still
  shows her; the dive's own murk is its site's), no caustics, a calm
  ripple and a faint mirror. `flowMs` 0.3 drifts the ripples and long
  silt streaks downstream (toward her stern; a look: the sim has no
  current). Her stacks send up no smoke while she is moored
  (`afternoonEffects`).
- **The wharf** (`THALIA`): 600 m of concrete apron on piles, 3 m over the
  low river, from about 250 m below her stern to 260 m past her stem; its edge
  0.5 m off her starboard side (her fenders, `WHARF_GAP_M`), fender piles
  every 3.6 m with a wale, front piles every 5 m over a dark underside,
  a kerb and bollards; a 40 m deep terminal shed 14 m back from the edge
  (eaves 9 m, ridge 11.5 m) with doors and a window band on its river
  side; the land behind at the wharf's height and the bank on up and
  down the river. Pier 88 is unchanged (`pierLayout(normandie)` gives
  the same numbers: `riverfront.test.ts`).
- **The riverfront** (`riverfront.ts`): a long low hall behind the wharf,
  then plain blocks inland, low by the river and taller toward the
  business district about a kilometre downstream and inland (to about
  170 m); no landmarks, names or logos. The west bank's water's edge
  600 m off her port side, a levee 5 m over the water with trees and low
  roofs behind it.
- **The bridge** (`BRIDGE`): the Crescent City Connection hinted, two
  cantilever through-truss spans 44 m apart, 400 m upstream of her
  middle: a 480 m main span between two piers in the river, 240 m anchor
  arms, the deck 52 m over the water, the trusses 30 m deep over the
  main piers and 12 m at mid-span, 24 m panels, approaches falling to
  the ground inland on bents.
- **Counts per tier** (`RIVER_COUNTS`, high / medium / low): blocks 240 /
  160 / 70, trees 260 / 180 / 90, the bridge's diagonals and bracing at
  high and medium only.
- **The tanker and the riverboat as rammers** (`Rammer.tsx`,
  `rammerDrawsFullModel`, 1.43.1): the Atlantic Asphalt as a rammer (the
  riverboat's story and ram mode, any ship) and the American Heritage as
  one (the tanker's own story, the blow swapped, and ram mode) are drawn
  as their full models at every tier: built at high detail on medium and
  high, as the ship on the stage is, so a step between them never
  rebuilds her; at low detail on the low tier (`rammerModelQuality`: the
  riverboat 47k triangles for 126k, the tanker 11k for 52k), rebuilt
  once on the step down. Posed by `rammerBody` as every ship of the game
  is, their window lights at the day's share by day. No
  crush: in the river crash the tanker's bow was barely dented and the
  damage is the riverboat's, so her stem drives `approachM` (7.5 m) into
  the riverboat's side, to her centreline, as the ram model has it (the
  riverboat's crush on the tanker is nil). In ram mode a full model is
  set back by her crush (`rammerCrushBack`), so her stem stays at the
  struck side as a crushed stem does.
- **Cameras** (`heritageShots.ts`): over the river off her port bow,
  looking back downstream at the tanker coming in (to 10 s before); from
  high over the wharf behind her stern across her decks as it closes (her
  people's view); the blow close and low on the river (to 12 s); her bow
  held in her side and falling off from off her port quarter (to 60 s:
  `HOLD_S` and 20 s); her list over the river off her port side; her roll
  from off her port quarter, from 75 s before her bilge meets the river
  bed (`aground`); and from 240 s after it, on her side seen from the
  wharf by her stern looking upstream along her bottom to the bridge
  (her photographs' view). The wharf shots stand off her own beam, so a
  crossover is framed too. The under-water camera is just under the
  brown water off her decks. "Look at the wreck" (`WRECK_VIEW.heritage`)
  is the photographs' view. Hull boxes for both ships
  (`HERITAGE_HULL_BOXES`, the paddlewheel boxed; `ASPHALT_HULL_BOXES`);
  the camera's ground is the wharf, its shed, the land and the west bank
  (`groundFor("heritage")`).
- **Numbers** (`shipwreck-heritage-hit`, 1.5 s after the blow): high 68
  draws, 392k triangles (two detailed ships, both reflected: the
  riverboat 126k and the tanker 52k twice); medium 43 / 194k (no
  reflection: the iPad's tier); low 39 / 149k (the tanker's low-detail
  build; 35 / 141k with the stand-in before 1.43.1). The tanker's own
  story (`shipwreck-asphalt-hit`, the riverboat as rammer): high 73 /
  396k, medium 46 / 196k, low 44 / 112k (53 / 148k, 36 / 73k and
  36 / 68k with the riverboat's stand-in).

## The Felicity Ace's burning cars

Mounted for any ship in her story (cause `"carfire"`); another ship there
burns, but carries no cars, alarms or counter. The state of the fire is
pure, by the story clock: `lib/shipwreck/felicity/fireState.ts` (how far the
fire has spread, scorch, smoke, `alarmLevel`), `carsToasted.ts` (the count by
make and the dollars), `moments.ts` (the day's captions).

| File                | What it draws                                                       |
| ------------------- | ------------------------------------------------------------------- |
| `FelicityScene.tsx` | Mounts the rest                                                     |
| `FelicityFire.tsx`  | Flames, smoke, the scorch with its embers, hazard lights, words     |
| `FelicityCars.tsx`  | Every car on her decks (X-ray only), glowing as the fire gets to it |
| `felicityLayout.ts` | Pure: where the cars, flames and words go                           |
| `felicityShots.ts`  | Pure: her `cars-*` cinematic shots                                  |

- **The joke is the cars, never the people**: the alarms, comic words and
  the order the makes burn in are ours, and the help says so. What started
  the fire was never proved, and the words say that too.
- **A day lasts about 170 shown seconds** (5.7 s at ×30), less than a
  caption stays up: a day's joke starts just after midnight, and `Captions`
  drops a "Day N:" line when the clock leaves Day N.
- **The moon** was full on 16 February 2022, so her nights are moonlit
  (`moonNights`).
- **The counter** (`ui/CarsToasted.tsx`) sits beside the clock from `sm`,
  under it on an upright phone.
- **Numbers** (high tier): `shipwreck-felicity-fire` and
  `shipwreck-felicity-xray` in `e2e/perf-budget.json`.

## The Carnival Triumph's days

A fire in her aft engine room at 05:25 on 10 February 2013 left the
Carnival Triumph without power, adrift in the Gulf of Mexico, until tugs
brought her into Mobile, Alabama, late on 14 February (spec R4–R10, R18;
her data in `lib/shipwreck/ships/triumph.ts`, her times
`TRIUMPH_TIMES`). Her scene is gentle and a little silly (the players are
about six): nothing sinks, nobody is hurt. Every size and colour below is
ours unless it says otherwise.

| File                   | What                                                                                                                                                                                                                       |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `days.ts`              | Pure: the sun from her clock (sunrise 06:25, sunset 17:45, exact; latitude 27° N) and the light of any moment (`daysLightInto`: sky, sun, haze, sea, stars, her lights' share), keyed on the sun's height.                 |
| `triumphDeckLayout.ts` | Pure: where the silly bits go on her open decks (a crossover's decks too) and when they show; the fire's glow, smoke and mist; Tent City's lanterns.                                                                       |
| `TriumphDeck.tsx`      | The silly bits and the fire: one props mesh (tents, mattresses, red bags, the POOP DECK and OUT OF ORDER signs), the stink lines (instanced), one `Points` (flies, lanterns, the fire's glow, hearts), the smoke and mist. |
| `towMotion.ts`         | Pure: the tugs' places and headings and the tow lines' shapes at any moment (`towStateInto`, nothing allocated per frame).                                                                                                 |
| `tugModel.ts`          | A generic harbour tug (no company marks), about 400 triangles, its lights and windows glowing at night.                                                                                                                    |
| `Tugs.tsx`             | The tugs (one instanced draw), their lines (one ribbon mesh) and their wash (instanced).                                                                                                                                   |
| `terminalModel.ts`     | A cruise terminal on its quay (the apron, fenders, bollards, lamp posts, a two-storey terminal, a parking garage, people waving) and, for Mobile, the land, a low skyline and a tall tower.                                |
| `CruiseTerminal.tsx`   | The terminal placed at a berth (one lit mesh, a window texture) and its lights' glow on the water (one additive draw). Reusable without the city (Galveston's What if).                                                    |
| `TriumphScene.tsx`     | Mounts the three for any ship in her story; the quay's face is 3 m off her starboard side at her path's end.                                                                                                               |
| `triumphShots.ts`      | Pure: her cinematic shots (`triumphShot`, `triumphView`).                                                                                                                                                                  |

- **Days and nights** (`timeOfDay: "days"`): the light follows her clock
  (`clockStartS` plus `storyClockS`; a day is about 657 shown s). The
  scene runs the afternoon's programs (the day sky, the sunlit sea) with
  their colours set every frame from `runtime.days`, so night is the
  same programs gone dark (no program swap, no recompile at dusk); the
  stars fade in over them (`Sky starsOnly`). The light keys run from
  astronomical night (the Titanic's night colours) through the blue and
  golden hours to day. 10 February 2013 was a new moon: her nights are
  moonless and starlit (a ruling). Her lights: none but the emergency
  lights once the power goes (`blackout`), at `runtime.days.lights`'s
  share (1 at night, a few percent by day). The time button's other
  hours stay fixed.
- **The fire** (R7): smoke from the funnel and two stern vents from the
  start (thick, then thinning to nothing by `smokeThins`), an orange glow
  in her aft lower windows until `flamesOut`, and a puff of mist at the
  stern at `sprinklers`. Gentle: no flames shown.
- **The silly bits** (R8), each popping in one by one over 40 s
  (`WAVE_SPREAD_S`): the POOP DECK sign on her stern deck from the start;
  OUT OF ORDER on the Lido door at `toilets`; green wiggly stink lines
  from `stink` (more on Day 2 and Day 3); red bags by the rails from
  `bags` (more on Day 2); Tent City's bedsheet tents and mattresses from
  `tents` (more on Day 2's evening) with warm lanterns at night; a few
  cartoon flies from `flies`; pink hearts floating up at the pier
  (Valentine's Day). They ride her pose. Reduced motion freezes the
  wiggles, flies and hearts.
- **Tugs and the tow** (R9): two tugs come in from ahead at
  `tugsArrive`; from `towStarts` the lead tug tows on a 240 m line from
  her bow and the second steers on a 110 m line from her stern (a
  ruling: the line lengths and which end each tug worked are ours). The
  line snaps at `lineSnaps`: its two halves whip, fall to the sea and are
  hauled in, and the lead tug sheers off; a new tug takes her bow at
  `newTug`. From `approach` four tugs bring her in: one on the bow, one
  on the stern, two pushing at her sides; the starboard one drops back
  before she lies at the pier (the pier is on her starboard side, a
  ruling). Lines sag by their tension and never dip more than 0.5 m.
- **Mobile at night** (R10), shown from `approach`: the Alabama Cruise
  Terminal's quay 3 m off her starboard side at her berth, the lit
  terminal and garage, lamp posts, nine people waving; the land behind,
  a low skyline of lit blocks and a tall tower standing for the RSA
  Battle House Tower with its crown lit green; their lights reflect in
  the water (the reflection pass) and lie on it in warm streaks.
- **Cameras** (`triumphShots.ts`): the fire low off her port quarter (to
  240 s); the smoke thinning at sunrise from off her starboard quarter
  (to 700 s); her days adrift cycling every 80 s between a slow circle,
  the stink lines close over the Lido deck and Tent City from over her
  stern (each only once it is there); the tugs coming from off her
  starboard bow; the tow cycling every 110 s between the view from
  beside the lead tug, high off her starboard quarter and Tent City; the
  snap wide enough for her bow and the lead tug; Mobile across her decks
  from high off her port quarter; the cheer over her port side with the
  hearts. The title holds the calm circling shot (`gulf-calm`).
- **Sounds** (R18, `TRIUMPH_CUES` in `audio/cues.ts`): her fire is a
  gentle bed (half the Normandie's at its height); a slow glug at
  `toilets`, tug horns at `tugsArrive`, `newTug` and `docked`, the tow
  line's twang at `lineSnaps`, and applause (clapping and two party
  toots, no voices) when she is in. Every run of her story has them.
- **Draws**: the deck bits, the smoke, the lines, the wash and the
  water glow are left out of the sea's reflection (`runtime.noMirror`);
  the tugs, the terminal and the city are reflected.
- **Numbers** (high tier, `e2e/perf.spec.ts`): `shipwreck-triumph-tow`
  (2 minutes into the tow, cinematic) 51 draws, 292k triangles (from 46 /
  289k before her scene); docked at Mobile at night with the city, four
  tugs and the hearts, 56 / 297k (screenshots, not budgeted). Her calm
  night like the Icon (`shipwreck-triumph`) is unchanged: 48 / 290k.

## The Endurance's month in the ice

Shackleton's Endurance, beset in the Weddell Sea, from the heel of 18
October 1915 to the evening of 21 November when the floes let her go
(spec R9; her data and times in `lib/shipwreck/ships/endurance.ts`,
`ENDURANCE_TIMES`). Her story shows what the sim and the record say, and
nothing scary about the men: they are safe on the ice. No dogs and no
cat anywhere. Sources are marked [S] for Shackleton's _South_ (1919);
every size, colour and place without a mark is ours.

| File                 | What                                                                                                                                                                                                                    |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `polarDays.ts`       | Pure: her polar sun from her latitude, the date and her clock, and the light keys (dusk, blue hour, sunset, golden hour, low midday).                                                                                   |
| `enduranceIce.ts`    | Pure: the ice's layout (footprint, ridges, the ice heaped on her, the lead's opening and closing), the penguins' poses, the camp, her boats' places on the floe, the rig's falls, the squeeze curve and her scene cues. |
| `PackIce.tsx`        | Writes `runtime.ice` (the lead, the pool, the penguins' crack) for the sea and draws every block as one instanced mesh, each shown from its own time (`aWin`).                                                          |
| `Sea.tsx` (`ICE`)    | The floe itself, inside the sea's shader: snow, seams, pressure ridges' feet, far leads, the grey pool round her, the lead, the crack.                                                                                  |
| `timedLambert.ts`    | A Lambert material whose vertices (or instances) show only inside their time window (`aWin` against `uT`): no per-frame uploads.                                                                                        |
| `enduranceModels.ts` | The camp (tents, sledges, stores, six men, the look-out), an emperor penguin and her ensign, as plain triangle lists.                                                                                                   |
| `enduranceCracks.ts` | Pure: her cracks, sprung planks and heaved deck as one timed geometry on her hull, and the splinters' flights.                                                                                                          |
| `EnduranceScene.tsx` | Mounts the camp, the penguins and the ensign (three draws), turns her rig parts as they fall, and sets her lights rule.                                                                                                 |
| `enduranceShots.ts`  | Pure: her cinematic shots (`enduranceShot`, `enduranceView`).                                                                                                                                                           |

- **The ice** is drawn by the sea's own shader (`settings.ice`, the
  `ICE` define), since a separate floe plane z-fought with the sea. Snow is lit
  like three's Lambert from the day's sun and sky (`ICE_BRIGHT`). No
  mirror pass under the ice (`REFLECTION_SIZE` 0), which is most of why
  her story draws fewer calls than her calm night. The pressure ridges,
  the ice heaped against her and the jumble left when the lead closes are
  one instanced draw of tumbled slabs (`iceBlocks`). The lead round her
  opens at `release` and closes over her `LEAD_CLOSE_AFTER_S` after she is
  gone, over `LEAD_CLOSE_S`.
- **Her heading** in the pack is ours (no source gives it): 15°, so the
  late afternoon sun lights her port side.
- **Polar light** (`polarDays.ts`): the sun worked out for 69° 6′ S on
  her clock, 33° up at noon on 24 October and 9° under at midnight, a
  degree under by 21 November. South's "twenty-two and a half hours of
  daylight" [S] is light to work by, not the sun up (about 17 hours):
  so her nights are a deep-blue dusk, never black (a ruling).
- **Set pieces at their clock times:**
  - the heel to port at 16:45 on 18 October, the ice heaped on her
    starboard side, upright at 19:45;
  - the squeeze at 18:45 on 24 October and the night's pumping, slabs
    piling up her quarter;
  - eight emperor penguins out of a crack off her port bow at 19:05 on
    26 October [S], walking a little way toward her, then standing and
    looking about; they go back into the crack once the boats are down
    (ours);
  - her three boats lowered to the floe from 21:00 on 26 October, on
    sledges with the stores "a little way from the ship" [S] (`Effects`
    puts them on `SLEDGE_H` sledges, no lanterns, no rowing);
  - the climax at 16:00 on 27 October: her rudder gone; all hands on the
    ice at 17:00; the camp pitched (two pole tents, three hoop tents [S],
    six men, stores, the boats);
  - from 17:00 only her stern light burns (`runtime.lightsRule`: the
    fires drawn [S]) until the squeeze cuts it at 03:00 on 28 October,
    when the bowsprit comes down (ours: the time);
  - the masts at 10:00 on 28 October: the fore-topmast and its yards
    over to starboard, the fore yard hanging by its port arm [S], the
    main above its stump over her starboard side onto the floe. The
    funnel, the mizzen and the lower foremast stand. The wires of a
    fallen spar are let go (`RIG_WIRES_LET_GO`) instead of stretching
    into the sky;
  - from 1 November her bows buried in the ice, the look-out at the camp
    (planks on spars, a mast with a flag [S]) and her blue ensign at her
    stern;
  - 16:55 on 21 November: the lead opens, she dives stern up, and the
    ice closes over her.
- **Her hull cracking** (1.66, `enduranceCracks.ts`; only her own model,
  not a crossover's, and not in "The ice lets go"): splits up her sides
  from 24 October, more on the 26th, right through her rail at the climax,
  her bows on the 28th; each runs its length over `CRACK_RUN_S` and gapes
  wider at a later squeeze. Planks spring out, her deck heaves up in three
  places ("decks breaking upward" [S]), and splinters land on the ice
  until the lead opens. South has the butts opening 4 to 5 in; the places
  and the sizes (bigger than life, so a child sees them) are ours, and her
  wreck's hull is far more whole than this. Looks only: the flooding is
  her openings'. Two draws: the cracks (one timed mesh on her model) and
  the splinters. `iceGrip.cracksAtT` gives the three big moments their
  slow-mo (`SLOWMO_CRACK`) and a camera jolt; `ice-cracks` is the close
  shot of her waist, where the heaps lie low (`LOW_HEAP`).
- **One camp** about 130 m off her starboard bow, not South's moves to a
  second floe, Dump Camp and Ocean Camp a mile and a half off (a
  departure: at that distance she would be a speck). The move to Ocean
  Camp is not shown.
- **Cameras** (`enduranceShots.ts`): the title circles her far off and
  high (`ice-calm`); the heel off her port side; the squeeze close on her
  stern; the penguins low beside their crack, aimed between them and
  her; the boats off her starboard quarter; the camp from behind it; her
  stern light; the masts; from Ocean Camp a cycle every 80 s of her
  buried bows, the camp and her days; the dive from the camp's side,
  held until the ice has closed; then her bow and the wreck. Her bridge
  and stern views in `CameraRig` sit on her short bridge deck and her
  counter. The pinned story shots (`storyShotFraming`) changed for her
  only.
- **Sounds** (`audio/cues.ts`, `voices.ts`, `beds.ts`): the ice's crack
  at the heel, the squeeze, the planks, the climax and the light cut;
  her timbers groaning with `squeezeAt` (from a quarter of its height,
  slower when it is low); two crashes as the masts land; three penguin
  calls. All are scheduled (`ENDURANCE_SCENE_CUES`), so they play at
  every speed. On the ice the wind is a light breeze (`ICE_BREEZE`), the
  sea a quarter of its usual bed, and no engines.
- **Numbers** (high tier, `e2e/perf.spec.ts`): `shipwreck-endurance`
  (her on the Titanic's calm night like the Triumph) 55 draws, 60k
  triangles (83 before her rig went into her paint and line meshes; the
  Triumph's is 48); `shipwreck-endurance-ice` (her story at Ocean Camp,
  cinematic) 41 draws, 96k triangles (two draws and 15k are her cracks).
- **Not done:** the wheel-house taken to Ocean Camp as its galley [S]
  stays on her; her stern lamp's glow is small at a distance; checked in
  Chromium only, not yet on an iPad.

## The Andrea Doria's night

The Stockholm strikes the Andrea Doria's starboard side in fog off
Nantucket at 11:10 PM EDT on 25 July 1956; she lies over to starboard
all night and capsizes and sinks at 10:09 AM on the 26th (the Doria
spec; her data and boats in `lib/shipwreck/ships/doria.ts`, the
Stockholm's in `stockholm.ts`). Her story clock runs through a lapse
(`DORIA_CLOCK_LAPSE`): the scripted times below are her clock's, shown
through `doriaShownAt`.

| File             | What                                                                                                                                                                                                                |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `doriaNight.ts`  | Pure: her clock (`doriaClockS`, `doriaShownAt`), the Île de France's size, station and pose (`ilePoseInto`), her boxes and lights (`ileBoxes`, `ileLights`), and the plane's circle (`planePoseInto`).              |
| `DoriaScene.tsx` | The Île de France (one vertex-coloured Lambert mesh, her flood glow by `days.day`; her lights one points draw) and the plane (one mesh), mounted in her story only. Three draws.                                    |
| `doriaShots.ts`  | Pure: her cinematic shots (`doriaShot` by shown time and her events, `doriaView`).                                                                                                                                  |
| `rammerCrush.ts` | The full model's bow crush: wraps every material of a rammer's full model (`addBowCrush`, chaining its own `onBeforeCompile`, a `-crush` program key) to squash and crumple its forward `crushM` in her ship frame. |
| `plumbBoats.ts`  | A boat hanging plumb under its swung-out davit head while it is lowered (`hangPlumb`) and its launch point (`plumbLaunchXZ`), for a ship listing hard (`SceneSettings.boatsPlumb`).                                 |

- **Settings** (`SCENE_SETTINGS.doria`): the days pipeline on her own
  clock and place (`DORIA_PLACE`: 40.5° N 69.9° W, EDT, 25 July 1956,
  heading 254°): `days.ts` `zoneDays` puts the sun where it was
  (`zoneSunInto`, `sunPositionInto`: civil dawn 5:00, top edge up about
  5:31, centre 5:34; 49° up in the east-south-east at 10 AM). Her sea
  fog (`DORIA_SEA_FOG`, ours: `#262b31` as the Empress's): 600 m of
  visibility through the blow to 12:30 AM, thinning to 1.5 km at 1:30,
  3.5 km at 2:00 (the Île de France reads at 1.2 km), 8 km at 3:30 and
  gone by 5:30 (`fogVisibilityM`, log-interpolated). `applyDaysFog`
  thickens the scene fog to `mistDensity` of that visibility and turns
  the sky to the fog (stars and glow faded, the sun dimmed) where it is
  under 1.5 km, clear from 20 km; the fog takes the day's light. The
  time button's other hours drop her place and fog and keep her heading.
- **The Stockholm** (`Rammer.tsx`): her full model at every tier (the
  low tier her lighter build) in the Doria's story and ram mode, and the
  Doria's in the Stockholm's own story (the blow swapped). Both crush:
  `rammerCrush.ts` squashes the forward `STOCKHOLM_CRUSH_FROM` (12.94 m)
  into a pile 4–8 m deep (`fullCrushPileM`) and crumples it (sin folds
  in all three axes, dark streaks and tears, facet normals), as the
  stand-in's crush did (ref-02). The crush is done in her ship frame
  (`uCrushInv`/`uCrushWorld` from `whole.matrixWorld`), so it reaches her
  paint, deck, hull, name, panes, line meshes, anchors and instanced
  parts alike. A crushing full model is not set back
  (`rammerCrushBack`): her crushed stem stays at the Doria's side. The Asphalt and the Heritage do not crush
  (`rammerFullModelCrushes`).
- **Her boats** (`doria.ts` `BOATS`, `Effects.tsx`): her eight starboard
  boats (the even indices) lowered from 11:40 PM to 2:15 AM by scripted
  `boat-lowered` events, each hanging plumb under its davit head down her
  low side (`plumbBoats.ts`: at her list a boat stowed against her side
  would go through it), then pulling away; her port boats stay in their
  davits. In a crossover she lowers all sixteen (`crossoverBoats`).
- **The Île de France** (`DoriaScene.tsx`, ours to the eye: 241 m, 28 m
  beam, a black hull, white upperworks, two red funnels with black tops,
  no logos): she comes up from astern from 1:45 AM and stands off from
  2:00, 1.15 km off the Doria's starboard side and 250 m aft
  (`ILE_STATION`), keeping station on her through the night, every
  porthole, window and deck flood lit (fogged by hand in the points
  shader), the floods fading with the day. At dawn she steams away for
  New York with the people she rescued, as she did (she was on her way
  there, and docked that day, when the Doria sank): from 5:45 AM (ours,
  `ILE_LEAVES_S`) she works up to 10 m/s ahead along her heading over
  ten minutes of the clock (`ileLeftM`), fades from 8 km off and is gone
  at 14 km (about 6:13 AM: `ILE_FADE_FROM_M`, `ILE_GONE_M`; her mesh
  turns transparent only while she fades). She is never there for the
  capsize.
- **The plane**: from 8:00 AM a small plane circles 420 m round her at
  230 m (`planeGeometry` from `AirRaid.tsx`), a lap every 32 s.
- **Cameras** (`doriaShots.ts`): the title circling her in the fog; from
  her starboard bridge wing, the Stockholm coming out of the fog (to
  10 s before); off her starboard bow, both ships as the Stockholm
  closes; the blow close and low (to 8 s); the Stockholm's crushed bow as
  she backs off (to 40 s; from forward of the stem and always outside
  the Doria's side: `rammerBowAt`); her list from her starboard bow; from
  her first boat, high off her starboard beam over her deck tipped
  toward us (the starboard davits emptying, the port boats high on the
  far side); from 1:45 AM high off her port quarter, the Île de France
  lit beyond her; dawn from 4:40 low off her bow; from 6:30 the morning
  from the air; from 8:50 her capsize from the air off her port bow, over
  the empty morning sea (the Île de France gone); from 20 s before her bow goes under,
  her stern going from the air over her port quarter (Harry Trask's
  view); then her wreck under water off her deck side (also the
  underwater camera). "Look at the wreck" (`WRECK_VIEW.doria`) stands off
  her deck side above her port side, along her boat deck to her bow.
  Hull boxes for both ships (`DORIA_HULL_BOXES`, `STOCKHOLM_HULL_BOXES`).
  The pinned story shots (`storyShotFraming`) changed in her story only.
- **Numbers** (high tier, `e2e/perf.spec.ts`): `shipwreck-doria-hit`
  (1.5 s after the blow, both ships as full models, the Stockholm's bow
  crushed) 78 draws and 308,559 triangles (the Empress's blow 62 and
  199k with the Storstad's stand-in, 77 and 241k with her medium-detail
  model since 1.54; the Heritage's 68 and 392k);
  `shipwreck-stockholm-hit` (the Stockholm's own story, the Doria the
  rammer) 78 and 306,063; `shipwreck-doria-ile` (2:20 AM, her boats out
  and the Île de France lit) 61 and 196,835. The sim's whole run is done
  in about 12 s in Chromium: played from the start at ×30 or ×100,
  playback never waits on it.
- **Not done:** the words and sounds for her boats and the Île de France
  (Task 4); checked in Chromium only, not yet on an iPad.

## The Queen Elizabeth's day and night

Her fire in Hong Kong harbour (spec
`docs/superpowers/specs/2026-12-12-shipwreck-queen-elizabeth-design.md`,
R8) under the `"days"` light (`HONG_KONG_PLACE`: Hong Kong's January sun
from 11 AM into the small hours, on her story clock).

- **The harbour** (`HongKongHarbour.tsx`, layout in `harbourLayout.ts`):
  green hills all round (Tsing Yi close west, Kowloon's hills, the Peak
  across the water, Lantau far off), the city's blocks on the shores of
  Kowloon, the Island and Tsuen Wan, and junks at anchor with brown
  battened sails, all ours (a hint of the place). One draw, built per
  tier (520 / 340 / 160 blocks, 9 / 6 / 3 junks); the blocks' windows
  light up from dusk (`runtime.days`).
- **The fire** (`FireAtPier.tsx`, its look `HARBOUR_FIRE` in
  `fireEffects.ts`, chosen by `fireLookFor(story)`): four fires at once
  along her houses, spreading both ways, never out in her story; the
  smoke on the north-east monsoon (ours). Times on her story clock
  (`storyClockS`): her spec's hose times are shown seconds and are
  converted the same way. Fireboats lie on both sides (no pier), and each
  side's back off as she heels toward them (`fireboatSideAway`, the
  look's `clearOnHeel`: never at Pier 88), so her roll never comes down
  on them: five draws in all. The smoke's glow from
  the fire below is faint by day.
- **Cameras** (`harbourShots.ts`): the fire by day from off her starboard
  quarter, the fireboats' arcs from behind her port boats, the night from
  astern, her roll from off her starboard side, her rest from high over
  the harbour; her bridge wing and stern views.
- **Budget** (`e2e/perf.spec.ts`): `shipwreck-elizabeth-day` (2 PM) and
  `shipwreck-elizabeth-night` (10 PM) at the top tier.

## The damage made visible (1.50)

What the sim is doing, shown as water and wreckage, for every ship and
crossover (`DamageFx.tsx`, `damageFx/`, `FloatingWreckage.tsx`). Every
effect reads the track at the shown time (seeking shows the right moment),
never writes to the sim, allocates nothing per frame and keeps to its
`FX_BUDGET` per quality tier. Reduced motion calms them all and turns the
jolt off. Cost: +2 draws (the points, the wreckage; the wreckage is left
out of the sea's reflection).

- **Water pouring in** (`holeJets.ts`): `HoleJets`, the white water at each
  of the run's holes (`SimTrack.holes`), driven by the sim's own inflow
  through it (`SimFrame.holeM3s`). `jetOf(q, area, topUnder, bottomUnder)`
  maps the inflow to strength, reach, spray height and droplet size (jet
  speed v = q/(Cd·A)). Nothing for a trickle, a hole dry above the sea or
  one 6 m under (fading from 3 m); it fades as her space fills because the
  flow falls. Placed where her side meets the sea over the hole, on the
  part holding it after a break; none while she lies far over. The giants
  use it too (their old fill-rate `HullJets` is gone). A crossover's replay
  carries no `holeM3s`, so it shows none (a follow-up).
- **Hit bursts** (`hitBursts.ts`): `hitsOf(spec, track, openings)` lists
  each hit of a run from what is in it (her openings' times and places,
  the `collision`/`explosion` events, the rammer's `hitX`, the bombs' near
  misses): the berg's scrape spread forward to aft over 10 s, a torpedo or
  mine per moment her holes open, a ram at the collision. `HitBursts`
  draws spray thrown up and out from her side and a spreading foam ring,
  fading over 6–8 shown s (by day a torpedo's or mine's adds only low spray
  under the afternoon's column, which is now a plume of separate drops).
  `impactShakeAt` gives each hit's jolt (m, dying within 1.5 shown s; the
  berg's a gentle rumble), passed to the movie camera's `runtime.shake`
  while playing (never paused, never with reduced motion).
- **Air bursting out** (`airBursts.ts`): water coming into a compartment
  pushes the same volume of air out through the hatches, vents and funnel
  casings over it (vents per spec: deck openings, else funnels plus sheer
  points). The rate is (fill now − fill 6 s earlier) × capacity, from the
  track; `airBurstOf(rate, depth)` gives white gouts from a vent about a
  metre over the sea, a boil on the sea over one up to 10 m under, a faint
  whisper from a high one, nothing from a deep one. Each vent rides its own
  part after the break. Off while the Poseidon's own bubbles show.
- **Wake and bow wave** (`wakeFx.ts`): her speed through the water from the
  track itself (`hullSpeedAt`: horizontal movement per real second over
  ±2 s, along her heading only, so a ram's shove or a wave makes none).
  `wakeOf` turns it into a bow wave (about 0.8·v²/2g high: 4 m at 20
  knots, a ripple at 3), a churned wake 24 s of travel long laid where her
  stern really was (a turning ship's bends) and a faint wash along her
  sides, on top of the sea shader's long wake.
- **Where she goes under** (`plungeWhirl.ts`, `FloatingWreckage.tsx`):
  `plungeSources` finds each place a part went under (her last-out end at
  `sankAtT`, plus a broken part that went well before); none unless the
  outcome is `"sank"`. A whirl of foam turns slowly by shown time,
  tightening and fading over 150 s. Wreckage (120/70/30 by tier) pops up
  over the first minute and drifts outward on a per-ship current, bobbing
  on `seaY`, never sinking. Clipped to the open lead in the pack ice;
  hidden under the sea.

## The Queen Mary's gale

Her giant wave of December 1942 (spec
`docs/superpowers/specs/2026-12-12-shipwreck-queen-mary-design.md`, R6,
R9) on the storm's pipeline (`timeOfDay: "storm-dusk"`, `storm: true`).
Everything here is a look; her roll is the sim's (the wave's blow, sim
README "The blow").

| File           | What                                                                                                                  |
| -------------- | --------------------------------------------------------------------------------------------------------------------- |
| `galeShots.ts` | Pure: her cinematic shots (the gale, the wave, the hit, the heel, the roll, steaming on), her bridge and stern views. |

- **Settings** (`SCENE_SETTINGS.mary`): 2:30 PM ship's time in the mid
  North Atlantic. A low grey overcast (the Fitzgerald's `StormSky`, its
  far lights hers only now: `farLights`), no snow, no coast. The light is
  her story's own (`stormDusk`, read by `stormLightAt`): the grey
  afternoon at the start, easing to 0.42 of it (dusk's gloom) by her end
  at about 4 minutes (a look: her story is minutes long, so it darkens
  faster than the sun would; the time button's storm by day pins it at
  1). Her overcast is 2.6 times the Fitzgerald's on the model
  (`overcast`, `StormEnvironment`), so her wartime grey reads grey, not
  black. The sea is her track's own (her gale, Hs 8 m, and the giant
  wave's group drawn by the rogue wave's look, `rogueLookOf`, as the
  Poseidon's).
- **Darkened** (`darkened`): a troopship at sea in wartime shows no
  light: her panes stay dark glass (power 0), no floodlights, no lit
  rows on the sea (`lampsOf`, `deckLightsOf`). At every hour of the time
  button, and for any ship in her story.
- **The storm at night** (1.53, the time button's `"storm-night"`, only
  for storm ships whose real storm is by day: hers; the Poseidon's is
  already a night and the Fitzgerald's runs into black night before she
  goes down): her settings with `stormDusk` dropped, the light pinned at
  0.2 (`STORM_NIGHT_LOOK`), a blue-grey haze and `moonlit`. A full moon
  above the overcast (`STORM_NIGHT` in `storm.ts`): `StormSky` draws its
  glow through the cloud where the cinematic shots of the wave and her
  heel look; `StormEnvironment`'s sky light turns moon blue over a dark
  sea and is 1.5 times the overcast's, so her grey reads; white water
  keeps 0.42 of the light (`StormSea`'s `uWhite`). Lightning
  (`lightningAt`, on shown time so a seek, the slow motion and the movie
  see the same strokes; off with reduced motion: `runtime.lightning`)
  adds up to 0.45 to the pinned light in about two of every three 9 s
  windows, two quick flashes a stroke, so the sky, sea, spray and green
  water flash together. She stays darkened. A look for a young player,
  not a record: her crossing had no lightning on record, and a moonless
  overcast would hide a blacked-out ship. No new draws (43 calls at her
  perf shots, as by day).
- **The minute before the wave**: her sim starts at the first event, so
  for a ship without way (no run-in) the scene stood on her first frame
  with the sea's time stopped at 0. For a blow wave (`spec.wave.blow`) the
  sea's time is the shown time through the pre-roll (`ShipRig.tsx`), so
  the gale runs and the giant wave comes in from afar, its envelope at
  the group's speed. (The Poseidon's pre-roll is unchanged: a follow-up.)
- **The strike** (`waveStrikeOf`, `poseidonEffects.ts`): a blow wave
  strikes when its crest reaches her (`waveStartT` of the run's rogue
  group, about 4.7 s after the first event), on the side it comes from
  (starboard: its spray sheet goes up her starboard side and over her);
  its white water round her is gone 90 s later (`BLOW_FOAM_GONE_S`: she
  sails on). From ahead (the What if) the group is in her ride: no
  strike, no spray. The Poseidon's strike is as before (the hit, port).
- **No wake**: the sim has her without way (her heel is the story), so
  none is drawn; the gale's white water and the foam at her hull read in
  its place.
- **Cameras** (`galeShots.ts`, `MARY_HULL_BOXES` by the Carpathia's rule):
  a slow circle off her starboard bow in the gale (the title's shot too);
  from 30 s before the strike, high off her starboard bow on the wave's
  side, the wall passing under us and closing on her; the crest breaking
  on her from closer; from 2.5 s after, her heel from ahead (she lies over
  to port, to the right of the frame); from 14 s, her roll back from
  astern and to starboard; from 60 s, a slow wide drift off her starboard
  quarter into the dusk. Every moment from the run's own wave, so a
  What-if wave is framed by its time. A blow run is a run with no
  openings (`cinematicHit`'s `blow`). Her bridge camera stands on her
  starboard wing (the high side, the wave's), her stern camera over her
  after terraces.
- **Sound** (`audio/cues.ts`, `audio/beds.ts`): no event cues (her
  `collision` marks the wave's coming, not a blow on her); the giant
  wave's crash is her storm's group breaking on her as every storm's
  waves do; her heel creaks (`LIST_CREAK_SHIPS`); a day gale bed: the
  storm's wind and seas, her engines turning.
- **Not done**: her X-ray rooms (a follow-up); checked in Chromium only.

## The Vasa's afternoon

Stockholm harbour on Sunday 10 August 1628 (spec
`docs/superpowers/specs/2026-12-13-shipwreck-vasa-design.md`, R6, R9) under
the `"afternoon"` light. Everything here is a look; her heel is the sim's
(the gusts on her sails, sim README "Gusts").

| File                   | What                                                                                                                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stockholmLayout.ts`   | Pure: the earth frame (`STOCKHOLM_PLACE`, `enToThree`), the shores, islands, spires, the castle's blocks, houses, trees, windmills, people, and the small boats (`boatPoseAt`). |
| `StockholmHarbour.tsx` | The harbour: one land draw (shores, islands, town, castle, spires, windmills, trees, waving people) and one boats draw (each boat placed in the shader from `uBoat`).           |
| `vasaMoments.ts`       | Pure: the gusts as the water shows them (`gustShare`, the sim's shape; `gustShareAt`, the front coming down the wind), the salute, when the sea comes in, when she goes over.   |
| `VasaWind.tsx`         | The gusts' dark water and the breeze's cat's-paws (one transparent draw on the sea), the salute's smoke (one points draw).                                                      |
| `vasaShots.ts`         | Pure: her cinematic shots (under sail, the gust, her ports, going over, gone) and her quarterdeck and stern views.                                                              |

- **The earth frame** (`stockholmLayout.ts`'s header): x along her heading
  at t = 0, z to starboard. Her heading is ours, 100° (east along
  Södermalm's shore, "under the lee of the bluffs to the south" [WP]); the
  origin is her place at t = 0 (about 59.3204° N 18.0957° E), 250 m short
  of where she sank "just south of the Gustav V dock on Beckholmen" [WP],
  about 120 m from shore [WP]. Places are metres east and north of the
  origin, read off a modern map and the town plan of the 1620s (ours, to
  tens of metres): Stadsholmen with the Tre Kronor castle (three gilded
  crowns on its spire, ours; it burned on 7 May 1697 [WP-TK]), the Great
  Church and Riddarholmen's church; Skeppsholmen and Kastellholmen,
  Blasieholmen beyond; Djurgården's woods to the north; Södermalm's bluffs
  and windmills to the south; Beckholmen's rock. Every height, count and
  building is ours. Sources: [WP] "Vasa (ship)",
  https://en.wikipedia.org/wiki/Vasa_(ship); [CMU] (the spec's); [WP-TK]
  "Tre Kronor (castle)", https://en.wikipedia.org/wiki/Tre_Kronor_(castle).
- **Settings** (`SCENE_SETTINGS.vasa`, `STOCKHOLM_DAYLIGHT`): 3:44:30 PM
  local mean time on 20 August 1628 (Gregorian), so the sun is about 28°
  up in the west-south-west (`sunPosition`); a clear sky with a few
  clouds, a calm sea (low ripple, a strong mirror), a warm haze, the
  harbour's dark green water below.
- **The land** (`StockholmHarbour.tsx`): built in rings out from the
  water's edge; faces are wound to look up (`uprightWinding`), as a ring
  folds over itself at a concave shore. Per tier: 420 / 300 / 160 houses,
  700 / 420 / 200 trees, 90 / 60 / 30 people (they wave until she goes
  over), 9 / 7 / 4 boats. Hidden in the dive.
- **The wind** (`VasaWind.tsx`): the breeze's cat's-paws drift down the
  wind; each gust is a band a few hundred metres across whose front comes
  down the wind at the gust's own speed, from the same `heel.wind.gusts`
  the sim heels her with (`gustShareAt`), so the dark water reaches her
  as her heel begins (none in the "No gusts" What if: `windRun`). Its
  noise is wrapped every 256 cells: `sin()` of a large argument is NaN on
  some GPUs, a black screen through the bloom. Off in X-ray and the dive,
  and out of the sea's reflection (`runtime.noMirror`).
- **The salute** (`SALUTE_T`, −58 s): a puff from her foremost starboard
  gunport, a flash for its first quarter second, drifting downwind for
  30 s.
- **Her wake** follows her speed (`WAKE_FULL_MS` in `ShipRig.tsx`): full
  from 4 m/s; she makes 1.
- **The boats** (`boatPoseAt`): sailing boats go along their heading;
  rowing boats lie still, swinging; the first three row over to where she
  went down (round her mast tops, 18–30 m off, at 1.2 m/s) from when she
  heels past 45° (`rescueOf`), 4 s apart. None row if she rides it out.
- **Cameras** (`vasaShots.ts`, her moments from the run's own track):
  under sail from ahead and to starboard (the title's shot too); from 8 s
  before the first gust, high off her port quarter looking across her to
  the gust's water coming from starboard; low by her port side from 4 s
  before the sea first comes aboard; from ahead and to starboard once she
  heels past 45°; from 20 s before she sinks, low off where she went
  down, her mast tops over the water. Back under sail 40 s after the
  second gust if she rides it out. Her bridge camera stands at the
  quarterdeck's break (a sailing ship's captain conned her from aft), her
  stern camera over her taffrail to starboard of the lateen. "Look at the
  wreck": close over her port quarter (the murk hides her from farther).
- **Sound** (`audio/cues.ts` `vasaSceneCues`, `audio/beds.ts`): one gun at
  the salute; a gust's wind at each gust (none with no gusts); the sea's
  rush when it first comes aboard; her timbers as she goes over; her
  heel's creaks (`LIST_CREAK_SHIPS`), gulls while she is upright, the
  shared plunge and landing. A day bed: a light breeze that swells with
  each gust (`vasaBreeze`), lapping water, no engines.
- **Budget** (`e2e/perf.spec.ts`): `shipwreck-vasa-harbour` (the salute,
  −55 s) 40 calls, 159k triangles; `shipwreck-vasa-gust` (the second
  gust, 97 s) 39 calls, 159k triangles, at the top tier.
- **Not done**: her gun decks and hold in X-ray (her X-ray shows her
  spaces' water, as the Queen Mary's); checked in Chromium only.

## The Lexington's day

The Coral Sea on 8 May 1942 (spec
`docs/superpowers/specs/2026-12-13-shipwreck-lexington-design.md`, R10)
under the `"days"` light, from the attack at 11:18 AM to her sinking at
7:52 PM. Everything here is a look: her flooding, list and sinking are the
sim's (her openings: the aerial torpedoes', the Phelps's); her blasts are
the run's scripted `explosion`s; the fire is not in the sim.

| File              | What                                                                                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `coralMoments.ts` | Pure: the planes' passes, the torpedo planes, the bombs (two hits, four near misses), each blast's look, the fire's growth (`fireAt`), the escorts, boats, rafts, Phelps. |
| `CoralSea.tsx`    | The attack and its aftermath: planes and bombs (two instanced draws), splash columns, fireballs, smoke (one blended draw), the flames (one additive draw), a glow light.  |
| `CoralFleet.tsx`  | Her screen: cruisers and destroyers (two instanced draws, built from boxes), the boats and rafts (one instanced draw).                                                    |
| `coralShots.ts`   | Pure: her cinematic shots (fleet, torpedo, bombs, steaming, blast, fire close and wide, abandon, Phelps, sinking, gone) and her bridge and stern views.                   |
| `Torpedo.tsx`     | `airstrike`: the aerial torpedoes' and the Phelps's wakes from her `torpedo` and `scuttle` openings (`airstrikeTorpedoes`), no hole drawn (the sim's openings are hers).  |

- **Settings** (`SCENE_SETTINGS.lexington`, `daysSea`): her own day sea
  (a moderate swell, a little whitecap, a softer mirror) and scattered
  cumulus (`DaySky` `clouds`, dimmed by the sky's light after sunset);
  the sun at noon is in the north, so her port side is lit through the
  middle of the day, her starboard quarter in the afternoon.
- **The attack**: plain dark planes with no markings (AirRaid's
  `planeGeometry`, the raider of `model/planeShapes.ts` since 1.62: a
  round fuselage, canopy, cowl, three-bladed propeller and rounded wings;
  1.8× so they read at her distance). Two high passes
  before the first hit, two torpedo planes low on her port side (each
  flies in to its drop 700 m off, `DROP_RANGE_M`, then climbs away over
  her), the dive bombers down at 70° to a 260 m release (`diveAt`), a
  last high pass. The hits flash where they struck (her port forward gun
  gallery, the port side of her funnel) and leave a small fire; the near
  misses throw up columns beside her.
- **Anti-aircraft fire** (1.62, `aaGuns`, `flakBorn`, `flakPlace`,
  `tracerRound`; from `AA_FROM` 75 s before the first hit to `AA_TO`):
  black flak bursts among the high planes (in the smoke draw, grown over
  `FLAK_GROW_S` and gone after `FLAK_LIFE_S`, never under `FLAK_MIN_Z`),
  and tracer streams in the flames' draw from four of her gun sites (the
  quad 1.1-inch forward and aft, 20 mm at each end of her port edge) and
  two escorts, each at the nearest plane within `TRACER_RANGE_M` with a
  little scatter. No new draws. Reduced motion: no flak and no tracers
  (her own fire's smoke stays).
- **The blasts** (`blastLook`): an orange fireball and dark rolls up out
  of her forward flight deck by the forward lift (12:47, the biggest), at
  the second big one in the forward lift's well, out of her port side for
  3:25, at the after lift for the warheads at 5:27; then a black tower
  that climbs about 30 m a second and leans aft with her speed and the
  wind. The latest blast is drawn; an older one's tower fades.
- **The fire** (`fireAt`): grows from the first blast forward of her
  island and spreads aft with each blast (the keys in `FIRE_KEYS`) until
  her whole hangar is burning by the warheads' blast; flames on her deck,
  in her hangar's side openings and the forward lift's well; its smoke
  pours aft downwind. Still burning as she goes under.
- **The escorts** (`ESCORTS`): three cruisers and six destroyers at one to
  two kilometres (where each stood is ours). Three destroyers come
  alongside over the four minutes before abandon ship (two to starboard,
  one to port) and stand off after her captain is off; the boats row
  between them and her side, the rafts drift by her. Ropes (1.62,
  `ropeAt`, `ROPES`: 11 starboard, 5 port) hang from her deck edge to the
  sea from 8 s after abandon ship until a minute after her captain is
  off, in the craft draw. No people anywhere.
- **The Phelps**: closes to 760 m off her side before her first torpedo,
  fires two to port and swings round her bow for the third to starboard;
  the wakes come from the `scuttle` openings. The last blast at her
  sinking is at the sea where she goes down.
- **Crossovers**: another ship in her story gets the same attack, with the
  bombs and blasts placed on her own deck (`onHull`, `deckTopAt`).
- **Cameras** (`coralShots.ts`, her moments from the run's own events):
  high off her port bow before the attack (the title's shot too); far out
  on her port bow behind the torpedo planes from 22 s before the first
  hit; low off her port beam under the dive bombers; off her starboard
  quarter steaming on; off her port bow for each blast (5 s before to
  50 s after); off her starboard side for the fire, close and wide in
  turn; off her starboard quarter, 95 m up, for abandon ship (1.62: the
  ropes and rafts in the gap aft of the destroyers); high off her
  starboard quarter for the Phelps; off her starboard bow going down;
  the sea where she went. Her bridge camera stands on the island's
  navigating bridge, her stern camera over her after round-down.
- **Sound** (`audio/cues.ts` `LEXINGTON_EVENT_CUES`, `LEXINGTON_SCENE_CUES`,
  `lexingtonFireBed`; `audio/beds.ts`): the Arizona's planes for each
  pass, the bombs' whistle and splash, a muffled `torpedo` for the aerial
  torpedoes and the Phelps's, the deep `boom` for her blasts, the shared
  thuds. A day bed: the trade wind's breeze, her engines following her
  way, the fire's roar growing with the fire.
- **Budget** (`e2e/perf.spec.ts`): `shipwreck-lexington-attack` (30 s)
  51 calls, 150k triangles; `shipwreck-lexington-fire` (3,000 s) 49 calls,
  151k triangles, at the top tier (1.62's planes measure 53 calls and
  154k triangles in the attack, within the 5%). The low tier draws 33 to 35 calls,
  75k triangles (no escort ring, fewer puffs and flames).
- **Not done**: her guns don't turn or recoil (the tracers start at
  their sites); checked in Chromium only.

## The people

People getting safely away (1.77; design
`docs/superpowers/specs/2026-12-25-shipwreck-people-design.md`). The rules
come first and are tested: nobody is shown hurt or left behind; nobody
waits for a lifeboat on a deck leaning over 8° or under 2 m from the sea;
every boat's people are in it before it moves; faceless, no names, no
counts. War graves and ships lost with people and no boats show nobody, as
the ship or as the story (`NO_PEOPLE`): **a new ship has to be put on that
list, or not, on purpose.**

| File                                  | What                                                                                                                                   |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `lib/shipwreck/people/boatPeople.ts`  | Pure: who shows people, when each boat's people come, step in and sit (`boatPeoplePlan`, `boatPersonAt`), and the seats (`boatSeats`). |
| `lib/shipwreck/people/storyPeople.ts` | Pure: the people of stories where everyone lived (the ice camp, Tent City, the Olympic's rail).                                        |
| `crewMesh.ts`                         | The figure (coat, lifejacket, oar), posed in the shader; `CrewDraw` is one instanced draw.                                             |
| `BoatPeople.tsx`, `StoryPeople.tsx`   | Put them in the scene, after `Effects` has moved the boats.                                                                            |

- **The boats open**: a wooden boat's cover folds away to its thwarts, a
  modern boat's side screens roll up under its roof (`BOAT_OPEN_GLSL` in
  `model/partGeometry.ts`, `boats.open(i, amount)`).
- **The rider** sits among them: nobody within 1.15 m of their eyes, and
  everyone who isn't rowing looks back at her.
- **`sceneBoats`** (`ShipSpec`) is a boat only the scene lowers, with no
  event: the Felicity Ace's crew.
- **Cost**: one draw, two with the rounder figures inside 26 m; usually
  under 30k triangles (26k right beside a Concordia boat since 1.78:
  many boats close together share `CLOSE_SHARED` figures), fewer people at
  the lower tiers and further off; none while diving, in the reflection, or
  with "Show people" set to Off (`settings.people`: `false` off, `"boats"`
  the lifeboats' only, `"splash"` some in the water, missing everybody jumping;
  `peopleModeOf`).
  `?scene&people=0` hides them, `&people=boats` only the splashing ones.
- **Not done**: the Empress, Storstad, Stockholm, American Heritage and
  Atlantic Asphalt lower no boats in their runs, so only the people in
  the water (below) are shown there; the Titanic's film has nobody.

### People in the water (1.78)

As she tips, people slide down her deck, hop, tumble or cannonball off her,
bob up in their lifejackets and are fetched by small boats. **Everyone who
falls is in a boat or on a raft before the run ends, and nobody touches her
on the way**: the planner keeps a fall only if it proves both
(`splash/__tests__/splash.test.ts` checks real runs).

| File                                   | What                                                                                                                                                                                           |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lib/shipwreck/people/splashWindow.ts` | Pure: who (`showsInWater`) and when (`splashBursts`: up to three, an early lean, the main one, off a hull that has rolled over), from her track.                                               |
| `lib/shipwreck/people/splash.ts`       | Pure: the planner (`splashPlan`: people, boats, windows, camera shots) and what each is doing at a shown time (`splashPersonAt`, `craftAt`, `splashShotAt`).                                   |
| `lib/shipwreck/people/splashShape.ts`  | What is solid of her and where her rails are; `splash/shipShape.ts` builds it from her recipe, `splash/surroundings.ts` adds the rammer, a wharf and Giglio's shore.                           |
| `splash/SplashPeople.ts`               | Draws them: figures in the lifeboats' own two draws, one draw for the splashes (`splashMesh.ts`), one for the boats (`craftMesh.ts`); drops from the shared pool (`damageFx/peopleSplash.ts`). |

- **A new ship** needs nothing: her rails come from her recipe. Check her
  with `getPeople().splashes` (the windows) in `?scene`.
- **Real speed**: the windows play at ×1 on every camera unless the player
  picks a speed in one (`splashWindows` in the playback); the movie camera
  stands beside them (`people-splash` in `CameraRig`).
- **Seen from afar**: figures, boats and splashes are drawn up to 2.5 times
  bigger with distance (`eyeScale`).
- **Sound**: one `plunk` each (`audio/peopleCues.ts`).
- **Cost**: two draws and about 17k triangles at the most; the low tier
  leaves out every third person. Reduced motion: no tumbling or twirling.

### Everybody jumps, always (1.86)

Every ship has the choice in every story: `ui/JumpSwitch.tsx` in plain sight
on the start screen, the four choices in Help and the grown-ups' text. The war
graves and the Fitzgerald (`ASKED_ONLY`) show nobody until it is turned on
there; that is kept apart (`settings.askedPeople`). Where `splashBursts` and
`afloatBursts` give no crowd (`CROWD_LEAST`), `anywayBursts` gives other
times to try, at any speed and however soon she goes. Small boats, not a big
ship, fetch them at Pier 88, Pearl Harbor, the quarry and in the pack ice
(`rescuersFor`); a raft lies ready where no boat can get in. In the ice a pool
opens off her port side for them (`jumpPoolOf`, drawn by `PackIce`).

### Everybody jumps (1.80)

How the game comes (`PeopleMode` `"everyone"`, `isEveryone` in
`SplashOptions`; `settings.people` missing, `"splash"` is 1.78's way). The
same planner and the same rules, asked for 170 people: a place at the rail is
used again once whoever stood there has jumped (`takesTurn`), each swims out
to a place of their own (`gather`, `hold`) and bobs there, and the boats come
late, outside the crowd (`CROWD_*`). Her own lifeboats go with only their
rowers. A rail spot that fails `SPOT_TRIES` times is dropped: without that a
plan took seconds. `?scene&people=splash` shows 1.78's.

A ship that stays up (1.81) has everybody jump too, just for fun: one burst
once she lies still (`afloatBursts`). In a long run the boats are gone
`CROWD_GONE_S` after they came, and `CROWD_LOOKS` caps the planner's work.

## The $1 Yacht's quarry

The flooded granite quarry on a bright spring day (spec
`docs/superpowers/specs/2026-12-15-shipwreck-dollar-yacht-design.md`, R4, R5,
R8, R9) under the `"afternoon"` light. How she sinks is the sim's; everything
here is a look. The people are tiny faceless figures in plain T-shirts:
never a likeness, a name or a logo.

| File                            | What                                                                                                                                                                     |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `quarryLayout.ts`               | Pure: the shore all round (`QUARRY_SHORE`, `shoreNear`), the ground (`quarryGround(scale)`), the crane, shed, people on the ledge, buoys and trees.                      |
| `quarryMesh.ts`                 | Builds the still land (one geometry per tier), the crane's turning half, the motorboat.                                                                                  |
| `quarryMaterial.ts`             | Their one Lambert surface: granite, ground, leaves and soft painted shade.                                                                                               |
| `QuarryLake.tsx`                | Draws the lake's land and the crane, its jib, hook and slings.                                                                                                           |
| `figureMesh.ts`                 | A tiny person as instances, posed in the shader (arms, legs, tuck).                                                                                                      |
| `DollarPeople.tsx`              | Her five people and the motorboat with its driver.                                                                                                                       |
| `leakBubbles.ts`                | Pure: which bubbles, foam and rings are drawn at a shown time.                                                                                                           |
| `LittleLeaks.tsx`               | Draws them. Any ship with `smallCraft` gets this in every story instead of `DamageFx` and `FloatingWreckage`, whose liner-sized jets would swallow her.                  |
| `quarryShots.ts`                | Pure: her cinematic shots, her under-water view and the motorboat's.                                                                                                     |
| `DollarYachtScene.tsx`          | Puts the quarry, the people and the motorboat together.                                                                                                                  |
| `lib/shipwreck/leaky/people.ts` | Pure: where each person is at a shown time, who is safe, the moments, the motorboat's place and the launch's lift. Nothing in it keeps a clock, so scrubbing just works. |

- **The lake's water** (`Sea.tsx`, the `LAKE` define, from
  `DaylightLook.lake`): no swell, short ripples, a strong mirror, and clear
  near the surface, so her deck shows as it goes under. `clearToM` thins the
  under-water fog when the lake has grown for a guest.
- **The launch** (`launchLiftAt`, `SLINGS`): a lift of the drawn ship only
  (`ShipRig.tsx`), 0 from t = 0 on; the sim never sees it. The slings go
  slack, drop, and the crane swings away over the ledge by 34 s.
- **The people** (`dollarPeoplePlan(track, ship)`): times come from the
  run's own tilt, never from fixed seconds. One cannonballs off the top deck
  as she starts to tip (95 s in her real run), the rest go one by one from
  136 to 150 s, and all five are in the motorboat by about 160 s, long
  before she goes under at 231. The plan is null (nobody jumps, all five
  safe) when she stays up, when the leaks are plugged, when another ship
  has her story, and when she is in another ship's. `safeCountAt` and
  `peopleMoments` are for the words, the counter and the sounds.
- **Guests**: the whole quarry is scaled by `lakeScaleFor` about the ship's
  place, and the cameras with it. `quarry.test.ts` sails the Titanic and the
  Vasa through their runs and checks they clear the shore and the buoys.
- **Cameras**: `quarry-launch` to 3 s, `quarry-ledge` to 30, `quarry-leak`,
  `quarry-jump` round the first jump, `quarry-tip`, `quarry-bow` from 19° of
  tilt, `quarry-gone` from 9 s before she goes under, `quarry-under` from
  19.5 s after. `quarry-float` if she stays up. None goes inside the land
  (tested), for her or a guest.
- **Budget** (`e2e/perf.spec.ts`): `shipwreck-winterhaven-ledge` (20 s) and
  `shipwreck-winterhaven-tip` (137 s), 43 calls and 134k triangles each at
  the top tier; the test also holds her to 60 and 150k.
- **The dive** (`dive/Sights.tsx`, `dive/sightShapes.ts`, data in
  `lib/shipwreck/dive/sights.ts`): the real lake's bus, car and helicopter
  stand round her and buoy 9 floats over her on its line, one draw on the
  quarry's own surface. No logos; the places are ours and the words say so.
  The quarry's land is hidden. The sun's shafts are a fifth as wide in a
  lake (`LAKE_SHAFTS`) and fade before its floor.
- **In the Titanic's story** she is shorter than the iceberg is broad on one
  side, so `icebergPlace` stands it clear of her; every other ship keeps the
  Titanic's place by size (tested).
- **Not done**: checked in Chromium only.

## The Tokio Express's storm

Grey daylight in the open Atlantic (`settings.ts`), the Queen Mary's gale
bed and wave. Her wave's spray is fine drops and a few thin veils
(`isFineSpray` in `poseidonEffects.ts`), so the containers show through it.
Everybody jumps only once she is upright again (about 60 s), never among
the falling boxes.

## The Tokio Express's toys

`scene/toys/`, drawn for her in any story that leans her past 38°. All of
it is a pure function of the shown time, so it scrubs both ways:

- `avalanche.ts` (pure): each lost box slides down her tilted deck, falls,
  splashes, bobs, and half of them sink. The toys fly out of the burst box
  and land spread along her drift, then ride the drawn sea (`runtime.seaY`).
- `ToySpill.tsx`: one InstancedMesh a kind (boxes, seven toys, ducks) and
  one Points for the splashes (`spray.ts`). `TOY_SHARE` is the count at the
  top tier; medium draws 65%, low 40%.
- `toyGeometry.ts`: generic toys, no maker's design, name or figure. Drawn
  as giants (a brick is 5 m long), and the counter says so. `fine` ones are
  for the beach.
- "Send another wave!" (`playback.toys.sent`) goes back to just before the
  roll with the next 62 boxes; the sea keeps the toys already in it. There
  are eight loads, then they come round again.
- The ducks are pretend and always say so: they fell off another ship.

- Tapping a toy (1.90, `lib/shipwreck/toys/taps.ts`): three turns a kind,
  dealt so none comes twice running; `toyPlay.ts` moves it by the wall
  clock (a paused storm too), `puffs.ts` is its smoke and splashes,
  `audio/toyVoices.ts` its sounds. Only a short press that hardly moves is a
  tap: `runtime.toyTouch` keeps the camera on its shot until a drag, and a
  tapped toy is no half of a double-tap. Reduced motion: it only swells.
- The giant duck (1.90, `giantAt`): pretend, with "Ducks too!", drifting
  past her port side; what floats is nudged round it, and it ducks under
  while a rescue ship is there.
- Each kind is two meshes, near and plainer (`NEAR_PX`), and only the toys
  on screen are drawn.

Medium tier, before and after 1.90: 269,000 and 227,000 triangles as the toys
pour out (10 s), 310,000 and 240,000 with the ducks out (40 s).

The beach (`components/shipwreck/beach/`, words and layout in
`lib/shipwreck/toys/beach.ts`) is its own screen with its own canvas. Its
eight first finds are her dive's (`dive/finds.ts`), so the sticker book and
a dive to her share them. Since 1.92 three more and a rare one are the
beach's own (`EXTRAS`, `RARE`: saved in the same `found` list, in no
sticker), `beachVisit` lays out a new hunt every visit (never a toy where it
last lay; sand to brush, seaweed to lift, a rock pool, a wave, and decoys),
and `Bucket.tsx` shows everything found, its pictures taken from the models.
The pretend duck is never counted or saved. Her run waits at its end for the way back.

## The Queen Anne's Revenge's evening (1.88)

`revenge/` holds it. `RevengeShip.tsx` dresses her model wherever she is
drawn in Play: the waving flag (`flag.ts`), the foremast that falls
(`mastFall.ts`), the guns that run in as they fire. `SandbarScene.tsx` is the
inlet: the bar under the water, the breakers over it, the barrier islands, the
sand and splinters of the crunch and the Adventure lying off.

- **The cannons** (`lib/shipwreck/cannons/`, `ui/CannonButton.tsx`,
  `audio/gunVoices.ts`): a tap fires the side facing the camera, gun by gun.
  `cannons.ts` is pure (which gun when, the ball's flight, which barrel it
  hits). Blanks whenever anybody is in the water or boats, or in another
  ship's story. Under three flashes a second, whatever is tapped. Reduced
  motion: smoke and sound only. The button goes when fewer than five guns
  are dry, on a dive, and while floating.
- **Shots**: `revengeShots.ts`.
- **Not done**: checked in Chrome on a Mac only.

Her crew (1.89) wear pirates' clothes wherever her people are drawn.
`crewMesh.ts` takes a `Wardrobe` (`revenge/pirateMesh.ts`): one shape with
every hat, waistcoat and beard on it, folded away in the shader when this
person isn't wearing it, so it is still one draw; the joints and poses are the
lifeboats' figure's. No lifejackets, no weapons. `RevengeCrew.tsx` stands
Blackbeard on the poop and eleven hands aft of the mast that falls; they leave
as the first boat goes, and he leaves when `runtime.captainT` says he is at the
rail (the last to jump) or, with nobody jumping, steering the last boat.

### The kraken (1.93; more ships 1.94)

It comes for every ship with an entry in `KRAKEN_SHIPS` (how to add one:
`lib/shipwreck/kraken/README.md`), from "Meet the kraken" on the start
screen; the Queen Anne's Revenge has a Kraken button in her own evening too.
All of it (arms, foam, shadow, haze, camera) grows with the entry's `scale`.
What a ship without `RevengeShip`'s guns fights with is
`kraken/KrakenDefence.tsx`: a broadside, rockets or fire hoses, ordered by the
same one button (`cannonStore`). No lights: a rocket's bang goes through
`runtime.flash`, the jets are one draw (`arcRibbon`).

It is another run of the same ship:
`krakenSpec` (`lib/shipwreck/kraken/run.ts`), out in deep, still water. Two
runs, one after the other in the same spot:

- **`fight`**: she floats whole. The playback holds the time at
  `KRAKEN_TIMES.hold` until the fight is won (`krakenLetsGo`), then plays to
  the end card. No speed button hurries it, a pause freezes it.
- **`lost`** (`krakenTakes`): an ordinary sinking from its first moment, so
  the end card, the boats and the dive are every run's.

The rules are pure and tested (`lib/shipwreck/kraken/`): `fight.ts` (which arm
is up, struck, gone; when it drags her under), `arms.ts` (the shape of each
arm: free, gripping, slapped on the sea; `GRIPS` says what each holds),
`aim.ts` (her guns pick an arm as they fire, three in four hit), `words.ts`.
Every fight has its own seed: the order, the times and the side.

`kraken/` draws it. `Kraken.tsx` (frame priority -1.7, before the guns) steps
the fight and moves her (`runtime.ts`, `KrakenRuntime`); `armMesh.ts` is all
eight arms in one instanced draw, bent on the GPU along the knots `bendArm`
writes; `krakenSea.ts` the foam and the dark shape, `krakenBody.ts` the body
seen from under the water. Reduced motion: she hardly rocks. The gun smoke is
thinner here, or it would hide the arms. No blood, and nobody is hurt: people
follow the rescue every run has.

## The Arabia's evening (1.102)

`arabia/` holds it. `ArabiaShip.tsx` dresses her model wherever she is drawn in
Play: the wheels turning, the smoke, the trunk through her foredeck.
`SnagScene.tsx` is the Missouri: brown water with its own current, wooded
banks painted on cards (`foliage.ts`, one draw each), the tree with its roots
in the bed, splinters and floating cargo.

- **Shots**: `arabiaShots.ts`.
- Her river is as deep for a guest's draught as for hers (`snagFor`).
- **Not done**: checked in Chrome on a Mac only.

## The dig (1.102)

The Arabia's end card and rail say "Dig her up!" where other ships dive
(`isDigSite`), and the Games tab has "The big dig". Its own screen and its own
canvas, as the beach's.

- `lib/shipwreck/dig/` is the pure part: `years.ts` (how the tree caught
  her, her sinking into the mud and the river moving away: one story, a function
  of the time alone, dragged either way by the slider),
  `dig.ts` (where she lies and what hides where this visit, every word said),
  `earth.ts` (ground that can be scooped).
- `components/shipwreck/dig/` draws it: `DigScene.tsx` runs the stages,
  `snagged.ts` her cut-open bow, the trunk and what the current takes,
  `farm.ts` the land and corn, `pit.ts` the hole, crane and pumps, `hold.ts`
  the mud, barrel and crate, `treasures.ts` the things, `earthMesh.ts` the
  earth's look, `Dig.tsx` the words and buttons.
- Her finds are her dive's (`lib/shipwreck/dive/finds.ts`), so the save and the
  stickers know them; a new one needs its shape in `treasures.ts`.
- Nothing can be lost, nothing counts down. Reduced motion: the years are
  still pictures, one after another.
- About 125,000 triangles and 50 draws at the hole, half that elsewhere.
- Tests drive it through `window.__shipwreckDig`.
