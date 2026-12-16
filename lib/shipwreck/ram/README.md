# Rammers (the ship that struck her)

The Olympic was struck by HMS Hawke in the Solent on 20 September 1911.
Everything about the ship that struck her lives here, as plain data and
pure functions that do not know who the struck ship is. That is the seam
for **ram mode** (any ship rams any ship: spec
`docs/superpowers/specs/2026-12-06-shipwreck-ram-design.md`). HMS Hawke
plays the Olympic's real afternoon exactly as before; any other rammer
works her holes out from the collision (below).

## Files

| File                                          | What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `types.ts`                                    | `RammerSpec`: which model (`kind`), where along her (`hitX`, struck ship's frame), which side, the angle and speed at contact, how long her run-in is shown (`approachS`). A ship carries one as `ShipSpec.rammer`.                                                                                                                                                                                                                                                                                                                                       |
| `hawke.ts`                                    | HMS Hawke's particulars, cited (118.1 m, 18.29 m beam, 7.24 m draught, two funnels, two masts).                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `hit.ts`                                      | `rammerHitXFor(spec, openedIds)`: where the bow strikes in a run (the real place, or a What if's aftmost chosen room).                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `bow.ts`                                      | `BowShape`: a rammer's breadth at each height a distance aft of her foremost point, her forefoot, stem top and decks. `bowOf(spec)` from her own hull, `HAWKE_BOW` from the Hawke's model, `wedgeBow` from particulars (the calibration's real ships).                                                                                                                                                                                                                                                                                                    |
| `energy.ts`                                   | Minorsky (R7, R8): `collisionEnergyMJ`, `effectiveMassesT` (yaw), `damagedSteelM3`, `ramDamage` (the approach, the swept hole, the tear, `absorbedFraction`, `rammerAfterMs`; 2.0: the blow's `normalMs` and `tangentialMs`, the `gashLengthM`), `innerHole`, `EFFECTIVE_PLATE_M` (the one fitted constant).                                                                                                                                                                                                                                              |
| `openings.ts`                                 | `ramOpenings(target, bow, hit)` (R9: the struck ship's `Opening`s, one per room crossed, the wing rule), `crushOpenings(spec, reachM)` (R10: the rammer's crushed bow), `ramTargetAt`.                                                                                                                                                                                                                                                                                                                                                                    |
| `ramSpec.ts`                                  | `ramRun(target, kind, choice)`: the struck ship's run spec and the rammer's (cached per choice, the aim included: the last `RAM_RUN_CACHE_MAX`, 32, used, an LRU); `ramTargetSpec`, `ramRammerSpec`, `ramRunOpenings`, `defaultRamCompartmentId`, `isRamMode`; the aim (2.0): `RamChoice.angleDeg`, `speed`, `RAM_SPEEDS`, `RAM_SPEED_FRACTION`, `clampRamAngle`, `isRamSpeed`; the sea (2.0): `RamChoice.sea`, `RamSea`, `RAM_SEAS`, `isRamSea`, `ramSeaOfChoice`, `ramSeaOf`; `isRamSpec` (from `marker.ts`) reads the ram-run marker `RammerSpec.ram`. |
| `marker.ts`                                   | `isRamSpec(spec)`: the ram-run marker, in a module of type imports only, so `sim/run.ts` (the shelter rule) reads the same test without an import cycle.                                                                                                                                                                                                                                                                                                                                                                                                  |
| `fate.ts`                                     | `ramFate(track)`: a ram run's ship "sank", "floor" (sunk onto the 20 m floor though the sim ends her `floated`), "capsized" (floating rolled past 90°, 1.39), "filling" (afloat when the run ended but her water still rising, `SimTrack.stillFilling`: not sunk, not safe) or "afloat"; `ramSank`. The end card (`ramEndWords`, `ramOutcomeOf` in `story.ts`: "floor" records `sank` or `broke-in-two`) and the dive (`canDive(track, done, ram)`) read it.                                                                                              |
| `motion.ts`                                   | `rammerPose(rammer, t, target, out)`: the rammer's place, heading, heel and how smashed her bow is at shown time `t` (contact at 0), from the struck ship's place, heading, speed and half-breadth at the hit. Pure, closed form, no allocation with `out`. `rammerTurnAtS`, `rammerSpray`, `rammerCrushBack`, `rammerBody`.                                                                                                                                                                                                                              |
| `components/shipwreck/model/hawkeGeometry.ts` | The Hawke's model: one `BufferGeometry`, bow at +x, waterline at y 0, an `aPart` per vertex (hull, deck, houses, funnels, masts, gun shields, guns, boats). About 506 triangles.                                                                                                                                                                                                                                                                                                                                                                          |
| `components/shipwreck/scene/Rammer.tsx`       | Draws the Hawke (`buildHawke`) or a ship of the game's full model (`TitanicModel`, 1.54) posed by `rammerPose` (a ship of the game through `rammerBody`, from her own sim), crushes the bow (the Hawke's in her vertex shader, a full model's with `rammerCrush.ts`), and writes `SceneRuntime.rammer` for the spray, her wake and the camera.                                                                                                                                                                                                            |

## The path (`motion.ts`)

Worked in the sim's earth frame (x, y to port, heading as yaw), anchored
on the struck ship's pose at the hit (her run's first frame). In the hit
frame (u along her course, v out from her side):

1. **Run-in:** the rammer steams the struck ship's course and speed,
   abeam and astern of her, about 60 m off her side.
2. **Turn:** an arc at 2°/s toward her (`TURN_DEG_S`) until she is
   `angleDeg` off her course, starting at `rammerTurnAtS` (−21 s for the
   Hawke's 30°).
3. **Final run:** 6 s steady (`FINAL_S`) into the side at `hitX`, her ram
   at 3 m deep (`RAM_DEPTH_M`). At 0 her bow tip is on the side there.
4. **After:** her bow smashed over 1 s (`SMASH_S`), a recoil off the side
   (2.5 m/s, τ 8 s), her heading swinging back to keep 15% of the angle
   (τ 5 s), her way along the struck ship's course capped at 90% of the
   struck ship's speed and decaying (τ 15 s), so she falls astern and
   stops; a heel of about 10° peaking at 2.5 s and gone within 20 s.
5. **Her bow in the side (optional, the Empress's Storstad):** `holdS`
   holds the after-motion's clock at 0 for that long after contact (the
   Storstad's 5 s, `BOW_OUT_S`): the bow crushes and drives in, then she
   backs off. `driftMs` adds a steady drift out from the side after the
   recoil (0.25 m/s: she falls away into the fog instead of lying 20 m
   off a stopped ship for good). `staysIn` keeps her bow in the side for
   good (R10's "Storstad backs out" off; the What if sets it on the run's
   rammer). All three missing: the Hawke's and ram mode's path as before.

`motion.test.ts` checks contact, the run-in, the angle, the smash, the
heel, purity, and that her bow never ends up inside the struck hull after
2 s, for a moving, a slower and a stopped target, on either side.

## Ram mode: the model

Ram mode is the Hawke crash with another rammer (spec, "Approaches" 1):
the Solent's sea, light, shelter (Cowes Roads at 40 minutes) and words.
Choosing HMS Hawke (or her own ship) is the story exactly as it is. Since
2.0 the What if can move the crash to the Empress's foggy night instead
(below, "The sea").

### The blow (`energy.ts`, R7)

- The rammer at her service speed (`ShipSpec.serviceSpeedKn`, sourced in
  each ship's file: the Titanic, Olympic and Britannic 21 kn, the
  Lusitania 25, the Fitzgerald 14, the Carpathia 14, the Concordia 19.6,
  the Poseidon 20, ours, in her peers' range), square on (90°): 1.x's
  blow and 2.0's default. 2.0 lets the player aim it (below, "The aim").
- The struck ship at the story's 16 kn or her own service speed if lower
  (the Fitzgerald and the Carpathia 14), or stopped (What if).
- E = ½ μ v_n², v_n = v_R sin θ. The rammer's effective mass: her mass
  with 5% surge added (ours; studies use 0.02–0.07), surge only (ruling:
  Minorsky's method counts the rammer's surge alone, so her yaw is not
  added). The struck ship's: her mass with Minorsky's 40% sway added,
  over 1 + r²/k² for her yaw (r the hit's distance from her `lcg`, k =
  0.25 × her length, the usual estimate of a ship's yaw radius of
  gyration: ours). A hit near her end gives way more and loses less.
  R_T = (E − 32.7)/47.2 m³; under 32.7 MJ, a dent.
- A struck ship pinned against a wharf (`RamTarget.pinned`; the American
  Heritage, moored with her starboard side on the Thalia Street Wharf)
  cannot give way: her effective mass is unbounded, μ is the rammer's own
  effective mass, and the rammer keeps only her way along the side
  (`v_R cos² θ`). Free, the 2,743 t riverboat would take 19.6 MJ from
  the tanker at 7 kn and 75° (a dent); pinned, 126.9 MJ. Pinned, the bow
  stops where her damage stops (below), and the wharf and her far side
  take the rest: 47 MJ of the 126.9 (`pinnedMJ`; `absorbedFraction`
  0.51). Every other target, and ram mode, is free.

### The aim (2.0, `ramSpec.ts`)

The player chooses the angle and the rammer's speed; everything else is
1.x's physics, unchanged.

- **The angle** (`RamChoice.angleDeg`): degrees between the two courses,
  20° to 160° (`RAM_ANGLE_MIN_DEG`, `RAM_ANGLE_MAX_DEG`), whole degrees
  (`clampRamAngle`; bad input is 90). 90 is square on. Under 90 she comes
  from astern, as the Hawke did (30°): her way along the side partly
  matches the struck ship's. Over 90 she comes from ahead and the two
  ships' way along the side adds up. The scene's `rammerPose` takes any
  angle.
- **The speed** (`RamChoice.speed`): Slow, Half or Full, a share of her
  service speed (`RAM_SPEED_FRACTION`: 0.5, 0.7, 1). Full is 1.x's. The
  shares follow the engine-order telegraph: one large bulk carrier's
  table gives 7.0 kn at slow ahead and 10.0 at half ahead against 11.9 at
  full ahead, loaded (0.59, 0.84) [TK]; full ahead is a manoeuvring speed
  under her full sea speed (the pilot card lists both [ICS]). Against a
  sea speed about 2 kn over full ahead (ours) that is about 0.5 and 0.7.
  Rounded, ours; not tuned to give dents.
- **Missing is the default**: no angle and no speed is 90° at Full, the
  same cached run as spelling them out, and 1.x's runs are unchanged to
  the last bit (`__tests__/ramPinned.test.ts`, nine choices pinned from
  1.47.0 in `ramPinned.json`).
- **The blow's two parts** (`RamDamage.normalMs`, `tangentialMs`): `v_n =
v_R sin θ` closes on her side; it is the only way lost (E = ½ μ v_n²),
  so the energy is symmetric about 90° (60° and 120° lose the same). `v_t
= v_R cos θ − v_T` (+ forward along her) runs along her side and only
  slides the bow: the tear, `|v_t| · 2 · approach / v_R`, capped at 30 m.
- **The gash** (`RamDamage.gashLengthM`): the hole's whole length along
  her side, foremost end to aftmost at any height (`hole.lengthM`): the
  oblique footprint (each bow section's width / sin θ) plus the slide. 0
  for a dent.
- **The rammer** after an angled blow: her crush is `reachM` along her own
  line as before (`crushOpenings`), and her way after keeps what ran
  along the struck side, `v_c sin θ + v_R cos² θ`: the shallower the
  blow, the more way she keeps (the Carpathia into the Titanic: 1.6 m/s
  square on, 5.8 at 30°).

What an aimed blow honestly gives (`__tests__/ramAim.test.ts`, the
explorations behind it in the 2.0 PR):

- **Deepest square on, mostly.** The Fitzgerald into the Titanic
  (steaming): 10.4 m in at 90°, 10.3 at 75°, 6.1 at 45°, 0.9 at 20°, 4.6
  at 135°, 0.7 at 160°. Not every pair: the Stockholm into the Doria goes
  12.5 m in at 75° against 12.3 at 90° (its oblique footprint slides less
  and spends less steel on her shell).
- **A glancing blow into a stopped ship tears a longer, shallower gash.**
  The Concordia into a stopped Lusitania: 40 m along her and 3.2 m in at
  20°, 16 m and 13.4 m (her centreline) square on; it runs along her
  wing bunkers (three wing rooms) instead of into the boiler room behind
  one. A stopped target is mirror-symmetric: from ahead at 150° is from
  astern at 30°, the tear the other way.
- **Not always longer: from astern into a steaming ship it is shorter.**
  The Fitzgerald at 20° nearly keeps pace with the Titanic along her side
  (`v_t` about −1.5 m/s) with an eighth of the square-on energy: 11.5 m
  of gash into one room, against 30 m into three square on. From ahead
  (160°) the slide is fast (`v_t` −15 m/s) but the energy as small: 12
  m. The model does not make a glancing blow long for its own sake.
- **Slow blows** (every pair of the game's ships, 420, hit in her middle,
  steaming, square on): at Slow 352 hole her and 68 dent; at Half 363
  and 57. Every dent is a blow under Minorsky's 32.7 MJ (`holed` false,
  nothing opens on either ship): the Endurance's own blows and every bow
  into her (Half: but the Lusitania's, the Normandie's and the Queen
  Elizabeth's), the American Heritage's light bow into every ship, and at
  Slow the Storstad into the Empress, the Carpathia, the American
  Heritage, the Atlantic Asphalt and the Stockholm, and the Fitzgerald,
  the Carpathia, the Atlantic Asphalt and the Stockholm into the
  American Heritage. A slow liner still holes a liner: the Fitzgerald at
  7 kn puts 154 MJ into the Titanic.
- **Rulings kept** (`energy.ts` header): the slide stays frictionless and
  `TEAR_CAP_M` stays 30 m. Pedersen and Zhang (1998, "On impact mechanics
  in ship collisions", Marine Structures 11) add contact friction: a
  sliding bow's tangential impulse is μ times the normal one, so the
  slide slows and its work is lost too, most at shallow angles and into
  fast targets. Minorsky's line was fitted to the normal energy alone,
  and `EFFECTIVE_PLATE_M` on that: adding the friction work would count
  energy his 26 collisions did not, need a refit, and move every
  square-on blow into a steaming ship (her own way is all tangential).
  Frictionless, the slide is an upper bound and the energy a lower one.
  The cap already binds square on (the Titanic into the Fitzgerald), and
  binds most on blows from ahead, where the two ships' way along the side
  adds up (the Concordia into the steaming Lusitania from 75° on); no source gives a glancing gash another one. Both are
  follow-ups (below).
- **Cost**: a fresh `ramRun` (a new aim) takes about 60–80 ms in jest
  (the Fitzgerald into the Titanic, 141 angles: median 63 ms, max 84;
  the first run of a pair, with her hull and bow built, 78–95 ms), so a
  live preview can recompute as the angle is dragged, best throttled to
  whole degrees (the cache key is whole degrees).

Sources: [TK] Takagi, Tokyo University of Marine Science and Technology,
"Engine orders" (kaiyodai.ac.jp, ime/0008); [ICS] ICS Bridge Procedures
Guide, checklist C1 (pilot card: full sea speed, full, half, slow and
dead slow ahead); Pedersen, P. T. and Zhang, S. (1998), "On impact
mechanics in ship collisions", Marine Structures 11(10), 429–449.

### The sea (2.0, `ramSpec.ts`)

The What if picks where the two ships meet (`RamChoice.sea`, two big
picture buttons next to Moving and Stopped: "Sunny day" and "Foggy
night", `shipwreck-ram-sea-olympic` and `-empress`). The real afternoon
(not a What if) is always the Hawke's sea. The choice is kept in the
save with the aim (`ramAim.sea`, the default never stored).

- **"olympic"** (the default): the Hawke crash's, the Solent off Cowes
  at 12:46 PM, 20 m, the shelter in Cowes Roads. Missing is this sea:
  the same cache key and the same runs as before
  (`__tests__/ramPinned.test.ts`).
- **"empress"**: the Empress's night, fog on the St. Lawrence off
  Pointe-au-Père at 1:55 AM, 40 m, river water (1,020 kg/m³), no
  shelter: she sinks or floats on physics, and a ship that floats waits
  out the night as the Empress's What if does. It was picked because it
  is already a collision story whose scene, marks and camera follow
  whatever rammer the spec carries (`spec.rammer`); the Titanic's sea
  (an iceberg's story) and the rest are not.
- **How**: the struck ship is `specFor(target, sea)` and the rammer
  `specFor(kind, sea)`, with only her damage, her rammer and her way
  changed, as before. The Storstad's own blow (`holdS`, `driftMs`) is not
  carried: ram mode's rammer comes straight in and backs off as in the
  Hawke's sea.
- **The marker** (`RammerSpec.ram`, set by `ramRun`): `isRamSpec` reads
  it, not the story, so a ram run in the Empress's sea is never taken
  for the Storstad crash (`isShipRammerStory` false: no Storstad
  toggles, captions or end card). `sim/run.ts`'s ram shelter rule reads
  the same marker.

Rulings:

- **HMS Hawke or her own ship**: the Hawke crash as it is, whatever sea is
  asked (`ramRun` gives `specFor(target, "olympic")`). The Hawke belongs
  to the Solent, and the Empress's fog with no ship of the game in it is
  the Storstad's own story, which the wreck picker already plays. The sea
  buttons show only with a ship of the game as the rammer.
- **The Empress struck in her own sea** by another ship: her own spec
  with that rammer instead of the Storstad. **The Storstad as the
  rammer**: her own crossover into the story, no rammer of her own. **The
  Storstad into the Empress** there is the real pair aimed the player's
  way; the history note says so.
- **Words** (`story.ts`): the run-in starts in the fog ("Thick fog lies
  on the river in the middle of the night", her stopped to wait or
  steaming on), then the rammer "comes out of the fog" with the aim's
  words; the blow is ram mode's ("Bump! ... bow hits her"); the rest are
  the Storstad crash's river words (the river reaches the bridge, the
  river bed). The end card names the river ("The river there is only
  40 m deep"), and the history note is the Empress's night "instead of
  the Storstad" (or, for the Storstad, "instead of the Empress of
  Ireland"). The help cards are the Storstad crash's (`storstadHelp`);
  the Hawke's sea keeps `collisionHelp`.
- **Sounds**: the Empress's cues are the Olympic's (no Storstad-only
  sound), so nothing changes.
- **Analytics**: none added (`shipwreck_start` and `shipwreck_end` carry
  no rammer or sea).

What it gives (a probe, not pinned; Full, square on, her middle room):
the Storstad into the stopped Empress sinks her in about 25 minutes (the
real one: 14), where in the Hawke's 20 m she settles on the floor; the
Fitzgerald into the Empress sinks her in about 11 minutes; the Titanic
into the Fitzgerald sinks her in 2 minutes (8 in the Hawke's sea); the
Fitzgerald into the Titanic leaves her afloat in both seas; and the
Empress into the Storstad leaves her on the 40 m bed, part of her still
up, where in the Hawke's sea she sinks.

### How far in (R8)

The bow drives in along her own line, decelerating evenly, while she
slides along the struck side at their speed along it (the blow normal to
the side does not change it). The approach stops where the steel damaged
equals R_T (bisection on the approach):

- her side shell over the bow's swept footprint (below);
- each of her decks in the bow's band, the plan the bow sweeps through it
  as deep as it is in at that height;
- each of the rammer's decks in that band, crushed over her bow's plan
  along the whole approach (Minorsky's common collapse);
- times `EFFECTIVE_PLATE_M`. Ruling: the rammer's own side plating is not
  counted (Minorsky's volumes are decks and the struck side).

Depth into her at a height: the distance along the bow's line × sin θ,
less where the bow's front is at that height and her side's inset there
(under a flared quarter her side below stands in and meets the bow
later). It is capped per height at her half-breadth there (a bow never
goes through and out the other side): past that, the approach goes on
and only crushes the rammer's bow, so the energy is never thrown away
and her own flooding grows with it (`reachM`, the whole approach plus her
overhang to the first touch). The approach stops at `APPROACH_MAX_M` (60
m past the first touch, ours) at most; `absorbedFraction` reports how
much of R_T was used (1 in most pairs; under 1 where the approach stops at
the cap: the liners and the Concordia into the Fitzgerald, and the
Normandie into six of the others; below).

A pinned target (the wharf behind her) is the exception: there the bow
stops at the first height its front reaches her centreline, if the energy
has not run out first (`centrelineReach`). Past that her far half is
between the bow and the wharf, and the wharf and her far side take what
is left (`pinnedMJ`), not the rammer's bow. The Atlantic Asphalt into the
American Heritage: 7.5 m on, 7.3 m into her, her own bow crushed 8.3 m
(her fore peak alone; driven on until all 126.9 MJ went into steel, it
was crushed 28 m).

### A weak hull (`ShipSpec.ramHull`, the $1 Yacht's alone)

Minorsky's line is for ships' steel. The $1 Yacht is 22 t of thin
fibreglass, and so light that even the Lexington at 33 knots puts only 3.6
MJ into her: by the line for steel nothing in the game could hole her. So a
hull may carry its own line, `{ holeMJ, mjPerM3 }`, in Minorsky's place:

- `holeMJ` 0.25 (ours, no source): about what she carries herself at 9
  knots, so she breaks at the blow of running into a wall at that speed.
- `mjPerM3` 6 (ours): she tears about eight times as easily as steel. Less
  (steel's 47.2) and a liner only cracks her over the water; much easier
  and any bow at all goes right through her.
- The damage is all hers: the rammer's decks are not counted, and her bow
  is not crushed (`RamDamage.crushM` 0, no openings).

Missing (every other ship, the wooden Vasa and Endurance included, as
before): Minorsky's line, and `crushM` is `reachM`.

### The hole (`openings.ts`, R9)

- The bow's swept footprint: at each height, the stretch along her side
  the bow covered from first touching her there to the stop. The slide
  (the tear, `|v_R cos θ − v_T| · 2 · approach / v_R`, capped at 30 m,
  ours) runs aft when she steams past the bow. A height the bow reaches
  late (a raked stem's forefoot) slides less, so the hole tapers: widest
  at the top.
- At an angle (θ under 90°, the Hawke's 30°) the footprint is oblique:
  each section is its width / sin θ along her side, and the section at
  her side moves along her as the bow goes in.
- Up and down: from her forefoot to her stem top where she has breadth,
  on the struck ship's waterline, clipped to her keel and side's top. Her
  side's top is her sheer, or `ramSideTopZ` where her upperworks stand in
  the blow (the American Heritage: deck 3 over deck 2's house, for the
  Atlantic Asphalt's stem 8.6 m over her keel). Over her hull's top the
  hole opens the upperworks box there (each at its own half-breadth).
- Each room crossed takes the footprint inside its length, as two
  `Opening`s: under her waterline and over it (the sim samples an opening
  at four heights; one tall opening would miss a thin strip under the
  water, as the Concordia's and Poseidon's blows showed). A wing room on
  the struck side takes its stretch; the room inside opens only past the
  wing's inner wall, with the hole the bow cuts in that wall (flat and
  upright: no outer-hull inset).

### The rammer (R10)

Her bow crushed `reachM` aft of her foremost point. Every room it reaches
opens at the crush front, from her bottom to 2 m over her waterline, her
hull's section there, half each side. She runs her own sim in the same
story, no rammer of her own. Her way after the blow (`rammerAfterMs`):
the two share the normal way (a plastic blow between the effective
masses), and she keeps her way along the struck side: `v_c sin θ + v_R
cos² θ`, `v_c = m_R' v_n / (m_R' + m_T')`. Square on that is her share of
the shared way (1.4–7.6 m/s across the pairs, not her service speed and
not 0), losing it with the story's half-life.

### Every number chosen

| Number                | Value           | Why                                                                                    |
| --------------------- | --------------- | -------------------------------------------------------------------------------------- |
| `EFFECTIVE_PLATE_M`   | 10.3 mm         | Fitted: the Stockholm 9.0 m into the Doria (below)                                     |
| `SURGE_ADDED`         | 0.05            | Ours, in the studies' 0.02–0.07                                                        |
| `SWAY_ADDED`          | 0.4             | Minorsky                                                                               |
| `YAW_GYRATION`        | 0.25 L          | Ours: the usual estimate of a ship's yaw radius of gyration                            |
| `TEAR_CAP_M`          | 30 m            | Ours (spec R9)                                                                         |
| `APPROACH_MAX_M`      | 60 m            | Ours: no real bow was crushed half this far (the Stockholm lost about 12 m)            |
| `CRUSH_TOP_M`         | 2 m             | Spec R10                                                                               |
| `MIN_OPENING_M2`      | 0.01 m²         | Ours: a sliver of a room is left out                                                   |
| `BOW_STATIONS`        | 512             | Her hull resampled finer than the sim's 128 (about 0.5 m apart): a bow changes quickly |
| `STEM_MIN_HB_M`       | 0.05 m          | Ours: narrower is a station's stem line, not hull                                      |
| `FOREFOOT_SPAN_M`     | 15 m            | Ours: her forefoot is her lowest bottom over her forward 15 m                          |
| `RAM_ANGLE_DEG`       | 90°             | Spec R6: the default aim, every 1.x blow                                               |
| `RAM_ANGLE_MIN_DEG`   | 20°             | Ours: the aim's shallowest (from astern)                                               |
| `RAM_ANGLE_MAX_DEG`   | 160°            | Ours: the aim's steepest from ahead (mirror of 20°)                                    |
| `RAM_SPEED_FRACTION`  | 0.5, 0.7, 1     | Slow, Half, Full: the telegraph's slow and half ahead [TK], [ICS] (above); ours        |
| `RAM_TARGET_MAX_KN`   | 16 kn           | The story's (R5)                                                                       |
| `RAM_APPROACH_S`      | 30 s            | The story's run-in                                                                     |
| The Hawke's bow decks | 8.4, 5.6, 0.5 m | Ours: forecastle, upper deck at the waist's height, protective deck at the bow         |

### Calibration (R11; `__tests__/energy.test.ts`, stand-ins sourced there)

| Pair                      | Model                                                                              | Band / source                                                                                                     | Result |
| ------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------ |
| Stockholm into the Doria  | p 9.0 m (fitted), tear 21.8 m aft                                                  | 6–12 m (about 30 ft; "nearly 40 ft" [WP-AD])                                                                      | in     |
| Stockholm into the Doria  | 24.2 m along her side; 24.2 m at the top, 13.3 m at the bottom; 130 m² under water | 8–25 m, top wider than bottom, under the water (raked prow, fuel tanks torn below the waterline [WP-AD]); checked | in     |
| Storstad into the Empress | 42.5 m² under water, 13.2 m tall                                                   | 20–50 m² (the inquiry: 350 ft², 32.5 m²; 46 ft); checked                                                          | in     |
| Hawke into the Olympic    | 24.4 m², 6.0 m tall (12.2–18.2 m over her keel), aft-peak only, p 1.5 m            | 7–42 m² (0.5–3× the real 15 × 10 ft, 13.9 m² [WB]), 1.5–8 m tall, aft-peak/tunnel-2 only; checked                 | in     |

The Doria's top and bottom widths: some accounts give about 40 ft at the
top tapering to about 7 ft at the bottom; [WP-AD] does not, so the band
is ours around them. The model's hole is longer (the tear while she
steamed on at 21.8 kn) and its area (327 m²) is the footprint's, not a
measured one.

Against the measured V (1.45; `ships/doria.ts`, R3): the V is 15.24 m
(50 ft) wide at her Upper Deck, tapering to a point under the water,
123 m² with about 24 m² under the water. The Stockholm's own ram run
into the real Doria (`sim/__tests__/stockholm.test.ts`) crushes her bow
12.9 m and gives 227 m², 48.7 m² of it under the water, 27 m long, 4.2–18.2
m over the Doria's keel, dragged aft into her boiler and generator rooms
by the Doria's 21.8 knots (with the Doria stopped: 167 m², 54 m² under the
water, into her tanks). The model's hole is about twice the V and twice
its share under water: her real night keeps the measured V, never the
model's hole.

The Hawke's blow at 30° near the Olympic's stern: the hit is 117 m aft
of her centre of mass (r ≈ 1.8 k), so her yaw leaves her a quarter of her
effective mass there (÷ 4.25), and the energy is 50 MJ (R_T 0.36 m³; 66
MJ without the yaw). Her high stem meets the Olympic's flared quarter first; the
model's hole is all over the Olympic's waterline (her ram, 3 m down,
meets her cut-up quarter only after the stem has used the energy). The
real hole flooded two rooms; her real afternoon keeps its calibrated
holes and never uses this model (her trim does not depend on their
area).

### Stopped ships rarely sink (2.0)

Stopped, the struck ship floats far more often than steaming: over every
pair (462, default hit, square on, Full), 92 stopped targets end not
afloat against 215 steaming. That is honest physics, not a bug:

- **The same energy.** Square on, her own way is along her length, at
  right angles to the blow: Minorsky's energy is the rammer's alone,
  the same whether she steams or not (the Fitzgerald into the Titanic,
  617 MJ both ways; the Titanic into the Poseidon, 1,820 MJ).
- **No slide, no gash.** The tear along her side is `(v_R cos θ − v_T)·t`:
  square on and stopped it is 0, so the hole is only the bow's own
  footprint (8–16 m), where her 16 knots drag it aft into a long gash
  (20–36 m). Over every pair the hole under the water averages 43 m²
  stopped against 159 m² steaming, and floods 1.7 rooms (a mid-room hit:
  one room and its wing) against 3.2. The Titanic into the Poseidon:
  53 m² into two rooms stopped, 267 m² into six steaming.
- **History agrees.** The Empress, nearly stopped, took a punch: about
  32.5 m² (350 sq ft, the inquiry). The Doria, steaming, took a long
  gash dragged aft by her way.
- Contact friction (Pedersen and Zhang 1998) adds energy only while the
  ships slide, so it would not hole a stopped ship more either.

**What was wrong (fixed in 2.0): the shelter rule.** The collision
story ends a whole, floating ship "floated" at Cowes Roads at 40 minutes,
which fits the Olympic's two small holes but called ram targets afloat
while they were still filling fast: the stopped Lusitania, from every
bow, had about 43,340 t aboard, a 19° list and 6,350 t more in the last
five minutes. Now a ram run's struck ship makes shelter only once her
water has stopped rising (`steady`, or her averaged inflow under
`STEADY_INFLOW_M3S`), or once she is already lost in this table's terms
(on the floor or rolled past 90°, as before); otherwise the run goes on
(`ramShelterHolds` in `sim/run.ts`). The Olympic's real afternoon, the
rammer's own run and every other story are unchanged. It moved 59 fates,
every one afloat to **floor**:

- **Steaming (30):** the Poseidon from every bow but the Carpathia's,
  the Storstad's, the Heritage's and the Endurance's (on the floor by
  46–72 minutes, 75,000–120,000 t); the Wonder from every bow but the
  Lusitania's, the Empress's, the Storstad's, the Carpathia's, the
  Heritage's, the Doria's, the Stockholm's and the Endurance's (about
  150 t more every five minutes at 40; on the floor by 84–116 minutes,
  about 50,000 t, list 28°); the Icon class from the Atlantic Asphalt
  (about 58,000 t, list 26°, by 115 minutes); the Lusitania from the
  Heritage.
- **Stopped (29):** the Lusitania from every bow that holes her (on the
  floor by 50 minutes, about 59,500 t); the Poseidon from the Fitzgerald,
  the Icon class, the Wonder, the Triumph, the Arizona and the Atlantic
  Asphalt; the Wonder from the Icon class.

**What was wrong (fixed in 1.52.2): "stayed afloat" while still
filling.** The 2.0 rule above runs a filling struck ship on, but when the
night itself ended first (or in the Empress's river, which has no
shelter) the sim still ended her `floated`, and the end card said she
stayed afloat. Now the run's end applies the same test
(`ramShelterHolds`): a struck ship still filling then is marked
(`SimTrack.stillFilling`), her fate is "filling", and her card says water
was still pouring in when time ran out (her recorded ending stays
`floated`: she was still afloat). It moved 2 fates, both afloat to
**filling**: the Icon class (the Icon and the Legend) into the Normandie
(about 17,100 t aboard, list 1°).

### Every pair (`__tests__/ramPairs.test.ts`, the sims lane)

Default hit (her middle compartment, starboard, square on, steaming),
all 552 pairs (every ship in `SHIP_IDS` both ways; the 78 with the Doria or the Stockholm take about 140 s). Fates are the end card's (`ramFate`,
`fate.ts`): "sank" (any end but floating), "floor" (the
sim ends her `floated` at the shelter but she broke, or both ends landed,
or an end landed with its deck under: sunk onto the 20 m floor),
"capsized" (the sim ends her `floated` but rolled past 90°: keel up or
on her side, held up by the air in her decks; 1.39), "filling" (the
struck ship afloat when the night ended, her water still rising; 1.52.2),
"afloat" (the rest). Water aboard at the end in brackets; reach is the rammer's
crush (m), the hole's area and its part under water (m²).

