# Shipwreck model

The procedural ships: each built at load from its ship data
(`lib/shipwreck/ships/titanic.ts`, `lusitania.ts`, `fitzgerald.ts`,
`carpathia.ts`, `britannic.ts`, `concordia.ts`, `poseidon.ts`, `icon.ts`,
`normandie.ts`) and a detail recipe
(`titanicRecipe.ts`, `lusitaniaRecipe.ts`, `fitzgeraldRecipe.ts`,
`carpathiaRecipe.ts`, `britannicRecipe.ts`, `olympicRecipe.ts`,
`normandieRecipe.ts`, `concordiaRecipe.ts`, `poseidonRecipe.ts` and
`iconRecipe.ts` on the cruise kit; `recipeFor(spec, livery?)` picks by `spec.id`, and by
livery for a ship with more than one: see "Liveries" below). Nothing is
downloaded: every texture is drawn into a canvas once.

## Files

| File                  | What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hullSurface.ts`      | The hull from the spec's offsets, interpolated with monotone cubics (smooth, exact at the stations); rounds the counter in plan.                                                                                                                                                                                                                                                                                                                                                                                     |
| `titanicRecipe.ts`    | Where everything goes: decks, houses, funnels, masts, boats, davits, 2,000+ portholes and windows, fittings, rails, wires, underwater gear. The recipe types.                                                                                                                                                                                                                                                                                                                                                        |
| `lusitaniaRecipe.ts`  | The Lusitania's: her tiers (`blocks`), houses, funnels, 48 boats, 44 davits, lights, the forest of ventilators, four propellers; her liveries `war-1915` and `cunard-1907`.                                                                                                                                                                                                                                                                                                                                          |
| `fitzgeraldRecipe.ts` | The Edmund Fitzgerald's: forecastle, texas house and pilothouse, the after house, 21 hatch covers on coamings, the hatch crane, one funnel, boats, one propeller; `FENCE_GAP`.                                                                                                                                                                                                                                                                                                                                       |
| `carpathiaRecipe.ts`  | The Carpathia's: forecastle, two wells, the bridge deck house and promenade, the boat deck and its houses, one funnel, four masts with derricks, 20 boats, twin screws, the stern gun; liveries `dazzle-1918`, `cunard-1912` (and `grey-1918`, a recipe option).                                                                                                                                                                                                                                                     |
| `dazzle.ts`           | The Carpathia's 1918 dazzle scheme and the Olympic's (`olympicDazzleShapes`, her four colours) as shapes (pure data; port and starboard differ); `schemeShapes` picks one.                                                                                                                                                                                                                                                                                                                                           |
| `britannicRecipe.ts`  | The Britannic's: her sister's recipe with the hospital paint (`bandPaintAt`), five gantry davit sets, Welin davits, A/B deck screens, "G.618", the bow's hinge.                                                                                                                                                                                                                                                                                                                                                      |
| `olympicRecipe.ts`    | The Olympic's: her sister's recipe with her inputs (`OLYMPIC_RECIPE_OPTIONS`: A deck open, B deck's promenade), "OLYMPIC", and her paints `white-star-1911` and `dazzle-1918` (her walls in the dazzle list, slanted funnel bands).                                                                                                                                                                                                                                                                                  |
| `normandieRecipe.ts`  | The Normandie's: her tiers stepping down aft (`blocks`), the whaleback over her anchor deck (`whaleback`), three raked oval funnels (the third a dummy), two masts, 28 boats, four propellers, her bulbous forefoot, her round cruiser stern (`createHullSurface`'s `sternRound`); her paints `french-line-1935` and `lafayette-1942`.                                                                                                                                                                               |
| `empressRecipe.ts`    | The Empress of Ireland's: black plating to the lower promenade deck (forecastle, shelter deck house, poop) between two wells, the lower and upper promenades and the boat deck from her data's boxes, two buff funnels with black tops, two masts, 16 steel boats (`EMPRESS_BOAT_COUNT`), twin screws; her name in squeezed gold letters.                                                                                                                                                                            |
| `storstadRecipe.ts`   | The Storstad's: forecastle, two wells with four tarpaulined hatches, the white bridge house with four boats, one black funnel on the engine casing, two masts with derricks, the after house, a single screw in its aperture; "STORSTAD / KRISTIANIA".                                                                                                                                                                                                                                                               |
| `doriaRecipe.ts`      | The Andrea Doria's: black hull with the thin white line, the white Upper Deck tier flush to her raked stem (her top strake, "ANDREA DORIA"), the glazed promenade, the Sun Deck house, three pools on rounded terraces aft, one winged funnel in the Italian Line's bands, the mast over the bridge, the foremast and two kingposts, 16 boats in gravity davits (`DORIA_BOAT_COUNT`), twin screws; her paints `italia-1956` and `italia-white`.                                                                      |
| `stockholmRecipe.ts`  | The Stockholm's: white hull with the raked ice bow, the Promenade tier and the short Boat Deck house, one squat yellow funnel, two masts, yellow goalposts and derricks fore and aft, 12 boats in gravity davits, "STOCKHOLM" in navy; the crushable bow (`STOCKHOLM_CRUSH_FROM`).                                                                                                                                                                                                                                   |
| `gravityDavits.ts`    | `gravityDavits(boats, colour)`: 1950s gravity davits as one fixed rig part (an arm curving out over each end of each boat; no draws of their own).                                                                                                                                                                                                                                                                                                                                                                   |
| `heritageRecipe.ts`   | The American Heritage's (R10): low black hull, four white balcony tiers with gingerbread `fretwork` (instanced posts and bays), red and navy stripes, the pilothouse and crest, two crowned stacks, the red paddlewheel clear abaft her transom, the landing-stage boom, a skiff; paints `acl-2026` and `riverFun`.                                                                                                                                                                                                  |
| `asphaltRecipe.ts`    | The Atlantic Asphalt's (R11): green over red with her bulb, flared forecastle and foremast, the catwalk, pipe runs, T-vent posts, trunks, manifold and hose crane, the five-tier white house aft with the bridge band and radar mast, the plain dark funnel, the free-fall boat on its stern ramp and the rescue boat; boxes and slides carry `lod` (1 medium, 2 high only).                                                                                                                                         |
| `britannicLivery.ts`  | Her two paints on one built model (R23): `britannicModelRecipe`, `attachBritannicLivery`, her `handles.setLivery("hospital" \| "liner")`.                                                                                                                                                                                                                                                                                                                                                                            |
| `concordiaRecipe.ts`  | The Costa Concordia's: her tiers, boat recess, balconies, stepped front and terraces, bridge wings, spa, pool glass, slide, radar mast and domes, one funnel with the "C", 26 boats, twin screws and rudders, the rock's place.                                                                                                                                                                                                                                                                                      |
| `cruiseKit.ts`        | The cruise kit: the Concordia recipe's builders lifted out and parametrised (tiers, balconies, panes, boats and davits, rafts, rails, the funnel, the mast, the slide, twin screws, names, the emergency mask), so the Poseidon is built from the same parts.                                                                                                                                                                                                                                                        |
| `poseidonRecipe.ts`   | The Poseidon's (made up, ours): her tiers on the cruise kit, balconies decks 7–11, the boat recess on deck 4 with 24 boats, the stepped front and bridge on deck 9, one raked tapering funnel with a fin and the gold wave, the ballroom's drum and ribbed glass dome, twin screws and rudders.                                                                                                                                                                                                                      |
| `iconRecipe.ts`       | The Icon of the Seas's (real, 2024): broad white tiers on the cruise kit, overhanging her hull from deck 8 up, balconies decks 8–15, the stern's two towers and arch, 36 boats in the recess on deck 5, the bridge block and the AquaDome's wide, low glass teardrop on it, the water park, two ringed funnels side by side, her big name and crown-and-anchor signs, three pods.                                                                                                                                    |
| `enduranceRecipe.ts`  | The Endurance's (R12): black wooden hull with a white rail line, carved name boards and a gilt name and polestar on her round counter, the barquentine rig (four furled yards on the fore, gaffs on the main and mizzen, the crow's nest) as rig parts, one small funnel, three houses and the wheel-house, three boats outboard on davits, one screw, the rudder as its own part; her paints `endurance-1915` and `polaris-1912`.                                                                                   |
| `vasaRecipe.ts`       | The Vasa's (1628): oak hull with wales and strakes, 48 gunports with their lids up and bronze muzzles, red castles and bulwarks with gilded carvings, the beakhead and lion, the carved stern, three masts and the bowsprit with four sails set and six furled (`sails`, `prisms`, `panels`), Swedish flags; paints `colours-1628`, `museum-today` and `sailFun`.                                                                                                                                                    |
| `lexingtonRecipe.ts`  | The Lexington's (1942): her battlecruiser hull, the hangar's plated sides to a level flight deck (planks, lines, round-downs, two lifts), the island in tiers, its tripod and the flat-sided funnel with its stages and (from 1941) radar to starboard (`warshipKit.ts`, `FunnelRecipe.y`), four 5-inch galleries, seven quad 1.1-inch tubs, 20 mm (high), boat pockets, 23 planes parked aft (boxes and prisms in the paint list); paints `navy-blue-1942`, `measure-one-1941`, `light-grey-1938` and `carrierFun`. |
| `arizonaRecipe.ts`    | The Arizona's (1941), from her Booklet of General Plans (NARA 75840422, 75840424) and Navy photographs of 1931: her upper deck as plating from the stem to its curved break at frame 90, four sloped triple turrets, casemate guns, the tiered bridge and conning tower, one funnel, two tripods with three-tier tops (`MastRecipe.shapes`), boats, cranes, catapults with float planes; no people, no flags.                                                                                                        |
| `warshipKit.ts`       | What warships are built from: `ShapeList` (plated blocks and tapers from an outline, shielded platforms, window rows, round bars, covered boats), drawn from `ShipRecipe.solids` and `rounds`.                                                                                                                                                                                                                                                                                                                       |
| `rock.ts`             | The rock stuck in her side (R21): `createRockMesh`, `disposeRockMesh`.                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `bowBend.ts`          | The bent bow (R12): `hardLandingAt`, `bowBend(t, landedAt)`, `bendShipPoint`, `applyBowBend`.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `breakCut.ts`         | The jagged tear through `breakX` and which half a point belongs to.                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `buildShip.ts`        | Recipe to merged triangle lists per material, instance lists and line lists, for the whole ship or one half; quality tiers.                                                                                                                                                                                                                                                                                                                                                                                          |
| `partGeometry.ts`     | Funnels, boats, cowl vents, benches, bitts, rail posts, porthole and window panes.                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `materials.ts`        | Hull paint by height in the shader, painted steel (vertex colours), planks, bronze, the name boards, the lit panes and their uniforms; the aged wreck (`WRECK_GLSL`, `addWreckLook`).                                                                                                                                                                                                                                                                                                                                |
| `textures.ts`         | Plate seams and rivets (normal map), weathering, planks, the name; the dazzle texture (`acquireDazzleTexture`).                                                                                                                                                                                                                                                                                                                                                                                                      |
| `shipModel.ts`        | Assembles the three.js tree and the handles.                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `TitanicModel.tsx`    | The R3F component (any ship: `spec`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `pose.ts`             | `applyBodyPose`: a sim `BodyPose` onto a part.                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `ModelViewer.tsx`     | The checking stage at `/shipwreck?model` (`&ship=lusitania`, `fitzgerald`, `carpathia`, `britannic`, `olympic`, `concordia`, `poseidon`, `icon`, `normandie`, `triumph`, `endurance`, `doria` or `stockholm`, `&livery=<id>`, e.g. `cunard-1907`, `grey-1918` or `lafayette-1942`; `setModelView({ livery })` repaints live; dev and e2e builds only).                                                                                                                                                               |

Frames: built in the ship frame (x forward, y to port, z up from the keel at
midships) and written in three.js axes (`three.x = x`, `three.y = z`,
`three.z = -y`). Every group below is in the ship frame, so a part posed with
`applyBodyPose` lands where the sim puts it.

## Using it

```tsx
const ship = useRef<TitanicHandles | null>(null);
<TitanicModel ref={ship} breakX={breakX} quality="high" />;

useFrame(() => {
  const h = ship.current;
  if (!h) return;
  for (const body of frame.bodies) applyBodyPose(h[body.part], body);
  h.setPower(frame.power);
});
```

`breakX` (ship-frame x, or null) and `quality` rebuild the model on the
main thread: about 60 ms the first time (recipe and textures) and 20–25 ms
after that at high on an M-series laptop (`handles.stats.buildMs`); expect
two to three times that on the iPad, so build at load or behind a
transition, never mid-scene. Everything per frame goes through the handles,
never through props.

**The break.** With `breakX` null the ship is one group, `whole`; `bow` and
`stern` are empty. With a number she is built as two halves split along the
jagged tear, `whole` empty. Set `breakX` as soon as the sim's track knows
where she breaks (it runs well ahead of playback) and pose both halves with
the whole ship's pose until the break: they fit together exactly, so the
rebuild never shows. The halves are open at the tear: dark inside, torn deck
ledges, a dark bulkhead a few metres in.

## Handles (`TitanicHandles`)

| Handle                                    | What                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `root`                                    | Parent of everything. Leave it at the scene origin (identity).                                                                                                                                                                                                                                                                                                                                                 |
| `whole`, `bow`, `stern`                   | Ship-frame groups. Pose with `applyBodyPose(group, pose)` each frame.                                                                                                                                                                                                                                                                                                                                          |
| `breakX`                                  | What it was built with.                                                                                                                                                                                                                                                                                                                                                                                        |
| `funnels[0..3]`                           | One group per funnel, origin at the centre of its foot, a child of the part it stands on. Topple funnel 0 by turning it about its foot: `funnels[0].rotation.x` tips it sideways (positive: to starboard), `.rotation.z` fore and aft (negative: forward). Reparent with `Object3D.attach` to let it fall free.                                                                                                |
| `funnelGuys[i]`                           | That funnel's guy wires (`LineSegments`, or null at medium/low). Hide them when it falls.                                                                                                                                                                                                                                                                                                                      |
| `foremast`, `showForemastWires(show)`     | The Britannic's foremast as its own part (`{ group, mast }`: origin at its foot, length up local +y, in `mats.paint` with her mast paint as the merged masts), and its wires (stays, shrouds, the aerial) on/off. Missing for the other ships. `scene/mastWreck.ts` lays it on the floor.                                                                                                                      |
| `rig[id]`                                 | Rig parts (`ShipRecipe.rig`, the Endurance's): one group per moving part, origin at its `pivot` in the ship frame, a child of the part it stands on, holding its spars and boxes (`rig`, in `mats.paint`, repainted by liveries) and its rigging (`rig-wires`, high quality only). Turn a group about its pivot to bring a mast down or swing the rudder; hide it to take it away. Empty for every other ship. |
| `setPower(p)`                             | 0..1, every lit pane (the sim's `power`).                                                                                                                                                                                                                                                                                                                                                                      |
| `setDeckPower(deck, p)`                   | 0..1 per deck, index as `spec.decks` (0 Boat, 1 A, 2 B, 3 C, 4 D, 5 E, 6 F, 7 G). Dim a deck as the water reaches it.                                                                                                                                                                                                                                                                                          |
| `setFlicker(a)`                           | 0..1: circuits (a deck's run of cabins) dip together, about 11 times a second. The component advances the clock (`setTime`).                                                                                                                                                                                                                                                                                   |
| `light`                                   | The shared uniforms (`uPower`, `uDeckPower`, `uFlicker`, `uTime`, `uIntensity`), if you prefer to write them directly. `uIntensity` (default 5) sets how hard lit panes bloom.                                                                                                                                                                                                                                 |
| `boats.stow(i)`                           | Boat `i` (0..19, `TITANIC_BOATS` order, as the sim's `boat-lowered` index) in its chocks.                                                                                                                                                                                                                                                                                                                      |
| `boats.lower(i, dropM, swing = 1)`        | Swung out (`swing` 0..1) and lowered `dropM` metres down the side, riding with its part.                                                                                                                                                                                                                                                                                                                       |
| `boats.float(i, matrix)`                  | Free of the ship: `matrix` (position and rotation, no scale) of its keel centre in `root` space, i.e. three.js earth space when `root` is at the origin.                                                                                                                                                                                                                                                       |
| `boats.hide(i)`, `info(i)`, `holderOf(i)` | Hide it; its kind, side, stowed place and size; the part group it rides on while aboard.                                                                                                                                                                                                                                                                                                                       |
| `bend`                                    | The bow forward of the recipe's `hinge` (a child of `whole`), or null: pose it with `applyBowBend(bend, bowBend(t, hardLandingAt(track)), recipe.hinge)`.                                                                                                                                                                                                                                                      |
| `recipe`                                  | The detail recipe (positions of everything, for effects: funnel tops for steam, davit heads, boat lanterns).                                                                                                                                                                                                                                                                                                   |
| `setLivery(id)`, `livery`, `liveries`     | Repaint her live (see "Liveries"): an id in `liveries` (empty for a ship with one paint); others are ignored. `livery` is the one shown.                                                                                                                                                                                                                                                                       |
| `setStyle(style)`, `canBeBig`             | A player's own style (1.45, "Make her yours", `shipStyle.ts`): her name boards' texture swapped (`acquireNameTexture`), her funnels hidden under her own pattern's (`funnel-own`) and letters on a badge (`funnel-mark`), live and safe mid-run, kept across `setLivery`. Null puts hers back. A BIG name is the boards' shape: `createTitanicModel(spec, { bigName })` builds it (`withBigNames`).            |
| `warmLiveries(compile, upload?)`          | Shows every livery's own parts while `compile` runs (`gl.compile(scene, camera)`), then hands their textures to `upload` (`gl.initTexture`), so a first swap compiles and uploads nothing big. The scene calls it once per built model.                                                                                                                                                                        |

The lit panes are HDR (`uIntensity` 5): with a bloom pass (threshold 1) the
windows glow. The scene should not tone-map the panes away: use the
composer's `ToneMapping` after `Bloom`, as the viewer does.

## The aged wreck (the dive)

`LightUniforms` carries `uWreck` (0..1, 0 by default), `uWreckSilt`,
`uWreckGrowth`, `uWreckGrowthAmount` and `uWreckOrigin`. `addWreckLook`
adds `WRECK_GLSL` to the hull, paint, deck, pane and dazzle materials
(after `normal_fragment_maps`, before the lights; program key + `-wreck`):
rust in patches that spread with the years, dark streaks down her sides,
the site's growth in patches and silt drifting on the faces that point
up. All of it is inside `if (uWreck > 0.0)`, so outside a dive every
shader gives what it gave before, and since the program already holds
the chunk the dive compiles nothing new. The panes go dark in a wreck.
Bronze and the name boards are left alone. The scene sets the uniforms
(`setWreckLook` in `components/shipwreck/scene/diveCamera.ts`);
`__tests__/wreckLook.test.ts` checks the guard and that paint and deck
are three's standard shader once the chunk is taken out.

**Wood gone.** A house flagged `wood: true` (the Olympic class's
wheelhouse, so the Titanic, the Olympic and the Britannic) is built into
its own lists (`ShipPartData.wood`, `woodDazzle`, `woodLights`), which
the model appends to the end of its paint and dazzle meshes' index
(`userData.woodFrom`) and to the end of its pane meshes' instances
(`userData.woodInstances`), after the paint and before the walk-hidden
tail. `setWoodGone(true)` on the handles stops the draw range and the
instance count there (shadow and depth passes included); false puts
everything back. The scene calls it while diving a site whose wood is
gone. Same geometry, moved: no draw call or program of its own
(`__tests__/woodGone.test.ts`).

## Quality and budget

| Tier   | Draws (whole) | Draws (broken) | Triangles (whole) |
| ------ | ------------- | -------------- | ----------------- |
| high   | 24            | 36             | about 147k        |
| medium | 16            |                | about 101k        |
| low    | 15            |                | about 80k         |

Measured with `scripts/shipwreck-model-shots.mjs` (day stage, no
post-processing; the night stage's bloom adds about 17 draws). Medium and
low drop the rivet normal map, rails, rigging and small fittings (benches,
bitts, rail posts); the Britannic's gantries and crosses stay; low also drops the cowl vents and coarsens the hull,
funnels and boats.

## Checking it

`npx next dev --webpack`, then `/shipwreck?model` (orbit with the mouse) or
`node scripts/shipwreck-model-shots.mjs http://localhost:3000 .screenshots/task-3`
for the standard views and the draw counts (add `lusitania`,
`fitzgerald` or `carpathia` as a third argument, and `&ship=<id>` to the
viewer's URL, for them; a fourth argument is a livery id, `&livery=`,
e.g. `cunard-1907`, `cunard-1912` or `grey-1918`; the Carpathia does
not break, so her set has no broken views; `icon` and `&ship=icon` for
the Icon of the Seas, whose set adds her AquaDome, water park, funnel,
keel and fun paints; `normandie` and `&ship=normandie` for the
Normandie, whose set adds her port bow, funnels, keel up, the Lafayette
grey and two fun paints).

The Titanic's, the Lusitania's and the Fitzgerald's recipes are frozen:
`__tests__/titanicRecipeSnapshot.test.ts` compares each field by field
with a fixture (the Titanic's written before the Lusitania touched the
shared code, the Lusitania's before the Fitzgerald did, the Fitzgerald's
before the Carpathia did). Everything a
later ship needed is an optional recipe field (`paint`, `blocks`, `boxes`,
`drums`, `ledgeDecks`, `staffs`, the rudder's `centre` and `posts`; for
the Fitzgerald `bells`, a block's `wallColor`, `roofColor` and `camber`,
a hatch's `color` and `coaming`, a funnel's `stripes` and `emblem`, a
rail's `color`, the paint's `port`, `letters`, `hull` and `boat`, a
centre-line boat, a name board's `rows`, `createHullSurface`'s bow
rounding with its `tip` and its propeller `aperture`; for the Carpathia
the paint's `dazzle`, `fittings`, `vent` and the hull's `boot`, a block's
or house's `dazzle`, a house's `wallColor`, an anchor's `stockless`, the
masts' `mizzen` and `jigger` ids, `ventGeometry`'s body colour, and the
part's `dazzle` list; for the Olympic `titanicRecipe`'s second argument,
`TitanicRecipeOptions` (`aDeckOpen`, `bPromenade`), the recipe's
`dazzleWalls` and `dazzleScheme`, the paint's `walls` and a funnel's
`slants`) whose absence builds the earlier ships exactly as before.

## Departures from the ship data

- The drawn counter is rounder in plan than the offsets above the night's
  waterline: the offsets' run narrows from the engine room aft all the way
  up to the deck, which puts a pointed stern under the poop. The drawn hull
  takes the larger of the offsets and a superellipse from x = −62 m, faded
  in between 11.2 and 16 m above the keel. Below 11 m it is the offsets
  exactly (tested). The sim's volumes are unchanged; adopting the rounder
  counter there would add a little reserve buoyancy aft late in the sinking.
- Paint: red antifouling below the 10.54 m load waterline (the real paint
  line), a white boot-top, black to the C deck edge, the gilt line just
  under it, white above.

## The Lusitania

`lusitaniaRecipe.ts`, as she was on the afternoon of 7 May 1915.

| Tier   | Draws (whole) | Draws (broken) | Triangles (whole) |
| ------ | ------------- | -------------- | ----------------- |
| high   | 25            | 38             | about 147k        |
| medium | 17            |                | about 97k         |
| low    | 15            |                | about 73k         |

