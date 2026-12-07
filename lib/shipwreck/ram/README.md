# Rammers (the ship that struck her)

The Olympic was struck by HMS Hawke in the Solent on 20 September 1911.
Everything about the ship that struck her lives here, as plain data and
pure functions that do not know who the struck ship is. That is the seam
for **ram mode** (any ship rams any ship: spec
`docs/superpowers/specs/2026-12-06-shipwreck-ram-design.md`). HMS Hawke
plays the Olympic's real afternoon exactly as before; any other rammer
works her holes out from the collision (below).

## Files

| File                                           | What                                                                                                                                                                                                                                                                                                                         |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `types.ts`                                     | `RammerSpec`: which model (`kind`), where along her (`hitX`, struck ship's frame), which side, the angle and speed at contact, how long her run-in is shown (`approachS`). A ship carries one as `ShipSpec.rammer`.                                                                                                          |
| `hawke.ts`                                     | HMS Hawke's particulars, cited (118.1 m, 18.29 m beam, 7.24 m draught, two funnels, two masts).                                                                                                                                                                                                                              |
| `hit.ts`                                       | `rammerHitXFor(spec, openedIds)`: where the bow strikes in a run (the real place, or a What if's aftmost chosen room).                                                                                                                                                                                                       |
| `bow.ts`                                       | `BowShape`: a rammer's breadth at each height a distance aft of her foremost point, her forefoot, stem top and decks. `bowOf(spec)` from her own hull, `HAWKE_BOW` from the Hawke's model, `wedgeBow` from particulars (the calibration's real ships).                                                                       |
| `energy.ts`                                    | Minorsky (R7, R8): `collisionEnergyMJ`, `effectiveMassesT` (yaw), `damagedSteelM3`, `ramDamage` (the approach, the swept hole, the tear, `absorbedFraction`, `rammerAfterMs`), `innerHole`, `EFFECTIVE_PLATE_M` (the one fitted constant).                                                                                   |
| `openings.ts`                                  | `ramOpenings(target, bow, hit)` (R9: the struck ship's `Opening`s, one per room crossed, the wing rule), `crushOpenings(spec, reachM)` (R10: the rammer's crushed bow), `ramTargetAt`.                                                                                                                                       |
| `ramSpec.ts`                                   | `ramRun(target, kind, choice)`: the struck ship's run spec and the rammer's (cached per choice); `ramTargetSpec`, `ramRammerSpec`, `ramRunOpenings`, `defaultRamCompartmentId`, `isRamMode`.                                                                                                                                 |
| `fate.ts`                                      | `ramFate(track)`: a ram run's ship "sank", "floor" (sunk onto the 20 m floor though the sim ends her `floated`) or "afloat"; `ramSank`. The end card (`ramEndWords`, `ramOutcomeOf` in `story.ts`: "floor" records `sank` or `broke-in-two`) and the dive (`canDive(track, done, ram)`) read it.                             |
| `motion.ts`                                    | `rammerPose(rammer, t, target, out)`: the rammer's place, heading, heel and how smashed her bow is at shown time `t` (contact at 0), from the struck ship's place, heading, speed and half-breadth at the hit. Pure, closed form, no allocation with `out`. `rammerTurnAtS`, `rammerSpray`, `rammerCrushBack`, `rammerBody`. |
| `components/shipwreck/model/hawkeGeometry.ts`  | The Hawke's model: one `BufferGeometry`, bow at +x, waterline at y 0, an `aPart` per vertex (hull, deck, houses, funnels, masts, gun shields, guns, boats). About 506 triangles.                                                                                                                                             |
| `components/shipwreck/model/rammerGeometry.ts` | A ship of the game's stand-in as a rammer (below, "The scene"), and `standInPaint`.                                                                                                                                                                                                                                          |
| `components/shipwreck/scene/Rammer.tsx`        | Draws the Hawke (`buildHawke`) or a ship of the game's stand-in (`buildStandIn`) posed by `rammerPose` (the stand-in through `rammerBody`, from her own sim), crushes the bow in the vertex shader, and writes `SceneRuntime.rammer` for the spray, her wake and the camera. One draw call.                                  |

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

`motion.test.ts` checks contact, the run-in, the angle, the smash, the
heel, purity, and that her bow never ends up inside the struck hull after
2 s, for a moving, a slower and a stopped target, on either side.

## Ram mode: the model

Ram mode is the Hawke crash with another rammer (spec, "Approaches" 1):
the Solent's sea, light, shelter (Cowes Roads at 40 minutes) and words.
Choosing HMS Hawke (or her own ship) is the story exactly as it is.

### The blow (`energy.ts`, R7)

- The rammer at her service speed (`ShipSpec.serviceSpeedKn`, sourced in
  each ship's file: the Titanic, Olympic and Britannic 21 kn, the
  Lusitania 25, the Fitzgerald 14, the Carpathia 14, the Concordia 19.6,
  the Poseidon 20, ours, in her peers' range), square on (90°).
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
  on the struck ship's waterline, clipped to her keel and side's top.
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
| `RAM_ANGLE_DEG`       | 90°             | Spec R6                                                                                |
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

The Hawke's blow at 30° near the Olympic's stern: the hit is 117 m aft
of her centre of mass (r ≈ 1.8 k), so her yaw leaves her a quarter of her
effective mass there (÷ 4.25), and the energy is 50 MJ (R_T 0.36 m³; 66
MJ without the yaw). Her high stem meets the Olympic's flared quarter first; the
model's hole is all over the Olympic's waterline (her ram, 3 m down,
meets her cut-up quarter only after the stem has used the energy). The
real hole flooded two rooms; her real afternoon keeps its calibrated
holes and never uses this model (her trim does not depend on their
area).

### Every pair (`__tests__/ramPairs.test.ts`, the sims lane)

Default hit (her middle compartment, starboard, square on, steaming),
about 250 s for all 110 pairs (every ship in `SHIP_IDS` both ways). Fates are the end card's (`ramFate`,
`fate.ts`): "sank" (any end but floating), "floor" (the
sim ends her `floated` at the shelter but she broke, or both ends landed,
or an end landed with its deck under: sunk onto the 20 m floor), "afloat"
(the rest). Water aboard at the end in brackets; reach is the rammer's
crush (m), the hole's area and its part under water (m²).

| Rammer     | Struck ship | p (m) | Reach (m) | Hole (m²), under | The struck ship                                                                                                                                                                      | The rammer                       |
| ---------- | ----------- | ----- | --------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------- |
| titanic    | olympic     | 14.1  | 20.0      | 610, 286         | afloat, steady (14614 t)                                                                                                                                                             | afloat (991 t)                   |
| titanic    | lusitania   | 13.4  | 20.3      | 1084, 278        | **floor** (72731 t)                                                                                                                                                                  | afloat (994 t)                   |
| titanic    | fitzgerald  | 11.4  | 56.7      | 748, 266         | **sank** at 8 min                                                                                                                                                                    | afloat (6107 t)                  |
| titanic    | carpathia   | 9.8   | 19.0      | 495, 194         | afloat (5986 t)                                                                                                                                                                      | afloat (994 t)                   |
| titanic    | britannic   | 14.3  | 22.1      | 1202, 294        | afloat (15213 t, list 6.4°)                                                                                                                                                          | afloat (994 t)                   |
| titanic    | concordia   | 17.8  | 19.2      | 621, 233         | afloat, steady (11578 t)                                                                                                                                                             | afloat (993 t)                   |
| titanic    | poseidon    | 18.0  | 43.1      | 1109, 267        | afloat (74095 t, list 19.2°)                                                                                                                                                         | afloat (2733 t)                  |
| olympic    | (any)       |       |           |                  | as the Titanic (her copy)                                                                                                                                                            | as the Titanic                   |
| lusitania  | titanic     | 14.1  | 28.5      | 609, 284         | afloat (14616 t)                                                                                                                                                                     | afloat (1029 t)                  |
| lusitania  | fitzgerald  | 11.4  | 61.4      | 743, 264         | **sank** at 8 min (R_T 65%)                                                                                                                                                          | afloat (4838 t)                  |
| lusitania  | carpathia   | 9.8   | 26.3      | 570, 232         | **floor** (30489 t)                                                                                                                                                                  | afloat (1029 t)                  |
| lusitania  | britannic   | 14.3  | 29.5      | 1182, 286        | afloat (15177 t, list 6.3°)                                                                                                                                                          | afloat (1029 t)                  |
| lusitania  | concordia   | 17.8  | 26.0      | 634, 249         | afloat, steady (11579 t)                                                                                                                                                             | afloat (1029 t)                  |
| lusitania  | poseidon    | 18.0  | 58.9      | 1115, 269        | afloat (54457 t, list 25.8°)                                                                                                                                                         | afloat (4838 t)                  |
| fitzgerald | titanic     | 10.4  | 10.4      | 337, 210         | afloat, steady (14617 t)                                                                                                                                                             | afloat (1564 t)                  |
| fitzgerald | lusitania   | 10.3  | 10.3      | 576, 208         | **floor** (72734 t)                                                                                                                                                                  | afloat (1564 t)                  |
| fitzgerald | carpathia   | 9.1   | 9.1       | 332, 156         | afloat (5989 t)                                                                                                                                                                      | afloat (1564 t)                  |
| fitzgerald | britannic   | 11.0  | 11.0      | 700, 224         | afloat (15218 t, list 6.7°)                                                                                                                                                          | afloat (1564 t)                  |
| fitzgerald | concordia   | 11.4  | 11.4      | 359, 220         | afloat, steady (11577 t)                                                                                                                                                             | afloat (1565 t)                  |
| fitzgerald | poseidon    | 18.0  | 31.1      | 899, 306         | afloat (48924 t, list 26.6°)                                                                                                                                                         | afloat (6654 t)                  |
| carpathia  | titanic     | 7.6   | 7.6       | 287, 121         | afloat, steady (7311 t)                                                                                                                                                              | afloat (99 t)                    |
| carpathia  | lusitania   | 7.6   | 7.6       | 443, 120         | **floor** (72730 t)                                                                                                                                                                  | afloat (98 t)                    |
| carpathia  | fitzgerald  | 10.9  | 11.7      | 462, 176         | **sank** at 7 min                                                                                                                                                                    | afloat (2294 t)                  |
| carpathia  | britannic   | 7.7   | 7.7       | 563, 124         | afloat (7658 t, list 5.1°)                                                                                                                                                           | afloat (99 t)                    |
| carpathia  | concordia   | 7.7   | 7.7       | 287, 119         | afloat, steady (6132 t)                                                                                                                                                              | afloat (99 t)                    |
| carpathia  | poseidon    | 10.7  | 10.7      | 678, 177         | afloat (7217 t, list 13.1°)                                                                                                                                                          | afloat (2294 t)                  |
| britannic  | (any)       |       |           |                  | as the Titanic, but the Carpathia **floor** (30488 t)                                                                                                                                | as the Titanic                   |
| concordia  | titanic     | 14.1  | 41.5      | 343, 13          | afloat, steady (33 t)                                                                                                                                                                | afloat (2147 t)                  |
| concordia  | lusitania   | 13.4  | 37.6      | 576, 13          | **floor** (72732 t)                                                                                                                                                                  | afloat (611 t)                   |
| concordia  | fitzgerald  | 11.4  | 74.7      | 261, 16          | **sank** at 8 min (R_T 87%)                                                                                                                                                          | afloat (9569 t)                  |
| concordia  | carpathia   | 9.8   | 40.8      | 289, 13          | **floor** (30489 t)                                                                                                                                                                  | afloat (2146 t)                  |
| concordia  | britannic   | 14.3  | 43.0      | 651, 14          | afloat (15228 t, list 6.6°)                                                                                                                                                          | afloat (2146 t)                  |
| concordia  | poseidon    | 18.0  | 49.2      | 627, 15          | afloat (83737 t, list 16.0°)                                                                                                                                                         | afloat (2146 t)                  |
| poseidon   | titanic     | 14.1  | 45.2      | 347, 34          | afloat (623 t, list 4.8°)                                                                                                                                                            | afloat (1786 t)                  |
| poseidon   | lusitania   | 13.4  | 43.2      | 655, 33          | **floor** (72730 t)                                                                                                                                                                  | afloat (1786 t)                  |
| poseidon   | fitzgerald  | 11.4  | 70.3      | 310, 38          | **sank** at 7 min (R_T 18%)                                                                                                                                                          | afloat (2464 t)                  |
| poseidon   | carpathia   | 9.8   | 40.6      | 328, 33          | **floor** (30489 t)                                                                                                                                                                  | afloat (1787 t)                  |
| poseidon   | britannic   | 14.3  | 51.9      | 705, 35          | afloat (15228 t, list 6.6°)                                                                                                                                                          | afloat (2464 t)                  |
| poseidon   | concordia   | 17.8  | 40.5      | 348, 34          | afloat, steady (7897 t)                                                                                                                                                              | afloat (1786 t)                  |
| normandie  | titanic     | 14.1  | 65.1      | 584, 247         | afloat (14620 t, list 1.2°; R_T 88%)                                                                                                                                                 | afloat (8522 t)                  |
| normandie  | lusitania   | 13.4  | 64.7      | 1080, 247        | **floor** (72732 t)                                                                                                                                                                  | afloat (8521 t)                  |
| normandie  | fitzgerald  | 11.4  | 67.7      | 710, 249         | **sank** at 8 min (R_T 48%)                                                                                                                                                          | afloat (8521 t)                  |
| normandie  | carpathia   | 9.8   | 57.8      | 605, 241         | **floor** (30489 t)                                                                                                                                                                  | afloat (3777 t)                  |
| normandie  | britannic   | 14.3  | 65.2      | 1130, 248        | afloat (15218 t, list 6.7°; R_T 86%)                                                                                                                                                 | afloat (8521 t)                  |
| normandie  | concordia   | 17.8  | 58.0      | 658, 247         | afloat, steady (11577 t)                                                                                                                                                             | afloat (3778 t)                  |
| normandie  | poseidon    | 18.0  | 65.4      | 1088, 252        | afloat (73796 t, list 20.6°; R_T 65%)                                                                                                                                                | afloat (8520 t)                  |
| normandie  | icon        | 24.2  | 65.4      | 1132, 260        | **floor** (82190 t, list 24.1°; R_T 56%)                                                                                                                                             | afloat (8523 t)                  |
| (any)      | normandie   |       | 8.0–48.9  | 285–685, 12–294  | afloat from every bow (13043–15124 t, list under 2°)                                                                                                                                 | afloat                           |
| arizona    | titanic     | 14.1  | 19.4      | 511, 295         | afloat (14615 t, list 1.2°)                                                                                                                                                          | afloat (2711 t)                  |
| arizona    | lusitania   | 13.4  | 18.6      | 914, 282         | **floor** (72730 t)                                                                                                                                                                  | afloat (2707 t)                  |
| arizona    | fitzgerald  | 11.4  | 30.6      | 799, 293         | **sank** at 8 min                                                                                                                                                                    | **sank** at 14 min (rolled over) |
| arizona    | carpathia   | 9.8   | 16.2      | 461, 195         | **floor** (30488 t)                                                                                                                                                                  | afloat (2709 t)                  |
| arizona    | britannic   | 14.3  | 19.0      | 997, 291         | afloat (15220 t, list 6.5°)                                                                                                                                                          | afloat (2711 t)                  |
| arizona    | concordia   | 17.8  | 19.6      | 490, 267         | afloat, steady (15778 t)                                                                                                                                                             | afloat (2708 t)                  |
| arizona    | poseidon    | 18.0  | 34.3      | 1013, 306        | afloat (61983 t, list 24.2°)                                                                                                                                                         | **sank** at 13 min (rolled over) |
| arizona    | icon        | 24.2  | 39.2      | 1105, 351        | **floor** (128398 t, list 13.3°)                                                                                                                                                     | **sank** at 13 min (rolled over) |
| arizona    | normandie   | 17.9  | 20.5      | 514, 289         | afloat (22777 t, list 3.4°)                                                                                                                                                          | afloat (2712 t)                  |
| (any)      | arizona     | 16.2  | 9.3–74.2  | 146–445, 17–304  | **sank**, rolled over, at 5–30 min from every bow but the Lusitania's and the Concordia's (afloat, steady, about 13,860 t); R_T 53–75% from the Poseidon, the Icon and the Normandie | afloat                           |

(The Olympic's rows are the Titanic's exactly, the Britannic's within a
few per cent; the test prints every row with `RAM_TABLE=1`.)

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
- The Arizona (1.37) is an old battleship with ten full-width spaces and
  about 4 m of freeboard: struck in her middle she rolls over and sinks
  from every bow but the Lusitania's and the Concordia's (as the
  Oklahoma rolled over at Pearl Harbor), and her own short bow crushes
  30–39 m into the Fitzgerald, the Poseidon and the Icon, flooding her
  forward magazines, and she rolls over too. Her wing spaces and bulges
  (a follow-up) would hold her up longer.

## The scene (ram mode, R14–R17)

- **Her model**: a stand-in, `components/shipwreck/model/rammerGeometry.ts`
  (`buildRammerGeometry(spec, stemX, recipe)`): her own hull's offsets
  lofted at about 40 stations (close at the ends), her deck, the
  superstructure as lofted boxes, round funnels with black tops and masts,
  1,500–1,900 triangles in one non-indexed geometry with an `aPart` per
  vertex, built in her keel frame (three y is ship z) so it poses with
  `applyBodyPose`. `standInPaint(recipe)` gives her colours from the
  recipe of the paint saved for her ship (`RamStage.livery`): topsides,
  bottom, boot top, deck (a laker's red hatch deck), houses, funnel and
  top. The Britannic's hospital band and the dazzle shapes are not drawn
  (dazzle shows its plain colour).
- **Her pose** (`rammerBody`, `motion.ts`): place and heading from
  `rammerPose`, height, pitch and roll from her own sim's frame
  (`sampleTrackInto(s.rammerTrack, ...)`; a broken rammer follows her bow
  part; before a frame, afloat at her draught). No scripted heel.
- **Her crush**: `crushM` back over the smash in the vertex shader
  (`STAND_IN_GLSL`, `Rammer.tsx`): everything forward of the crush is
  squashed into a 2–8 m pile and crumpled. While it crushes she drives on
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
  into the Titanic, 1.5 s after the blow, high tier).

## Tests in a browser

`e2e/shipwreck-ram.spec.ts` (local, Chromium): the picker greys her own
ship; the Fitzgerald into the Titanic picked with taps and played to the
end card naming both; a What if on her left side with her stopped; the
Titanic into the Fitzgerald, which sinks and can be dived; and HMS Hawke
still the default (the Olympic ends "She made it home!").

## Still to do

The spec's "Follow-ups" list: ram mode in other seas, choosing the angle,
a two-part rammer, a `rammer` analytics enum, the Concordia's bulbous
bow, the "never through" cap, the Britannic's hospital band and dazzle on
the stand-in, a recoil per rammer, stopped targets, the Doria's hole
widths and full-detail rammer models.