| Rammer     | Struck ship | p (m)    | Reach (m) | Hole (m²), under | The struck ship                                                                                                                                                                                                                | The rammer                       |
| ---------- | ----------- | -------- | --------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------- |
| titanic    | olympic     | 14.1     | 20.0      | 610, 286         | afloat, steady (14614 t)                                                                                                                                                                                                       | afloat (991 t)                   |
| titanic    | lusitania   | 13.4     | 20.3      | 1084, 278        | **floor** (72731 t)                                                                                                                                                                                                            | afloat (994 t)                   |
| titanic    | fitzgerald  | 11.4     | 56.7      | 748, 266         | **sank** at 8 min                                                                                                                                                                                                              | afloat (6107 t)                  |
| titanic    | carpathia   | 9.8      | 19.0      | 495, 194         | afloat (5986 t)                                                                                                                                                                                                                | afloat (994 t)                   |
| titanic    | britannic   | 14.3     | 22.1      | 1202, 294        | afloat (15213 t, list 6.4°)                                                                                                                                                                                                    | afloat (994 t)                   |
| titanic    | concordia   | 17.8     | 19.2      | 621, 233         | afloat, steady (11578 t)                                                                                                                                                                                                       | afloat (993 t)                   |
| titanic    | poseidon    | 18.0     | 43.1      | 1109, 267        | **floor** (118725 t, list 4.8°)                                                                                                                                                                                                | afloat (2733 t)                  |
| olympic    | (any)       |          |           |                  | as the Titanic (her copy)                                                                                                                                                                                                      | as the Titanic                   |
| lusitania  | titanic     | 14.1     | 28.5      | 609, 284         | afloat (14616 t)                                                                                                                                                                                                               | afloat (1029 t)                  |
| lusitania  | fitzgerald  | 11.4     | 61.4      | 743, 264         | **sank** at 8 min (R_T 65%)                                                                                                                                                                                                    | afloat (4838 t)                  |
| lusitania  | carpathia   | 9.8      | 26.3      | 570, 232         | **floor** (30489 t)                                                                                                                                                                                                            | afloat (1029 t)                  |
| lusitania  | britannic   | 14.3     | 29.5      | 1182, 286        | afloat (15177 t, list 6.3°)                                                                                                                                                                                                    | afloat (1029 t)                  |
| lusitania  | concordia   | 17.8     | 26.0      | 634, 249         | afloat, steady (11579 t)                                                                                                                                                                                                       | afloat (1029 t)                  |
| lusitania  | poseidon    | 18.0     | 58.9      | 1115, 269        | **floor** (78967 t, list 19.2°)                                                                                                                                                                                                | afloat (4838 t)                  |
| fitzgerald | titanic     | 10.4     | 10.4      | 337, 210         | afloat, steady (14617 t)                                                                                                                                                                                                       | afloat (1564 t)                  |
| fitzgerald | lusitania   | 10.3     | 10.3      | 576, 208         | **floor** (72734 t)                                                                                                                                                                                                            | afloat (1564 t)                  |
| fitzgerald | carpathia   | 9.1      | 9.1       | 332, 156         | afloat (5989 t)                                                                                                                                                                                                                | afloat (1564 t)                  |
| fitzgerald | britannic   | 11.0     | 11.0      | 700, 224         | afloat (15218 t, list 6.7°)                                                                                                                                                                                                    | afloat (1564 t)                  |
| fitzgerald | concordia   | 11.4     | 11.4      | 359, 220         | afloat, steady (11577 t)                                                                                                                                                                                                       | afloat (1565 t)                  |
| fitzgerald | poseidon    | 18.0     | 31.1      | 899, 306         | **floor** (118978 t, list 4.8°)                                                                                                                                                                                                | afloat (6654 t)                  |
| carpathia  | titanic     | 7.6      | 7.6       | 287, 121         | afloat, steady (7311 t)                                                                                                                                                                                                        | afloat (99 t)                    |
| carpathia  | lusitania   | 7.6      | 7.6       | 443, 120         | **floor** (72730 t)                                                                                                                                                                                                            | afloat (98 t)                    |
| carpathia  | fitzgerald  | 10.9     | 11.7      | 462, 176         | **sank** at 7 min                                                                                                                                                                                                              | afloat (2294 t)                  |
| carpathia  | britannic   | 7.7      | 7.7       | 563, 124         | afloat (7658 t, list 5.1°)                                                                                                                                                                                                     | afloat (99 t)                    |
| carpathia  | concordia   | 7.7      | 7.7       | 287, 119         | afloat, steady (6132 t)                                                                                                                                                                                                        | afloat (99 t)                    |
| carpathia  | poseidon    | 10.7     | 10.7      | 678, 177         | afloat (7217 t, list 13.1°)                                                                                                                                                                                                    | afloat (2294 t)                  |
| britannic  | (any)       |          |           |                  | as the Titanic, but the Carpathia **floor** (30488 t)                                                                                                                                                                          | as the Titanic                   |
| concordia  | titanic     | 14.1     | 41.5      | 343, 13          | afloat, steady (33 t)                                                                                                                                                                                                          | afloat (2147 t)                  |
| concordia  | lusitania   | 13.4     | 37.6      | 576, 13          | **floor** (72732 t)                                                                                                                                                                                                            | afloat (611 t)                   |
| concordia  | fitzgerald  | 11.4     | 74.7      | 261, 16          | **sank** at 8 min (R_T 87%)                                                                                                                                                                                                    | afloat (9569 t)                  |
| concordia  | carpathia   | 9.8      | 40.8      | 289, 13          | **floor** (30489 t)                                                                                                                                                                                                            | afloat (2146 t)                  |
| concordia  | britannic   | 14.3     | 43.0      | 651, 14          | afloat (15228 t, list 6.6°)                                                                                                                                                                                                    | afloat (2146 t)                  |
| concordia  | poseidon    | 18.0     | 49.2      | 627, 15          | **floor** (118116 t, list 5.0°)                                                                                                                                                                                                | afloat (2146 t)                  |
| poseidon   | titanic     | 14.1     | 45.2      | 347, 34          | afloat (623 t, list 4.8°)                                                                                                                                                                                                      | afloat (1786 t)                  |
| poseidon   | lusitania   | 13.4     | 43.2      | 655, 33          | **floor** (72730 t)                                                                                                                                                                                                            | afloat (1786 t)                  |
| poseidon   | fitzgerald  | 11.4     | 70.3      | 310, 38          | **sank** at 7 min (R_T 18%)                                                                                                                                                                                                    | afloat (2464 t)                  |
| poseidon   | carpathia   | 9.8      | 40.6      | 328, 33          | **floor** (30489 t)                                                                                                                                                                                                            | afloat (1787 t)                  |
| poseidon   | britannic   | 14.3     | 51.9      | 705, 35          | afloat (15228 t, list 6.6°)                                                                                                                                                                                                    | afloat (2464 t)                  |
| poseidon   | concordia   | 17.8     | 40.5      | 348, 34          | afloat, steady (7897 t)                                                                                                                                                                                                        | afloat (1786 t)                  |
| normandie  | titanic     | 14.1     | 65.1      | 584, 247         | afloat (14620 t, list 1.2°; R_T 88%)                                                                                                                                                                                           | afloat (8522 t)                  |
| normandie  | lusitania   | 13.4     | 64.7      | 1080, 247        | **floor** (72732 t)                                                                                                                                                                                                            | afloat (8521 t)                  |
| normandie  | fitzgerald  | 11.4     | 67.7      | 710, 249         | **sank** at 8 min (R_T 48%)                                                                                                                                                                                                    | afloat (8521 t)                  |
| normandie  | carpathia   | 9.8      | 57.8      | 605, 241         | **floor** (30489 t)                                                                                                                                                                                                            | afloat (3777 t)                  |
| normandie  | britannic   | 14.3     | 65.2      | 1130, 248        | afloat (15218 t, list 6.7°; R_T 86%)                                                                                                                                                                                           | afloat (8521 t)                  |
| normandie  | concordia   | 17.8     | 58.0      | 658, 247         | afloat, steady (11577 t)                                                                                                                                                                                                       | afloat (3778 t)                  |
| normandie  | poseidon    | 18.0     | 65.4      | 1088, 252        | **floor** (117174 t, list 5.2°)                                                                                                                                                                                                | afloat (8520 t)                  |
| normandie  | icon        | 24.2     | 65.4      | 1132, 260        | **floor** (82190 t, list 24.1°; R_T 56%)                                                                                                                                                                                       | afloat (8523 t)                  |
| (any)      | normandie   |          | 8.0–48.9  | 285–685, 12–294  | afloat from every bow (13043–15124 t, list under 2°) but the Icon class's: **filling** (17120 t, list 1.0°, 1.52.2)                                                                                                            | afloat                           |
| arizona    | titanic     | 14.1     | 19.4      | 511, 295         | afloat (14615 t, list 1.2°)                                                                                                                                                                                                    | afloat (2711 t)                  |
| arizona    | lusitania   | 13.4     | 18.6      | 914, 282         | **floor** (72730 t)                                                                                                                                                                                                            | afloat (2707 t)                  |
| arizona    | fitzgerald  | 11.4     | 30.6      | 799, 293         | **sank** at 8 min                                                                                                                                                                                                              | **sank** at 14 min (rolled over) |
| arizona    | carpathia   | 9.8      | 16.2      | 461, 195         | **floor** (30488 t)                                                                                                                                                                                                            | afloat (2709 t)                  |
| arizona    | britannic   | 14.3     | 19.0      | 997, 291         | afloat (15220 t, list 6.5°)                                                                                                                                                                                                    | afloat (2711 t)                  |
| arizona    | concordia   | 17.8     | 19.6      | 490, 267         | afloat, steady (15778 t)                                                                                                                                                                                                       | afloat (2708 t)                  |
| arizona    | poseidon    | 18.0     | 34.3      | 1013, 306        | **floor** (118417 t, list 4.9°)                                                                                                                                                                                                | **sank** at 13 min (rolled over) |
| arizona    | icon        | 24.2     | 39.2      | 1105, 351        | **floor** (128398 t, list 13.3°)                                                                                                                                                                                               | **sank** at 13 min (rolled over) |
| arizona    | normandie   | 17.9     | 20.5      | 514, 289         | afloat (22777 t, list 3.4°)                                                                                                                                                                                                    | afloat (2712 t)                  |
| (any)      | arizona     | 16.2     | 9.3–74.2  | 146–445, 17–304  | **sank**, rolled over, at 5–30 min from every bow but the Lusitania's and the Concordia's (afloat, steady, about 13,860 t); R_T 53–75% from the Poseidon, the Icon and the Normandie                                           | afloat                           |
| empress    | titanic     | 11.1     | 11.1      | 344, 159         | afloat, steady (14616 t, list 1.2°)                                                                                                                                                                                            | afloat (763 t)                   |
| empress    | olympic     |          |           |                  | as the Titanic                                                                                                                                                                                                                 | as the Titanic                   |
| empress    | lusitania   | 10.9     | 10.9      | 600, 158         | **floor** (72731 t)                                                                                                                                                                                                            | afloat (167 t)                   |
| empress    | storstad    | 8.9      | 16.5      | 213, 145         | **sank** at 8 min                                                                                                                                                                                                              | afloat (763 t)                   |
| empress    | fitzgerald  | 11.4     | 17.9      | 619, 229         | **sank** at 8 min                                                                                                                                                                                                              | afloat (763 t)                   |
| empress    | carpathia   | 9.6      | 9.7       | 349, 119         | afloat (5989 t, list 0.7°)                                                                                                                                                                                                     | afloat (166 t)                   |
| empress    | britannic   | 11.4     | 11.4      | 694, 165         | afloat (15206 t, list 6.5°)                                                                                                                                                                                                    | afloat (762 t)                   |
| empress    | concordia   | 11.6     | 11.6      | 355, 161         | afloat, steady (11577 t)                                                                                                                                                                                                       | afloat (763 t)                   |
| empress    | poseidon    | 17.2     | 17.2      | 960, 248         | **floor** (75266 t, list 21.1°)                                                                                                                                                                                                | afloat (763 t)                   |
| empress    | icon        | 19.1     | 19.1      | 968, 256         | afloat (17812 t, list 13.1°)                                                                                                                                                                                                   | afloat (763 t)                   |
| empress    | normandie   | 11.5     | 11.5      | 347, 155         | afloat (14411 t, list 0.5°)                                                                                                                                                                                                    | afloat (763 t)                   |
| empress    | arizona     | 11.2     | 12.6      | 249, 166         | **sank** at 10 min, list 180°                                                                                                                                                                                                  | afloat (763 t)                   |
| (any)      | empress     | 3.1–10.0 | 3.1–55.4  | 150–635, 13–248  | **floor** from every bow (36,800–37,700 t)                                                                                                                                                                                     | afloat (99–4270 t)               |
| storstad   | titanic     | 3.9      | 3.9       | 157, 77          | afloat, steady (7312 t, list 1.6°)                                                                                                                                                                                             | afloat (129 t)                   |
| storstad   | olympic     |          |           |                  | as the Titanic                                                                                                                                                                                                                 | as the Titanic                   |
| storstad   | lusitania   | 3.8      | 3.8       | 156, 76          | **floor** (72734 t)                                                                                                                                                                                                            | afloat (129 t)                   |
| storstad   | empress     | 3.1      | 3.1       | 150, 55          | **floor** (36772 t)                                                                                                                                                                                                            | afloat (129 t)                   |
| storstad   | fitzgerald  | 5.0      | 5.2       | 181, 102         | **sank** at 10 min                                                                                                                                                                                                             | afloat (129 t)                   |
| storstad   | carpathia   | 3.3      | 3.3       | 155, 54          | afloat (5991 t, list 0.7°)                                                                                                                                                                                                     | afloat (129 t)                   |
| storstad   | britannic   | 3.9      | 3.9       | 290, 79          | afloat (7657 t, list 5.1°)                                                                                                                                                                                                     | afloat (129 t)                   |
| storstad   | concordia   | 3.9      | 3.9       | 157, 76          | afloat, steady (6115 t)                                                                                                                                                                                                        | afloat (128 t)                   |
| storstad   | poseidon    | 5.4      | 5.4       | 238, 114         | afloat, steady (4611 t, list 12.9°)                                                                                                                                                                                            | afloat (129 t)                   |
| storstad   | icon        | 6.2      | 6.2       | 275, 140         | afloat, steady (10312 t, list 12.3°)                                                                                                                                                                                           | afloat, steady (129 t)           |
| storstad   | normandie   | 4.2      | 4.2       | 154, 66          | afloat (14410 t, list 0.5°)                                                                                                                                                                                                    | afloat, steady (129 t)           |
| storstad   | arizona     | 3.9      | 4.8       | 127, 78          | **sank** at 28 min, list 180°                                                                                                                                                                                                  | afloat, steady (129 t)           |
| (any)      | storstad    | 8.9      | 10.1–70.5 | 124–372, 15–250  | **sank** at 5–9 min from every bow (12,229 t)                                                                                                                                                                                  | afloat (763–8522 t)              |
| heritage   | titanic     | 3.5      | 3.5       | 22, 5            | afloat (738 t, list 2.5°)                                                                                                                                                                                                      | afloat, steady (32 t)            |
| heritage   | olympic     |          |           |                  | as the Titanic                                                                                                                                                                                                                 | as the Titanic                   |
| heritage   | lusitania   | 2.4      | 2.4       | 14, 1            | **floor** (59051 t, list 0.5°)                                                                                                                                                                                                 | afloat, steady (0 t)             |
| heritage   | empress     | 3.1      | 3.1       | 24, 3            | **floor** (36561 t)                                                                                                                                                                                                            | afloat, steady (32 t)            |
| heritage   | storstad    | 2.3      | 2.3       | 11, 1            | afloat, steady (2043 t)                                                                                                                                                                                                        | afloat, steady (0 t)             |
| heritage   | fitzgerald  | 2.5      | 2.5       | 13, 1            | afloat, steady (0 t)                                                                                                                                                                                                           | afloat, steady (32 t)            |
| heritage   | carpathia   | 3.2      | 3.2       | 25, 3            | afloat (5990 t)                                                                                                                                                                                                                | afloat, steady (32 t)            |
| heritage   | britannic   | 2.5      | 2.5       | 24, 2            | afloat (6692 t, list 5.4°)                                                                                                                                                                                                     | afloat, steady (32 t)            |
| heritage   | concordia   | 2.8      | 2.8       | 17, 3            | afloat, steady (6114 t)                                                                                                                                                                                                        | afloat, steady (32 t)            |
| heritage   | poseidon    | 3.6      | 3.6       | 23, 5            | afloat, steady (2170 t, list 12.5°)                                                                                                                                                                                            | afloat, steady (32 t)            |
| heritage   | icon        | 3.7      | 3.7       | 23, 6            | afloat (3492 t, list 11.3°)                                                                                                                                                                                                    | afloat, steady (32 t)            |
| heritage   | asphalt     | 3.3      | 3.3       | 25, 4            | afloat (24 t)                                                                                                                                                                                                                  | afloat, steady (32 t)            |
| heritage   | normandie   | 2.5      | 2.5       | 14, 2            | afloat (510 t)                                                                                                                                                                                                                 | afloat, steady (32 t)            |
| heritage   | arizona     | 2.4      | 2.9       | 15, 3            | afloat, steady (4738 t)                                                                                                                                                                                                        | afloat, steady (32 t)            |
| asphalt    | titanic     | 8.1      | 8.1       | 252, 116         | afloat, steady (14615 t, list 1.2°)                                                                                                                                                                                            | afloat, steady (381 t)           |
| asphalt    | olympic     |          |           |                  | as the Titanic                                                                                                                                                                                                                 | as the Titanic                   |
| asphalt    | lusitania   | 7.8      | 7.8       | 383, 111         | **floor** (72732 t)                                                                                                                                                                                                            | afloat, steady (381 t)           |
| asphalt    | empress     | 6.5      | 6.5       | 300, 90          | **floor** (37711 t)                                                                                                                                                                                                            | afloat, steady (381 t)           |
| asphalt    | storstad    | 8.9      | 10.6      | 175, 111         | **sank** at 9 min (12229 t)                                                                                                                                                                                                    | afloat (380 t)                   |
| asphalt    | fitzgerald  | 11.4     | 13.1      | 531, 194         | **sank** at 7 min (43845 t)                                                                                                                                                                                                    | afloat (381 t)                   |
| asphalt    | carpathia   | 7.1      | 7.1       | 264, 88          | afloat (5991 t)                                                                                                                                                                                                                | afloat, steady (381 t)           |
| asphalt    | britannic   | 7.8      | 7.8       | 458, 110         | afloat (15228 t, list 6.6°)                                                                                                                                                                                                    | afloat, steady (381 t)           |
| asphalt    | concordia   | 8.4      | 8.4       | 261, 121         | afloat, steady (11576 t)                                                                                                                                                                                                       | afloat, steady (381 t)           |
| asphalt    | poseidon    | 12.0     | 12.0      | 664, 195         | **floor** (84440 t, list 16.8°)                                                                                                                                                                                                | afloat (380 t)                   |
| asphalt    | icon        | 13.4     | 13.4      | 686, 208         | **floor** (58018 t, list 26.3°)                                                                                                                                                                                                | afloat (381 t)                   |
| asphalt    | heritage    | 3.7      | 4.4       | 56, 18           | **capsized** (14233 t, list 180°: keel up)                                                                                                                                                                                     | afloat, steady (381 t)           |
| asphalt    | normandie   | 8.5      | 8.5       | 259, 116         | afloat (14414 t)                                                                                                                                                                                                               | afloat, steady (381 t)           |
| asphalt    | arizona     | 8.0      | 9.0       | 201, 121         | **sank** at 10 min (52170 t, list 180.0°)                                                                                                                                                                                      | afloat, steady (380 t)           |
| (any)      | heritage    | 1.0–8.0  | 1.7–27.3  | 14–169, 3–39     | **capsized** from every bow: keel up, about 13,600–14,300 t, from every bow, the Storstad's 1 m blow too (her passage doors ajar carry the water on, and her deck 2 house stands in the blow); R_T used in full from every bow | afloat (98–5630 t)               |
| (any)      | asphalt     | 4.6–11.8 | 4.6–66.5  | 256–926, 15–226  | afloat from every bow, list 0.3° at most (6,280–21,490 t; 24 t from the American Heritage); R_T 85–96% from the Poseidon, the Icon and the Normandie                                                                           | afloat (32–8522 t)               |