Build times (`handles.stats.buildMs`, same laptop and script as the
Titanic's): 61 ms the first time (Titanic 68), 20 ms after (Titanic 24),
23 ms broken (Titanic 30).

**She follows her data.** Funnels and boats stand where `lusitania.ts`
puts them; every tier's ends are its superstructure boxes (`[2]` the long
house, its front the bridge's; `[1]` the foredeck plated to B; `[0]` the
2nd class house); porthole rows follow `spec.portholes` (level, or along
the sheer from the row's middle when `followsSheer`). What the data has no
field for is measured off her 1907 profile and plans from the stem, the
forward or the after perpendicular: the foremast (100 ft abaft the FP, its
crow's nest 42 ft up), the mainmast's 1.2 m gap, the foredeck's capstans,
windlasses, hatch and anchor crane, the name (73 ft from the stem) and the
hawse pipes (28 ft), the propellers and rudder (from the AP).

### Her paint in May 1915

Her default livery, `war-1915` (`LUSITANIA_LIVERIES` in her data,
`lib/shipwreck/ships/lusitania.ts`); her 1907 colours are the other
livery, below ("The Lusitania's liveries"). Her funnel colours live there
too (`LUSITANIA_FUNNEL_PAINT`, `spec.funnelPaint` and each livery's
`funnelPaint`), so the hull diagram and the model paint them alike. She
is painted as on the day:

- **Funnels painted out dark.** Schwieger's war diary (U-20, 7 May): "The
  funnels were painted black, no flag was set astern." Wikipedia's
  "Sinking of the RMS Lusitania" (citing Layton): in 1915 "her funnels were
  most likely painted a dark grey to help make her less visible to enemy
  submarines"; the Illustrated War News (12 May 1915) shows the funnels
  being painted "war-grey" at sea; rmslusitania.info ("Lusitania at war"):
  in April 1915 "her funnels were changed from the distinctive Cunard
  red-orange to black". The last photograph of her leaving New York
  (1 May 1915, Wikimedia "Lusitania Leaving NY Harbor on Last Voyage")
  shows four uniformly dark funnels. We use a very dark grey with the tops
  and bands a shade darker (barely there, as painted over).
- **Name not painted out**, in gilt. Schwieger: "on the bow the name
  'Lusitania' becomes visible in golden letters"; Wikipedia: "no attempt
  was made to paint out the ship's name at the prow", "her name was picked
  out in gilt"; linerdesigns.com ("Lusitania 1915"): "her name was not
  removed from her bow or stern". On the foredeck's plating just above the
  Shelter deck about 73 ft from the stem (her profile), and on the counter
  with LIVERPOOL.
- **Superstructure white again**, with "a bronze/gold coloured band around
  the base of the superstructure" (Wikipedia after Layton, _Lusitania: An
  Illustrated Biography_, 2010): the gilt line along the Shelter deck
  edge. (rmslusitania.info says the superstructure went grey in April 1915;
  the 1 May photograph shows it white, so white it is.)
- **Hull** black to the Shelter deck (to the Promenade deck forward of the
  bridge), red antifouling to the 33 ft 6 in load line with a thin white
  boot-top (both visible in the 1 May photograph and her peacetime ones).

Her 1907 livery: see "The Lusitania's liveries" under "Liveries".

### Her shape (from her plans and photographs)

Sources: the general arrangement published in 1907 (profile and every
deck; Wikimedia "RMS Lusitania deck plans"), photographs on Wikimedia
(Library of Congress Bain collection: "Lusitania New York 1914 Lifeboats",
the 1907 maiden arrival broadside and stern views, "RMS Lusitania coming
into port … 1907–13", the 1915 departure), Wikipedia "RMS Lusitania",
rmslusitania.info (Mauretania "Design and construction"), linerdesigns.com
("Lusitania 1907 sea trials", "Lusitania 1915").

- **A long foredeck at Promenade (B) level**, plated black from the stem
  to the bridge (no well deck): the black steps down to the Shelter deck at
  the bridge front, the "stepped" forward superstructure that tells her
  from the Mauretania. Capstans, windlasses, the hatch and the anchor crane
  (her B deck plan), a V breakwater ahead of the bridge, derricks on the
  foremast.
- **The bridge**: the boat deck and the Promenade deck end in shallow
  rounded fronts (the observation room); the boat deck house's front is
  rounded too; the officers' house and wheelhouse on its roof, the bridge
  wings out to the ship's sides with cabs at their ends.
- **Open promenades**: the Shelter deck (C to B) open between stanchions,
  then a white bulwark, then the Promenade deck open above it under the
  boat deck (the 1914 lifeboats photograph). A long house on the boat deck,
  set in from the edge, its roof carrying the funnels' casings, the
  skylights of the smoke room, lounge and writing room, the main
  companionway's dome, and the ventilators.
- **Funnels**: four working, 25 by 21 ft, raked aft 7.5° (her profile
  measures about 7–8°; photographs agree), black-topped, steam pipes up the
  forward faces, whistles on the first two. They stand at `spec.funnels`.
- **Ventilators**: a forest of tall cowls round every funnel, mouths
  forward and aft, and the flat drum ("oil-drum") ventilators beside the
  casings. Her drum vents were her mark against the Mauretania's cowls
  (rmslusitania.info; Wikipedia: "the flat-topped ventilators used on
  Lusitania"); some were replaced by cowls over the years (linerdesigns),
  and the 1914 photograph shows both: we show both.
- **Boats**: 22 wooden lifeboats in radial davits along the boat deck's
  edges (11 a side, odd numbers to starboard), each over a collapsible (the
  1914 photograph shows them stacked); eight collapsibles on the 2nd class
  house's deck aft, two rows a side. `LUSITANIA_BOATS` order and x.
- **Aft**: the mainmast in the gap between the boat deck and the 2nd class
  house (her boat deck plan), the house with its own promenades and boat
  deck, a lounge on top and the docking bridge across its after end, the
  open Shelter deck over the counter.
- **Masts** raked like the funnels, aerials about 165 ft over the water
  (her profile), a crow's nest halfway up the foremast.
- **Under water**: four four-bladed propellers (three-bladed as built,
  four-bladed from 1909: Wikipedia), the inner pair just forward of the
  rudder, the outer pair further forward on long bossings; one rudder
  under the counter abaft the sternpost.
- **Portholes**: the Upper (D) deck row end to end, and every porthole
  row the sim floods through (`spec.portholes`, Main and Lower decks),
  exactly at the row's height at its middle and following the sheer from
  there (the sim's row is level; the drawn row keeps to its deck).

### Assumptions and departures

- **Masts** buff (`0xa9835a`): the period's practice for Cunard's masts;
  no source gives her shade.
- **Cowl linings** dark red-brown (`0x5a241c`): red lead or red paint
  inside cowls was common practice; no source gives hers (an Encyclopedia
  Titanica thread asks the same and has no answer). The cowls are turned
  as in her photographs, some forward, some aft, some outboard.
- **The gilt band** runs along the Shelter deck edge, round the base of
  the superstructure, and stops at the house front (the foredeck's black
  plating has none): `sheerLineZ`.
- **Bossings** are long cones whose roots lie wholly inside the hull, so
  they swell out of the narrowing run; the rudder has a round stock on the
  sternpost and tapers from 0.55 m to 0.15 m at its trailing edge.
- The data runs the boat deck and the 2nd class house together; the model
  leaves the 1.2 m gap of her plans for the mainmast.
- The drawn counter is rounder in plan above 10.5 m than the offsets (an
  ellipse from x −85 m, as for the Titanic), and the stern decks' rails
  follow it.
- Estimates: funnel section 25 × 21 ft, boats 30, 27 and 23 ft,
  propellers 4.7 m across. The 1915 funnels keep 1.1's band places (an
  estimate, barely seen under the dark paint); the 1907 livery's are
  measured (below).

### The name on the counter

`counterX` (`buildShip.ts`) finds the counter's surface at (y, z) for the
name's letters. On the centre line it looked for any half-breadth ≥ 0,
which is everywhere, and put the middle of the name at the hull's very
end, metres aft: a spike that garbled both ships' names seen from the
quarter ("TITA NIC", "LIVE POOL"). It now looks for the first real
breadth (`__tests__/names.test.ts`).

## The Edmund Fitzgerald

`fitzgeraldRecipe.ts`, as she was on the afternoon of 10 November 1975.

| Tier   | Draws (whole) | Draws (broken) | Triangles (whole) |
| ------ | ------------- | -------------- | ----------------- |
| high   | 17            | 29             | about 74k         |
| medium | 13            |                | about 42k         |
| low    | 11            |                | about 21k         |

Build times (`handles.stats.buildMs`, same laptop and script): 47 ms the
first time (Titanic 62), 15 ms after (Titanic 20–25), 18 ms broken
(Titanic 27). Night (bloom) 34 draws. She is far under the 1.0 budgets:
most of her length is open deck.

**She follows her data.** Her houses are the data's superstructure boxes
(`[3]`–`[5]` the forecastle and the texas tier, `[0]`–`[2]` the after
house and its upper tier); the funnel, the 21 hatches (each cover resting
on its coaming at the sim's opening height) and the four boats stand
where `fitzgerald.ts` puts them. The deck carries its 18 in camber. What
the data has no field for (the pilothouse's size, the masts and radars,
the hatch crane, the steering pole, the anchors, the names) is measured
off her photographs.

**What was gone by 3:30 PM is not there.** The two ballast tank vents the
data opens (`deckOpenings` of kind `vent`, starboard over No. 1 hold's
tanks) are left out: a dark torn patch and a rusted stub stand in each
place, their twins to port intact. The fence rail is down to starboard
over the same tanks (`FENCE_GAP`, from just forward of No. 5 hatch's vent
to just aft of No. 3 hatch: our choice, as no source says which length
went), its posts bent flat or snapped short.

**The break.** Every long surface, the deck, the coamings and the covers
included, is cut by the tear (`breakCut.ts`), so she breaks at any x,
near hatch No. 9 (about x = 18–23 m) as her sim does; the halves are
posed separately like the Titanic's. Torn ledges at the spar deck and the
tank top.

### Her look in November 1975 (sources)

- **Photographs**: Greenmars, "Edmund Fitzgerald, 1971", 1 to 4 of 4
  (Wikimedia Commons, colour slides at the Soo: bow three-quarter, stern,
  passing); U.S. Army Corps of Engineers, "Edmund Fitzgerald in MacArthur
  Lock" and "SS Edmund Fitzgerald underway"; U.S. Coast Guard, "SS Edmund
  Fitzgerald upbound and in ballast" (from above: the hatches, the fence
  rail, the hatch crane parked aft); "EDMUND FITZGERALD Lifeboat Displayed
  on VALLEY CAMP"; the builder's model and the Sault museum model
  (Commons).
- **Hull**: Columbia Transportation's dark brick red to the spar deck
  edge, the same red to the keel (no boot-top shows in any photograph):
  `0x611f1f`, darker below her 27 ft 6 in draught (an assumption). Red
  from her first season (the 1971 slides, and divers describe the
  wreck's stern as deep red); for her launch and fitting out she may
  have worn black and red for the cameras (a fan wiki, below), which is
  not a livery she sailed in. One livery, no paint button: see
  "Liveries".
- **Houses**: off-white (some modellers say "coffee with cream"): the
  forecastle flush with the sides, its plating white over the red, a
  solid bulwark round the bow; the texas house with a rounded front; the
  pilothouse with a wrap-round band of windows under a visor, the radar
  mast on its roof. Aft, the after house flush and white, an upper tier
  set in, the funnel and the after mast on top. House tops grey-green.
- **Deck and hatches**: red oxide (as on nearly all lakers; the museum
  models): 21 one-piece steel covers on 2 ft coamings, 11 ft 7 in by 54 ft
  (USCG; the Wikipedia infobox and Coast Guard summaries give 11 × 48 ft
  for the opening), the covers a shade darker.
- **The hatch crane**: an electric gantry on rails outboard of the
  coamings (Coast Guard _Proceedings_, 1977); drawn cream, parked over
  No. 21 as in the USCG photograph from above.
- **Funnel**: Columbia's stack: dark red, a buff band with a red star and
  a white "C", a black top. A company history in the Maritime History of
  the Great Lakes collection gives "dark red with buff band, red star and
  white C"; _Maritime Reporter_ (June 1981) "a bright red star on their
  stacks"; the 1971 slides show the black top and a band that reads yellow
  (we take buff-gold, `0xd9a53a`).
- **Names**: "EDMUND FITZGERALD" in big black block capitals on the
  forecastle's white plating near the red (about 0.75 m tall, drawn heavy
  and condensed to fit the board: `letters.weight`), and on the after
  house's sides;
  "EDMUND FITZGERALD / MILWAUKEE" in white on the red counter (her port of
  registry, the 1971 stern slide and the MacArthur Lock photograph).
- **Bell**: bronze, on the pilothouse roof (recovered from there on
  4 July 1995: Great Lakes Shipwreck Historical Society; WXYZ, Fox 17).
- **Boats**: two 50-person lifeboats ("500 cu ft, 50 persons" on the No. 2
  boat), white over red, on the poop deck in davits beside the upper tier;
  two 25-person rafts (data). Stowed: she launched none.
- **Anchors**: housed in square pockets in the bow plating, about halfway
  between the water and the deck, a few metres from the stem (the 1971
  bow slide; USACE "underway") (`anchors[].pocket`).
- **Under water**: one propeller 19.5 ft across (Wikipedia, from the USCG
  report; four blades assumed) in an open aperture between the sternpost
  and the rudder post, closed below by the sole piece the rudder's heel
  stands on, one rudder hung on its stock at the after perpendicular, its
  trailing edge under the counter's end (a laker's stern; the 1971 stern
  slide shows the rudder's head under the counter).
- **Masts**: the radar mast on the pilothouse: a pole on four splayed legs
  from the roof, a railed platform with the second radar, the long slotted
  scanner on top (she had two radars, both lost at 4:10 PM; the 1971 bow
  slide); no yard (`MastRecipe.yard`). The tall after mast abaft the
  funnel; the steering pole over the stem.

### Assumptions and departures

- **The bow and the counter are fuller above the water than the offsets.**
  The data's entrance and run narrow to the stem and the sternpost all
  the way up (fine for the sim's volumes); her photographs show a bluff
  forecastle and a broad round stern with nearly upright sides. The drawn
  hull flares to a superellipse from x = 80 m forward (exponent 2, faded
  in from 8.75 to 11.5 m above the keel; over the last 4.5 m it narrows
  to a point at the stem, `tip`, so her sharp stem rises straight from
  the water to the forecastle) and from x = −84 m aft (exponent 2.8, from
  8.6 to 11.7 m, up to the round counter), both above her 8.33 m
  draught. At and below the draught the drawn hull is the offsets' own
  to within 5 cm, and exactly so below 6 m, everywhere but the propeller
  aperture (tested), so the water plane cuts the drawn hull where it cuts
  the sim's. The sim's volumes are unchanged.
- **How the flares are drawn without a crease** (`createHullSurface`
  with a rounding's `blend`; the liners' hulls are built as before).
  Three things made creases, each fixed and tested: the hull took the
  larger of the offsets and a rounding, which creases where the two
  cross (now a soft blend over 3.5 m aft and 2.5 m forward, faded in with
  the rounding); the roundings were sampled at a section's 14 heights,
  too few for a flare 3 m tall, and the monotone curve through them
  kinked (now worked out exactly at every drawn row); and the rows were
  spread from each section's own bottom, so where the bottom climbs to
  the stem, the counter or the aperture's top a row jumped metres from
  one section to the next and the mesh sheared (now rows stand at the
  same heights in every section and fold up onto its bottom). Each
  rounding also starts from the offsets' breadth at its own height and
  fades out near a section's bottom, so the stem and the counter's rim
  stay sharp lines. What is left at the bow is the flare itself: the
  data's waterline is fine (2.5 m half-breadth 5 m from the stem) and her
  forecastle bluff, so the plating between them leans out and faces
  down, and reads darker in the viewer's overhead light
  (`.screenshots/fitzgerald-task-3/bow-flare-closeup.png`: smooth, no
  edge). A fuller entrance in the data would shrink it.
- **The stem is the data's**: since the sim task's correction (`stemX`
  in `fitzgerald.ts`), nearly upright with a 0.5 m rake from the
  waterline to the spar deck and a tight forefoot, as her photographs
  show (USACE "underway", the 1971 bow slide). The 18 ft between LOA and
  LBP is now mostly her round stern's overhang.
- **The pilothouse stands on the data's Pilothouse deck**
  (`FITZGERALD_DECKS`, as corrected by the sim task: a step of 0.7 m on
  its void over the texas deck), one tier to the visor: 3.3 m over the texas deck, its
  glass at an officer's eye from that floor, as the 1971 bow slide shows
  (the pilothouse about as tall as the forecastle tier). Tested.
- **The pilothouse's glass is dark** (painted panes, not lights): a
  pilothouse is kept dark at night. Cabin portholes, the after tier and
  floodlights on the houses' faces and the masts light up.
- **The propeller aperture is cut from the drawing only.** The data's run
  is closed down to the sternpost (the sim's offsets have no aperture),
  so the drawn hull starts at 6.8 m over the keel from 2.7 m forward of
  the after perpendicular aft (`APERTURE`, `createHullSurface`'s
  `aperture`): the blades turn in open water between the sternpost and
  the rudder, a sole piece closing it below. It is the one place the
  drawn hull departs from the sim's below the water (a few cubic metres
  of deadwood the sim keeps; tested, like the flare).
- **The name on the counter** is drawn in six rows up its height
  (`NameBoard.rows`), so its letters follow the counter's flare.
- **The fence rail's wire** is dull steel (`RailRun.color`), so it does not
  glow white along her length at night as the liners' white rails do.
- **The tank vents**: two to each of her 16 ballast tanks (USCG), 32 in
  all, less the two lost: eight tanks a side, three, two and three beside
  the holds (NTSB Figure 2; the data's tank compartments split evenly),
  each tank's pair at the deck edge between the hatches nearest its ends.
  Mushroom vents, 18 in high (data), drawn as small drum vents.
- **Plating**: welded, so the seams' relief is a third of the liners'.

## The Carpathia

`carpathiaRecipe.ts`, as she was on the morning of 17 July 1918, in a
livery (`CARPATHIA_LIVERIES`: `dazzle-1918`, the default, and
`cunard-1912`; the recipe also knows `grey-1918`, plain battle grey). The house ends, wells, masts,
funnel and boats are her data's (`CARPATHIA_*`, `carpathia.funnels`),
so the model moves with the data; the rest is measured off the
photographs below. At `high`: 16 draws (day stage, no post; 15 before
the stern gun got its own list, Task 6), about 81k triangles, built in about 45 ms (the Titanic's 76 ms) on an M-series
laptop.

### Sources (photographs and plans)

- **P1** Wikimedia Commons, "RMS-Carpathia.jpg": starboard side at sea,
  before 1914. Her profile: the forecastle, the wells, the bridge deck
  house with its row of portholes and the open promenade over it, the
  boat deck from the bridge aft, the bridge house and wheelhouse just
  forward of the funnel, the forward deckhouse with boats on its roof,
  four masts, the funnel's height and width.
- **P2** Commons, "Carpathia Malta.jpg" (1912, from aft, starboard
  quarter): the open after deck at the upper deck's height (no poop: the
  black hull stops at it), the white stern deckhouse with a walkway
  outside it, the jigger, a boat on a platform on stanchions forward of
  the jigger, the bridge deck house's after end, boats along the whole
  boat deck under curved (radial) davits, the mizzen on the boat deck's
  after part, the big cowls round the funnel, four masts nearly upright.
- **P3** Commons, "Steamship CARPATHIA - broadside view.png" (Library of
  Congress, Bain, 29 April 1912, port side) and "Steamship CARPATHIA -
  bow view with 2 tugboats at bow" (LoC LCCN2001704339): the same
  profile from the port side and the bow.
- **P4** Commons, "Carpathia port.jpg" (at Pier 54, New York): the bow
  close: the forecastle's black plating with two rows of portholes, the
  stockless anchor hove up in its hawse pipe near the stem, the
  foremast's crow's nest and derricks.
- **P5** Commons, "Color postcard of R. M. S Carpathia, ca. 1912" (DPLA):
  1912 colours: black hull, red bottom, white houses, red funnel with a
  black top, buff masts.
- **P6** Commons, "RMS Carpathia drawing.png" (a modern profile
  drawing, not a builder's plan): the four masts' derricks topped up, the
  stays from each mast to the deck fore and aft, the aerial between the
  main and mizzen mastheads, the funnel's two thin bands. Used only where
  the photographs agree with it (its boat deck has gaps the photographs do
  not show: set aside).
- **P7** The only photograph of her sinking (1918, from U-55's deck:
  `.superpowers/sdd/2026-11-22-shipwreck-carpathia/ref-carpathia-sinking-1918.jpg`):
  one funnel (dark, nearly black against her hull), the two after masts
  upright, a raised stern. Funnel to mizzen, mizzen to jigger and jigger
  to stern read about equal (135, 145 and 120 px in a 5× crop), as the
  data's 28.0, 26.8 and 26.8 m.
- **Text**: Wikipedia, "RMS Carpathia" ("four masts fitted with cranes",
  "a boat deck located right above the bridge deck", "the forward
  deckhouse on the bridge (A) deck", 20 lifeboats in 1912, "sometime prior
  to March 1918, the entire ship was painted in wartime dazzle
  camouflage", "her long-faded red funnel, custom of the Cunard Line, was
  painted in battle grey", the third torpedo "near the gunner's rooms");
  titanicinquiry.org's particulars (one funnel, four masts, twin screws;
  funnel "red; black top; 3 narrow black rings").

### Her shape

- **Hull and tiers.** Straight, nearly plumb stem and a counter stern
  (the data). The forecastle (stem to 42 ft: P1; the drawing P6 has
  about 26 ft) is her plating carried up a tier (`wall: "plating"`, the
  hull material); the forward well (42–145 ft) is the upper deck behind
  waist-high bulwarks; the 290 ft bridge deck house is flush with her
  sides (P1, P3: white in 1912, a row of portholes). **No raised poop
  (R21; P1, P2, P6):** abaft the house the upper deck runs open to the
  stern behind rails, the black hull stopping at it, with the white stern
  deckhouse (510–540 ft from the stem, one tier, its walls 4.6 m either
  side of the centre line, a walkway outside: P2), the jigger at 493 ft
  (P3; P6 497 ft) and a boat platform on stanchions just forward of it
  (about 467–488 ft off P2, drawn 466–489 ft for its 24 ft boat; one a
  side, a tier up). Task 3's poop (its plating a
  tier up from 485 ft, a third porthole row aft) was wrong against all
  three. Over it, from the bridge aft, the bridge deck
  promenade (open between stanchions, closed at both ends, its front
  rounded) under the boat deck (P1). Forward of the bridge the bridge
  deck is open, with No. 3 hatch, the mainmast and the forward deckhouse
  (148–192 ft from the stem, ±5 m: P1; Wikipedia's officers' house) with
  a pair of boats on its roof (P1).
- **Boat deck.** The bridge house (chart room) at its front, 217–262 ft
  from the stem (P1, P3: its front about 17 ft abaft the mainmast, 45 ft
  long), the navigating bridge on its roof with wings out to the sides
  and the wheelhouse on that; a gap of about 16 ft with cowls (P1) before
  the funnel's casing (Task 3 had the bridge at 250 ft, hard against
  it); a long deckhouse abaft the funnel with a skylight (P2); the
  mizzen on the open after part; a small after deckhouse (P2). Positions
  of the houses on the boat deck are ours, ±3 m.
- **The funnel** (R2, P1, P2): one, tall and slender, nearly round. P1
  and P2 put its height over the boat deck at 2.9–3.6 times its width
  (the ratio is the one measure a round funnel keeps in any view), and
  its top about 0.7 of the way from the water to the main truck (P1:
  0.70; P2: 0.73). No source gives a dimension, so the width is 19½ by
  18½ ft (P1 against the masts' spacing, ±2 ft) and the height about
  20 m over the boat deck (ratio 3.4): its top 41 m over the keel. The
  first draft's 36 m read short and stubby; `carpathia.funnels[0].topZ`
  is look only (the sim's funnel-falls rule reads `baseZ`), so it was
  raised in the data. Raked 4° (P1). Two steam pipes and a whistle on its
  front.
- **Masts and derricks.** Four at the data's places: the fore in the
  forward well (crow's nest, P4), the main on the bridge deck forward of
  the bridge, the mizzen through the boat deck's after part (P2), the
  jigger on the after deck at 493 ft; nearly upright (3°, P1–P3). Trucks 52, 54,
  52 and 45 m over the keel: P1 and P2 put the main truck about 1.4
  times the funnel top's height over the water. Two derricks at each
  mast ("four masts fitted with cranes", Wikipedia; P4, P6), fore and
  aft, topped up where nothing is below (the jigger's steeply, clear of
  the boat platform), winches at their heels, a topping lift to each
  head.
- **Rigging** (P1, P6):
  shrouds from each mast to the deck edge abaft it; the forestay from
  the fore to the stem; the main's stay down forward to the bridge deck,
  the mizzen's down aft to the boat deck, the jigger's backstay to the
  after deck at the stern; the wireless aerial between the main and mizzen mastheads (P6)
  with its lead down to the long deckhouse (its place ours). No stays
  from masthead to masthead but the aerial (the first draft's looked
  wrong against P1).
- **Boats.** The data's twenty (`CARPATHIA_BOATS`, Wikipedia 1912), in
  its order: the forward pair on the forward deckhouse's roof (P1: Task 3
  moved their keels there from the bridge deck, in the data), seven pairs
  along the boat deck's edges from the bridge aft, a pair on the boat
  platform forward of the jigger (P1, P2) and the tenth pair on the stern
  deckhouse's roof (no photograph shows where it went: ours). Port boats
  8 and 10 carry `wreckedAtT` (the second torpedo wrecked two, GOL: the
  scene's to hide or break). **True size (Task B4):** 26 ft by 7½ ft by
  3 ft. No source we have gives her own boats' length; 26–28 ft is the
  usual wooden lifeboat on a liner of her date (the Lusitania's were 30,
  27 and 23 ft, above; the Titanic's 30 ft, her cutters 25 ft), so 26 ft
  is ours, at the short end, because seven a side must fit between her
  bridge and the boat deck's after end. They stand 8.6 m apart there
  (P1–P2 show them close together, end to end), the aftmost at the
  deck's after end, the foremost alongside the bridge house clear of the
  bridge's wings (the 1.5.0 build had them about 20 ft long,
  6.5 m apart). The pair on the boat platform is 24 ft (the after boats a
  size smaller, as the Lusitania's), the platform drawn 466–489 ft (P2's
  467–488 ft, ±) so their davits stand on it, still clear of the jigger
  and No. 5 hatch. Two davits each, curved (radial) davits (P2); swung
  out in 1918 (the war zone's practice, an assumption).
- **Under water.** Twin screws (titanicinquiry), three-bladed
  (thegreatoceanliners.com: "two three-bladed"; Task 3's four blades
  contradicted it), 2.3 m radius on short bossings, the hubs 3.6 m forward of
  the after perpendicular; one rudder hung on the sternpost under the
  counter, a round stock up its leading edge. The counter is drawn
  rounder in plan than the data's offsets (a superellipse from x −58 m,
  faded in from 9.5 to 13 m over the keel, above her 8 m draught).
- **Anchors.** Stockless (P4), about 3 m from the hawse pipe's lip to
  the crown (a 7 t anchor's size, an estimate), hove up near the stem
  (`anchors[].stockless`): the lip and its dark mouth, the shank, the
  crown, two flukes with their palms. The first draft's simple anchor
  read as a "T" on the pale dazzle.
- **The stern gun** (1918 looks only; in `variantBoxes`, so her 1912
  colours hide it): a gun on a platform on the stern
  deckhouse's roof, aft. Her gunners are in the accounts (Wikipedia: "the gunners",
  "the gunner's rooms"; merchant ships in convoy then carried a stern
  gun); the gun, its size and place are ours.
- **Fittings.** Big cowls beside the funnel and before it (P1, P2),
  smaller ones in the well, on the forecastle, the after deck and the
  stern house; hatches Nos. 1 and 2 either side of the foremast, No. 3 on
  the bridge deck between the bridge and the mainmast, No. 5 on the after
  deck just forward of the boat platform (the data's No. 5 hatch); bitts,
  the windlass and capstans (the stern's on the after deck abaft the
  stern house); rails on every open deck edge; portholes in two rows
  along her 'tween decks, in the bridge deck house and the forecastle,
  windows in the promenade's inner wall and the deckhouses.

### Her paint

- **1918: dazzle (R2), the pattern ours.** Wikipedia (citing the IWM film
  _The Way of a Ship on the Sea_, March 1918) says the entire ship was in
  dazzle; no photograph of her scheme is known, so `dazzle.ts` is a scheme
  in the style of 1918 British merchant dazzle (Norman Wilkinson's Dazzle
  Section): big hard-edged slanted bands in fans, cut by wedges, in black,
  white, two greys and a blue-grey, her two sides different, as the real
  schemes were. **It is ours, not hers.** One texture (1024 × 256, port
  over starboard, drawn once from the shapes, deterministic) mapped by
  ship x and height over the hull's topsides (in the hull's shader) and
  every house wall (`dazzle` walls drawn into their own list with a
  dazzle material), so the shapes run on unbroken from the hull across
  the houses. Roofs and decks stay unpainted. The masts and derricks are
  battle grey; the funnel a darker battle grey, `0x4a4f55` (Wikipedia:
  "her long-faded red funnel ... was painted in battle grey"; P7 shows it
  nearly black against her hull; `CARPATHIA_FUNNEL_PAINTS.dazzle`), the
  boats
  and fittings a lighter grey. Along the waterline a dark grey boot-top
  (7.5–8.6 m, over her 8.0 m ballast draught) with the dazzle down to it
  and dark red-brown antifouling under it: the usual finish of 1918
  dazzle ships (the dazzle to the waterline over a dark boot-top; the
  bottom colour an assumption). Her name and port painted out (wartime
  practice; an assumption: no photograph shows her in 1918).
- **`grey-1918`**: the same, plain battle grey (`0x7d8289`, the funnel
  too) instead of the dazzle.
- **`cunard-1912` (her other livery, P1–P5; see "Liveries"):** black
  hull to the upper deck (and the forecastle's plating), red antifouling
  under the 34 ft 7 in load line (Wikipedia's draught) with a white
  boot-top (P1), white bridge deck house and deckhouses, buff masts and
  derricks (P5), the Cunard red funnel with a black top and three narrow
  black rings, her name in gilt on the bows and with LIVERPOOL on the
  counter. **The rings, settled (Task 4c):** P1, enlarged, shows the
  black top over about the top fifth of the funnel above the boat deck
  and three narrow rings below it, at about 39, 59 and 79 % of the way
  down (the lowest faint); titanicinquiry says "3 narrow black rings";
  the 1912 colour postcard (P5) shows a deeper black top (about 27 %) and
  two rings above its boats (a third would be behind them); the modern
  drawing P6 draws two. We follow P1 and titanicinquiry: three rings at
  0.21, 0.41 and 0.61 of the funnel's height from its foot, the black top
  4.2 m (Task 3 had 3.6 m and rings at 0.36–0.64, from P6).
- **`grey-1918`**: a recipe option only (the viewer's `&livery=grey-1918`),
  not offered in the game.
- **One shape for every livery, but the gun.** The livery is paint
  only: her davits are swung out in 1912 colours too (the 1918 ship
  repainted). In 1912 photographs (P1, P3) they stand in over the boats,
  stowed; Task B4 left them out because it is not cheap: the davits are
  merged into the paint list, and the morning's boats hang from
  swung-out heads from the start, so stowed davits would need the boats
  stowed until their turn and each pair of davits swinging out as its
  boat goes (the davits are not separate parts), or the boats would hang
  from nothing. A follow-up. Her walls are
  drawn into the dazzle list in every livery (white in 1912, the dazzle
  switched off by a uniform), so a swap rebuilds nothing. The 1918 stern
  gun is the one part only some liveries carry: it is drawn from its own
  small list (`variantBoxes`), empty in `cunard-1912`, so a swap only
  hides that mesh (the 1912 ship had no gun). (Task 3's 1912 look had
  the davits in over the boats and no gun.)

### Assumptions and departures

- The forward pair of boats moved from the bridge deck to the forward
  deckhouse's roof (a look-only change to `CARPATHIA_BOATS`; the sim reads
  only their indices) and the funnel top from 36 to 41 m (look only, see
  above): both in her data so the walk map and the scene agree.
- The well bulwarks are painted strips (`strip`), not the hull's plating
  (the inside faces would read black in the plating material).
- No portholes are left out for R10 (her scuttles shut in convoy): that
  rule is the sim's; the model's panes light only with `setPower`.

## Liveries (paint switched live)

R23–R28 of the Carpathia spec. A ship may be shown in more than one
paint (a livery), switched by the paint button while she sinks, with no
rebuild and no hitch.

### The API (for a new ship, e.g. the Britannic's "liner")

1. **Data.** List them on the spec: `liveries: readonly Livery[]`
   (`lib/shipwreck/ships/types.ts`): `{ id, label, year, default?: true,
sources, swatches, funnelPaint? }`, exactly one `default`, the
   default first. `label` is what the button says (aria) and the help
   card's title; `swatches` are the button's two colour dots (sRGB);
   `funnelPaint` paints the hull diagram's and the title picture's
   funnels. Missing, or one entry: no choice, no button.
   `defaultLivery`, `resolveLivery` (an unknown id gives the default),
   `nextLivery` and `funnelPaintOf` are the helpers.
2. **Recipe.** Give her recipe a second argument, the livery id
   (defaulting to her default), and map it to paint:
   `myRecipe(spec, livery = "war-1916")`. Add her to `recipeFor` in
   `shipModel.ts` (it passes the id and caches a recipe per livery). The
   default livery's recipe must stay exactly the old one (the recipe
   fixtures).
3. **Paint only.** A livery may change any colour (`ShipPaint`, a
   block's or house's `wallColor`, `roofColor`, a box's or hatch's or
   rail's `color`), the hull's paint (`paint.hull`, `sheerLine`,
   `layout.loadWaterline` and `bootTop`, which are uniforms),
   `paint.dazzle` (switched by a uniform; put every wall that is ever
   dazzled into the dazzle list in every livery with `dazzle: true`),
   the funnels (`blackTop`, `bands`, colours), the name boards
   (`names`: present or not) and the `variantBoxes` (painted boxes only
   some liveries carry, in their own small list: the Carpathia's 1918
   stern gun, empty in 1912). It must not move the boats, the davits'
   boats, the instanced fittings (vents, drums, benches, bitts, posts,
   portholes, windows: their counts are checked), the rails and rigging
   (`lines`) or the funnel guys, and the name's text, letters and port
   must match (one name texture); `createTitanicModel` throws if one
   does ("a livery is paint only").
4. **Nothing else to wire.** The store (`playback.livery`,
   `setLivery`), the save (`liveryByShip`, never a reset: an older save
   or an unknown id shows the default), the HUD's and the title's paint
   button (`ui/LiveryButton.tsx`), the help words (`liveryHelp` in
   `lib/shipwreck/help.ts`: add a line to `LIVERY_WORDS` for each new id,
   else a plain "as she was in <year>" line shows), the hull diagram and
   the scene (`ShipRig` repaints both models on a change, and warms each
   model's livery parts at build) all read `spec.liveries`.

### Fun paints (1.7)

Every ship also lists paints just for fun after her real ones (the paint
tray's two rows: `realLiveries`, `funLiveries`). A fun livery carries
`fun: { from?, paint: FunPaint }` (`lib/shipwreck/ships/funPaints.ts`:
the liners' set from the big lines of 1900–1920, the laker's from Great
Lakes fleets; a ship skips the ones that are really hers). `recipeFor`
paints it over her recipe in livery `from` (default her default) with
`withFunPaint` (`funPaint.ts`): the hull's topsides, bottom, boot-top and
sheer line, the funnels, masts and boats, and walls painted her topsides'
colour; the dazzle off. The shape is that livery's, so the swap is the
same colours-only swap, but a fun livery is prepared the first time she
wears it (one part build, tens of ms), never at load: a long fun list
costs no load time or memory until used. The Britannic's fun paints are
over her liner look (`britannicLivery.ts` makes each one's hull paint and
funnel colours on first wear; her masts and boats keep the liner's).
Every `Livery` has a `look` (hull, funnel, top; a band or dazzle) the
tray draws as a little ship.

### Car colours (1.105)

The Tide's Out garage's 24 colours (`lib/tides-out/colors.ts`, the one
table both games read) on every ship, one for her hull and one for the
other bits (funnels, sheer line): `lib/shipwreck/ships/carPaints.ts`.
An id says its pair ("car-cherry-snow") and `liveryOfSpec` makes the
livery from it, a fun paint over the livery her other fun paints are
over, so they are never in `spec.liveries`: ask `liveryOfSpec`, never
search that list, or a car paint is missed. There are 576 pairs, so each
model, and each recipe cache, keeps only the one she wears (`forget`).

### How the swap works (`shipModel.ts`)

`createTitanicModel` builds her default livery exactly as before (the
same meshes, draw calls and triangles), then builds each other livery's
recipe and triangle lists to take what differs: for each list of the
same shape, its vertex colours (kept as a `Float32Array` per livery); for
a list whose shape differs (a funnel with other bands, the name boards),
a hidden mesh of its own, shown only in that livery; and the hull's
paint (`HullPaint`) per livery. `setLivery(id)` copies the colour arrays
into the attributes (`needsUpdate`), flips those meshes' visibility and
sets the hull's uniforms (`materials.setHullPaint`; the dazzle by
`uDazzleOn`). No geometry is made or freed and no object is added
(tested); the first swap uploads the swapped colours and the hidden
parts' small buffers (`warmLiveries` compiles their shaders and uploads
their textures at build).

| Ship      | Liveries                     | Extra build (high) | Hidden parts              | Swap, CPU  | First swap, frame (M4 Pro) |
| --------- | ---------------------------- | ------------------ | ------------------------- | ---------- | -------------------------- |
| Lusitania | `war-1915`, `cunard-1907`    | about +25 ms       | 4 funnels (1907 bands)    | ≈ 0.1 ms   | none measurable (8.2 ms)   |
| Carpathia | `dazzle-1918`, `cunard-1912` | about +15–20 ms    | 1 funnel, the name boards | ≈ 0.1 ms   | 14.9 ms once, then 8 ms    |
| Britannic | `hospital`, `liner`          | her own swap       | the hospital marks        | ≈ 0.004 ms | not measured               |

Measured in the dev server: `handles.stats.buildMs` 85–89 ms for the
Lusitania (61 before) and 61–65 ms for the Carpathia (45 before), each
first build in a fresh page; the swap's main-thread time
(`stats.liveryMs`) about 0.1 ms; frame gaps on a 120 Hz M4 Pro in Chrome
(Metal) with the game running: about 8.3 ms with or without a swap, the
Carpathia's first swap 14.9 ms (her names and 1912 funnel uploaded).
The default draw calls and triangles are unchanged (day stage, high:
Titanic 24 / 146,576, Lusitania 25 / 146,940, Fitzgerald 17 / 74,270,
Carpathia 15 / 80,932); the Carpathia in 1912 draws one more (her names,
16 / 81,508). Since Task 6 her 1918 stern gun is its own small list
(`ShipRecipe.variantBoxes`, the mesh "livery-parts"), so the Carpathia
draws 16 in both paints (the gun's in 1918, her names in 1912; same
triangles in 1918). The iPad mini 6 is not measured here (expect two to three
times the build; the swap is a buffer copy).

**Walk-hidden** (1.17): a block flagged `walkHidden`, a dome flagged
`walkHidden` and a block's painted roof cells inside `walkHiddenRoof`
are built into their own list (`ShipPartData.walkHidden`), which the
model appends to the end of its paint mesh's index
(`userData.walkHiddenFrom`, the index count where it starts; after the
wood tail, see "Wood gone"). The room
kit sets that mesh's draw range to stop there while walking on her (and
back to everything otherwise, shadow and depth passes included), and
draws its own pool hall instead: the Concordia's `pool-glass` block, its
glass dome and her deck-11 roof's middle cells. The same geometry, moved
and with no draw call of its own: her orbit perf scenes stay at 50, 50,
52 with the same triangles (a first cut with its own mesh cost two
more).

### Each ship's liveries (R28, the research)

**The Titanic: one livery.** She sailed only in April 1912, in White
Star's colours (black hull, white superstructure, buff funnels with black
tops), the look 1.0 built. The one other paint in her story is her
sister's: the Olympic was launched in 1910 in a light (grey or white)
paint for the photographers (Irish Times, "The launch of a leviathan";
Wikimedia Commons' Olympic launch captions disagree on the shade); the
Titanic was launched in her black (Wikimedia Commons, "RMS Titanic ready
for launch, 1911"; Naval Marine Archive, "Titanic in white", which itself
warns its white photograph may show the Olympic). No toggle.

**The Edmund Fitzgerald: one livery.** No source found shows a different
paint in service: she sailed for Columbia Transportation (Oglebay
Norton) in their red hull and red stack with the buff band and star from
her first season to 1975 (the 1971 slides; the company history above).
For her launch on 7 June 1958 and fitting out, a fan wiki (boatnerd,
"Edmund Fitzgerald") says she was "painted black and red to be seen on
camera easier" and then "painted red" with "a yellow-red funnel"; the
Detroit Historical Society holds the launch film (silent, colour) but
its catalogue does not describe the paint. A launch paint for the
cameras is not a livery she sailed in, and no photograph we could see
shows it, so: no toggle. (The 1.3 README's "launched with a black hull"
rested on one forum thread; this replaces it.)

**The Lusitania: `war-1915` (default) and `cunard-1907`.** Her default
is 1.1's look, unchanged (fixture). Her first colours, as she entered
service in September 1907, each detail from a source:

- **Photographs used**: Library of Congress LCCN2013646024 ("Lusitania",
  American Photograph Co., 1907; the panorama, both ends' funnels sharp);
  Wikimedia Commons "RMS Lusitania coming into port, possibly in New
  York, 1907-13" and "RMS Lusitania docks in New York, September 13,
  1907"; "14 10 1907 lusitania postcard" (a postcard of her trials paint).
- **Funnels: Cunard red.** "Vermilion red with black bands and a black
  top" (rmslusitania.info, "The Cunard Company"); "Red; black top; three
  narrow black bands" (titanicinquiry.org, Lusitania particulars). The
  shade: J. Kent Layton ("Building the Lusitania – A Modeler's Guide",
  TRMA) takes R234 G114 B48 from hand-tinted 1907 postcards and says the
  old Cunard red was "not really red, as it is today", "something like a
  basketball". In the model's daylight that value washed to peach, so we
  keep its hue a shade deeper: `0xcc5a28` (also the Carpathia's 1912).
- **The black top and bands, measured.** In the LoC panorama the
  funnels show, over the boat deck house, a black top of about 26 % of
  the visible funnel, then three narrow black bands at about 45, 64 and
  83 % of the way down, evenly spaced (the forward and the after funnel
  agree). Drawn: the black top 5.6 m (of 21.7 m over the house) and the
  bands at 0.23, 0.41 and 0.58 of the funnel's height from its foot.
  (1.1's 1915 funnels keep their 4.4 m top and 0.36–0.68 bands, painted
  over.) The funnel guys stay where 1.1 has them (rigging, not paint).
- **Hull and boot-top.** Black topsides; in service the black ran up to
  the B deck bulwark (her C deck plating was painted black at her
  pre-maiden-voyage drydocking; the white C deck strip to the prow was
  her trials paint only: Layton; linerdesigns.com, "Lusitania 1907 sea
  trials"); red antifouling below a thin white waterline band (Layton's
  "waterline white band"; the 1907–13 photograph shows the white line).
  The model's hull paint already runs this way (1.1).
- **No gilt band.** The bronze/gold band round the base of the
  superstructure was an addition of 1914–15 ("a gold-colored band was
  added", rmslusitania.info, "Lusitania at war"; "One alteration was the
  addition of a bronze/gold coloured band", Wikipedia "RMS Lusitania";
  Layton: painted when she was "repainted in more traditional colors"
  in the autumn of 1914). So `sheerLine` is off in 1907.
- **White superstructure** (Layton; every photograph) and white rails
  ("All of the rails along the ship were painted white from 1907-1914",
  Layton).
- **Her name**: LUSITANIA in gilt letters on the bows near the stem
  (the 1907–13 photograph shows the light letters on the black plating,
  as 1.1 places them) and with LIVERPOOL on the counter; the same boards
  in both liveries.
- Masts buff, as 1.1 (no source for the shade).

**The Carpathia: `dazzle-1918` (default) and `cunard-1912`.** See "Her
paint" above (the 1912 rings settled there).

**The Olympic: `white-star-1911` (default) and `dazzle-1918`** (1.31):
see "The Olympic" below.

**The Britannic: `hospital` (default) and `liner`** (1.5, from the
1.4 branch's swap): `BRITANNIC_LIVERIES` in her data (labels, sources,
swatches and funnel paints from "Her intended liner paint (R23)" below).
Her ids are her looks' own names (the model's `BritannicPaint`), not
`<name>-<year>`. Her model does not use the generic builder above (her
liner's funnels are cut differently and her hull carries the hospital
band): `createTitanicModel` attaches her own swap (`britannicLivery.ts`)
and exposes it through the same handles, so `setLivery`, `livery`,
`liveries` and `warmLiveries` (which uploads the gilt name board) work as
for every ship, and the store, the save, the paint button, the help words
and `ShipRig`'s repaint after a rebuild need nothing of their own.

## The Britannic

`britannicRecipe.ts`, as she was on the morning of 21 November 1916:
her sister's recipe (`titanicRecipe(spec)`, so the same frames, decks,
houses, funnels, masts, cranes, propellers and rudder, here on her 94 ft
hull from `britannic.ts`) with what her photographs show was hers.

| Tier   | Draws (hospital / liner) | Triangles (hospital / liner) |
| ------ | ------------------------ | ---------------------------- |
| high   | 32 / 31                  | 161,690 / 161,270            |
| medium | 21 / 20                  | 110,206 / 109,786            |
| low    | 19 / 18                  | 89,472 / 89,052              |

Night (bloom) 48 draws. The one draw and 420 triangles between the looks
are the hospital ship's painted boxes (their own mesh, hidden as a liner:
"Her intended liner paint" below). The whole ship is built in two groups
(the bow forward of the hinge in its own, `bend`), which is most of the
draws over the Titanic's 24. She never breaks (no split model). Build
times (`handles.stats.buildMs`, high, the median of six rebuilds, same
laptop and script, two runs each): 27 and 26 ms (Titanic 25 and 21 ms),
about 15 % more: the cut at the hinge and her boats and gantries. First
build 75–103 ms (Titanic 64–92; textures, noisy).

### Sources

Photographs on Wikimedia Commons, "Category:Britannic (ship, 1915)":
"HMHS Britannic" (starboard broadside under way, the clearest: [P1]),
"Britannic in Naples for Coaling" (starboard bow, bridge front, early
1916: [P2]), "HMHS Britannic at Moudros, October 1916" (bow on: [P3]),
"Britannic during WWI" (dead astern: [P4]), "Lifeboats of HMHS Britannic"
(a gantry arm and its boats close up: [P5]), "HMHS Britannic arriving in
Moudros", "HMHS Britannic Sailing", "Hmhs britannic departing from
naples" (port side: [P6]), "HMHS Britannic Colourized" (a modern
colourisation, for colour only where the others agree), "RMS Britannic
1914 Model" (the builder's model with all eight gantry sets: [M]);
Wikipedia "HMHS Britannic" [WP]; the spec's [WSH], [PBS], [TIP], [CH],
[AL]; the 1907 Hague Convention X, art. 5 [HC] ("painted white outside
with a horizontal band of green about a metre and a half in breadth").
Measurements off [P1] and [P2] take the boat deck (28.19 m) and her
waterline (about 10.3 m) as the vertical scale and the funnels'
positions (`britannic.ts`) as the horizontal: about ±1 m.

### What is hers

- **Hull white**, a little grubby (`topsides 0xd9d5c9` under the shared
  weathering) [WSH, PBS; CH: grubby with coal dust]; red boot-topping and
  bottom, the paint line 10.9 m, about 0.6 m above her waterline that
  morning ([P1] shows a dark band at the waterline); no gilt line.
- **The green band** from stem to stern and round the counter [P1, P4,
  WSH], 1.7 m deep, its middle 3.5 m under the sheer (between the D and
  E deck rows of portholes: [P1], [P2]). Measured off [P1], the
  photograph the crosses are measured from (the crosses about 6 m), it is
  about as deep as a cross's arm (1.9 m): R22. [HC] says about 1.5 m.
  Painted by the hull's shader (`HullBand`), the rule in code
  `bandPaintAt`.
- **Three red crosses a side** breaking the band [WSH, PBS, P1, P6],
  each a Greek cross 6.0 m tip to tip, arms 1.9 m, on a white gap 8.4 m
  long (the band stops either side), centred on the band: forward under
  the foremast (x 84 m), amidships just forward of the third funnel (x
  −12 m) and aft by the poop (x −114 m), the same each side ([P1]
  starboard, [P6] port). [P1] measures the cross 5.9 m tall. Hull
  portholes that would fall on a cross are left out (the crosses read
  unbroken in [P1]).
- **Two red crosses a side on the boat deck** [WSH], on white boards
  3.2 m square at the deck edge: x 35 m (between the forward gantry and
  the Welin boats, [P1]) and x −24 m (between the Welin boats and the aft
  gantries: our assumption, as no photograph shows the second clearly).
  Lit at night [WSH]: not drawn (her scene is the morning).
- **Funnels plain buff**, the guy bands thin and dark, a sooty lip
  (`blackTop` 0.45 m). **Photographs win over R6 here**: [P1] and [P2]
  show the funnels one tone from foot to rim, with the guy bands but no
  black top, where the Olympic's and the Titanic's black tops show
  plainly in every photograph of the time. The "yellow" the spec set
  aside [Steamship Mutual, ShipsOfScale] agrees with the photographs on
  this. White Star buff `0xbb7f3a` (the Titanic's); the fourth a dummy
  (no whistle, one pipe, no smoke: `afternoonEffects`).
- **Masts buff** (spec), crow's nest white [P1, P2].
- **Gantry davits (R5)**: five sets [WP], one to starboard forward
  abreast the first funnel (x 54 m, not the 62 m first in the data:
  [P1] puts the forward set's arms at about x 48 and 60 m, [P2] the same;
  WP: "several of these davits were placed abreast of funnels"; the data
  was corrected in its own commit) and four aft by the fourth funnel at x
  −38 and −61 m, a pair each side ([P1] measures about −35 and −61). No
  set to port forward (Welin davits there, R5) and none on the poop
  (designed, never fitted: [M] shows them, [P1] does not). Each set two
  arms 11.2 m apart, tapering square plate girders on white pedestals at
  the deck edge, leaning 4.4 m inboard to 9.6 m over the deck, their tops
  bent over into a beam fore and aft between them ([M]; in [P1] and [P2]
  the arms' heads curl toward each other). Painted a deep buff
  (`0x8a6d4a`): in the photographs a shade darker than the funnels; no
  source gives the colour. Six boats a set in the bay between the arms,
  two rows across, three tiers high ([M], [P5]).
- **Welin davits** for the rest [WP, AL]: three double-banked pairs at
  the port forward position (x 42, 53, 63.5 m) and three a side amidships
  between the second and third funnels (x −11, 0.5, 12 m; [P1] shows a
  single row of boats there at about 11.5 m spacing). Davits turned in
  over the outboard boat; the inboard boat under the same pair.
- **48 boats** [WP], 30 ft wooden lifeboats as her sisters' (assumed: no
  source gives hers), white.
- **A deck enclosed end to end**: the after half a promenade behind big
  windows, the forward half cabins with small windows flush with the
  side, and at its forward end (from x 65.5 m to the house front) big
  open screens [P1, P2]; the same open screens at the forward end of B
  deck [P1, P2]. The Titanic's open after promenade and its rail are
  gone.
- **"G.618"** (R13) in white on a black board on the navigating bridge's
  front, under the wheelhouse windows, where [P2] shows "G.608" early in
  1916 [CH, AL: G.618 by October 1916]. Block strokes (boxes), no
  texture.
- **Names** in black, not gilt: "BRITANNIC" on the bows under the
  forecastle rail [P2], "BRITANNIC / LIVERPOOL" on the counter over the
  band [P4].
- **Anchors** hang dark from the hawse pipes, the pipe's mouth over the
  band and the crown under it ([P1], [P3]); no dark recess round them
  (on her white bows the Titanic's recess read as a black "T"). The
  side bowers about 4.4 m from pipe to crown: 7¾ tons each (Encyclopedia
  Titanica, "Bower anchor chain link size"), scaled by the cube root of
  the weight from the 15.6-ton centre anchor's 18 ft 6 in (Black Country
  Living Museum).
- **Open portholes**: the sim's open rows (`britannic.portholes`, R8) at
  their exact heights, her sister's spacing, about half swung open (dark
  holes, no glass: the data's area assumes about half open); the rest of
  her scuttles shut. Where a row runs, her sister's row there is left
  out.

### The bent bow (R12)

`recipe.hinge` (x 87 m, under the forward well deck between its hatch
and the forecastle front, at the C deck) cuts the whole ship's geometry
in two by where each triangle's middle is (`splitAtHinge`): the bow
forward of it is the `bend` group inside `whole`. When her bow strikes
the floor while her stern is still up (`hardLandingAt`: the first
`bow-lands` before `sankAtT`, 9:03:55 on the real morning), `bowBend`
eases over 40 s to 0.2 rad, about two thirds of it lifting the stem
about the C deck at the hinge and a third turning it to port, so the
bottom at the hinge opens (the "large hole under the forward well deck"
[WP]) and the bow stays joined at the C deck ("attached to the rest of
the hull only by some pieces of C-Deck" [WP]; "severely bent up"
[GOL]). Tested on her real track from the landing to the end: the bent
bow never goes lower than the floor (or the straight hull, where the
sim's contact lets it touch). The sim is unchanged.

### Assumptions and departures

- The aft hull cross sits on the counter's turn in the drawn hull (the
  drawn counter rounds from x −62 m, as the Titanic's): from the
  quarter it wraps a little.
- The four portholes across the counter in [P4] are not drawn (the
  Titanic's counter has none either).
- The boat-deck crosses' second position (x −24 m), the boats' size and
  the gantry colour are ours.

### Her intended liner paint (R23)

**She never sailed as a liner.** Requisitioned on 13 November 1915 and
completed as a hospital ship (fit for service 12 December 1915), she
sank on 21 November 1916 before she could enter transatlantic service
[WP]. Her second look is the White Star finish Harland & Wolff would have
given her, taken from her sisters as they were in 1911–1914 and from her
own builder's model.

Sources: [M] (above: "RMS Britannic 1914 Model", the builder's model
under a "WHITE STAR LINE / R.M.S. BRITANNIC" board: black hull, white
superstructure, black-topped funnels); [O1] "RMS Olympic Sea Trials in
1911" (Wikimedia Commons, starboard broadside: black hull to the shelter
deck, white above, funnels with deep black tops); [O2] "Olympicincolour1b"
(Commons, a modern colourisation of the Olympic at a pier, for colour
only: gold line at the top of the black, red boot-topping straight under
the black, buff funnels and masts, "OLYMPIC" in yellow on the bows);
[TIP] Titanic Inquiry Project ship records, Olympic and Titanic: funnels
"Buff; black top"; [WP-MV] Wikipedia "MV Britannic (1929)": White Star
colours "black hull with a gold line, white superstructure and
ventilators, red boot-topping and buff funnels with a black top"; [TRMA]
"White Star Buff: Weighing the Evidence" (trmaarchive.com): the buff a
darker, browner shade, "not yellow"; [WP]: a contemporary postcard after
a painting by Charles Dixon shows her "in her intended White Star
livery". (The "RMS Britannic" image on Commons is a retouched photograph
of the hospital ship, an artist's impression, not a source.)

- **Hull black** (the model's liner black, `0x121315`, as the Titanic's)
  to the shelter deck edge, white above [M, O1, O2, WP-MV].
- **Gold line** at the top of the black, under the sheer (`0xc9a03a`,
  the Titanic's gilt line) [O2, WP-MV]. Sources disagree on when White
  Star painted it: forum readings of the Olympic's 1911 photographs see a
  line between the black and white; [TRMA] ties a change of the sheer
  stripe to the Olympic's 1921 refit (the line moved down). We follow the
  colourisation and the company's later description, and the Titanic
  model, which draws it.
- **Red antifouling** to her 34 ft 7 in load line (10.54 m, the paint
  line her sisters were finished to) with no white boot-top line: [O2]
  shows the red straight under the black, and [O1] shows no light line
  there. The Titanic model draws a thin white boot-top; we do not copy
  it. The hospital ship's paint line stays at 10.9 m (her photographs).
- **Funnels buff, black tops** 5.4 m deep, the Titanic model's ([O1]
  measures about 5.1 m on the first funnel, 24.5 ft wide for scale),
  over the same guy bands [M, O1, TIP]; buff `0xbb7f3a` as in both looks
  (`BRITANNIC_FUNNEL_PAINTS`). The fourth is still the dummy.
- **Masts buff** [O2], as the hospital ship's.
- **Names gilt**: "BRITANNIC" on the bows and "BRITANNIC / LIVERPOOL" on
  the counter in her sisters' gilt serif (the default board) [O2].
- **No green band, no crosses, no "G.618"**.
- **Everything else is the ship she was**: her gantry davits (fitted as
  she was built: [M] shows them on the liner), A deck enclosed, the
  forward screens, her boats, her open portholes. A
  porthole or two is missing where the hospital ship's crosses were (the
  hull's rows are hers in both looks; on the black hull they barely
  show).

**The swap** (`britannicLivery.ts`): the model is built once from
`britannicModelRecipe` (the hospital recipe with each funnel cut at both
looks' black tops, and the painted boxes taken out), and
`handles.setLivery(look)` changes, in place, the hull shader's uniforms
(`mats.setHullPaint` in `materials.ts`: colours, paint line, gold line, the
band and crosses turned off by a negative half height and no crosses),
the funnels' vertex colours (copied from arrays made at build), the
painted boxes' mesh (shown only as a hospital ship) and the name boards'
texture (gilt, metallic, as the Titanic's). No geometry is made or
replaced, the shaders are not recompiled (the hull is always built with
the band's program), and `handles.recipe` becomes the look's
(`recipeFor(spec, look)`). A swap takes about 0.004 ms (median of 200 in
node, 0.03 ms worst); the gilt board uploads to the GPU on the first
frame after the first swap (`warmLiveries` uploads it at build).
`createTitanicModel(spec, { livery })` builds in either look;
`?model&ship=britannic&livery=liner` (or 1.4's `&paint=liner`) shows it,
and `setModelView({ livery })` swaps it live.

- **Her foremast is its own part** (`handles.foremast`), so it can lie on
  the floor by her wreck [WP] (`scene/mastWreck.ts`): `buildShipPart`'s
  `apartMasts` leaves it out of the paint mesh and `mastGeometry` builds
  it (the same code, colours and `mats.paint`, its pole in 1.5 m lengths
  so it bends); its wires go to the end of the part's line mesh, hidden
  by a draw range. One draw more. A paint that recolours her masts must
  also reach this mesh (`foremast.group`, mesh `"mast"`): both looks'
  masts are buff today, so the swap leaves it alone.

## The Olympic

`olympicRecipe.ts`, as she was on 20 September 1911 (the Hawke crash):
her sister's recipe (`titanicRecipe(spec, OLYMPIC_RECIPE_OPTIONS)`, the
same hull, frames, decks, houses, funnels, masts, boats, propellers and
rudder) with only her sourced differences (spec R17).

| Tier (day stage) | Draws (White Star / dazzle) | Triangles (White Star / dazzle) |
| ---------------- | --------------------------- | ------------------------------- |
| high             | 25 / 24                     | 147,732 / 148,756               |
| medium           | 17                          | 100,918                         |
| low              | 16                          | 80,576                          |

One draw over the Titanic's 24: her deck walls and houses are their own
list (the dazzle material) in both paints. The dazzle hides the name
boards (one draw less) and adds the funnels' bands. Broken at the
Titanic's break (a crossover) 38 draws. Night (bloom) 42.

### Sources

[WP-O] Wikipedia "RMS Olympic"; [WP-class] "Olympic-class ocean liner";
[O1] "RMS Olympic Sea Trials in 1911" (Wikimedia Commons, her port
broadside; the original, 3,800 px, scaled by her funnels' 34.7 m spacing,
about 12.8 px a metre); [O3] "RMS Olympic, 1911" (Commons, her starboard
bow at New York); [D1] "HMT Olympic" and [D2] "Olympic WWI" (Commons,
her starboard side in dazzle); [D3] "RMS Olympic in WWI dazzle paint"
(Commons, her port bow); [L] Arthur Lismer, "Olympic with Returned
Soldiers" (1919, Canadian War Museum; Commons), her port bow in colour.

### What is hers

- **A deck open end to end** [WP-O, WP-class; O1]: no screen along the
  forward half (`aDeckOpen`: `promenadeEnclosedFrom` at the house's
  forward end), the house's windows behind the promenade and its rail
  the whole way. The forward end screen beside the house front stays.
- **B deck's first-class promenade** [WP-O; O1, O3]. Measured off [O1]:
  one run of evenly spaced window lights, 0.73 m by 1.0 m, 1.43 m apart,
  from x 66.5 m aft past the third funnel to about x -42 m, with two big
  openings at its forward end (2.4 and 1.8 m wide, x 68.6 and 71.1 m).
  The spec asked for big openings to about the third funnel; the
  photograph shows window lights, evenly spaced, so we drew what it
  shows (a ruling). Aft of -42 m the Titanic's windows; the second-class
  promenade's big openings there are both sisters' and not drawn in
  either.
- **"OLYMPIC"** on the bows and over LIVERPOOL on the counter, gilt.
- **Centre propeller four-bladed** [WP-class]: her sister's recipe
  already draws four, frozen by its fixture, so nothing changes.

### Her dazzle (R18)

Her four colours [WP-O] (brown, dark blue, light blue, white; shades in
`OLYMPIC_DAZZLE_COLOURS`) in bold shapes on the hull, deck walls,
houses and funnels, built as the Carpathia's: one texture (`dazzle.ts`,
her own scheme, 33 m high so it covers the boat deck's houses) read by
the hull's shader and the walls' dazzle material. Her deck walls
(`dazzleWalls`) and houses are in the dazzle list in both paints, pure
white under the dazzle (`paint.walls`), so the swap is colours only.
The exact pattern is not recorded: port from [L] and [D3] (chevrons on
the bow, arcs of dark and light blue sweeping aft, a fan of leaning
bands aft), starboard from [D1] and [D2] (bands on the bow under a dark
forecastle, a long white sweep down to the waterline, a great dark shape
amidships with a white bite, a dark sweep rising from the stern); the
browns and the stern quarters are ours. Funnels light blue with dark
blue tops and slanted bands (`slants`: each funnel cut by a leaning
plane, tilted differently port and starboard). Names painted out
(assumed, as the Carpathia's); dark red-brown antifouling; masts light
blue.

## The cruise kit

`cruiseKit.ts` holds a modern cruise ship's builders, lifted out of
`concordiaRecipe.ts` (Poseidon plan, Task 5). Each is pure and takes the
numbers the Concordia's recipe hard-coded before:

| Builder                               | Returns                                                                                                                |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `cruiseFrame(spec)`                   | Her hull, `deckIndex`, `deckZ`, `Z` (amidships) and the deck edge.                                                     |
| `flushTier`, `lowerTiers`             | The base tier, the bow's plating and foredeck, the boat recess between flush ends, the tier over the boats.            |
| `balconyTiers`, `balconyFronts`       | Each balcony deck's after and forward ends (the bridge on its deck), floors, the back wall; glass runs and partitions. |
| `bridgeWings`                         | The wings out to her full beam.                                                                                        |
| `ovalFunnels`                         | Upright oval funnels with a dark top and a letter in her real paint only.                                              |
| `radarMast`, `radarMastBoxes`         | The radar mast, its legs, platforms and scanners.                                                                      |
| `recessBoats`, `boatDavits`           | Her data's boats at her side on the recess deck, two davits each.                                                      |
| `liferaftRacks`                       | Canisters in racks, two high, both sides.                                                                              |
| `createPanes`                         | Her lit panes: `sideLight` (in the hull or a tier's side), `row`, `frontLights` (a rounded front), `aftFace`.          |
| `emergencyMask`                       | The sparse share of panes lit on emergency power (R7).                                                                 |
| `balconyFloors`                       | The floors between balcony decks as slabs (with `balconyTiers`' `floors: false`): 12 triangles a slab.                 |
| `glassDome`, `domePlan`, `domeNormal` | A glass dome over a drum (round, or a drop with `fore`/`aft`); a point and the normal on its plan.                     |
| `railKit`                             | Rail runs along her edges and across, a post every `step` m (default 1.6).                                             |
| `waterSlide`                          | A slide coiling down from its tower.                                                                                   |
| `twinScrews`                          | Two propellers on open shafts, A-brackets and struts, twin rudders.                                                    |
| `bowAnchors`, `nameBoards`, `staffs`  | Stockless anchors, the name on the bows (and sides) and stern, the jack and ensign staffs.                             |

Every builder keeps the Concordia's arithmetic exactly (the same sums in
the same order, the same loop order, so the panes' seeds and the emergency
mask fall on the same panes): her recipe rebuilt on the kit deep-equals
its 1.10 snapshot (`concordiaRecipeSnapshot.test.ts`, numbers to 1e-9),
and her bow 3/4 in the model viewer is pixel-identical to before the
lift. `cruiseKit.test.ts` runs each builder on a small made-up ship.

## The Costa Concordia

`concordiaRecipe.ts`, as she was on the night of 13 January 2012: a
modern cruise ship, so most of her parts are her own (`slides`,
`radomes`, `canisters`, `thrusters`, `rock`, the rudder's `ys`, a
funnel `emblem`'s `letterOnly` and `realOnly`, a lifeboat paint's
`cover`, a light's `emergency`: all optional recipe fields, so every
other recipe builds exactly as before; the fixtures pass). Her hull,
decks, funnel and boats come from her data (`concordia.ts`); the rest is
measured off the photographs below.

| Tier   | Draws (day / night) | Triangles | Build (first, dev server) |
| ------ | ------------------- | --------- | ------------------------- |
| high   | 12 / 29             | 156,904   | 64–73 ms (Titanic 63 ms)  |
| medium | 10                  | 93,356    | 21–23 ms (Titanic 15–16)  |
| low    | 10                  | 65,822    |                           |

Her budget at high is 100 draws and 330k triangles. Her part build in
node (median of 12, high): 16.9 ms against the Titanic's 15.1 ms (+12 %);
medium 11.4 against 8.9 ms (+28 %). Balcony glass and partitions are
painted boxes in the one paint list, her 1,609 windows and doors one
instanced pane mesh, her boats one instanced mesh, the slide one tube in
the paint list. Medium and low drop her rails (as every ship's).

### Sources

Photographs on Wikimedia Commons, "Category:Costa Concordia (ship,
2006)":

- **[M]** "Cruise ship Costa Concordia scale model (on board of the same
  cruise ship)": the builder's model, a near-true broadside of her
  starboard side. Every length and height below is measured off it
  (290.2 m stem head to stern over 912 px: about ±1.5 m), and checked
  against [P1]–[P3].
- **[P1]** "Costa Concordia in Palma, Majorca, Spain" (starboard bow
  quarter, 2007): the hull's window rows, the boat recess and its 13
  boats, the name over the boats, the balcony rows, the stepped front.
- **[P2]** "Costa Concordia in 2009" (starboard bow, Barcelona): the
  blue line at her waterline, the bow name, the bridge and its wings out
  to her full beam, the spa's dark glass front over it, the radar mast,
  the radomes, the black top of the funnel.
- **[P3]** "Costa Concordia - Vollansicht" (port side from aft, Savona):
  the funnel's black exhaust top over the yellow (about 30 % of what
  shows), the "C", the yellow water slide forward, the stepped stern
  terraces, the name on the stern.
- **[P4]** "CostaConcordiaLasPalmas" (starboard broadside, Palma): the
  dark glass roof sloping down fore and aft of the funnel, the dark glass
  sides of the midships pool, the slide forward of midships.
- **[P5]** "Costa Concordia at Valletta" and "Costa Concordia 2011-10-07"
  (bow on, Malta): the stepped front, deck by deck, the bridge's band of
  windows on the sixth tier over her hull, the spa's curved front.
- **[P6]** "Costa Concordia - Rettungsboot" (a lifeboat close): white
  lower hull, orange upper hull and canopy, hung in its davits under the
  deck over it.
- **[P7]** "Costa Concordia - Der Bug" (the bow close): the liferaft
  canisters in their rack at the forward end of the boat recess, the
  window pairs, the blue-tinted balcony glass.
- **[P8]** "Cruise ship Costa Concordia lido deck (detail)": the teak pool
  deck, the funnel's black cage top, the open lido under its roof.
- **[P9]** "Costa Concordia - fährt rückwärts aus dem Hafen" (bow on,
  Savona): the stepped front's tiers and the bridge wings.
- **[W]** the wreck from the sea, "Costa Concordia Wreck 11sept2012":
  the funnel, the radomes and the stepped tiers on her side.
- Text: Wikipedia "Costa Concordia" [WPC]: 13 public decks (deck 0 the
  engine room), about 1,500 cabins of which 505 with balconies, the
  two-level Samsara Spa, four pools of which two under retractable
  roofs, two fixed-pitch propellers on two 21 MW motors.

### What is hers

- **Hull** (her data's lines): white over a dark blue line at her
  waterline over the red antifouling ([P2], [M]; the "blue stripe"
  [MIT §4.7.2]): red to 7.6 m, blue to 9.0 m (the 8.12 m waterline in
  its middle), white above; a welded hull, so the plating's relief is a
  quarter of the liners'.
- **Name**: "COSTA CONCORDIA" in blue serif capitals on both bows (low on
  the flare, [P2]), along both sides over the boat recess forward of
  midships ([P1], [M]), and on the stern over "GENOVA" ([P3]).
- **Windows**: decks 1–3 small square cabin windows about 3 m apart in
  the hull ([P1], [P2]); big restaurant windows in her stern on decks
  3–5 and across its after face (the two dark bands aft in [M]); deck 6
  over the boats windows in threes ([P1], [P7]).
- **Balconies** (`CONCORDIA_BALCONY_DECKS`): decks 7–10 from x −100 to
  +96 ([M]: the four blue rows from aft of the funnel to the forward
  cabins), each cabin 3.6 m wide with white partitions, its door set
  1.8 m in and a blue-tinted glass front at her side ([P7]). Forward and
  aft of them, cabin windows.
- **Stepped terraces aft**: decks 7–11 each end a few metres further
  forward than the one below ([P3], [M]), teak on top.
- **Stepped front, bridge and wings**: decks 6–11 end at 138, 136, 132,
  128, 124 and 120 m (the superstructure reaches to 11 m aft of the stem
  head at deck 6, [M]), each rounded; the bridge on deck 8 (the sixth
  tier over her hull top at deck 3, [P5]) with a band of big windows and
  its wings out to her full beam ([P2], [P9]).
- **Spa** (the Samsara Spa, two levels [WPC]): decks 12–13 over the
  bridge, x 58–116, its rounded front in big dark windows ([P2], [P5]);
  the sports deck on its roof (a blue court) with the radar mast.
- **Pools and glass roofs**: the midships pool's dark glass sides and its
  glass dome (a retractable roof [WPC]) at x −2 to 34 ([M], [P4]); the
  aft pool's dark glass roof sloping down fore and aft of the funnel
  ([P4]: drawn as a low glass house under a glass vault fore and aft of
  the funnel); an open pool aft and one forward ([P8]).
- **Water slide**: yellow, coiling down from a white tower on the pool
  deck at x 42, to starboard of the middle ([M], [P3], [P4]).
- **Funnel**: one, an upright oval 15 m long and about 9 m wide, its
  middle 87 m from her stern (x −52) and its top 66.5 m over the keel
  ([M]: 18.7 m showing over the top deck, black top 32 % of it), Costa
  yellow with a black exhaust top ([P2], [P3], [P8]) and the big blue "C"
  on both sides, half as tall as the yellow, in her real paint only.
- **Lifeboats**: 26, 13 a side ([MIT §4.5]; [P1] counts 13 starboard),
  x −84 to +84 about 14 m apart ([M]), 10.8 by 3.9 m (150-person
  boats: an assumption from their size against the deck in [P6]), in the
  recess on deck 4 (set in 7.4 m since 1.17, was 4.8 m, so a
  promenade about 3 m wide runs inboard of the boats; `CONCORDIA_RECESS_INSET`)
  under deck 6, each in a pair of
  davits, their recess wall in shade; white lower hull, orange above
  under a rounded orange canopy (`paint.boat.cover`) ([P6]). Liferaft canisters in
  racks at both ends of the rows ([P7]).
- **Masts and domes**: one white radar mast over the spa (x 80) with its
  platforms and scanners ([P2], [M]); five white radomes on the top deck
  ([M], [P2], [P4]).
- **Under water**: two five-bladed screws about 5.4 m across ([WPC]: two
  fixed-pitch propellers; the size and blades assumed, no photograph of
  them found) as far aft as her run leaves room over them, each on an
  open shaft with an A-bracket just ahead of it and a strut further
  forward; each rudder right behind its screw, from inside the hull down
  to the screw's lower third (her twin rudders, `rudder.ys`). Three bow
  thruster tunnels and two stern ones (placed where her hull is deep
  enough). A bulbous bow (`bulb`, the bow-on photographs [P5], [P9] show
  it red under the water) drawn on the model only: her data's stem has
  none and the sim's offsets stay as they are. No stabiliser fins: none
  show in any photograph (retracted).
- **The rock** (R21): a lumpy granite block about 4 m across (her data's
  97 t rock), stuck in her port side at frame 52 (`heel.rock.x`) at 4 m
  over the keel, where the gash ended ([MIT §4.7.2]; the well-known
  photograph of it, not reproduced). Its own small mesh (`rock.ts`): the
  scene (`ShipRig`) shows it in a run whose gash opens WTC 4 from when Le
  Scole's tip, which she runs on past, reaches frame 52
  (`rockLodgedT`, about 13 s after the strike at her sim's 8.3 kn; never
  before the gash's 7 s, `fromT`), so it reads as the islet's rock; the
  viewer always.
- **Emergency lights** (R7): about 7 % of her panes, a fixed hashed
  pattern, carry `emergency: true`. The pane shader reads them
  (`aEmergency`) and keeps them lit at `uEmergency` whatever the power
  (`handles.setEmergency(level)`; default 0, so off until the scene's
  blackout sets her level; the model viewer sets 1 on its night stage).
  `DECK_SLOTS` (the pane shader's deck array) grew from 10 to 20 for her
  18 decks; the other ships use their first ten as before.

### Her paint box (R18)

One real paint, `costa-2012` (default): `CONCORDIA_PAINT`. Her fun paints
are `cruiseFun()` (`lib/shipwreck/ships/funPaints.ts`): "Navy blue
hull", "Black hull, red funnel", "Dark blue hull, white funnel", "White
hull, blue funnel", "White hull, red funnel", "Green hull": looks the
big cruise fleets wore, by colour, never by company. A fun paint
recolours her hull to deck 3 (the hull material), its bottom and blue
line, the funnel and its top, and the boats' lower hulls (their orange
stays: SOLAS); her superstructure stays white (its walls are a white
that is not her hull's, so `withFunPaint` leaves them), and the "C"
comes off (`emblem.realOnly`: the funnel is its own hidden mesh in each
fun paint, made the first time she wears it).

### Assumptions and departures

- Her data moved (look only; the sim does not read them): the funnel
  from x −78 to −52 and its top from 60.6 to 66.5 m, the boats from
  x −64…76 to −84…84 (both measured off [M]).
- The hull is her data's (Task 2): her stern is squarer in plan than her
  rounded counter. The model's counter rounding can only widen a hull
  (it takes the larger of the two), and narrowing the offsets would
  change her sim; so it stays. Her stem's top edge shows a fine dark
  seam in close views (her data's stem sections).
- Deck numbers on the outside are ours where no deck plan was at hand:
  the bridge on deck 8, balconies on 7–10, the boats on 4, the spa on
  12–13.

## The Poseidon

`poseidonRecipe.ts`: a made-up modern cruise ship of our own design (the
first ship in the game that never sailed), built from the cruise kit on her
data (`poseidon.ts`: hull, decks, superstructure boxes, funnel, 24 boats).
Her particulars and her look are ours; every feature below was checked for
believability against photographs of real cruise ships of her size and era
([CR]: the Concordia, Carnival Conquest, Grand and Voyager classes; [WC]:
their Wikimedia Commons categories), never against the 2006 film's art.
New optional recipe fields, so every other recipe builds exactly as before
(their snapshots pass): `ballrooms`, and a funnel's `taper`, `wing` and
`wave`.

| Tier   | Draws (day / night) | Triangles | Build (first, dev server)  |
| ------ | ------------------- | --------- | -------------------------- |
| high   | 11 / 28             | 166,482   | 76 ms (Concordia 77–89 ms) |
| medium | 9                   | 108,564   | 23 ms                      |
| low    | 9                   | 82,132    |                            |

Her budget at high is 100 draws and 300k triangles. Part build in node
(median of 12, high): 30.0 ms against the Concordia's 28.8 ms (+4 %). The
ballroom adds 2,640 triangles at high (816 at low, ribs off) and no draw
call: its glass, drum and ribs are in the paint list, its 144 lit panes in
the one instanced pane mesh. 2,200 panes in all, 161 on emergency power.

### Look notes (ours; believability against [CR]/[WC])

Each feature: what real ships of her era do, what we drew, and the "not
from the film" check.

- **Silhouette.** Real 290–311 m cruise ships of 2000–2010 run a long
  straight sheer with the superstructure almost to the bow and stern, a
  stepped front over the bridge and stepped terraces aft ([CR] Grand and
  Voyager classes, [WC]). Ours: 305 m, lower tiers to 20 m short of the
  stem, decks 7–11 stepping back fore and aft, a raked stem, a square
  stepped stern. Not from the film: our own tier ends from her own boxes.
- **Balconies decks 7–11, window bands decks 0–6.** Real ships of her era
  carry balcony rows over the boats and window rows below them ([WC]
  Concordia, Conquest classes). Ours: the kit's balcony tiers and glass,
  sea-blue glass, 3.6 m cabins; hull and tier windows, big promenade
  windows on the recess wall behind the boats. Not from the film: the
  Concordia's kit, our spans.
- **The boat recess on deck 4.** Real ships hang their boats in a recess
  set in from the side, under the deck over them ([WC] Concordia and
  Grand classes). Ours: the kit's recess, 24 orange boats in davits,
  liferaft racks at its ends. Not from the film: her data's boat places.
- **One tall raked funnel aft, tapering, with a fin across its top.**
  Raked, tapering funnels with side fins or wings at the top are a common
  2000s look ([WC] the Conquest class's winged funnel, Voyager class).
  Ours: an oval 16 × 8.8 m at its foot, raked 15°, narrowing to 70 % at
  the top, a flat fin either side in the top's colour, white under a deep
  blue top, a gold wave stripe (her real paint only). Not from the film:
  our own proportions and paint, no badge or logo.
- **The ballroom under a glass dome.** Real ships put glass domes and
  roofs over pools and atria (the Concordia's sliding glass roof, the
  Grand class's glass-roofed pool and atrium domes, [WC]). Ours: a round
  drum two decks tall (12–13) of 24 tall windows between white piers,
  29 m across, a cornice, a lat-long glass dome of 24 × 6 panes with ribs
  on every meridian and parallel and a small lantern at its crown, lit
  warm from inside until lights-out. Not from the film: a plain domed
  rotunda, our size and pane count.
- **Bridge on deck 9 with wings to her beam; radar mast and domes over
  it.** As every ship in [CR]. Ours: the kit's wings and mast, three
  radomes.
- **Under water: twin screws on open shafts, A-brackets, twin rudders,
  bow and stern thrusters.** As the Concordia and Grand classes ([CR]).
  Ours: 5.6 m screws as far aft as her run leaves room (x −134), rudders
  right behind them; seen in the air keel up.
- **"POSEIDON" on both bows and across her stern.** Plain sans capitals
  in deep blue (our lettering), no port of registry (she is made up), no
  trident or logo.

### Her paint box (R6)

- `poseidon` (default, ours): white hull (`0xf1f1ec`, not quite the
  superstructure's `0xf4f4f0`, so a fun paint leaves her houses white), a
  sea-blue line along her hull's top (`sheerLine`), a deep blue boot-top
  over a dark red bottom, a white funnel with a deep blue top and the gold
  wave (`wave.realOnly`, as the Concordia's "C"), orange boats.
- Fun paints: the cruise set (`cruiseFun()`), painted over hers by
  `withFunPaint`, which also takes the gold wave off; `setLivery` swaps
  colours only (the 1.7 mechanism; tested).

### Assumptions and departures

- Ruling: the sea-blue band sits at her hull's top (deck 1, the
  `sheerLine`) rather than the spec's "deck 3": her data puts the hull's
  top at deck 1, and `sheerLine` is the paint a fun paint swaps.
- Ruling: the dome's crown is 9 m over deck 14 (her data's ballroom
  comment), above the `ballroom` box's top (deck 14 + 4 m): that top is
  the dome's volume as a slab, not its crown. The drum and dome sit inside
  the box in plan and from its floor; tested.
- Her stern is stepped but square, not rounded in plan (the kit's tiers
  round only forward).
- Keel-up check in the model viewer: `setModelView({ roll: 180, camera:
"keel" })`.

## The Icon of the Seas

`iconRecipe.ts`: the Icon of the Seas (2024), the largest cruise ship in
the world when she entered service, built from the cruise kit on her data
(`icon.ts`: hull, decks 1–20, her five boxes, one funnel, 36 boats). She
never sank: she sails into another ship's story (`noWreck`). Her size is
the point, so the model keeps her real 365 m, 48.5 m hull, about 65 m over
her balconies (1.35.1: `ICON_OVERHANG_M` a side, from deck 8 up) and about
60 m from the water to her top deck: broad and massive, not a tower. Her
name in big navy letters and her crown-and-anchor (drawn by hand into the
name texture, `nameLayout.ts`; by request in 1.35.1) are the only marks.

New optional fields, so every other recipe builds exactly as before (their
snapshots pass): the hull paint's `sweep` (`HullSweep`, drawn in the hull
shader, `HULL_SWEEP_GLSL`), a ballroom's `fore`/`aft` (the drop-shaped
dome, `buildDropDome`), a bossing's `nose`; in the kit `balconyTiers`'
`floors: false` and `overhang`, `balconyFloors`, `domePlan`/`domeNormal`
and `railKit`'s `step`; 1.35.1: a funnel's `twinY` (two side by side in
one mesh), a name board's `uv` and `plane` (a part of the name texture on
a flat board), the letters' `emblem`, and the sim's box `overhangM`.

| Tier   | Draws (day / night) | Triangles (viewer) | Triangles (model stats)   |
| ------ | ------------------- | ------------------ | ------------------------- |
| high   | 11 / 28             | 213,406            | 188,672 (1.35.0: 195,262) |
| medium | 9                   | 146,490            | 128,428 (1.35.0: 134,826) |
| low    | 9                   | 116,598            | 98,166 (1.35.0: 104,934)  |

The Poseidon's at high: 11 / 28 draws, 154,362 triangles (model stats).
1.35.0: 3,484 panes (one instanced mesh), 260 on emergency power; 1.35.1:
about 3,100 (her balconies end at the bridge block). The viewer's numbers
are 1.35.0's (not re-measured: CI and the perf spec gate draws). In the game
(`e2e/perf.spec.ts`): `shipwreck-icon`, her in the Titanic's calm night
(its mirror draws her twice), and `shipwreck-icon-party`, her in the
Poseidon's party night at the Poseidon's own staging (34 draws, the
Poseidon's 34).

### Sources

The look from photographs and the ship's published descriptions: [WP-I]
Wikipedia, "Icon of the Seas" (its photographs of her at sea and in
Miami); [WP-IC] Wikipedia, "Icon-class cruise ship"; [BM] Baird Maritime,
"Vessel review: Icon of the Seas" (the AquaDome, the water park, the
pods); [ST] Ship Technology, "Icon of the Seas"; [WC] Wikimedia Commons,
"Icon of the Seas (ship, 2024)". Her numbers are in
`lib/shipwreck/sim/README.md` ("The Icon of the Seas's data").

### Look notes

1.35.1, from her photographs (Gentry's references: a bow photo, a night
rendering, two from astern): she read too tall and thin, a tower with a
lighthouse dome. Now:

- **Silhouette.** A tall white hull to deck 4, the bow's plating to deck 5
  with a long, low foredeck (55 m); the boat recess on deck 5 under a navy
  band; from deck 8 up the upper works overhang her hull by 8.25 m a side
  (about 65 m over her balconies against 48.5 m at the waterline [CM]).
  About 60 m from the water to her top deck: no taller than she is wide.
- **Balconies.** Blue glass runs and white floor slabs on decks 8–15 out
  on the overhang, from the stern towers to the bridge block; a door pane
  per cabin, partitions at each run's end.
- **The bridge block and the AquaDome.** Decks 8–12 forward step back to
  the bridge on deck 12, its wings out past the rounded front to her
  widest; on its roof the AquaDome, a wide, low teardrop of glass 54 m
  across and 48 m long (her 50 m [CH]), its crown about deck 18, nestled
  into decks 13–15 behind it. Lit from inside at night.
- **Funnels.** Two side by side forward of the water park, white,
  narrowing up, ringed with three glass bands (the wedding cake) under a
  navy top, one mesh (`twinY`).
- **Stern.** Two balcony towers (18 m each) with the canyon open between
  them down to deck 8 (a pool and bright decks on its floor), the
  emblem on the canyon's end wall, and a big white arch across the canyon
  just aft of the towers, from deck 8 to over deck 14.
- **The water park (Category 6).** On deck 16 forward of the towers: six
  bright coils (pink, green, blue, purple, orange, yellow), two long
  swoops, coloured decks, Thrill Island's frame and Crown's Edge out past
  her widest; the FlowRider on the starboard tower, a pool and sun
  loungers on the port one.
- **Pools.** A big pool, a second pool and two hot tubs on the pool deck
  amidships in a bright turquoise, coral loungers beside the big one.
- **Signs and name.** "ICON of the SEAS" in bold navy serif along both
  sides under the forward boats, like hers: a 104 m × 13 m board
  (`NAME_STACK_BOARD`), ICON and SEAS nearly the white side's full height
  over the navy, "of the" small and stacked between (`NameStyle.stack`);
  no hull windows behind it. Serif capitals across her stern;
  the crown-and-anchor on a white fin either side of the pool deck's house
  (11 m) and on the canyon's wall (10 m). Drawn into the name texture's
  port row (`nameLayout.ts`), no new draw call.
- **Radar balls and mast.** Four white radomes and the radar mast on the
  roof aft of the dome.
- **Boats.** 18 a side, yellow, in the recess on deck 5, in davits;
  liferaft racks at its ends.
- **Paint.** White hull, a navy boot top over a dark red bottom, rising
  2 m along both bows with a bright blue line on it, low enough to leave
  her name clear.
- **Under water.** Three pods (her three 20 MW Azipods [BM]) under her
  stern, each a pod on a strut with a four-bladed propeller; no rudders;
  four bow thruster tunnels; stockless anchors.

### Her paint box (R18)

One real paint, `costa-2012` (default): `CONCORDIA_PAINT`. Her fun paints
are `cruiseFun()` (`lib/shipwreck/ships/funPaints.ts`): "Navy blue
hull", "Black hull, red funnel", "Dark blue hull, white funnel", "White
hull, blue funnel", "White hull, red funnel", "Green hull": looks the
big cruise fleets wore, by colour, never by company. A fun paint
recolours her hull to deck 3 (the hull material), its bottom and blue
line, the funnel and its top, and the boats' lower hulls (their orange
stays: SOLAS); her superstructure stays white (its walls are a white
that is not her hull's, so `withFunPaint` leaves them), and the "C"
comes off (`emblem.realOnly`: the funnel is its own hidden mesh in each
fun paint, made the first time she wears it).

### Assumptions and departures

- Her data moved (look only; the sim does not read them): the funnel
  from x −78 to −52 and its top from 60.6 to 66.5 m, the boats from
  x −64…76 to −84…84 (both measured off [M]).
- The hull is her data's (Task 2): her stern is squarer in plan than her
  rounded counter. The model's counter rounding can only widen a hull
  (it takes the larger of the two), and narrowing the offsets would
  change her sim; so it stays. Her stem's top edge shows a fine dark
  seam in close views (her data's stem sections).
- Deck numbers on the outside are ours where no deck plan was at hand:
  the bridge on deck 8, balconies on 7–10, the boats on 4, the spa on
  12–13.

## The Poseidon

`poseidonRecipe.ts`: a made-up modern cruise ship of our own design (the
first ship in the game that never sailed), built from the cruise kit on her
data (`poseidon.ts`: hull, decks, superstructure boxes, funnel, 24 boats).
Her particulars and her look are ours; every feature below was checked for
believability against photographs of real cruise ships of her size and era
([CR]: the Concordia, Carnival Conquest, Grand and Voyager classes; [WC]:
their Wikimedia Commons categories), never against the 2006 film's art.
New optional recipe fields, so every other recipe builds exactly as before
(their snapshots pass): `ballrooms`, and a funnel's `taper`, `wing` and
`wave`.

| Tier   | Draws (day / night) | Triangles | Build (first, dev server)  |
| ------ | ------------------- | --------- | -------------------------- |
| high   | 11 / 28             | 166,482   | 76 ms (Concordia 77–89 ms) |
| medium | 9                   | 108,564   | 23 ms                      |
| low    | 9                   | 82,132    |                            |

Her budget at high is 100 draws and 300k triangles. Part build in node
(median of 12, high): 30.0 ms against the Concordia's 28.8 ms (+4 %). The
ballroom adds 2,640 triangles at high (816 at low, ribs off) and no draw
call: its glass, drum and ribs are in the paint list, its 144 lit panes in
the one instanced pane mesh. 2,200 panes in all, 161 on emergency power.

### Look notes (ours; believability against [CR]/[WC])

Each feature: what real ships of her era do, what we drew, and the "not
from the film" check.

- **Silhouette.** Real 290–311 m cruise ships of 2000–2010 run a long
  straight sheer with the superstructure almost to the bow and stern, a
  stepped front over the bridge and stepped terraces aft ([CR] Grand and
  Voyager classes, [WC]). Ours: 305 m, lower tiers to 20 m short of the
  stem, decks 7–11 stepping back fore and aft, a raked stem, a square
  stepped stern. Not from the film: our own tier ends from her own boxes.
- **Balconies decks 7–11, window bands decks 0–6.** Real ships of her era
  carry balcony rows over the boats and window rows below them ([WC]
  Concordia, Conquest classes). Ours: the kit's balcony tiers and glass,
  sea-blue glass, 3.6 m cabins; hull and tier windows, big promenade
  windows on the recess wall behind the boats. Not from the film: the
  Concordia's kit, our spans.
- **The boat recess on deck 4.** Real ships hang their boats in a recess
  set in from the side, under the deck over them ([WC] Concordia and
  Grand classes). Ours: the kit's recess, 24 orange boats in davits,
  liferaft racks at its ends. Not from the film: her data's boat places.
- **One tall raked funnel aft, tapering, with a fin across its top.**
  Raked, tapering funnels with side fins or wings at the top are a common
  2000s look ([WC] the Conquest class's winged funnel, Voyager class).
  Ours: an oval 16 × 8.8 m at its foot, raked 15°, narrowing to 70 % at
  the top, a flat fin either side in the top's colour, white under a deep
  blue top, a gold wave stripe (her real paint only). Not from the film:
  our own proportions and paint, no badge or logo.
- **The ballroom under a glass dome.** Real ships put glass domes and
  roofs over pools and atria (the Concordia's sliding glass roof, the
  Grand class's glass-roofed pool and atrium domes, [WC]). Ours: a round
  drum two decks tall (12–13) of 24 tall windows between white piers,
  29 m across, a cornice, a lat-long glass dome of 24 × 6 panes with ribs
  on every meridian and parallel and a small lantern at its crown, lit
  warm from inside until lights-out. Not from the film: a plain domed
  rotunda, our size and pane count.
- **Bridge on deck 9 with wings to her beam; radar mast and domes over
  it.** As every ship in [CR]. Ours: the kit's wings and mast, three
  radomes.
- **Under water: twin screws on open shafts, A-brackets, twin rudders,
  bow and stern thrusters.** As the Concordia and Grand classes ([CR]).
  Ours: 5.6 m screws as far aft as her run leaves room (x −134), rudders
  right behind them; seen in the air keel up.
- **"POSEIDON" on both bows and across her stern.** Plain sans capitals
  in deep blue (our lettering), no port of registry (she is made up), no
  trident or logo.

### Her paint box (R6)

- `poseidon` (default, ours): white hull (`0xf1f1ec`, not quite the
  superstructure's `0xf4f4f0`, so a fun paint leaves her houses white), a
  sea-blue line along her hull's top (`sheerLine`), a deep blue boot-top
  over a dark red bottom, a white funnel with a deep blue top and the gold
  wave (`wave.realOnly`, as the Concordia's "C"), orange boats.
- Fun paints: the cruise set (`cruiseFun()`), painted over hers by
  `withFunPaint`, which also takes the gold wave off; `setLivery` swaps
  colours only (the 1.7 mechanism; tested).

### Assumptions and departures

- Ruling: the sea-blue band sits at her hull's top (deck 1, the
  `sheerLine`) rather than the spec's "deck 3": her data puts the hull's
  top at deck 1, and `sheerLine` is the paint a fun paint swaps.
- Ruling: the dome's crown is 9 m over deck 14 (her data's ballroom
  comment), above the `ballroom` box's top (deck 14 + 4 m): that top is
  the dome's volume as a slab, not its crown. The drum and dome sit inside
  the box in plan and from its floor; tested.
- Her stern is stepped but square, not rounded in plan (the kit's tiers
  round only forward).
- Keel-up check in the model viewer: `setModelView({ roll: 180, camera:
"keel" })`.

## The Icon of the Seas

`iconRecipe.ts`: the Icon of the Seas (2024), the largest cruise ship in
the world when she entered service, built from the cruise kit on her data
(`icon.ts`: hull, decks 1–20, her five boxes, one funnel, 36 boats). She
never sank: she sails into another ship's story (`noWreck`). Her size is
the point, so the model keeps her real 365 m, 48.5 m hull, about 65 m over
her balconies (1.35.1: `ICON_OVERHANG_M` a side, from deck 8 up) and about
60 m from the water to her top deck: broad and massive, not a tower. Her
name in big navy letters and her crown-and-anchor (drawn by hand into the
name texture, `nameLayout.ts`; by request in 1.35.1) are the only marks.

New optional fields, so every other recipe builds exactly as before (their
snapshots pass): the hull paint's `sweep` (`HullSweep`, drawn in the hull
shader, `HULL_SWEEP_GLSL`), a ballroom's `fore`/`aft` (the drop-shaped
dome, `buildDropDome`), a bossing's `nose`; in the kit `balconyTiers`'
`floors: false` and `overhang`, `balconyFloors`, `domePlan`/`domeNormal`
and `railKit`'s `step`; 1.35.1: a funnel's `twinY` (two side by side in
one mesh), a name board's `uv` and `plane` (a part of the name texture on
a flat board), the letters' `emblem`, and the sim's box `overhangM`.

| Tier   | Draws (day / night) | Triangles (viewer) | Triangles (model stats)   |
| ------ | ------------------- | ------------------ | ------------------------- |
| high   | 11 / 28             | 213,406            | 188,672 (1.35.0: 195,262) |
| medium | 9                   | 146,490            | 128,428 (1.35.0: 134,826) |
| low    | 9                   | 116,598            | 98,166 (1.35.0: 104,934)  |

The Poseidon's at high: 11 / 28 draws, 154,362 triangles (model stats).
1.35.0: 3,484 panes (one instanced mesh), 260 on emergency power; 1.35.1:
about 3,100 (her balconies end at the bridge block). The viewer's numbers
are 1.35.0's (not re-measured: CI and the perf spec gate draws). In the game
(`e2e/perf.spec.ts`): `shipwreck-icon`, her in the Titanic's calm night
(its mirror draws her twice), and `shipwreck-icon-party`, her in the
Poseidon's party night at the Poseidon's own staging (34 draws, the
Poseidon's 34).

### Sources

The look from photographs and the ship's published descriptions: [WP-I]
Wikipedia, "Icon of the Seas" (its photographs of her at sea and in
Miami); [WP-IC] Wikipedia, "Icon-class cruise ship"; [BM] Baird Maritime,
"Vessel review: Icon of the Seas" (the AquaDome, the water park, the
pods); [ST] Ship Technology, "Icon of the Seas"; [WC] Wikimedia Commons,
"Icon of the Seas (ship, 2024)". Her numbers are in
`lib/shipwreck/sim/README.md` ("The Icon of the Seas's data").

### Look notes

- **Silhouette.** A very tall white block almost from stem to stern: the
  hull to deck 4, the boat recess on deck 5, a tier over the boats, then
  balcony decks 8–15 running nearly the full length, a rounded front
  (12 m) stepping up to the bridge on deck 15 with wings to her beam, and
  a flat front face over the mooring deck. Her stern square with terraces
  of windows. [WP-I], [WC].
- **Balconies.** Blue glass runs (three cabins a run) and white floor
  slabs on decks 8–15, a door pane per cabin (3.6 m), partitions at each
  run's end. Textures and instances only: no per-window geometry.
- **The AquaDome forward.** A glass dome on the top deck forward, over the
  bridge, wider at its after end ([BM]: about 50 m across and 363 t; we
  draw it 32 m wide, the box's breadth, 30 m long). A drop shape on plan
  (13 m forward, 17 m aft of its middle), ribs on its meridians and
  parallels, a drum of windows, a lantern; lit from inside at night.
- **The water park aft (Category 6).** Six coloured slides coiling down
  from white towers (orange, yellow, blue, purple, teal, pink), two long
  swoops round the park, and the tall open frame of Thrill Island with
  Crown's Edge's arm out over her side. [BM], [WC].
- **Pools.** Two pools and two hot tubs on the pool deck's roof
  amidships.
- **Boats.** 18 a side, orange with white bottoms, in the recess on deck
  5 under the deck over them, in davits; liferaft racks at its ends.
- **Funnel.** One wide raked oval casing amidships-aft (28 × 16 m), white
  with a navy top, no fin and no logo.
- **Paint.** White hull, a navy boot top over a dark red bottom, the boot
  top rising into a navy wave sweep along both bows (from 40 m forward of
  midships to the stem, up 6.4 m) with a bright blue line along its
  crest. Her name in navy sans capitals on both bows and across her
  stern; no port of registry.
- **Under water.** Three pods (her three 20 MW Azipods [BM]) under her
  stern, each a pod on a strut with a four-bladed propeller; no rudders;
  four bow thruster tunnels; stockless anchors.

### Her paint box

- `icon` (default): as above. The wave sweep is hers alone.
- Fun paints: the cruise set (`cruiseFun()`), painted over hers by
  `withFunPaint`, which drops the sweep (a fun hull is one colour to its
  boot top); `setLivery` swaps colours and the shader's uniforms only.

### Assumptions and departures

- Ruling (1.35.1): the AquaDome is 54 m wide but only about 15 m tall
  from its floor (her 25 m): drawn to her full height on the bridge block
  it read as a tower again; the box (her data) holds the part over deck
  16, the part under it is inside `upper`.
- Ruling (1.35.1): the crown-and-anchor and the big name are drawn, by
  request (the owner's sons), against R11's "no logos"; drawn by hand as a
  flat shape, no image file.
- Ruling (1.41.0, seas spec R1): at night the dome glows purple and pink,
  pane by pane: each of its panes (the drum's ring and the dome's rows)
  carries a tint (`LightSpot.tint`, from `ICON_CLASS_LOOKS[id].domeNight`
  in a fixed pattern by index, `tintPanes`), sent as the pane mesh's
  `aTint` instance attribute; the pane shader glows that colour instead of
  the warm bulb. Mostly violet and magenta, one pink in seven; the
  Legend's magenta, amber and violet. Every other pane's `aTint` is white
  and off, so every other ship's colour is exactly as before. By day (the
  scene's `DAY_LIGHTS` trickle, under `PANE_TINT_POWER`) her panes keep the
  warm bulb, so her day look is unchanged. No new draw call; a fun paint
  keeps the tints (they are on the panes, not the paint).
- Ruling: three pods pushing (propeller aft): her run leaves no room
  forward of them for a pulling propeller; no rudders (pods steer).
- Ruling: the pool deck is deck 18 (her data's place pin), with the
  pools on its roof.
- Ruling (1.35.1): the stern towers are one strip block a side, decks
  8–15 (their windows panes), not a tier a deck: 9k triangles fewer.
- Ruling: balcony floors are slabs (`balconyFloors`), not floor tiers: a
  floor tier is 24 triangles a column, 39k triangles on her length.
- Ruling: three cabins a glass run, a partition a run, rail posts every
  3.2 m: one cabin a run, a partition a cabin and the kit's 1.6 m posts
  put her calm-night scene over the 450k ceiling (476k); now 430k.
- Ruling: eight slides (six coils, two swoops), where her data's park
  names six: the swoops make the tangle she is known for.
- Ruling: no Central Park split (the open-air gap down her middle): it is
  seen only from above and would cost tiers.
- Ruling: her funnels have no fin.
- She is in the unbroken shot set (`shipwreck-model-shots.mjs`): she
  breaks only in a crossover; her broken builds are unit-tested.
- Viewer cameras for her: `dome`, `park` (the water park), `funnel`,
  `aerial`, `stern-aerial`, `keel` (`setModelView({ roll: 180, camera:
"keel" })`).
- In the game her bridge camera is on her starboard wing (deck 12) and
  her stern camera high over the water park (`cruiseBridgeView`,
  `cruiseSternView` in `cameraMath.ts`, keyed by ship); in the Fitzgerald's story her
  on-deck shots (`deck`, `astern`) use them, since the Fitzgerald's would
  stand inside her.

## The Legend of the Seas

The Icon class's third ship (2026, spec
`2026-12-09-shipwreck-legend-wonder-design.md`, R3, R4): the Icon's sister
in steel, so `iconRecipe.ts` builds her too (`shipModel.ts` dispatches on
`isIconClass`). What is hers comes from `ICON_CLASS_LOOKS` by id:

- Her name, "LEGEND OF THE SEAS", in the Icon's stacked navy serif on the
  same bow board (`NAME_STACK_BOARD`; "LEGEND" squeezes a little across
  to fit) and across her stern; the same crown-and-anchor (drawn by us).
- Her six slides in her own palette (sources say only that it differs;
  ours by eye): red, teal, yellow, purple, orange, white. The two long
  swoops and the canyon's strip take the first two.
- The AquaDome's glass a warmer violet (`0xb4a6e2`) for its "Pearl 2.0"
  multi-colour lights, and at night its panes glow magenta, amber and
  violet (`domeNight`, seas spec R1) where the Icon's are violet, magenta
  and pink.

Everything else (hull, wave, funnels, boats, parts, the panes' places) is the Icon's:
the same meshes, draw calls and triangles (`iconRecipe.test.ts` checks).
The model viewer takes `&ship=legend` and frames her with the Icon's views.

## The Wonder of the Seas

`wonderRecipe.ts`: the Wonder of the Seas (2022), the fifth Oasis-class
ship, built from the cruise kit on her data (`wonder.ts`: hull, decks
1–18, her boxes, one funnel record drawn as two, 18 boats). Like the
Icon she never sank (`noWreck`). Spec
`2026-12-09-shipwreck-legend-wonder-design.md`, plan task 3. The point is
that a kid who knows her sees her at once: two tall towers of balconies
with an open slot down the middle (Central Park forward, the Boardwalk
aft), two funnels side by side, the AquaTheater at the stern (its pool,
diving towers and seats under a lifted glass roof), the Ultimate Abyss's
two tubes down the stern, the yellow boats, her big stern name. The
AquaTheater, zip line, Boardwalk shops and stern name are the Seas
upgrades' (spec `2026-12-09-shipwreck-seas-upgrades-design.md`, R2, R3;
plan A, task 3).

New fields: none. She uses the Icon's kit additions (`sweep`, drop
`fore`/`aft` ballrooms, `twinY`, `uv`/`plane` boards, `emblem`, `stack`)
and `BoxPart.lod` for her smallest boxes. `WONDER_DOMES` (`wonder.ts`)
holds both glass roofs' numbers for the model and the camera (the stern
one's `liftM`: the open band under it, inside its `drumM`).

| Tier   | Draws (day / night) | Triangles (viewer) | Triangles (model stats) | The Icon's (model stats) |
| ------ | ------------------- | ------------------ | ----------------------- | ------------------------ |
| high   | 11 / 28             | 202,100            | 193,028                 | 189,644                  |
| medium | 9                   | 136,596            | 130,764                 | 129,176                  |
| low    | 9                   | 105,042            | 99,210                  | 98,706                   |

Before the Seas upgrades (1.40): 191,748 / 130,032 / 98,506 (model
stats). The upgrades' parts are boxes and one tube in her existing
paint list: no new mesh or draw call. High is 409 triangles under the
2% line (193,437): the next part on her needs a trim or `lod: 2`.

The viewer's high is under the Icon's 207,788 (its sea and sky differ from
the model stats). In the game (`e2e/perf.spec.ts`): `shipwreck-wonder`,
her in the Titanic's calm night at t = 30, at or under `shipwreck-icon`'s
budget; `shipwreck-legend` the same for the Legend. `wonderRecipe.test.ts`
holds her model within 2% of the Icon's at every tier.

### Sources

Photographs of her 2022–2025 on Wikimedia Commons ("Wonder of the Seas
(ship, 2022)") and Wikipedia, "Wonder of the Seas" [WP-W] and
"Oasis-class cruise ship". Places of the park, Boardwalk, AquaTheater and
Abyss are ours by eye; her numbers are in `lib/shipwreck/sim/README.md`.

### Look notes

- **Towers.** The hull to deck 4, the boat recess on decks 5–6 (set in
  6.6 m), a tier to deck 7, then two towers of balconies (decks 8–15,
  one strip block a side, overhanging the hull 8.3 m a side: 64 m over
  her balconies) from the stern to x 48, and a rounded front block with
  the bridge on deck 14 and wings to her widest.
- **The slot.** Open from deck 8 up between the towers' inner walls
  (|y| 10.8), inner balconies down both sides facing in. Central Park on
  deck 8 (deck 7's roof painted lawn): a path, hedges, four rows of
  trees. The Boardwalk aft on deck 7: a carousel and bright stalls, a
  shop front every 6.8 m along both inner walls (a bright sign band over
  two lit windows, an awning on high, none over a stall), and a red arch
  with a yellow sign over its forward end (x −43) at the steps up to the
  park. The zip line across the slot at x −56, nine decks over the
  Boardwalk: a platform and post on each tower top (deck 16), a thin
  cable sagging 1.2 m between.
- **Stern.** The towers end square at x −178, balconies across their
  after ends (glass every deck, floors on high), joined by a crossing on
  decks 14–15. Between them, on deck 5, the AquaTheater: its faceted
  glass roof (a drop dome) lifted 5.8 m on six posts over an open band,
  then its band of windows, the crown near deck 11; under and aft of it
  a deep blue pool at the very stern (x −182.8 to −175.5, 14 m across,
  its after part out from under the roof), two white diving towers
  beside the pool (four legs, platforms and a board over the water: 18 m
  to port, 10 m to starboard), and ten rows of blue seats stepping up
  forward from the pool to the Boardwalk's deck, facing aft to the pool
  and the sea. The Ultimate Abyss: two helix tubes (red and purple) from
  a head on deck 16 down the slot to the Boardwalk. FlowRiders on both
  tower tops aft, the Perfect Storm's three coils and their towers.
- **Top.** A pool-deck house on each tower (decks 16–17) with pools,
  loungers and hot tubs on its roof; a long, low glass roof forward on
  deck 16 (the Solarium's); four white radomes aft of the funnels; the
  radar mast forward.
- **Funnels.** Two raked oval casings side by side (|y| 19.5), white
  with a dark top and lattice bands, three dark stacks each; the
  crown-and-anchor on a white fin on each house's side by them.
- **Paint.** White hull, navy boot top over a dark red bottom, rising
  1 m along the bows. Her name in stacked navy serif ("WONDER of the
  SEAS") on both bows under the forward boats, and big across the top
  of her stern (38 m by 4.75 m, flat on decks 2–3's after face under
  deck 4's windows: the bows' stacked lettering, `uv` the texture's top
  half). Yellow boats, 9 a side.
- **Under water.** Three pods under her stern, four bow thrusters,
  stockless anchors.

### Her paint box

- `wonder` (default): as above.
- Fun paints: the cruise set (`cruiseFun()`), via `withFunPaint`, which
  drops her bow rise.

### Assumptions and departures

- Ruling: no big blue wave on her bows: the brief remembered one, her
  photographs (2022–2025) show a plain navy boot top; we drew the photos.
- Ruling: the AquaTheater keeps its glass roof (a faceted dome between
  the towers, on her photographs; sources: it cuts the wind and carries
  projections), lifted on posts and opened at its sides (seas spec R2)
  so its pool, diving towers and seats show from astern; the pool's
  after end and the diving towers stand aft of the roof, so they show
  from above too. The real roof comes down further aft over the pool;
  ours is pulled in 3 m (`aft` 11) for that.
- Ruling: her stern name is on the flat after face of decks 2–3, not on
  the hull's curved counter below: the counter narrows fast under her
  deck line, so letters there could be at most about 30 m by 3.8 m; on
  the flat face they are 38 m by 4.75 m, at the stern's top as in her
  photographs. Decks 2–3's after windows are gone (behind the name).
- Ruling: the forward glass roof is the Solarium's: long and low (64 m
  by 48 m, 6.5 m rise), not a dome standing up like the Icon's.
- Ruling: her funnels are one data record drawn as two (`twinY`); dark
  stacks are tubes.
- Not drawn: the park's own lights (they are her balcony doors); the
  crown-and-anchor on the AquaTheater's roof (hers is on the crossing);
  "NASSAU" under her stern name; the company's logo on her hull (no
  trademarks beyond her name and the crown-and-anchor).
- Budget: three cabins a glass run, posts every 3.2 m, the fascia,
  the slot's partitions and floors, hedges and the trees' second crowns
  only on high (`lod: 2`): without that her medium model was 4% over the
  Icon's.
- She is in the unbroken shot set; her broken builds are unit-tested.
- Viewer cameras: as the Icon's, plus her own `bridge`, `astern`,
  `funnel`, `dome` (the forward roof) and `park` (down into Central
  Park).
- In the game her bridge camera is on her starboard wing (deck 15 height) and her
  stern camera over the crossing looking forward down the slot
  (`cruiseBridgeView`, `cruiseSternView`); the Fitzgerald's on-deck shots
  use them, as the Icon's. `WONDER_HULL_BOXES` adds both glass roofs so
  the camera keeps out of them.

## The Normandie

`normandieRecipe.ts`: SS Normandie (French Line, 1935), on her data
(`normandie.ts`: hull, 12 decks, five boxes, three funnels). The blocks
recipe (as the Lusitania's), every tier's ends her data's boxes, so the
model moves with the data. She burned and rolled over at Pier 88 in
February 1942 as USS Lafayette, grey; the boys asked for the liner, so
her French Line paint is the default and the grey is in her paint tray.

New optional fields, so every other recipe builds exactly as before (their
snapshots pass): the recipe's `whaleback` (`buildWhaleback`, in the hull's
list so it takes the hull's paint by height and every fun paint) and
`createHullSurface`'s fifth argument `sternRound` (drawing only).

| Tier   | Draws (day / night) | Triangles (viewer) | Triangles (model stats) |
| ------ | ------------------- | ------------------ | ----------------------- |
| high   | 18 / 35             | 146,110            | 136,742                 |
| medium | 14                  | 95,268             |                         |
| low    | 12                  | 74,827             | 68,779                  |

The Titanic's at high: 24 / 146,576 in the viewer, 19 meshes and 140,080
triangles by model stats (low: 15 meshes, 75,916); hers are under both
(`__tests__/normandieRecipe.test.ts`). In the line-up (low tier) the row
of ten ships with her draws 133 calls (budget 160).

### Sources

Her particulars from Wikipedia, "SS Normandie" [WP-N] (313.6 m overall,
35.9 m beam, 28.0 m to the promenade deck, 56.1 m keel to funnel top,
three raked funnels smaller fore to aft, the third a dummy, Yourkevitch's
hull with a bulbous forefoot, the whaleback) and "USS Lafayette (AP-53)"
[WP-L]; her look from her photographs (no drawing with sizes found).
Every number not in them is a ruling below.

### Look notes

- **Hull.** Black to the promenade deck (28 m), 18 m of freeboard: the
  raked clipper stem with her sheer rising 4.2 m to it (her data), the
  bulbous forefoot drawn as a small ellipsoid at the stem's foot (`bulb`,
  ahead of the forward perpendicular, under the water), a round cruiser
  stern. Portholes in five rows: Main, A and D deck rows end to end, and
  the C and B deck rows where the sim's scuttles are, one in thirty open
  (a dark hole), as the sim's open share.
- **The whaleback.** A rounded steel cover over her anchor deck, 31 m
  from the stem, its crown 2.6 m over the deck edge, easing into the
  stem head, closed aft by an upright screen; the hull's black (grey as
  the Lafayette).
- **Tiers.** White over the black: the promenade deck house flush with
  her sides (her enclosed promenades and the Grand Salon: tall windows),
  its rounded front 12 m deep; the boat deck over it; the boat deck's
  house (26 m wide) running forward into the rounded bridge front; the
  sun deck's house round her funnels (21 m wide); aft, the terraces step
  down: the boat deck open aft of its house, the after house (following
  her narrowing stern 1.2 m in from the edge) and the open stern deck.
  The wheelhouse on the bridge front with wings to her sides.
- **Funnels.** Three, oval (14.4 × 9 m at the first's foot, each the next
  0.94 times), narrowing to 0.86 at the top, raked 8° aft, black tops
  3.8 m (a fifth of each over the sun house); no guys or pipes (hers
  stood clean); whistles on the two working ones, none on the dummy.
- **Masts.** The foremast on the foredeck 17 m forward of the house front
  (crow's nest 15 m up), the mainmast on the after house; raked as the
  funnels, buff; the wireless aerial between them.
- **Boats.** 28, 14 a side along the boat deck between its house and its
  edge, under davits, stowed.
- **Foredeck.** Two hatches, two cargo cranes, capstans abaft the
  whaleback (her windlasses are under it), bollards.
- **Under water.** Four four-bladed propellers (four-bladed from 1936),
  the inner pair under the counter, the outer pair 24 m forward on long
  bossings; one rudder abaft the rudder post.
- **Names.** NORMANDIE in white sans capitals on both bows under the
  whaleback's edge, NORMANDIE / LE HAVRE on her counter.

### Her paint box (R15)

- `french-line-1935` (default): a black hull, a red boot-topping from
  10.5 to 11.3 m (just over her 11.2 m design draught) over a darker red
  bottom, white upperworks, French Line red funnels with black tops, buff
  masts, her names in white.
- `lafayette-1942`: navy grey (`0x7b8087`, her data's swatch) all over:
  hull, whaleback, walls, houses, bridge wings, rails, masts, davits,
  boats, the funnels and their tops; a navy black boot-top over the dark
  red bottom; her names painted out (`names: []`, the only part that
  differs in shape). Paint only: the swap is colours and uniforms.
- Fun paints: the liners' set (`linerFun`) less Cunard's and the war
  grey (too close to her own), painted over her French Line look.

### Assumptions and departures

- Ruling: the funnels' plan, taper, rake and black tops as above (12–16 by
  8–10 m, 6–10°, 3.6–4.2 m), from her photographs.
- Ruling: the whaleback 31 m long and 2.6 m high (2–3.5 m).
- Ruling: 28 boats (24–32); no count was found.
- Ruling: the propellers' and rudder's places (2–4 m either way).
- Ruling: the boot-topping's height (0.5–1 m) and the masts' buff (no
  colour source); the Lafayette's navy black boot-top (the US Navy's
  practice).
- Ruling: as USS Lafayette her name is painted out (her photographs of
  the fire and the wreck show none).
- Departure: her offsets end aft in a flat face 5–6 m wide (fine for the
  sim's volumes); the drawn hull narrows on a quarter ellipse over her
  last 11 m (`sternRound`, 8–14 m) to a round cruiser stern. The sim is
  unchanged.
- Departure: the bulb is drawn (model only); her data's forefoot is the
  sim's.
- Her lifeboats stay stowed in every story: her data lists no boat events
  (her own story lowered none; in another ship's story she lowers none:
  a follow-up, `crossoverBoats`).
- X-ray: no rooms yet (`xrayGeometry.ts`): her places are Task 4's, open
  decks; her Grand Salon's room is a follow-up.

## The Empress of Ireland

`empressRecipe.ts` (spec R11), on the liner kit (the Lusitania's parts).
Every tier's ends are her data's superstructure boxes and every deck her
data's height (`empress.decks`): the poop and forecastle a tier over the
shelter deck, the shelter deck's house (390 ft [Inq1]) plated at her side
with scuttles, the lower promenade over it, the upper promenade, the boat
deck. Her funnels stand where her data puts them.

### Her paint ("Her Canadian Pacific colours, 1914")

Black hull with a red boot-top (`hull.boot`, at her 27½ ft designed load
line), white upperworks, buff funnels with black tops (Canadian Pacific's
Atlantic funnels then; the chequered funnel came later), "EMPRESS OF
IRELAND" in gold on her bows and "EMPRESS OF IRELAND / LIVERPOOL" (her
port [WE]) on her counter. No logos. Her long name is drawn with
`letters.condensed` (squeezed across at full height, `textures.ts`), so
the letters keep their height on a 12 m board. Fun paints: the liners'
set less White Star's (buff and black, as hers).

### Assumptions and departures

- Ruling: her promenades open at the side under the deck above, the
  houses set in 3 m (the data's narrower boxes are the sim's houses).
- Ruling: the shelter deck house's side black (her plating), its ends
  and everything above white.
- Ruling: 16 steel lifeboats, 8 a side [Inq5] [WE], 28 by 8½ by 3½ ft
  (ours), evenly along the boat deck, stowed (no one swung them out before
  the blow). The 26 collapsibles under them [WE] are not drawn. Their
  list is the recipe's (`EMPRESS_BOAT_COUNT`, index = order forward to
  aft, starboard first); a scripted boat event needs it in her data (T5).
- Ruling: the foremast in the forward well, the mainmast in the after
  well, about 48 and 46 m over the keel; two derricks each; hatches in
  the forward well and on the poop; the funnels' oval 21 by 17 ft, raked
  5°, their black tops 3.4 m. All ours, from her profile.
- Ruling: gold letters (ours; the liners' gilt names) and the masts' buff
  (no colour source).

## The Storstad

`storstadRecipe.ts` (spec R12), on the cargo kit (the Carpathia's and the
Fitzgerald's parts). Her forecastle, bridge house, after house, funnel
and decks are her data's; the rest is ours (no plan of her is known).

### Her paint ("Her collier's colours, 1914")

Black hull with a red boot-top, a white bridge house, one black funnel
(no owner's marks), brown masts and derricks (ours), "STORSTAD" in white
painted letters on her bows and "STORSTAD / KRISTIANIA" (her port [WS])
on her counter. One fun paint: the liners' wartime grey (`linerFunOnly`).

### Assumptions and departures

- Ruling: an engine casing from 4.5 m abaft her funnel to the bridge
  house, one tier high: her data's funnel stands just abaft the bridge
  house at the bridge deck's height, so it stands on the casing's roof.
- Ruling: four boats (22 by 7 ft), two a side on the bridge deck,
  stowed; four hatches 11 m long; masts 24 and 22 m over the shelter
  deck; no wireless (none is recorded for her).
- Ruling: a single four-bladed screw in an aperture between the
  sternpost and the rudder, as the Fitzgerald's.
- Departure: the derricks keep their brown in the fun paint (the boxes
  keep their own colours, as every ship's).

## The Atlantic Asphalt

`asphaltRecipe.ts` (spec R11). Her hull, decks, house heights and funnel
are her data's (`lib/shipwreck/ships/asphalt.ts`); the fittings are ours,
from her photographs. Check her with `/shipwreck?model&ship=asphalt` and
`node scripts/shipwreck-model-shots.mjs <url> <dir> asphalt`.

### Her paint ("asphalt-2017")

Green hull over a red bottom (a lot of red shows at her 6.9 m draught), a
white house and foremast, a dark funnel with a light band and no company
mark, an orange free-fall boat, "ATLANTIC ASPHALT" in white on both bows
and the stern (her name only: no slogans or logos). One fun paint:
`fun-tanker-navy` (navy hull, red funnel; `tankerFun`).

### Assumptions and departures

- Ruling: the house is drawn 5.5 m forward of her data's boxes
  (`HOUSE_FRONT`), so the data's funnel stands against the upper house's
  after face with room abaft it for the free-fall ramp.
- Ruling: her data's hull closes to a point at the stern; the model rounds
  a square transom above the waterline (drawing only) and draws the poop
  one tier of green plating to it.
- Ruling: the bulb is in the stations forward to x 76 and drawn as an
  ellipsoid 3% fuller, so it fairs into the stem.
- Budget: about 52k triangles and 12 draws at high, 25k and 9 at medium,
  12k and 8 at low (day stage). Small fittings carry `lod` on their boxes
  and slides: `QUALITY.detail` is 2 at high, 1 at medium, 0 at low.
- The funnel's plan is a superellipse (`FunnelRecipe.shape`, 5 here;
  default 2, the round oval every other ship keeps).

## The American Heritage

`heritageRecipe.ts` (spec R10). Her hull, decks and houses are her data's
(`lib/shipwreck/ships/heritage.ts`); the fittings are ours, from her
photographs. Check her with `/shipwreck?model&ship=heritage` and
`node scripts/shipwreck-model-shots.mjs <url> <dir> heritage`.

### Her paint ("acl-2026")

Black hull over a red-brown bottom, white tiers and rails, red and navy
stripes under every deck edge, a red paddlewheel, two black stacks, a red
name board with "AMERICAN HERITAGE" in gold on both sides and her name in
white at the bow (no logos). Fun paints: five river colours (`riverFun`
in `funPaints.ts`: steamboat red, all white, packet green, wooden brown,
navy).

### Assumptions and departures

- Ruling: the paddlewheel (radius 2.5 m) stands whole and clear, 0.5 m
  abaft her transom (`heritageWheelX`), on two arms from the main deck, as
  her photos: the model runs about 3 m past her 90 m overall. It is merged
  into the hull and does not turn (she is moored).
- Ruling: the drawn hull is cut at the main deck so the main-deck house
  reads white over a low black hull (the sim's offsets are unchanged).
- `fretwork` (a recipe field): white posts with gingerbread brackets on
  the main deck and decks 2–4, balustrade bays on every balcony; full at
  high, simpler at medium, every second post at low.
- Budget: about 126k triangles and 13 draws at high, 69k and 10 at
  medium, 47k and 10 at low (day stage).

## The Carnival Triumph

`triumphRecipe.ts` (spec `2026-12-10-shipwreck-triumph-design.md`, R15,
R16): the Carnival Triumph (1999, "the Poop Cruise", 2013), a Destiny-class
cruise ship, built from the cruise kit on her data (`triumph.ts`: the
Concordia's cruise hull at her particulars, decks 1–14 with no 13, one
funnel, 24 boats). Check her with `/shipwreck?model&ship=triumph` and
`node scripts/shipwreck-model-shots.mjs <url> <dir> triumph [livery]`.

New in the kit, for any later cruise ship: `whaleTailFunnel` (a
`FunnelRecipe.whaleTail`, drawn by `whaleTail.ts`: a streamlined trunk
leaning and swept aft, two fins in a shallow V lofted from streamlined
sections, a white-edged swoosh in the top's colour, dark outlets),
`corkscrewSlide` (a tube's points coiling down a tower) and `hullStripe`
(painted line boxes just proud of her side, rising forward). Every other
funnel builds exactly as before (`funnelGeometry` returns early only for a
`whaleTail`).

| Tier   | Draws (day / night) | Triangles (viewer) |
| ------ | ------------------- | ------------------ |
| high   | 11 / 28             | 143,346            |
| medium | 9                   | 91,938             |
| low    | 9                   | 69,480             |

In the game (`e2e/perf.spec.ts`): `shipwreck-triumph`, her on the
Titanic's calm night like for like with the Icon (48 draws, 289,647
triangles; the Icon's 48 and 418,515), and `shipwreck-triumph-tow`, her
own story under tow (46, 288,647). The draws there are the scene's passes
(every cruise ship measures 48 on that night), not her parts.

### Look notes

- **Silhouette.** White from the waterline up: the hull to deck 3, the
  boat recess on decks 4–5 (12 orange boats a side), a flush deck over
  them, three balcony decks most of her length stepping down aft into the
  stern's terraces and forward into the bow's, the Lido's restaurant aft,
  and the tall forward block (two more balcony decks, deck 12's band of
  big windows under the Sky deck, the radar mast and two radomes).
- **Balcony bands.** Each balcony deck reads as one unbroken dark band
  (0.16–0.95 of her length, round her aft quarters, and on into the bow's
  terraces): dark back walls (`BALCONY_BACK`), short white partitions at
  the rail, and a glass pane a cabin sized so neighbours' white rims lie
  on each other (`BAND`), a thin divider a cabin. The stern's restaurant
  glass and the terraces' after faces are banded the same way; every other
  window row is even, with no gaps. All panes: no new draw call.
- **The bridge.** Dark windows round its rounded front on deck 9, wings
  out past her sides to 19 m with dark glass fronts.
- **The whale tail.** Red trunk leaning aft, the fins' tips 65.5 m over
  her keel, red over navy, a navy swoosh with a white edge up its after
  side, red tip caps with dark outlets. Our own drawing: no logo.
- **The Lido.** Open deck on the restaurant's roof, the main pool, the
  slide's pool and two hot tubs (deep blue in white coping), rows of blue
  loungers (high only), sun terraces either side, the funnel on its raised
  deck aft of them, the aft pool under a glass roof.
- **The slide.** Teal, 2.6 turns down a white tower with a teal head on the
  forward block's after face, out into its pool.
- **Paint.** White hull and upper works, a thin red stripe over a thin
  navy line along her sides, rising to the bow; navy boot top over a dark
  red bottom; orange boats.
- **Names.** "CARNIVAL TRIUMPH" in navy sans capitals on both bows, along
  both sides over the boats, over "NASSAU" on both quarters and across the
  stern.
- **Under water.** Twin screws on open shafts with A-brackets, twin
  rudders, bow thrusters, a small bulb.

### Her paint box (R16)

- `carnival-2013` (default): as above.
- `sunrise-2019`: the same white ship, the funnel blue with a red swoosh
  and red undersides (our colours, no logo). Her name stays "CARNIVAL
  TRIUMPH": a livery is paint only and every livery shares one name
  texture, so the name can't change with the paint.
- Fun paints: the cruise set (`cruiseFun()`), painted by `withFunPaint`.
  Her hull white (`0xeeeeea`) differs from her upper works' (`0xf3f3ef`)
  so a fun hull paint recolours the hull and not the tiers.

### Assumptions and departures

- Ruling: her real decks are about 3 m apart, the spec's 2.8 m, so from
  the boats up each real deck is drawn one deck name higher (her balconies
  on "7"–"9" and "10"–"11" forward, the bridge on "8"–"9", the Lido's open
  deck on deck "10"'s roof). The sim's boxes are unchanged (widening them
  changed her fates in the Concordia's and the Poseidon's wrecks); the
  model draws the forward block full width over them.
- Ruling: her boats moved to x −74 to +74 (0.23–0.82 of her length, her
  photographs) and her funnel's top to 65.5 m (measured off her
  broadside); her sim tests still pass.
- Ruling: plain capitals where her photographs show the company's script
  (spec anti-goals); no swoosh or logo on her hull.
- The bow's flat-shaded plating and the stem's jagged shading are the
  Concordia hull's (the same builder), not hers alone.
- Viewer cameras for her: `bow-port`, `funnel`, `funnel-ahead`, `park`
  (the Lido from above), `keel`.

## The Endurance

`enduranceRecipe.ts` (spec `2026-12-11-shipwreck-endurance-design.md`,
R12): Shackleton's Endurance (built 1912 at Framnæs as the Polaris), a
three-masted wooden barquentine, beset and crushed in the Weddell Sea in 1915. Sized from her data (`lib/shipwreck/ships/endurance.ts`: 43.9 m over
her hull, 7.6 m beam, 3.5 m draught, her masts at x 10.5, 0 and −11, her
houses, funnel and three boats). Check her with
`/shipwreck?model&ship=endurance` and
`node scripts/shipwreck-model-shots.mjs <url> <dir> endurance [livery]`.

New in the kit (every other ship builds exactly as before; the frozen
recipe snapshots are unchanged):

- `ShipRecipe.rig` (`RigPart`: spars, boxes and wires about a `pivot`):
  parts the scene moves on their own. Every part is drawn into the ship's
  paint mesh and line mesh (no draws of its own, repainted with them);
  a movable one (not `fixed`) has an empty group at its pivot
  (`TitanicHandles.rig[id]`, see "Handles") and its runs of vertices
  (`RigRange`): pose or hide the group, then `syncRig()` moves those
  vertices on the CPU (only a part whose pose changed). `MastRecipe.rigged`
  leaves a mast's drawing to its rig parts.
- `ShipRecipe.counterStars`: gilt five-pointed stars on her counter.
- `ShipRecipe.planked`: a wooden hull, no rivet-and-seam normal map.
- `ShipPaint.letters.panel`: the bow name on a cream trailboard with
  scrolls at its ends (`textures.ts`).
- A rudder with an empty `outline` draws only its posts (hers is a rig
  part).

| Tier   | Draws (day / night) | Triangles (viewer) |
| ------ | ------------------- | ------------------ |
| high   | 29 / 46             | 28,740             |
| medium | 19                  | 16,080             |
| low    | 18                  | 9,728              |

Task 2 built each rig part as its own mesh and line set (the table's
extra draws; 83 in the game). Task 3 draws them in her paint and line
meshes and moves them on the CPU (`syncRig`): 15 meshes and line sets
at high, her portholes, vents, bitts and funnel guys the Triumph's 11
do not have. The game's numbers are in the scene README ("The
Endurance's month in the ice").

### Sources

- [PR] Tuhkuri, "Why did Endurance sink?", _Polar Record_ (2025): her
  dimensions and Framnæs's plans of the Polaris, 1911 (figures 1 and 3:
  the profile, the deck plan, the masts' places).
- Frank Hurley's photographs, 1915 (Wikimedia Commons; State Library of
  NSW): under sail bow-on, at night in the ice, heeled to port, the
  broadside in the ice, her deck.
- [RMG] Royal Museums Greenwich and the Falklands Maritime Heritage
  Trust, the 2022 wreck: the gilt name and the star on her counter, the
  wheel standing on her after deck.
- [S] Shackleton, _South_ (1919): the mainmast "about 10 ft. above the
  main deck", the wheel-house taken to Ocean Camp, the rudder torn off
  on 27 October, the stern light.
- [WP] Wikipedia, "Endurance (1912 ship)": the boats' lengths.

### Look notes

- **Hull.** Black from her bottom (greenheart sheathing, a dark brown
  under water) to her rail, a thin white line along her sheer; a raked
  stem; a round counter (drawn rounder than her offsets). Wood, so no
  plates or rivets: only the paint's relief.
- **Bow.** "ENDURANCE" in small dark capitals on a cream trailboard each
  side with a scroll at each end, two stockless anchors at the hawse
  (ours: her photographs show the bow but not the anchors' kind), the
  bowsprit (22° steeve) and jib-boom 13 m past the stem, the dolphin
  striker, bobstays, martingales and guys.
- **Stern.** "ENDURANCE" in gilt serif capitals across her counter with
  the polestar under it, as on her wreck [RMG]; the ensign staff; the
  stern lamp on its post (3 panes on emergency power: it stays lit with
  `setPower(0)`, as it did on the night of 27–28 October [S]).
- **Rig.** Barquentine: the foremast square-rigged with four yards (fore
  15.0 m at 13.4 m over the keel, lower topsail 13.6 m at 17.45, upper
  topsail 11.6 m at 21.6, topgallant 8.8 m at 27.6), every sail furled
  (she is beset); the main and mizzen fore-and-aft with gaffs (main 8 m,
  mizzen 7 m) and a mizzen boom, the trysails brailed; the crow's-nest
  barrel on the main topmast (foot 28.6 m). Trucks (ours, from Hurley's
  broadside: main and mizzen near level, the fore's lower): fore 34.0,
  main 37.0 (33.5 m over her waterline, 31.7 m over her deck), mizzen
  36.0. Shrouds with ratlines, stays and backstays: high quality only.
- **Deck.** The forward house (galley) with its stovepipe, the engine
  casing with the funnel (pale buff, black top, 4 guys, whistle and steam
  pipe) and the engine-room skylight, the after house whose roof is her
  short bridge deck (rails, binnacle, companion, wardroom skylight), the
  wheel-house right aft over the wheel (`wood: true`: `setWoodGone(true)`
  hides it, leaving the wheel in the open as on her wreck), the windlass,
  bitts, cowl vents, two tarpaulined hatches, buff walls.
- **Boats.** The James Caird (22½ ft whaler) and the Dudley Docker (21 ft
  cutter) abreast the engine casing, port and starboard; the Stancomb
  Wills (21 ft cutter) to port by the forward house; all hung outboard on
  davits (`ENDURANCE_BOATS` order, the sim's boat indices).
- **Under water.** One screw (two blades)
  in its aperture, the rudder behind it (a rig part).

### Her paint box (R12)

- `endurance-1915` (default): as above.
- `polaris-1912`: white hull and houses, a gilt line at her rail, the
  funnel buff with a black top. Her name stays "ENDURANCE": a livery is
  paint only and every livery shares one name texture.
- Fun paints: the polar set (`polarFun()`), painted by `withFunPaint`
  (her spars take the fun paint's mast colour).

### Handles for her scene

- `rig["fore-lower"]` (pivot at the foremast's foot), `rig["fore-yard"]`
  (the fore yard, at its slings), `rig["fore-top"]` (the topmast and
  topgallant with their two yards, pivot at the lower cap 17.2 m),
  `rig["main-upper"]` (pivot at the break 10 ft over her deck; the stump
  is fixed), `rig["mizzen"]`, `rig["bowsprit"]` (pivot at its heel).
- `rig["wheel"]` (hub at x −20.3, 1.15 m over her deck) and
  `rig["rudder"]` (pivot on its stock at the sternpost).
- Pose a group (rotation, position, scale, `visible`), then call
  `syncRig()` once a frame.
- `boats` (3), `setPower` / the stern lamp's emergency panes,
  `setWoodGone` (the wheel-house).

### Assumptions and departures

- Her masts stand at her data's places (x 10.5, 0, −11), within about
  2.3 m of Framnæs's plan, so the sim, the finds and the model agree.
- Spar heights and lengths are ours (no published sail plan): from
  Hurley's photographs, scaled by her beam and length.
- No main boom (it would sweep through the funnel; the main trysail is
  brailed to the mast).
- The houses are her data's buoyancy boxes (a longer after house and a
  wider forward one on the plans).
- The wheel's find moved to the model's wheel (x −20.3, z 7.0).
- Planking is the paint's relief, not a plank texture.

## The Andrea Doria

`doriaRecipe.ts` (spec `2026-12-12-shipwreck-doria-design.md`, R13): the
Italian Line's flagship of 1953, rammed by the Stockholm off Nantucket on
25 July 1956. Sized from her data (`lib/shipwreck/ships/doria.ts`: 213.8 m
overall, 27.5 m beam, her decks, her three superstructure boxes, her one
funnel). Check her with `/shipwreck?model&ship=doria` and
`node scripts/shipwreck-model-shots.mjs <url> <dir> doria [livery]`.

New in the kit (every other ship builds exactly as before):

- `Block.roundAft`: a tier's after end rounded in plan (her terraces
  stepping down round the stern), as `roundFwd` at the front.
- `Block.rakeFwd` (`lean`, `over`, `foot`): a tier's front leans forward
  over its last `over` metres, carrying a raked stem on up through a
  forecastle tier (`foot` for a bulwark standing on a leaning tier).
- `FunnelRecipe.stripes[].realOnly`: a line's bands, left off in fun
  paints (as `emblem.realOnly`).
- `gravityDavits.ts`: 1950s gravity davits as one fixed rig part (no
  draws of their own). Nothing reads `recipe.davits` for them (it is
  empty): a lowered boat leaves its arms where they stand.

### Her paint

- "Her Italian Line colours, 1956" (`italia-1956`, the default): black
  hull, a thin white line 2.9 m under the Upper Deck (`sheerLineZ`), the
  white top strake forward with "ANDREA DORIA" in black capitals,
  white upperworks, a dark red bottom. Funnel, top down: a thin black
  cap (0.7 m), a wide red band (2.2 m), a thin white line (0.4 m), a thin
  green line (0.6 m), white body; its wings white. "ANDREA DORIA /
  GENOVA" in gold on the counter (ours).
- "Her line's later white hull" (`italia-white`): the Italian Line's
  liners went white from 1966 (the Cristoforo Colombo first), ten years
  after she sank: her shape and funnel on a white hull, no line.
- Fun paints: all seven of the liners' (`linerFun`), without her red and
  green bands.

The funnel's colours are the recipe's (`DORIA_FUNNEL`), not the data's
`funnelPaint`, whose `top` is the red band for the paint tray.

### Sources

- [WP-AD] Wikipedia, "SS Andrea Doria": her size, 16 boats (eight a
  side) in gravity davits, three outdoor pools (one per class), the
  starboard boats lowered and the port boats not.
- Wikimedia Commons photographs (1950s, at sea and at New York) and the
  shipwreck-shots refs 00–03: the flush white strake forward, the thin
  line, the funnel's bands and wings, the kingposts and foremast, the
  terraces aft.
- [PBS] PBS, _Lost Liners_; [IL] italianliners.com: the paint, the line's
  white hulls from 1966.

### Assumptions and departures

- Ruling: her Upper Deck tier is flush with her side from the first
  terrace aft (her data's first box) to the stem, its front raked with
  the stem (`rakeFwd`): her white top strake and her forecastle are one
  tier in the model (the data's boxes stop at x 70).
- Ruling: the promenade set in 0.6 m with big panes and mullions, the
  Sun Deck house set in 4.6 m between the boats, both rounded at their
  ends. The wheelhouse on the Sun Deck's front with wings, the main mast
  (radar) just abaft it, about 52 m over the keel.
- Ruling: two kingposts on the centre line on the forecastle (19 m abaft
  the stem and 5 m forward of the promenade), the thin foremast between
  them, three hatches; all ours, from her photographs.
- Ruling: 16 boats of 32 by 11 ft (ours), 10.6 m apart on the Boat Deck,
  index forward to aft, starboard first (the starboard boats are the even
  indices), labels odd to starboard.
- Ruling: the pools' places and sizes are ours: First on the Boat Deck
  aft of the Sun Deck house, Cabin on the Promenade terrace, Tourist on
  the Upper Deck aft.
- Ruling: her funnel's oval 14.8 by 8.6 m, raked 4°, unstayed (no guys
  in her photographs); its height is the data's.
- Departure: no counter rounding on the hull (the data's cruiser stern
  reads cleaner without it); stockless anchors 7.5 m abaft the stem.

## The Stockholm

`stockholmRecipe.ts` (spec as the Doria's, R13): the Swedish American
Line's Stockholm of 1948, the smallest liner on the Atlantic, her bow
strengthened for ice. Sized from her data
(`lib/shipwreck/ships/stockholm.ts`: 160 m overall, 21 m beam, her decks,
her Promenade box, her funnel's place). Check her with
`/shipwreck?model&ship=stockholm`.

### Her paint ("Her Swedish American Line colours, 1956")

All white with a dark red bottom; the funnel, masts, goalposts and
derricks light yellow; "STOCKHOLM" in navy on her bows and "STOCKHOLM /
GÖTEBORG" on her counter. No crowns on the funnel (a logo). Fun paints:
the liners' seven.

### Sources

- Wikimedia Commons: the Swedish American Line postcard
  (`MN_Stockholm.jpg`) and the State Library of Queensland's photograph
  at New York: the white hull, the squat yellow funnel, the goalposts
  fore and aft, the short Boat Deck house with the bridge at its front,
  the boats, the navy letters.
- [WP-AD], [GOL]: her size, the "sharply raked" ice bow, her colours.

### Assumptions and departures

- Departure: the Boat Deck house runs x −24 to 18 (her photographs), not
  the data's box (−34 to 34, the sim's buoyancy); the Promenade tier is
  the data's box.
- Departure: the funnel is 6.5 m high (her photographs), not the data's
  9 m (look only).
- Ruling: one goalpost forward of the house and two aft, with derricks;
  hatches on the foredeck and aft; the foremast on the forecastle, the
  mainmast just abaft the funnel with the radar.
- Ruling: 12 boats of 24 by 8 ft (ours), four a side along the house and
  two a side on the Promenade Deck aft (indices 0–7, then 8–11), in
  gravity davits.
- Her crushable bow: everything forward of `STOCKHOLM_CRUSH_FROM`
  (12.94 m abaft the stem) is the part the crash crushes. The hull's
  columns there are a third of the tier's step (`columnStations`, the
  last 16 m), and no house, hatch or box spans the line
  (`stockholmRecipe.test.ts`). Her name sits abaft it; the anchors are
  inside it.
- Her low build: the low tier drops vents, rails and wires and the
  `lod` fittings (winches, the bridge wings' struts, the davits' feet),
  for when she is drawn as the full-model rammer.

### Budget

Measured with `scripts/shipwreck-model-shots.mjs` (day, side view, no
post-processing).

| Tier   | Andrea Doria (draws / triangles) | Stockholm   | Empress of Ireland | Carnival Triumph |
| ------ | -------------------------------- | ----------- | ------------------ | ---------------- |
| high   | 16 / 89,992                      | 16 / 64,674 | 19 / 97,838        | 11 / 143,346     |
| medium | 12 / 56,646                      | 12 / 39,048 | 13 / 63,596        | 9 / 92,106       |
| low    | 10 / 39,970                      | 10 / 27,444 | 11 / 47,072        | 9 / 69,688       |

At night (bloom) both draw 33. Neither has a case in
`e2e/perf-budget.json` yet.

## The Queen Mary

`maryRecipe.ts` (spec R7): Cunard's Queen Mary of 1936, built from her
sister's recipe (`elizabethRecipe.ts`, copied, never shared). Sized from
her data (`lib/shipwreck/ships/mary.ts`: 310.7 m overall, 36 m beam, her
decks, her five superstructure boxes, her three funnels' places). Check
her with `/shipwreck?model&ship=mary` (`&livery=cunard-1936` for her
Cunard colours); shots with
`node scripts/shipwreck-model-shots.mjs <url> <dir> mary`.

### Her paints

- `grey-1942` (default, her story's): "Light Sea Gray" [WHN] hull,
  houses, funnels (tops too), masts, boats and fittings over a dark red
  bottom (no boot-topping band). QUEEN MARY stays on her bows in black:
  her May 1940 photograph in grey (Sydney) shows it, and no photograph in
  hand shows it painted out by 1942 (ours). No Carley rafts (optional,
  left out).
- `cunard-1936`: black hull over a red boot-topping, white upperworks,
  Cunard red funnels with black tops and two thin black bands (counted on
  her Long Beach photograph: two show over her houses on each funnel),
  buff masts; QUEEN MARY in black on the forecastle's white strake, QUEEN
  MARY / LIVERPOOL in white on her black counter.
- The liners' fun paints (not `fun-cunard`), painted over `cunard-1936`.
- The name boards share one texture across her paints, so the lettering
  is the same in both (black on the bows, white on the counter).

### Sources

- Wikimedia Commons (references in `shipwreck-shots/queen-mary`): HMT
  Queen Mary in grey in Sydney Harbour, 1940–45 (side on), her grey bow in
  Sydney, May 1940, the Cunard White Star postcard, the builder's models
  of both Queens in Glasgow, and the ship at Long Beach, 2011.
- [WP-QM] for her size; [WHN] for her wartime grey.

### Rulings (ours, from her photographs)

- Funnels: oval, 13.6 by 9.2 m at the foot (12–17 by 8–11 m), 0.92 taper,
  raked 2.5° (1.5–4°), all the same height (the data's 55.2 m; about
  equal in the side-on wartime photograph). Black top 4.5 m (4–5.5 m),
  bands at 0.34 and 0.54 of the height. Each stands on a stepped casing
  1.4 m wider all round and 1.5 m high on the sun house's roof. Guyed:
  four guys a side per funnel from the upper band to the sun house's roof
  edges (rigging, the same in every paint).
- Forecastle: raised one deck (2.8 m) for the last 40 m (34–46 m), its
  sides flush with hers and leaning with the stem; the well deck between
  it and her houses carries the foremast (12 m forward of the front,
  10–16 m), two cranes and two hatches.
- Stepped front: the promenade house rounded over 16 m (12–18 m), the
  bridge tier (the data's `bridge` box) over 14 m, the forward block's top
  tier set back 3 m (2–5 m) and rounded over 10 m, the wheelhouse and the
  bridge wings on its roof.
- Masts: the foremast in the well deck, its crow's nest; the mainmast at
  the boat deck's after end (6 m abaft the boat house), mastheads 70 and
  66 m over the keel (64–72 m).
- Boats: 24, 12 a side (20–28), from 7 m inside the boat house's after
  end to 4 m forward of her first funnel, under davits.

### Departures

- The forward block's top tier (`forward-house`, on the sun deck from
  x 54 to 89) is look only: her data's `sun` box ends at x 62. It is
  above the wave's struck band and out of the water to past 52°.
- Funnel places are the data's (x 50, 8, −34). Her photographs disagree
  by up to 15 m (the side-on wartime one puts them further forward, the
  Long Beach one about where they are); kept.

### Budget

| Tier   | Queen Mary (draws / triangles, day, side view) |
| ------ | ---------------------------------------------- |
| high   | 21 / 123,170                                   |
| medium | 14 / 73,402                                    |
| low    | 12 / 52,816                                    |

At night (bloom) she draws 38. No case in `e2e/perf-budget.json` yet
(the scene task adds one).

## The Vasa

`vasaRecipe.ts` (spec `2026-12-13-shipwreck-vasa-design.md`, R1, R8): the
Swedish warship of 1628 that capsized in Stockholm harbour on her maiden
voyage, the game's first sailing warship. Sized from her data
(`lib/shipwreck/ships/vasa.ts`: 47.5 m between perpendiculars, 11.7 m
beam, her decks, her castles' boxes, her four gunport rows, her main
truck 52.5 m over her keel). Check her with `/shipwreck?model&ship=vasa`
(`&livery=museum-today`) and
`node scripts/shipwreck-model-shots.mjs <url> <dir> vasa`.

New in the kit (every other ship builds exactly as before; the frozen
recipe snapshots are unchanged):

- `ShipRecipe.sails` (`Sail`): a sheet from its head (on its yard) to its
  foot, bellied along `toward` (most low in its middle, nothing at its
  yard and edges), both sides; a lateen gives three corners; `flag` waves
  along its fly instead and may carry a Nordic `cross` (cells of their
  own, sharp edges). Grid 2×2 at low, 5×4 medium, 8×6 high. Drawn in the
  paint list's wooden tail (`ShipPartData.wood`), so no draw of its own,
  and `setWoodGone(true)` hides it.
- `DiveSite.canvasGone`: the dive calls `setWoodGone` for it too (her
  canvas rotted; her wood stayed: `woodGone` stays false, and her
  `age` 0.3).
- `ShipRecipe.prisms` (`Prism`): any simple outline (earcut) with a
  thickness, in any plane: her lions, figures, crown, shield, sheaf, the
  knee of her head, her transom board.
- `ShipRecipe.panels` (`Panel`): painted quads (her ports' dark openings).
- `ShipPaint.hull.strakes`: planking in the hull shader (strakes this wide
  following the sheer, each a shade lighter or darker, a dark seam
  between, faded out where finer than a pixel; a matter hull). Program key
  `-strakes`; missing on every other ship.
- `ShipRecipe.trimFollowsFunnel`: in a fun paint her red trim (every box,
  prism, panel, slide, rig spar and block wall in `paint.funnel`) takes
  the fun paint's `funnel`, and her oak parts (the knee, the lids'
  outsides) its topsides.

### Sources

- [VM] The Vasa Museum's 1:10 model of her as she was in 1628 and its
  painted stern (`shipwreck-shots/vasa/ref-02`), the colour reference;
  photographs of her in the museum (ref-00, ref-01, ref-03) and raised in
  1961 (ref-04): the shape, the wales, the ports, the beakhead, the stern.
- [WP] Wikipedia, "Vasa (ship)": her size, 69 m sparred, ten sails, 64
  guns, over 500 sculptures painted in bright colours.
- [VM-ACC] the museum's "The accident": the four sails set that day, the
  gunports open.

### What is hers

- **Hull.** Her data's hull, drawn with a square stern above the tuck
  (`createHullSurface`'s counter: from x −12, 3.9 m half-breadth,
  exponent 8, from 5.0 to 6.5 m) and a bluff bow under the beakhead
  (from x 14, exponent 2.2, from 7.5 to 10 m). Oiled oak with strakes
  0.42 m wide, darker under her waterline; four wales following her
  sheer (5.25, 5.75, 7.6, 9.62 m over the keel amidships); strong
  tumblehome (her data's).
- **Gunports.** Twelve a side on each gun deck, evenly along her data's
  rows (`vasaGunports`: x −17 to 17, each at the row's height plus her
  sheer's rise, the sim's rule), 0.6 m square: the dark opening, the lid
  hinged at its top and swung up 72° (oak outside, red inside with a
  gilded lion's face, as on her model), the bronze muzzle. Two stern
  chase ports on each gun deck in her counter (look only).
- **Castles and bulwarks.** Her data's forecastle, quarterdeck, poop and
  stern top, their sides red with gilded mouldings and balustrades and
  painted and gilded figures; the waist's red bulwark with its gilded rail
  and brackets.
- **Bow.** The beakhead bulkhead (the forecastle's red front, with
  figures), the beakhead's platform, the knee of her head with a gilded
  moulding, the red head rails with figures, the gilded lion leaping from
  the knee's tip (outline, mane and body thicker for volume), catheads
  with anchors.
- **Stern.** A red transom board from her upper deck to an arched crest:
  the lower gallery's windows either side of the Vasa sheaf, the royal
  arms (the blue shield with its gold cross under the crown, two gilded
  lions rampant holding it), figures, gilded bands and medallions, the
  three lanterns over the taffrail; a quarter gallery at each corner
  (windows, gilded frames, a domed cap, a pendant); her rudder; the
  ensign staff.
- **Rig** (`VASA_RIG`, `VASA_YARDS`, ours from her model; R1's 52.5 m main
  truck): fore 18.5 m (top 25.5, truck 46.5), main −1 (top 28.5, truck
  52.5), mizzen −15.5 on the quarterdeck (top 24, truck 35), round tops
  with red rims; the bowsprit from her forecastle at 30° steeve, 25 m (69.7
  m sparred over her taffrail), its spritsail yard and sprit topmast.
  Square yards braced 22° to the wind on her starboard beam (port arms
  aft). Set: the foresail, the fore and main topsails, the lateen mizzen,
  full to port (about 590 m² as drawn; her data's 600, centre about 22 m
  over her waterline against its 20). Furled on their yards: the main
  course, both topgallants, the mizzen topsail, the spritsail and the
  sprit topsail. Her lower shrouds and stays are thin ropes (medium and
  high); ratlines, topmast shrouds and backstays are lines (high). Swedish
  flags (blue, a yellow cross at 5:2:9 along the fly) at her three trucks
  and on her ensign staff, flying to port. All rig parts are `fixed`
  (nothing of hers moves on its own).
- No funnels, boats, panes or smoke.

### Her paint box (R8)

- `colours-1628` (default): oiled oak, red bulwarks, castles, beakhead,
  tops' rims and port lids' insides, carvings gilded and painted red,
  blue, green and flesh.
- `museum-today`: nearly black-brown oak, every carving, rail and deck the
  same dark wood, the guns' bronze and the lanterns' glass dark. Her sails
  and flags stay (a livery is paint only).
- Fun paints: the sailing set (`sailFun()`): black and gold (the
  Sovereign of the Seas, 1637), ochre and green, royal blue and gold
  (France's flagships of the 1660s), red and black, light oak; each
  repaints her hull and (through `trimFollowsFunnel`) her red trim.

### The aged wreck (her dive)

The wreck look (`addWreckLook`) darkens and silts her hull, castles,
carvings and spars as any ship; `canvasGone` takes her sails and flags
away. Her masts, yards and rigging stand (her rig was partly standing
when she sank; how much of it the salvors left is her dive's words, Task
4). She lies upright (her data).

### Budget

Measured with `scripts/shipwreck-model-shots.mjs` (day, no
post-processing; the night stage's bloom draws 21).

| Tier   | Draws | Triangles |
| ------ | ----- | --------- |
| high   | 4     | 53,574    |
| medium | 3     | 27,458    |
| low    | 3     | 11,510    |

Hull, paint (her sails in its tail), deck and lines (high). No case in
`e2e/perf-budget.json` yet (the scene task adds one).

### Assumptions and departures

- Her stern and bow above the water are drawn squarer and bluffer than
  her data's offsets (the sim keeps its finer ends: buoyancy above her
  waterline only).
- Every spar's height and length, the wales' heights, the lid angle, the
  carvings' places and shapes are ours, from her model and photographs.
  The carvings are simplified outlines (about 60 figures, not her 500).
- The castles are her data's boxes with upright sides (her tumblehome
  carried on up is not drawn).
- The knee of her head and the beakhead are look only (no sim volume).
- Her ports are drawn as twelve evenly spaced openings along her data's
  rows; the sim floods through each row as one continuous opening of the
  same area.
- Medium draws no lines (the kit's rule): her lower shrouds and stays are
  ropes there, the ratlines only at high.

## The Lexington

`lexingtonRecipe.ts` (spec `2026-12-13-shipwreck-lexington-design.md`, R9,
R12): USS Lexington (CV-2) at the Coral Sea, 8 May 1942, the game's first
aircraft carrier. Sized from her data (`lib/shipwreck/ships/lexington.ts`
and `lexingtonHull.ts`: 888 ft overall, 105 ft 5 in beam, her decks, her
hangar and island boxes, her funnel's place and height). Check her with
`/shipwreck?model&ship=lexington` (`&livery=measure-one-1941`) and
`node scripts/shipwreck-model-shots.mjs <url> <dir> lexington`.

New in the kit (every other ship builds exactly as before):

- `FunnelRecipe.y`: a funnel off the centre line (hers, to starboard);
  the funnel group's origin moves with it (`shipModel.ts`, and the
  Britannic's funnel-wreck path in `Effects.tsx`).
- `Block.topZ`: a plating block's top level from end to end (her hangar's
  sides from her sheered hangar deck up to the flat flight deck); `h` is
  ignored.
- `Block.halfWidthAt(x)`: a block's half-width as a function (her flight
  deck narrowing forward).
- `carrierFun(from)` in `funPaints.ts`: the battleships' fun set without
  Measure 21's navy blue (really hers), plus Ocean Gray.

### Sources

- Refs in `shipwreck-shots/lexington` (README there): the Bureau's
  outboard profile (refs 01–03: frames, the galleries, the boat pockets),
  the Nov 1941 overhead (ref 04), San Diego Oct 1941 (ref 05, the false
  bow wave), the 8 May 1942 broadside (ref 08), the deck shots (09, 10),
  1938 (ref 16), the planes (17–20).
- [WP], [WPc], [IM], [NS], [SHR] as her spec: sizes, lifts, guns, paints,
  the air group.

### What is hers

- **Hull.** Her data's lines, a cruiser stern rounded in plan
  (`sternRound` 7 m). The hangar's sides are her hull's plating carried
  up from her hangar deck (her data's sheer) to the flight deck, level,
  from the hangar's after end (frame 208) to the bow; the boot-top and
  paint run on unbroken. Boat pockets (three to port, one to starboard,
  boats in them), the hangar's row of small square ports (medium, high).
- **Flight deck.** x −130 to 134 (264 m), 32.3 m wide, narrowing from x
  95 to 21 m at its front; drawn level at her data's 22.9 m (the recipe's
  `deckZ("Flight")`; her other decks follow the sheer), with round-downs
  (1.5 m aft over 9 m, 0.9 m forward over 7 m) and a 1.2 m edge girder.
  Planks in the deck list, tinted Deck Blue (natural teak in 1938). The
  centre line (broken at the lifts), two lines across near each end,
  short edge lines (medium, high). Lifts: forward 30 × 60 ft at x 44, aft
  30 × 36 ft at x −40, a shade lighter with a dark gap round them.
  Girders under the overhang, catwalks along the edges (medium, high).
- **Island and funnel** (to starboard; her data's x). The island's
  navigating levels, the bridge with wings and windows, the pilot house,
  the tripod (pole, two legs aft, the tower round it, a searchlight
  platform, the main control top and its director, topmast and yard to 35
  m over the deck). The funnel: a superellipse slab 27 × 9.2 m (exponent
  6), its outboard face 1 m outside the deck edge, the uptake casing down
  her side, eight oval openings low on its outboard face (ref 08),
  stepped platforms with searchlights on its after face, two forward, a
  ledge round the top, a 1.2 m black top. Aerials from the yard to the
  funnel's top (high).
- **Guns.** Twelve 5-inch/25 in four galleries (frames 37–54 and 164–180
  each side), no shields; seven quad 1.1-inch mounts in octagonal tubs on
  the 8-inch turrets' sites (two at turrets 1, 2 and 4, one at 3; no 8-inch
  turrets); 22 single 20 mm along the catwalks (high only).
- **Planes** (`LEX_PLANES`): 6 F4F-3 Wildcats nearest, 9 SBD Dauntlesses,
  8 TBD-1 Devastators aft, all facing forward, tail-down. Spread wings on
  the Wildcats and Dauntlesses (neither folded), the Devastators' outer
  panels folded straight up. Blue-grey over light grey; the star in a blue
  disc on both upper wings and both fuselage sides (the white star from
  medium, the red centre at high), red and white rudder stripes (high).
  Since 1.62 each plane is built by `planeShapes.ts` (`planeParts`): an
  eight-sided fuselage lofted through stations, a glass canopy, a cowl and
  engine face, a three-bladed propeller, wings with dihedral and their
  own outline (the Wildcat's square tips, the Dauntless's and
  Devastator's tapers), tailplane, fin and wheels; the Devastator's outer
  panels fold up from her real hinge. Markings are decals (Panels just
  off the surface, `planeMarks`): the blue disc and white star on the
  upper wings and sides, red centre and rudder stripes at high. No draws
  of their own. The same builder makes the dive's finds (`findShapes.ts`:
  Wildcat, Dauntless, Devastator) and the raiders of the air raids
  (`scene/planeMesh.ts`, `AirRaid`'s `planeGeometry`).
- **Fittings.** The aircraft crane forward of the island, aerial masts at
  the deck edges (medium, high), jack and ensign staffs, LEXINGTON on her
  stern, four screws (the outer pair on bossings), one rudder under her
  cruiser stern's foot.

### Her paint box (R9)

- `navy-blue-1942` (default): Navy Blue 5-N all over (hull, island,
  funnel, guns' tubs, topmast), Deck Blue planks, black funnel top.
- `measure-one-1941`: Dark Gray 5-D, Light Gray topmast and yard (above
  the funnel's top), Deck Blue planks, the false bow wave (the hull
  shader's `sweep`, white from x 72 to the stem, rising 6.5 m; every
  paint carries the sweep with `rise` 0 so the shader has it).
- `light-grey-1938`: light grey all over, the funnel's black top edge,
  natural teak (no Saratoga stripe).
- Fun paints (`carrierFun`, over the navy blue): Great White Fleet, Two
  greys, Zigzag dazzle (colours only), Haze grey, Ocean grey. Her island,
  galleries and tubs (painted boxes) take the fun topsides; the funnel
  the fun funnel colour.

### Budget

Measured with `scripts/shipwreck-model-shots.mjs` (day, side view, no
post-processing).

| Tier   | Draws | Triangles |
| ------ | ----- | --------- |
| high   | 7     | 70,704    |
| medium | 6     | 38,740    |
| low    | 6     | 14,108    |

Hull, paint (her planes in it), deck, the funnel, the name, the screws
and lines (high). No case in `e2e/perf-budget.json` yet (the scene task
adds one).

### Assumptions and departures

- The island's and funnel's places are her data's (funnel at frame 108,
  island frames 80–95); refs 07 and 08 disagree with each other by up to
  20 m, kept. Every height on the island and tripod, the funnel's
  footprint, the galleries' and pockets' frames, the lifts' places and the
  quad sites are ours from the refs.
- The flight deck is level; the sim's hangar box is level too. Her hull
  falls in under it toward both ends (her data's deck edge), so the deck
  overhangs on girders there.
- A livery is paint only: the 1941 and 1938 paints keep her 1942 guns and
  planes (no 8-inch turrets, no biplanes), and the planes keep their May
  1942 markings in every paint.
- The planes are merged into the paint list instead of instanced meshes:
  no draw calls at all (1.62's shaped planes stay within the Lexington's
  triangle budget's 5%).
- No radar, no rails or life nets, no people (the convention).

## The $1 Yacht

`winterhavenRecipe.ts` and `winterhavenShape.ts` (spec
`2026-12-15-shipwreck-dollar-yacht-design.md`, R10): Winter Haven, the
worn-out 17 m motor yacht sunk in Fantasy Lake in 2023, the game's first
small boat. Sized from her data (`lib/shipwreck/ships/winterhaven.ts`).
Check her with `/shipwreck?model&ship=winterhaven` and
`node scripts/shipwreck-model-shots.mjs <url> <dir> winterhaven`.

New in the kit (every other ship builds exactly as before):

- `ShipRecipe.skins` (`Skin`): a smooth painted sheet through rows of
  points, into the paint list, with a share of `COLORS.grime` at each point
  (dirty decks, stained sills). `lod` as the other parts.
- `ShipRecipe.flatTransom`: closes a hull whose offsets stop wide with a
  flat, sharp-cornered plate.
- `ShipRecipe.columnDensity`: more hull columns per metre for a small hull.
- `withFunPaint` retrims `skins` with the other painted parts
  (`trimFollowsFunnel`: her upperworks take the fun "funnel" colour).
- `ShipSpec.superstructure[].outline`: a box's side shape for
  `ShipPicture` and `HullDiagram`, which also have a scale of their own for
  a small boat (`spec.smallCraft`).

### Sources

Her pictures only (`shipwreck-shots/dollar-yacht`, ref-00 to ref-05): the
drone's view off her port bow (00), going down by the stern (01), her name
(02) and windows (03) under water, the divers (05). Her builder and plans
are not known.

### What is hers

- **Hull.** Her data's offsets, opened flat at x -8.48, the deck edge
  rounder at the bow (`CounterRounding`, drawing only). A solid moulding
  all round the deck edge. Seven windows a side (dark: `UNLIT_SEED`, no
  lamp is on aboard, so they never glow brown) in a dark band with slanted
  ends at her data's row; to starboard one is pushed open. Stained sill,
  scuffs and streaks (medium, high).
- **Decks.** Flat main deck (z 2.5), carried aft down the middle as a
  tongue to the notched platform over the stern (to x -9.99), lower decks
  either side of it, the foredeck a little sunk inside the moulding. Deck
  rails with one bar, platform rails with two.
- **Saloon and flybridge.** Raked dark windscreen in four panes, slanted
  side windows, the side door open to starboard, solid wings aft, the
  sliding door half open, steps up. The flybridge's sides sweep up into a
  brow over the windscreen; inside, the console, wheel, seat, instruments,
  bar with the oval sink and tap.
- **Fittings.** Cleats, hatch, anchor roller, lifebuoy over her port
  windows, hanging ropes, six action-camera mounts (`CAMERA_MOUNTS`, medium
  and high), WINTER HAVEN in dark serif capitals on a pale board across her
  stern. No logo and no people.
- **Places for the scene.** `WINTERHAVEN_SPOTS`: where feet stand on her
  deck, platform, rails, flybridge and bow, and the captain's seat. The
  dive's wheel and sink are `WHEEL` and `SINK`.

### Her paint box

- `white-scuffs-2023` (default): chalky white all over.
- Fun paints (`motorYachtFun`): The billion-dollar gold first, then navy,
  seafoam, rescue red, bath duck yellow and grey. Her decks stay pale and
  her name stays dark (hence its board).

### Budget

Measured with `scripts/shipwreck-model-shots.mjs` (day, no
post-processing).

| Tier   | Draws | Triangles |
| ------ | ----- | --------- |
| high   | 4     | 30,037    |
| medium | 4     | 17,683    |
| low    | 4     | 9,745     |

Hull, paint, windows and the name.

### Assumptions and departures

- Every size over her hull is by eye; rails and steps are true scale (0.8 m
  deck rails, 0.86 m on the platform).
- Her underside (two screws, two rudders, no red bottom), the swimming
  step, the engine vents and the foredeck hatch are ours.

## The Tokio Express

`tokioRecipe.ts`. After photographs of her in the late 1980s: black hull,
red bottom, white house aft of midships with Hapag-Lloyd's orange funnel
(no logo), fourteen bays of containers two to four high from
`lib/shipwreck/toys/cargo.ts` (one InstancedMesh, so the scene can take
lost ones away: `cargo.show`). The boxes' colours and plan are ours; no
line's name is on any, and only the toy boxes are yellow.