(The Olympic's rows are the Titanic's exactly, the Britannic's within a
few per cent; the Legend of the Seas's (1.40, the Icon's sister in steel)
are the Icon's exactly, and the two sisters into each other floor the
struck one (139,665 t, list 10.8°, R_T 70%) and float the rammer home; the
test prints every row with `RAM_TABLE=1`.)

The Wonder of the Seas (1.40, about 100,000 t at 22 knots) in ram mode,
from `RAM_TABLE=1` (crush, approach, hole and R_T used):

| Rammer → target     | Crush, approach (m) | R_T used | Struck ship                                                                                                                                                                                                                                    | Rammer                                 |
| ------------------- | ------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| (any) → wonder      | 3.7–23.7, 3.7–63.6  | 49–100%  | **floor** (about 50,300 t, list 28°) from every big bow (2.0: the shelter waits for her water); afloat (3,400–22,000 t) from the Lusitania, the Empress, the Storstad, the Carpathia, the Heritage, the Doria, the Stockholm and the Endurance | afloat; the Arizona **sank** at 13 min |
| wonder → titanic    | 14.1, 61.2          | 70%      | afloat (14,617 t, list 1.2°)                                                                                                                                                                                                                   | afloat (5,668 t)                       |
| wonder → lusitania  | 13.4, 61.5          | 73%      | **floor** (72,732 t)                                                                                                                                                                                                                           | afloat                                 |
| wonder → empress    | 10.0, 62.5          | 93%      | **floor** (37,711 t)                                                                                                                                                                                                                           | afloat                                 |
| wonder → storstad   | 8.9, 63.7           | 55%      | **sank** at 5 min                                                                                                                                                                                                                              | afloat                                 |
| wonder → fitzgerald | 11.4, 63.6          | 26%      | **sank** at 8 min                                                                                                                                                                                                                              | afloat                                 |
| wonder → carpathia  | 9.8, 62.2           | 88%      | **floor** (30,488 t)                                                                                                                                                                                                                           | afloat                                 |
| wonder → icon       | 24.2, 61.5          | 31%      | **floor** (139,444 t, list 10.9°)                                                                                                                                                                                                              | afloat                                 |
| wonder → heritage   | 8.0, 15.2           | 100%     | **capsized** (keel up)                                                                                                                                                                                                                         | afloat (1,021 t)                       |
| wonder → (rest)     | 11.8–18.0, 31.9–65  | 33–100%  | afloat (11,600–84,000 t)                                                                                                                                                                                                                       | afloat (4,200–5,700 t)                 |

The Queen Elizabeth (1.47, about 83,000 t at 28.5 knots) as the rammer
(added in 2.0, from `RAM_TABLE=1`: 1.47 left her out of the table). Her
blow outruns the approach limit (R_T 54–99% used) into all but the
Lusitania, the Empress, the Carpathia, the Concordia, the Heritage, the
Normandie, the Endurance, the Doria and the Stockholm; her own crushed
bow floods 5,000–10,000 t and she floats home from every blow:

| Struck ship                       | Crush (m) | Struck ship's fate                                   |
| --------------------------------- | --------- | ---------------------------------------------------- |
| the Storstad, the Stockholm       | 66–69     | **sank** at 5 min                                    |
| the Fitzgerald                    | 69.1      | **sank** at 8 min (R_T 54%)                          |
| the Arizona                       | 70.6      | **sank** at 10 min, rolled over                      |
| the Endurance                     | 19.7      | **sank** at 17 min                                   |
| the Heritage                      | 27.1      | **capsized** (keel up)                               |
| the Lusitania, Empress, Carpathia | 52–65     | **floor** (30,500–72,700 t)                          |
| the Icon class, Poseidon, Wonder  | 65–67     | **floor** (50,300–119,300 t)                         |
| the rest                          | 38–68     | afloat (13,500–21,500 t; the Britannic listing 6.1°) |

Her bow is raked and flared, its foremost point (her stem's top) 13 m
over her waterline: it goes through to the struck ship's centreline and
on to `APPROACH_MAX_M` before using the whole of R_T into every ship but
the Concordia, the Normandie and the Heritage, and the Poseidon's, the
Icon class's and the Normandie's bows into her reach it too: those 17
pairs join `LIMITED`. Her Icon-class cousins (the Legend's rows are the
Icon's) settle on the floor from her blow. No other pair's row changed.

The Carnival Triumph (1.43, about 54,000 t at 21 knots) in ram mode,
from `RAM_TABLE=1`:

| Rammer → target      | Crush (m) | R_T used | Struck ship                                     | Rammer                 |
| -------------------- | --------- | -------- | ----------------------------------------------- | ---------------------- |
| (any) → triumph      | 3.6–17.8  | 44–100%  | afloat from every bow (6,400–14,300 t, level)   | afloat (32–8,500 t)    |
| triumph → lusitania  | 13.4      | 100%     | **floor** (72,733 t)                            | afloat (2,013 t)       |
| triumph → empress    | 10.0      | 100%     | **floor** (37,692 t)                            | afloat                 |
| triumph → storstad   | 8.9       | 100%     | **sank** at 6 min                               | afloat (43,511 t)      |
| triumph → fitzgerald | 11.4      | 51%      | **sank** at 8 min                               | afloat (43,509 t)      |
| triumph → carpathia  | 9.8       | 100%     | **floor** (30,489 t)                            | afloat                 |
| triumph → icon       | 24.2      | 88%      | **floor** (137,017 t, list 11.4°)               | afloat (4,820 t)       |
| triumph → arizona    | 16.2      | 67%      | **sank** at 14 min (keel up)                    | afloat (43,511 t)      |
| triumph → heritage   | 7.0       | 100%     | afloat, upright: the hole is all over the water | afloat (0 t)           |
| triumph → (rest)     | 11.8–18.0 | 73–100%  | afloat (33–82,500 t, list up to 22°)            | afloat (2,000–4,800 t) |

Her flared bow reaches `APPROACH_MAX_M` into the Fitzgerald, the Icon
class, the Wonder and the Arizona, and the Poseidon's, the Icon class's,
the Wonder's and the Normandie's bows into her do too: those 10 pairs
join `LIMITED`. No other pair's row changed.

The Endurance (1.44, 617 t of wood at 10.2 knots) in ram mode, from
`RAM_TABLE=1`:

| Rammer → target                                                | Crush (m) | Under water (m²) | Struck ship                   | Rammer               |
| -------------------------------------------------------------- | --------- | ---------------- | ----------------------------- | -------------------- |
| endurance → (any)                                              | 0         | 0                | afloat, not holed             | afloat, not holed    |
| storstad, carpathia, fitzgerald, heritage, asphalt → endurance | 0         | 0                | afloat, not holed             | afloat               |
| empress → endurance                                            | 0.8       | 2                | afloat (112 t)                | afloat (168 t)       |
| (the other 12) → endurance                                     | 2.0–3.8   | 1–29             | **sank** at 17–18 min (728 t) | afloat (235–1,041 t) |

A blow's energy under Minorsky's threshold (`damagedSteelM3`, 32.7 MJ)
damages no steel: her own blow at 10 knots is under it into every ship,
and so are the slow, light rammers' into her (the collision's energy
goes with the smaller of the two masses, and hers is 617 t). Those 23
pairs are `NOT_HOLED` (both ships float on, nothing opens). Every other
bow holes her and she sinks, but for the Empress's shallow 0.8 m crush.
Her timber sides are steel to the ram model (a follow-up). No other
pair's row changed.

The Andrea Doria (1.45, about 30,000 t at 23 knots) and the Stockholm
(about 15,300 t at 17 knots), from `RAM_TABLE=1` (p is the depth into
the struck ship):

| Rammer → target                                     | p (m)     | R_T used | Struck ship                                    | Rammer                 |
| --------------------------------------------------- | --------- | -------- | ---------------------------------------------- | ---------------------- |
| (any) → doria                                       | 3.4–13.8  | 96–100%  | afloat from every bow (13,350–13,670 t, level) | afloat (32–5,665 t)    |
| heritage → doria                                    | 2.6       | 100%     | afloat (5,465 t)                               | afloat                 |
| endurance → doria, stockholm; stockholm → endurance | 0         |          | afloat, not holed                              | afloat                 |
| (any) → stockholm                                   | 7.3–10.5  | 34–100%  | **sank** at 5–6 min (29,675 t)                 | afloat (99–43,512 t)   |
| storstad, heritage → stockholm                      | 2.9–3.3   | 100%     | afloat (3,980 t)                               | afloat                 |
| doria → lusitania, empress, carpathia               | 9.8–13.4  | 100%     | **floor**                                      | afloat (414–420 t)     |
| doria → poseidon, icon, legend                      | 18–24.2   | 100%     | **floor** (list 22–24°)                        | afloat (1,810 t)       |
| doria → storstad, fitzgerald, stockholm             | 8.9–11.4  | 100%     | **sank** at 5–8 min                            | afloat (1,808–4,996 t) |
| doria → arizona                                     | 16.2      | 100%     | **sank** at 10 min (keel up)                   | afloat (1,813 t)       |
| doria → endurance                                   | 3.8       | 100%     | **sank** at 17 min                             | afloat (75 t)          |
| doria → heritage                                    | 8.0       | 100%     | **capsized**                                   | afloat (420 t)         |
| doria → (rest)                                      | 11.8–23.7 | 100%     | afloat (11,580–21,970 t, list up to 22°)       | afloat (409–4,993 t)   |
| stockholm → lusitania, empress                      | 10–13.1   | 100%     | **floor**                                      | afloat (53–73 t)       |
| stockholm → storstad, fitzgerald                    | 8.9–11.4  | 100%     | **sank** at 5–8 min                            | afloat (1,388 t)       |
| stockholm → arizona                                 | 11.6      | 100%     | **sank** at 10 min (keel up)                   | afloat (1,389 t)       |
| stockholm → heritage                                | 6.3       | 100%     | **capsized**                                   | afloat (70 t)          |
| stockholm → (rest)                                  | 9.8–23.7  | 100%     | afloat (5,990–34,310 t, list up to 25.5°)      | afloat (23–1,389 t)    |

The Doria in ram mode is struck in her middle at 16 knots, not in her
real night: every bow floods about 13,400 t into her middle and she
floats on, level (her real list comes from her empty wing tanks and the
measured V, `ships/doria.ts`, not the ram model). The Stockholm is a
1940s motor liner with her bulkheads up to her main deck: every blow into
her middle but the Storstad's, the Heritage's and the Endurance's sinks
her in 5–6 minutes. The tall, fast bows (the Poseidon's, the Triumph's,
the Icon class's, the Wonder's and the Normandie's) into the Stockholm and
the Wonder's into the Doria reach `APPROACH_MAX_M`: those 7 pairs join
`LIMITED`. The Stockholm's bow into the Poseidon stops on a step in the
steel swept and uses all of R_T but 0.06% (`STEPPED`). No other pair's
row changed.

What the table shows:

- The Fitzgerald sinks in 7–8 minutes from every bow (her 44 m hold and
  its wing tank flood); the Lusitania settles on the floor from every bow
  (two boiler rooms and their starboard bunkers).
- The Carpathia is on the edge: the Lusitania's, the Britannic's, the
  Concordia's and the Poseidon's blows put her on the floor, the
  Titanic's and the Fitzgerald's leave her afloat with about 6,000 t in.
- The Concordia and the Poseidon now hole the others under the water too
  (13–38 m²): their flared stems touch first, are capped at her
  centreline, and the approach goes on until their waterlines reach her
  side (their crush 37–75 m). The Poseidon takes on water from every
  liner's bow and lists 13–27°, but stays up.
- Into the low, narrow Fitzgerald, a tall bow is holed to her centreline
  at every height it meets, with few of its own decks at her side's
  heights left to crush: the approach reaches 57–75 m, and for the
  Lusitania, the Concordia and the Poseidon it stops at `APPROACH_MAX_M`
  with 65%, 87% and 18% of R_T used. Real ships would cut her in two or
  shove her aside; the model's cap does neither (a follow-up).
- The Normandie is long and fine-bowed: her crush runs to the
  60 m cap into six ships (her clipper stem meets their sides high, her
  bulb low), and she floods to about 8,500 t but stays up. Struck, she
  takes about 14,400 t from every bow and stays upright (list under 2°).
- No rammer sinks but the Arizona, though a crush past her collision
  bulkhead floods up to four of her rooms (the liners into the
  Fitzgerald, 4,800–9,600 t).
- The Empress of Ireland (1.38), struck in her middle (the after boiler
  room and its side bunkers) at 16 knots, takes about 36,800–37,700 t and
  comes to rest with both ends on the floor from every bow, the
  Storstad's small blow (3.1 m in) too: the water through her open
  starboard doors and scuttles lies in her main-deck rooms. As a rammer
  at 18 knots she floors the Lusitania and sinks the Fitzgerald and the
  Storstad.
- The Storstad (1.38) is a laden shelter-deck collier: her bulkheads stop
  at the upper deck, about 1 m over her laden waterline (the collision
  bulkhead alone runs to the shelter deck), so a blow into her
  machinery spaces (the default hit) floods over their tops into her
  holds and she sinks in 5–9 minutes from every bow; the Poseidon's,
  the Icon's and the Normandie's reach `APPROACH_MAX_M` through her. As a
  rammer at 10 knots her short, full bow, now to the shelter deck, goes
  3.1–6.2 m in and floods only her fore peak: she floats home from every
  blow.
- The American Heritage (1.39) is a riverboat 3.6 m deep with five tall
  decks over her: struck in her middle at her 12 knots, every bow rolls
  her keel up (about 13,600–14,300 t in), the Storstad's 1 m blow too:
  the passage doors under her main deck, ajar, carry the river from the
  struck space to the next, and her side in the blow stands to deck 3
  over deck 2's house (`ramSideTopZ`), so the cruise ships' flared bows
  meet her house walls and no longer reach `APPROACH_MAX_M`. She floats
  there on her upperworks, which the end card calls "capsized" (rolled
  past 90°, a fate of its own since 1.39: she is not afloat). As a rammer her light
  bow crushes 2.3–3.7 m and takes at most 32 t: she floats home from
  every blow and floors only the Empress.
- The Atlantic Asphalt (1.39), an empty tanker in ballast with a double
  hull, takes 6,300–21,500 t into her empty cargo tanks through her wing
  ballast tanks from every bow and floats steady, upright, with 6 m of
  hull to spare. As a rammer at 13 knots her bow crushes 4.6–13.1 m into
  her fore peak and No. 1 tanks (about 380 t): she floats home from
  every blow, and floors the Lusitania and the Empress and sinks the
  Storstad, the Fitzgerald and the Arizona.
- The Storstad into the Empress on the two real specs (her story's blow,
  `sim/__tests__/storstad.test.ts`): 31.8 m² under the water (the
  inquiry's 32.5 m²), the hole 0.5–14.4 m over the Empress's keel (the
  inquiry's 46 ft, to 14.3 m: her stem's top is her shelter deck's sheer,
  6.2 m over her waterline), her bow crushed 6.2 m (the inquiry's "at
  least 25 ft", 7.6 m, is not reached: her shelter-decked bow is
  stiffer). The ram model's `bowOf` is unchanged: no other ship's bow
  moved.
- The Arizona (1.37) is an old battleship with ten full-width spaces and
  about 4 m of freeboard: struck in her middle she rolls over and sinks
  from every bow but the Lusitania's and the Concordia's (as the
  Oklahoma rolled over at Pearl Harbor), and her own short bow crushes
  30–39 m into the Fitzgerald, the Poseidon and the Icon, flooding her
  forward magazines, and she rolls over too. Her wing spaces and bulges
  (a follow-up) would hold her up longer.
- The Vasa (1.55, about 1,210 t of oak at her 6 knots under sail): her
  blow is under Minorsky's threshold into every ship (as the Endurance's
  at 10 knots), so she holes none and both float on (`NOT_HOLED`). As
  the target, at 16 knots, she is one open hold from stem to stern: every
  bow that holes her sinks her but the Atlantic Asphalt's (its small hole
  high in her side), and the Storstad's, the Heritage's and the
  Endurance's blows are under the threshold. Her timber sides are steel
  to the ram model, as the Endurance's.
- The Lexington (1.61, about 43,600 t at her 33 knots): her long bow
  reaches the approach limit into 17 of the 24 ships; she floors the
  Lusitania, the Empress, the Carpathia, the Poseidon and the Icon-class
  sisters, sinks the Storstad, the Fitzgerald, the Arizona, the
  Endurance, the Stockholm and the Vasa, rolls the Heritage keel up, and
  floats home with about 6,300 t in her crushed bow (rechecked with her
  1.62 bulkheads: the same; about 1,800 t after the Heritage and the
  Vasa, 200 t after the Endurance). As the target, at 16 knots, her watertight bulkheads reach her hangar deck, about 7 m
  over her waterline, as she was built (`compartmentsIntact`, 1.62: the
  second-deck tops are her own story's, once her blasts had opened the
  decks above). No bow's hole floods over them: she floats from every
  bow (in 1.61, with second-deck tops, all but the Storstad's and the
  Heritage's settled her onto the 20 m floor). The Endurance's and the
  Vasa's blows are under the threshold.
- The Felicity Ace (1.64, about 39,000 t at her 22.3 knots): she floors
  the Lusitania, the Empress, the Carpathia, the Poseidon, the Arizona,
  the Icon-class sisters and the Wonder, sinks the Storstad, the
  Fitzgerald, the Endurance, the Stockholm and the Vasa, and rolls the
  Heritage keel up. She floats home with 11,000–14,000 t in her bluff
  bow, but for the three biggest: the sisters and the Wonder crush it so
  deep that she lies over on the 20 m floor. As the target, at 16 knots,
  her car decks are open from end to end 3.2 m over her waterline (her
  own story's R5), so every bow that holes her settles her onto the
  floor but the Heritage's (a 2 m² hole); the Endurance's and the Vasa's
  blows are under the threshold.

- The $1 Yacht (22 t at her 12 knots): as the rammer she is far under the
  threshold into every ship, so she only bonks off. As the target, with her
  own weak hull (above), every big ship's bow goes to her middle and she is
  gone in one to three minutes; the Storstad's, the Heritage's and the
  Endurance's blows (0.33 to 0.47 MJ) crack her only over the water, and
  the Vasa's 0.12 MJ does nothing. No rammer takes any harm.

## The scene (ram mode, R14–R17)

- **Her model** (1.54): her own full model (`TitanicModel`, the one she
  has on the stage) in the paint saved for her ship (`RamStage.livery`),
  her hospital band and dazzle included. Her hull is lofted from the same
  stations as the sim's, so her model's stem is `bowOf(spec).stemX`, the
  `bowXM` her pose puts at the struck side (`rammerStem.test.ts` checks
  every ship within 0.3 m). Her detail (`rammerModelQuality`): medium on
  the medium and high tiers (high for the story pairs' rammers, the
  Asphalt, the Heritage, the Stockholm and the Doria), low on low. Until
  1.54 every ship but those four was a 1,500–1,900-triangle stand-in
  (`rammerGeometry.ts`, removed).
- **Her pose** (`rammerBody`, `motion.ts`): place and heading from
  `rammerPose`, height, pitch and roll from her own sim's frame
  (`sampleTrackInto(s.rammerTrack, ...)`; a broken rammer follows her bow
  part; before a frame, afloat at her draught). No scripted heel.
- **Her crush**: `crushM` back over the smash on every material of her
  model (`rammerCrush.ts`): everything forward of the crush is squashed
  into a 4–8 m pile and crumpled; fittings ahead of her stem (the
  Endurance's bowsprit) fold back onto it. The Asphalt and the Heritage
  keep their bows whole and are set back by their crush instead. While it crushes she drives on
  by `approachM` along her own line (`rammerPose`), so her crushed stem
  (`rammerBowX - rammerCrushBack`) stays at the side, out of it by her
  recoil plus `(crushM - approachM)` across her swinging heading, never in
  (`__tests__/motion.test.ts` checks real runs).
- **The target's way**: `ShipOnStage` keeps her model from the plain spec
  but takes her pre-roll and wake from the ram spec (`way`): a stopped
  target sits still before the blow.
- **Camera** (`cameraMath.ts`): every collision-story shot stands on the
  struck side (`hitSide`, a port hit mirrors a starboard one); the straight
  run-in widens to hold both ships (`ramRunInView`).
- **Perf**: `shipwreck-ram-hit` in `e2e/perf-budget.json` (the Fitzgerald
  into the Titanic, 1.5 s after the blow, high tier): 74 draws and 298k
  triangles with her stand-in, 98 and 376k with her medium-detail model
  (1.54; both drawn twice, with the sea's reflection).
- **Screenshots**: `scripts/shipwreck-rammer-shots.mjs` shoots every
  rammer at the aimed hit camera.

## Tests in a browser

`e2e/shipwreck-ram.spec.ts` (local, Chromium): the picker greys her own
ship; the Fitzgerald into the Titanic picked with taps and played to the
end card naming both; a What if on her left side with her stopped; the
Titanic into the Fitzgerald, which sinks and can be dived; and HMS Hawke
still the default (the Olympic ends "She made it home!").

## Still to do

The spec's "Follow-ups" list: ram mode in more seas (the angle is chosen
since 2.0, and the Empress's fog is a second sea), a two-part rammer, a `rammer` analytics enum, the Concordia's bulbous
bow, the "never through" cap, a recoil per rammer and stopped targets.
From 2.0's aim: contact friction for glancing blows (Pedersen and Zhang
1998; needs Minorsky's energy refitted, so every blow would move), a
gash length bounded by the contact itself rather than `TEAR_CAP_M`, and
the bow's tear continuing while it lies in her side after the stop.
(The Doria's hole widths are closed, 1.45: her real night uses the
measured V, and `sim/__tests__/stockholm.test.ts` checks the ram model
against it.)
