# Shipwreck simulation

A physical, deterministic model of a ship sinking: hydrostatics from the
hull's own offsets, water through the holes by the orifice law, over the
bulkhead tops by the weir law, down through the decks once the sea is over
them, a hull girder that breaks where its bending moment beats its strength,
two bodies after the break, a dynamic plunge, and the fall to the sea floor.
Pure TypeScript (no React, no three.js, no `Math.random`): the same ship and
openings always give the same track. Historical events that are not physics
(steam, rockets, lifeboats) come from the ship's data at their clock times
while she is afloat and in one piece.

## Units and frames

- SI throughout: metres, seconds, kilograms (tonnes only in `waterAboardT`
  and `ShipSpec.displacementT`), newton-metres, radians in poses.
- **Ship frame:** origin on the keel at midships (half of LBP), `x` forward,
  `y` to port, `z` up.
- **Earth frame:** `z = 0` the still sea, `z` up, `x` along her heading,
  `y` to port. A `BodyPose` is the earth position of the body's ship-frame
  origin plus angles; ship to earth is `Rz(yaw)·Ry(pitch)·Rx(roll)`.
  `pitch` + is bow down, `roll` + lifts the port side (a list to starboard),
  so a port list is a negative `listDeg`. Yaw is 0 while afloat; the stern
  spins on the way down.
- **Time:** `t` is shown seconds after the collision (11:40 PM). Once every
  part is under, the way down plays `DESCENT_TIME_SCALE` (6) times faster
  (per ship: `ShipSpec.descentTimeScale`; the Fitzgerald's is 1, her short
  dive in real time, ruling R11): each frame also carries `realT`, the real
  time, so the UI can say how long the fall really took.

## Files

| File              | What                                                                                                                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `geometry.ts`     | The hull resampled to 128 stations × 14 offsets (any two sections blend vertex by vertex); slices between two x (sections clipped there); superstructure boxes.                                   |
| `hydrostatics.ts` | Volume, centre and cut of a slice under any plane: each section polygon clipped (Sutherland–Hodgman), shoelace, trapezoid along x, intervals the plane crosses split 8×.                          |
| `mass.ts`         | The lightship as mass per station: hull steel by section area, superstructure by its boxes, machinery, coal and cargo by compartment kind, tilted to `lcg`.                                       |
| `flooding.ts`     | Cells (compartments, part-compartments after the break, boxes): level solve, orifice inflow, weir spill, downflooding, burst vents, flow caps.                                                    |
| `body.ts`         | Rigid-body motion (heave/surge of G, pitch, roll), strip-theory added mass, linear + quadratic damping, implicit; the flows and pumps applied each step; the floe's hinge (`stepHinged`).         |
| `girder.ts`       | Shear and bending moment along the length; strength profile.                                                                                                                                      |
| `descent.ts`      | The fall (drag, glide, tumble), the bow ploughing in, the stern landing.                                                                                                                          |
| `events.ts`       | The closed `SimEventKind` set and event thresholds.                                                                                                                                               |
| `track.ts`        | `SimTrack`, `SimFrame`, `BodyPose`; `sampleTrack` and `eventsBetween`.                                                                                                                            |
| `run.ts`          | `simulate`, `createSimRunner` (`advance(budgetMs)` for the UI), `whatIfOpenings` / `whatIfSpots`, the story's watchers; a collision-story run settled by the shelter's time ends there (1.34).    |
| `ramRunner.ts`    | Ram mode (1.34): `createRamRunner`, the struck ship's sim and the rammer's stepped together; `rammerTrack()`, `readyT()`, done when both are.                                                     |
| `constants.ts`    | Physical constants and every tuned parameter.                                                                                                                                                     |
| `waves.ts`        | The storm's wave field (1.3): `waveElevation`, `boardingElevation` / `boardingRow` (second order), `waveField` (for the shader), `significantHeight`, `stormComponents`, `lockGroups`, `stormOf`. |
| `deckWater.ts`    | Green water on her open deck (1.3): bays along her deck, onto and off it over the edges, along it with her trim; `deckFlows` (every deck opening's flow).                                         |
| `headway.ts`      | `headwayRun`: how far her way carries her over a step (decaying, 1.1, steady, 1.3, or a speed profile, 1.4); `speedAt`, `headingAt` (her turn), `headwayOf` (engines stopped).                    |
| `doors.ts`        | Watertight doors and torn bulkheads between neighbouring compartments (1.4): `openDoors`, `doorLinks`, `doorFlow`.                                                                                |
| `mine.ts`         | A mine ship's What-if (1.4): `mineOpenings` (her real spot is her real damage; any other spot one hole of the same area, in its void if it has one), `holdsRealMine`.                             |
| `seabed.ts`       | A floor that varies with position (1.9): `floorAt` (the seabed's, or the flat floor), `shoreDistance`, `profileDepth`, `seabedDepth`, `floorTopNear` (a bound for skipping the lookup).           |
| `aground.ts`      | The rest aground (1.9, a rule): `agroundBegins`, `beginAground`, `stepAground`.                                                                                                                   |
| `waveRide.ts`     | Her ride on the waves (1.3): `waveRide` (quasi-static heave, pitch, roll on the wave field), `rideDz`, `rideWeight`; the deck openings and the scene share it.                                    |
| `air.ts`          | Trapped air (the Poseidon): `airHeadM` (a pocket's Boyle head), `gasOutflow` (the orifice law for a gas), `cellSealed`, `edgeVertex` (a box's lowest edge at the pose).                           |
| `wave.ts`         | The rogue wave (the Poseidon, a rule): `withWave` (its group in her storm), `ruleRoll` (the smoothstep), `swellFade`, `groupPassed`, `waveSpots` / `waveOpenings` (her What-if spots).            |

`scripts/shipwreck-sim.ts` prints a run's timeline:
`npx tsx scripts/shipwreck-sim.ts` (the real night),
`npx tsx scripts/shipwreck-sim.ts hold1 br4` or `--first=5` (What if), add
`--water` for each compartment's fill every 10 minutes.
`--ship=lusitania` runs her afternoon (a line a minute), `--shut` with
the portholes shut. `--ship=carpathia` runs her morning; `--spots=a,b`
names What-if spots (as the bare ids do) and `--no-finisher` leaves out
her third torpedo (`FINISHER_SPOT`), from her real spots when none are
named. `--ship=britannic` runs her morning (a line a minute);
`--doors-closed` shuts every watertight door and `--engines-stopped` stops
her engines at the mine (no run for Kea). `--to-sea` drifts a ship with a
drift path by `headway.pathToSea` (the What if "blown out to sea").
`--ship=concordia` runs her real night (her clock in real time), with
`--to-sea` blown out to sea, or `wtc5 wtc6` for a What if.
`--ship=normandie` runs the fire at Pier 88 (a line every 15 minutes, with
the hoses' water aboard, their rate, each box's fill and "on the mud");
`--water=little|real|lot` sets how much the firefighters pour and
`--seacocks` opens her sea cocks.

## The model

**Hydrostatics.** For a body at (heave, pitch, roll) the sea plane in the ship
frame is `n·p + heave < 0`, `n` the earth's up. Every cell's envelope is
clipped section by section and integrated: volume, centre of buoyancy, and
the cut (chord integrals give the waterplane area and its inertias). Where
the plane crosses the length between two stations (a steep pitch, sections
going wholly in or out), the interval is split into 8 blended sub-sections,
so volume stays smooth to 90°; a box hull matches the analytic answers level,
trimmed, heeled, at 60° and at 90° (`hydrostatics.test.ts`).

**Flooding.** Each cell holds water whose surface is a level earth plane:
volume(level) = water / permeability, solved by Newton on the free-surface
area with a bracketed secant/bisection fallback. Water moves by:

- openings: `q = Cd·A·√(2g·Δh)`, `Cd = 0.6`, each opening in 4 strips, `Δh`
  the sea's head less the water's inside (outflow allowed);
- spill over a bulkhead top into the neighbour: `q = Cw·b·h^1.5`, Villemonte's
  drowned-weir factor once the far side is over the top too, `b` the breadth
  at the top times `SPILL_BREADTH`;
- downflooding: every deck-edge point (C deck, the sheer) under the sea lets
  water in through `DOWNFLOOD_M2_PER_M` of open area per metre of edge;
  superstructure boxes fill the same way over their lower edge
  (`BOX_FLOOD_M2_PER_M`) and are buoyant only while they are still dry;
- burst vents: once a cell's deck edge is 20 m under, its vents, skylights
  and hatch covers give way (3 m² more), so no air stays trapped deep down;
- pumps: 0.45 m³/s from the aftmost wet machinery space while the lights
  are on and the water there is under 3 m deep;
- each flow is capped so one step can only half-close the level difference it
  drives (no overshoot at a fixed step).

**Wing cells (1.1).** A compartment with a `span` is only part of each
section: `centre` is |y| ≤ y, `port` y ≥ y, `starboard` y ≤ −y (the
Lusitania's longitudinal coal bunkers beside her boiler rooms). Each
section polygon keeps its 28 vertices with the side's half-breadths clamped
at the bulkhead (`centre`: min(hb, y); a wing: max(hb, y) against y), so
sections still blend vertex by vertex, a wing has no width where the hull
is narrower than its bulkhead, and centre + port + starboard add up to the
whole section exactly (`wingCells.test.ts`, to 0.5%). A spanned slice also
carries its transverse centre (a full wing's water sits off centre, so it
lists her) and its own breadth. Quantities that do not add across a
longitudinal bulkhead (waterplane inertia for roll damping, strip added
mass, the axial front) come from a full-breadth stand-in over every
stretch of spanned cells (`Body.cuts`). The deck edge belongs to the
centre cell (hatches and stairways lead into the main space): it takes the
downflooding at the hull's own deck edges, a wing takes none (its deck
corner still counts toward the burst vents). Spill over a bulkhead top
joins any two cells end to end over the breadth they share at the top.

**Cross flow (1.1).** Cells side by side whose spans meet at a
longitudinal bulkhead exchange water through `crossFlowM2` (coal doors,
leaks), the larger of what either declares, prorated to the length they
share: `q = Cd·A·√(2g·Δh)`, `Δh` the higher surface less the lower one (or
less the doors, if those are higher), both directions, capped like a spill
to half-equalise per step. The doors sit `CROSS_DOOR_Z_M` (1.5 m, the
stokehold plates) over the section's bottom.

**Portholes (1.1).** Each `PortholeRow` is let in as pieces at most
`PORTHOLE_PIECE_M` (5 m) long, each an opening `PORTHOLE_HEIGHT_M` (0.4 m)
tall at the row's height on its side of the hull with `openM2PerM` × its
length of area, in the outermost cell at that x on that side (the wing if
there is one: the scuttles are in its shell). They take the orifice law like
any opening, so a row floods only once the list or trim puts it under, bit
by bit along its length. A row with `followsSheer` rises with the decks:
its `z` is its height at its middle, and at x it is
z + sheerZ(x) − sheerZ(middle) (the Lusitania's rows; the model draws the
same). `SimOptions.portholesOpen: false` leaves them shut.

**Timed openings (1.1).** An opening with `t` opens when the shown time
reaches it (the step from `t` lets water in), into whichever cell holds
that compartment at its x then (after a break too). The second explosion.

**Headway (1.1).** `spec.headway` is a forward speed that decays,
`u = u₀·2^(−t/T½)` over real time, integrated exactly per step
(`u₀T½/ln2 · (2^(−t₀/T½) − 2^(−t₁/T½))`) into the earth x of every body
afloat or falling, until any part first touches the floor; then her way
is gone for good (not again for the halves after a break). It is
kinematic: no
propulsion and no effect on flooding (the same run without it has the same
events at the same times). The Titanic has none.

**The floor while afloat (1.1).** A hull can ground before it sinks (the
Lusitania, 240 m long in 93 m of sea). Every hull vertex of a floating
body below `−seaDepthM` pushes back with a spring and damper per metre of
hull it stands for, `f = k·d − c·u` (`d` its depth into the mud, `u` its
vertical speed), `k = lightship·g / (2·L·FLOOR_SINK_M)` (the whole weight
laid on the whole keel would sink `FLOOR_SINK_M` = 1 m), `c = FLOOR_DAMP_S`
(3 s) × `k`, and drags along the floor with regularised Coulomb friction
(`FLOOR_FRICTION` 0.5, linear below `FLOOR_SLIP_MS` 0.05 m/s). The contact
is applied implicitly to the velocities the step has just found: with
`q = (vx, vz, wp, wr)` and each contact's Jacobians `Jz = (0, 1, −rx,
cos θ·ry)`, `Jx = (1, 0, rz, sin θ·ry)` (r from G, earth),
`(M + dt·Σ[(k·dt + c)·Jz·Jzᵀ + cf·Jx·Jxᵀ]) q' = M·q + dt·Σ k·d·Jz`, M the
hull's axial and normal masses (with added mass) turned to earth plus the
pitch and roll inertias; a contact that would pull is dropped and the
system solved again. So the stem can ground and the hull pivots about it
under buoyancy and weight while she floods; the floor forces go into the
girder's load. Roll: the contact forces act in roll like any other, with
no rule by list. There is no friction across the hull: with no sway in
the model it could only lock her roll, not let her turn about the keel
where it touches (a first version of 1.1 had it, and it held the
Lusitania at 24° against the roll physics gives her). So a flat box rights
itself on the floor, and the Lusitania, her narrow bow on the floor and
her flooded hull going under at about 25°, rolls further to starboard in
her last minute: 25°–77° at the moment she is gone across the calibration
sweep below. That roll is touchy (it turns on which dry spaces are left
aft and when), so her rest is the survey's rule (below), not this. Once she is
wholly under she goes straight to the landing from where she lies (no
fall), her contact as deep in the mud as it already is, and ploughs no
deeper (`seated`). She settles along the floor (rest pitch 0) and turns to
her rest about that contact; each step re-seats her so her lowest hull
point stays at the depth the contact had (turning about the keel would
otherwise swing her other side most of a beam into the floor: the
Lusitania's lowest point went from −94.4 m to −115.3 m in 5 s; now it stays
at about −95 m). A body that falls (the Titanic's halves) ploughs and rests
as in 1.0. Any contact puts
the run in fast steps.

**Fresh water (1.3).** `spec.waterDensity` (kg/m³, default `RHO` 1025)
is the density of the water she floats in and floods with: every use of
the density in buoyancy, flood water's mass, added mass, damping, drag, the
girder's loads, the way down and `waterAboardT` reads the body's own
`rho`. The same mass floats 1025/1000 deeper by volume in fresh water
(`boardingSeas.test.ts`). The Titanic and the Lusitania keep 1025.

**Storms (1.3).** `spec.storm` is one deterministic wave field (`waves.ts`),
the same the sea shader draws, so the waves on screen are the waves that
flood her. Linear (Airy) components in deep water,
`η = Σ a·cos(k·(x·cos θ + y·sin θ) − ω·t + φ)`, `ω = 2π/T`, `k = ω²/g` (a
10 s wave is 156 m long; deep water needs only half that, and Lake
Superior is 162 m where the Fitzgerald lies). θ is the direction a wave
travels toward, from her heading at the first event, + toward port; x, y
are earth metres, t real seconds after the first event (shown time while
she floats). `significantHeight` is `4·√(Σa²/2)`. `stormComponents` builds
a sea for a given Hs and peak period: a JONSWAP spectrum (γ 3.3, a
fetch-limited lake sea) cut into 24 bins from 0.65 to 2.2 times the peak
frequency, each bin's frequency jittered inside it (equal bins would
repeat the record every 1/Δf, about 150 s), directions spread ±30° about
the mean by a golden-ratio walk, phases from a fixed integer hash, and the
amplitudes scaled so 4σ is exactly Hs (a 6-hour record at any point is
within 5%: `waves.test.ts`).

A wave group (`storm.groups`, the "three sisters") is a packet on top:
`η = A·exp(−½((s − c_g·τ)/L)²)·cos(k₀·s − ω₀·τ)`, s the distance along its
direction from where its biggest crest passes at its time, τ the time
since, `A = heightM/2` (`heightM` is crest to trough), `c_g = g/(2ω₀)` and
`2.355·L = count·λ₀` (its `count` waves stand within the half-height
width). Its envelope does not spread (a few minutes either side is what it
is for), and past 8 L it adds nothing. A group with no position is
locked onto the sea's own highest crest within half its period of its
time, the sea sampled where she is at each candidate time and the group
placed there (`lockGroups` on a path), so its biggest wave rides on a
crest under her: otherwise the sea's phases alone decide whether it lands
on a crest or in a trough, and a 4 m group could lower the waves there.
Before a run (`stormOf`) her path is predicted (her headway along x, the
drift along y); in the run, `GROUP_RELOCK_S` (300 s) before the group,
the sim locks it again on her real path (her position then, her way and
her surge), and `SimTrack.storm` is the field as run, the one the scene
draws. So early the group's envelope at her is under 0.2% of its height,
and the re-lock moves the waves she has already met by millimetres.

Buoyancy, the hull's openings and the deck edges still see the still
sea (the waves' mean): only the deck openings see the waves.

**Riding the waves (1.3, `waveRide.ts`).** A ship in a storm rides the
waves: `waveRide(storm, scale, x, y, spec, t, out)` gives her heave (m,
up positive), pitch and roll (as `BodyPose`) on the field at real time t, her
midships at earth (x, y), allocating nothing (its per-component terms
are cached per storm). It is her quasi-static, hydrostatic (Froude–Krylov)
equilibrium on the wave, the long-wave limit of strip theory: each
component (and each group's carrier, at her middle's envelope) adds

- heave `a·e^(−kT)·sinc(kx·L/2)·sinc(ky·B/2)·cos ψ`: the wave's pressure
  under her bottom (a draught T down, decaying as e^(kz) in deep water:
  the Smith effect; Journée & Massie, _Offshore Hydromechanics_, TU Delft
  2001, the Froude–Krylov force on a wall-sided body) averaged over a
  rectangular waterplane L × B (her LBP and beam), sinc u = sin u / u;
- pitch `atan` of its least-squares slope along her,
  `−kx·P(kx·L/2)·sinc(ky·B/2)·a·e^(−kT)·sin ψ`, P(u) = 3(sin u − u cos u)/u³
  (→ 1 for a long wave);
- roll `atan` of the surface's least-squares slope across her times the
  effective wave slope coefficient r = 0.73 + 0.6·(KG − T)/T (IMO 2008
  Intact Stability Code, Part A, 2.3; clamped to [0, 1]): 0.52 for her.

So a long swell lifts her nearly whole, and a sea about her length nearly
cancels in heave (sinc(3.3) ≈ −0.06 for her 11 s peak, 202 m along her)
and pitches her about a quarter of its slope (P(3.3) ≈ 0.25): the
"response factor for a long laker in waves shorter than her". It is
quasi-static because she meets her following sea slowly: the peak's
encounter period is about 16 s (ω_e = ω − k·U·cos 21° at 5.7 m/s), well
over her heave (≈ 7.5 s: 2π√(T·Cb/Cw·(1 + added mass)/g)) and roll
(≈ 9 s: 2π·0.38·B/√(g·GM)) periods; the dynamic magnification it leaves
out is about 1.3 undamped and less with her damping. In her real storm
(along her path, 3:30–7:30 PM) she pitches at most 2.0°, rolls at most
0.6° and heaves at most 0.8 m (0.24 m rms) (`waveRide.test.ts` holds
pitch ≤ 6°, roll ≤ 10°).

The ride is a kinematic offset, not physics fed back: buoyancy, the
water inside, the girder and her pose stay on the still-water state. A
ship-frame point (x, y) of hers rides up by `rideDz` = heave − x·pitch +
y·roll. The deck openings see the relative head over the riding lip
(`DeckSea.ride`, one heave, pitch and roll per deck sample), and the
water inside rides with her, so its head over the lip is unchanged. Only
the whole hull afloat rides; `rideWeight` eases it to 0 over
`RIDE_FADE_S` (10 s) from the step her bow goes under. The scene (her
pose, the green water drawn over her hatches) calls the same functions
with `SimTrack.storm`, `stormScale` and the frame's `realT`, so the water
on screen is the water that floods her.

What the ride does to her: it takes water away. Over 4–7 PM in her real
storm, sampled every 0.25 s on her predicted path, the sea is over her
starboard deck edge forward 1.15% of the time on her still-water pose
and 0.08% riding (her sheer, a crest under a point lifts it); over a
hatch coaming at midships 0.11% and 0.07%. Her relative motion is less
than the sea's own at every point along her (tested: x −95, 0, 62, 95 m).

**Boarding seas (1.3).** `spec.deckOpenings` are hatches, vents and other
openings in her deck, each at a ship-frame point (its lip: the coaming's
or the vent's top) into a compartment. Each step, each opening's lip is
placed in the earth frame from the pose, η sampled over it every
`DECK_SAMPLE_S` (0.25 s: four samples a 1 s step, as a crest over a hatch
lasts only a few seconds; the 0.1 s fast steps take one), and the orifice
law applied as for any opening: the sea's head `max(0, η − z)` (with her
ride, `max(0, η − (z + rideDz))`; η the second-order `boardingElevation`,
below; and on an open deck the larger of that and the green water's
level less the lip, `deckWater.ts`) less the water's inside
`max(0, level − z)`, `q = Cd·A·√(2g·Δh)`, both directions,
the mean over the samples. One step may fill the cell to the brim or
empty it, no more (the sea level does not cap water from over the deck).
An opening with `t` leaks from then. A hatch cover with `failHeadM` gives
way at the first sample with that head of green water over its lip
(`hatch-fails`, its number from 1 in spec order: list No. 1 first), and
`failedAreaM2` opens from the next sample: a rule, the head a stated
assumption in the ship's data. Without a storm the openings see the still
sea, so they take water only once she is under. With the storm 1 s steps
are kept (a 9.5 s wave has nine steps a period, more as she is overtaken
from astern: about 18 s between crests at 7 m/s), and the deck flow alone
is sub-sampled, so the Titanic's and the Lusitania's steps are unchanged.

**Crests for boarding (1.3).** Linear waves have crests as high as their
troughs are deep; a storm's crests stand higher and sharper. The deck
sees `boardingElevation`: the linear η with Tayfun's narrow-band
second-order correction, η + (k_m/2)(η² − ζ²), ζ the Hilbert transform
(each component's a·sin of its phase), k_m = Σa²k/Σa² (Tayfun,
"Narrow-band nonlinear sea waves", J. Geophys. Res. 85(C3), 1980). For a
single wave it is Stokes' second order, a·cos θ + (k·a²/2)·cos 2θ; the
mean is unchanged (`waves.test.ts`). In her storm (k_m 0.045 /m, a
140 m mean wave) it lifts the sea over 3 m by 0.23 m in the median, at
most 0.69 m (her afternoon's highest crest, 5.55 m, to 6.24 m).
`waveField` packs `meanK` so the shader draws the same crests;
`boardingRow` samples a row of points by phase rotation (no trigonometry
per point). Buoyancy, the ride and the group lock stay linear.

**Green water on deck (1.3, `deckWater.ts`).** A laker's spar deck has
open rails and no bulwark: a sea that tops her edge pours on, stands round
the coamings and vents, and runs off in seconds. `ShipSpec.openDeck` is a
row of bays (the Fitzgerald: one a hatch, 24 ft, from the after house to
the forecastle), each holding water under a level surface on her
cambered deck (straight from each edge to the centre line, `camberM`
higher), tilted with her list, trim and ride. Each deck sample: onto the
deck over an edge as a dam break, q = (8/27)·√g·h^1.5 per metre, h the
second-order sea's height over the riding edge (Ritter's dam-break
discharge, the flow-onto-deck model of Goda, Miyamoto & Yamamoto 1976,
Zhou, De Kat & Buchner 1999, Buchner's thesis, TU Delft 2002); off it at
critical depth, q = √g·(2h/3)^1.5 per metre (a broad-crested weir, free
overfall); both drowned by the other side (Villemonte); between
neighbouring bays the same weir over the low deck edge at their
boundary (water runs down her trim). A hatch-cover gap or vent standing
in it sees the deck water's head if that is the larger, and what flows in
leaves the bay; a split in the side shell (kind `split`) does not. Its
weight is left out of her trim and list (it averages 27–43 m³ from 6:00
to 7:10 PM in the real storm, the deck wet 48–65% of the time; leaving it
out omits about 0.2° of heel);
the coamings' footprint is not taken out of a bay's area. The rows of sea
along both edges and the centre line are sampled by `boardingRow` at the
bays' points (the hatches' own, so a hatch reads its row).

A ship in a storm never freezes as steady (the next big wave over her deck
can always come): she runs to `shelter.t` or `END_T`.

**Pumps (1.3).** `spec.pumpsM3s` replaces the 1.0 pumps: that many m³/s
in all, from the first event while the lights are on, working every hull
space (holds and tanks: a laker's ballast and bilge pumps reach them all),
aftmost wet space first, at any depth, except a compartment marked
`pumped: false` (a laden ore hold: the pellets choke the suction).
Missing: the 1.0 pumps (`PUMP_M3S` from the machinery spaces under
`PUMP_DEPTH_M`).

**Shelter (1.3).** `spec.shelter`: if she is still afloat and whole at
shown time `shelter.t`, the run logs `sheltered` and ends there,
`floated` (she reached Whitefish Bay).

Ram mode's struck ship (2.0; `isRamSpec`, from `ram/marker.ts`, a
module of type imports only so the sim can read it without a cycle)
makes shelter only once she is also `steady` (her
water has stopped rising, `floating-steady`). Cowes Roads at 40 minutes
fits the Olympic's afternoon, two small holes settled long before, but a
ram blow can leave her still filling then: a stopped Lusitania, struck by
any bow, had about 43,000 t aboard, a 19° list and 6,350 t more in the
last five minutes, and was called afloat; run on, she rests on the 20 m
floor. So a ram target still filling runs on until she settles (the
shelter rule then), sinks, or the night ends. If the night ends (or the
Empress's river, which has no shelter, reaches its end) with her still
filling by the same test, the track says so (`SimTrack.stillFilling`) and
ram mode calls her "filling", never afloat. The Olympic's real
afternoon (HMS Hawke), the rammer's own run and every other story keep
the rule exactly.

**Steady headway (1.3).** `headway` without `halfLifeS`: u₀ (her engine
still turning) until the step after `bow-under`, then
`u₀·2^(−(t − t_under)/HEADWAY_LOST_HALF_LIFE_S)` (45 s: a flooded hull
of about 40,000 t with its added mass, against the drag of its whole
section, about 250 m² at Cd 1, 6 MN at 7 m/s), integrated exactly; lost
for good at the first touch of the floor, as 1.1. A settled hull still
carries steady way. With `halfLifeS` it is 1.1's decay exactly.

**Watertight doors (1.4).** `spec.doors`: each `BulkheadDoor` is an
opening of `areaM2` from `zLow` to `zHigh` in the transverse bulkhead at
`x` between two neighbouring compartments (`aftId`, `fwdId`), on the
centre line or `y` off it (1.38, the Empress: a door at her side sits
lower on a list toward it; missing, 0): the fore-and-aft analogue of
cross flow. Water runs either
way by the orifice law on the head difference over four strips of its
height, as a hull opening's,
`q = Σₖ Cd·(A/4)·√(2g·|hₐ,ₖ − h_b,ₖ|)·sign`, `h·,ₖ = max(0, surface −
z_k)` (a full cell's head as for a spill), capped like a spill to
half-equalise per step (`doorFlow`, `CD_OPENING` 0.6, `FLOW_CAP` 0.5). A
`kind: "door"` door is a watertight door: `SimOptions.doorsClosed` shuts
it. A `kind: "damage"` one is a bulkhead torn by the blast and never
shuts. Each body links a door whose two compartments both have a cell in
it at the door's x, so a break at the door ends it; in a space cut at a
tween deck the door opens into the cell that holds its middle (under the
deck, or the room over it on its side). No `doors`: no links,
the same code path as before (`doors.test.ts`).

**A speed profile (1.4).** `headway.profile`: [shown s, m/s] pairs, t
ascending, linear between, held past the ends. While she floats it
replaces `startMs`/`halfLifeS`: `u(t)` from the table, integrated
exactly per step (trapezoids on each linear piece) into her earth
distance; once she is under (the step after `bow-under`) her way decays
from `u(t_under)` with `HEADWAY_LOST_HALF_LIFE_S`, as steady way does. A
settled hull is still carried. `speedAt(h, t, opts, lostAt)` is the rate
`headwayRun` integrates. `SimOptions.enginesStopped` (`headwayOf`) drops
the profile and the turn at the first event: she coasts from her speed
then, `u = u₀·2^(−t/T½)` with `HEADWAY_STOP_HALF_LIFE_S` (150 s, or her
own `halfLifeS`): a 53,000 t liner (about 56,000 t with her surge added
mass) at 21 kn meets about 2 MN of resistance (22 MW of effective power,
60 % of 50,000 shp), an initial slowing of 0.036 m/s², an exponential
half-life of about 210 s from that start; her stopped screws dragging and
a bow trimmed down by the flooding add about 40 % to the drag.

**A turn (1.4).** `headway.turn`: [shown s, yaw deg] pairs (+ to port: a
turn to starboard is −), linear, held past the ends; `headingAt` gives
radians. Pose and position only: each step her way (`headwayRun`) is
laid along the heading at the step's middle into earth x and y
(`Δx = d·cos ψ`, `Δy = d·sin ψ`; held at its value when she went under),
and every floating body is turned to the heading about its centre of
mass (`turnTo`: earth x and y only). `stepFloat` places the origin with
the yaw and lays her surge along it; the drift stays earth y. Flooding,
heave, pitch and roll never see yaw, so a turning run's are a straight
run's to 1e-9 (`turn.test.ts`). Once a body is under, the descent's own
yaw (the stern's spin) takes over from the last heading. With her
engines stopped there is no turn. Not for storm ships (the wave ride and
the re-locked groups assume her heading is 0).

**Ram head (1.4).** `headway.ram: { cp, fromX }`: while she has way, the
sea's head at each submerged strip of a hull opening or porthole piece at
x ≥ `fromX` gains the dynamic head `Cp·u²/2g` (`u = speedAt`, her speed
magnitude; 0 once she has touched the floor), so it floods as the orifice
law gives for the larger head: by `√((h + Cp·u²/2g)/h)` against the same
opening at rest (`ramHead.test.ts`). Strips above the sea gain nothing;
openings aft of `fromX` are untouched. The head is set on each body
(`Body.ramHead`) every step and read by `seaInflow` for openings marked
`ram`.

**What-ifs for a storm (1.3).** `SimOptions.storm` scales the field's
heights (`STORM_SCALE`: calmer 0.6, Hs 7.6 → 4.6 m, a hard autumn gale
the lakers sailed through; worse 1.25, 9.5 m, about the highest
hindcast on Superior); `hatchesTight` (Kestner clamps all done up) gives
every hatch no leak while it holds and `HATCH_TIGHT_FAIL_FACTOR` (2)
times its failure head; `topsideDamage: false` leaves out the deck
openings of kind `vent` and `split` (her topside damage; hull openings the
run is given stay); `shoal` adds `spec.shoalOpenings` (a grounding's hull
damage, each strip once: her real run already holds them, R14) to the
openings. Each cell counts the water let in through its
deck openings (`deckIn`, m³) and through everything else (`seaIn`), for
the storm's share (`realStorm.test.ts`).

**Motion.** Weight (lightship + water) acts at G, buoyancy at B; G moves
under the net vertical force and drag, the hull turns about G (pitch and
roll). Added mass and pitch inertia are strip theory (0.7 × ρπs²/8 per metre
of submerged breadth s); damping is linear (a fraction of critical from the
waterplane's own stiffness) plus quadratic drag at every station; both are
applied implicitly. Fixed steps: `SIM_STEP_S` 1 s while slow, `FAST_STEP_S`
0.1 s once the lights flicker, the trim passes 8°, the pitch rate climbs or
she breaks (frames follow: 1 s then 0.1 s). Water in the superstructure is
not allowed to run across the ship (cabins and corridors cut it up); water in
the hull is.

**Girder and breakup.** Load per station = buoyancy − (lightship + water) ×
(g + the station's own acceleration), normal to the hull's axis; shear is its
running sum, the bending moment the running integral, with a linear closure
correction. Strength is `girder.hogMaxNm` / `sagMaxNm` over the middle half,
falling to 30% at the ends, and 0.85 of that over the engine spaces (their
casings cut through every deck). The hull breaks at the station where
moment/strength first reaches 1; a bulkhead within 2.5 m takes the break.
Then there are two bodies, `stern` and `bow`, each with its own cells (the
compartment at the break split by x, its water split by the level), its own
lightship slice and the whole ship's motion at that moment. The broken face
is open to the sea (40% of the section), and the hull is torn for 25 m either
side: each cell with an end within 25 m gets an opening there, the nearer the
larger. The bow plunges; the stern settles back, floods, rises nearly
vertical and goes.

**The way down.** A body whose highest point is under the sea is flooded: it
falls under its lightship weight less what its steel displaces
(`STEEL_BUOYANCY` 0.2), against drag on the area it shows the flow, carrying
its water. The bow keeps its nose down (40°) and glides forward (0.16 m per
m down: the wreck's bow lies about 600 m from the stern); the stern tumbles
slowly toward level and spins. Every turn of the fall is about the body's
own centre of mass (the flooded hull's), as afloat: the origin is placed to
match, so nothing circles an empty point. At the floor the first point to
touch (the stem, for the bow) is held where it went in while its plough
depth eases in over a couple of seconds (15 m for the bow, 4 m for the
stern; `PLOUGH_TIME_S` 5 s real, about 0.8 s on screen at the ×6 descent); the rest of the body turns about that
point and comes down. The bow settles upright with a slight bow-down rest
(its after end bedded 3 m), the stern level (the 1.0 rest: a rule, the
mud not modelled). A whole hull that falls onto its after half (1.4: a
stern-first plunge in water shallower than she is long: some Carpathia
What-ifs) lands as a stern does, crushed 4 m in and settling along the floor
(`sternFirst`); the bow's nose-down rest about its stern would swing her
bow some 60 m into the floor. **Her way down is seen (R22, `pivotDrag`,
the Carpathia only).** A whole hull that lands on its bow in water
shallower than she is long (170 m in 150 m) would, by the plough rule's
5 s ease, swing from 57° to level in a couple of seconds, her stern's top
at some 75 m/s. With `pivotDrag` it swings about the contact no faster
than the water lets it: her weight in water W′ = m g (1 − 0.2) acts at
her centre of mass, an arm d = |x_G − x_c| cos θ from the contact, and
each metre of hull r out from the contact meets pressure drag ½ ρ Cd B
(ω r)² (B her mean breadth, plan area over length, Cd `DRAG_CD` 1), whose
moment over her length L is ⅛ ρ Cd B ω² L⁴. They balance at
ω = √(8 W′ d / (ρ Cd B L⁴)) (`pivotRate` in `descent.ts`): for her
about 0.06 rad/s at 57°, 0.08 at level, so her stern's top comes down at
up to about 12 m/s (its terminal speed; added mass only shortens the
approach to it), and the 1.0 ease takes over within a few degrees of
rest. Her `stern-lands` then comes when the lowest point of her after
quarter reaches the floor (16 s after stern-under), not as her bow
touches; with `descentTimeScale` 1 (the Fitzgerald's R11) the way down
plays in real time: 31 s from stern-under to rest on the real morning.
Missing `pivotDrag`, every other ship keeps the plough rule exactly
(`seabed.test.ts`: a 200 m box in 150 m of sea, with and without). A hull already on the floor when she went
under keeps the 1.0 rule, and no other ship's real run lands this way
(`seabed.test.ts`: a 200 m box flooded aft through 250 m of sea). The rule
is not hers alone: any ship's What-if hull that lands whole and stern first
in `touch()` (`descent.ts`) now rests this way too, and the goldens do not
pin those runs (they cover the real runs only). A ship with a surveyed wreck (`spec.wreck`: the
Lusitania lies on her starboard side) rests by that survey instead, **a
rule, not physics**: landing listed at least `minListDeg` (10°) toward
the wreck's side, she eases over to `restDeg` (75°) or keeps her list if
that is more; landing any other way, she keeps the list she landed with.
After a break, `spec.wreckParts` gives each part its own rule (1.3), also
**a rule, not physics**: `bow` is the `wreck` rule's terms for the bow
(missing: `wreck`, else the 1.0 rest); `stern.capsize` makes the stern,
once wholly under, roll toward the side it leans (starboard if level) at
`STERN_CAPSIZE_DEG_S` (10° a real second: over in 18 s, about its fall of
160 m at 10 m/s) until it lies at `restDeg` (about 180°: upside down),
then land so. A stern that reaches the floor still rolling (or was already
on it) finishes its roll there at the same rate, re-seated each step so
its deck swings onto the floor, not into it. A 200 m box in 120 m of sea,
flooded at the bow, strikes the floor with her stern up and breaks 150 s
later; her bow rests upright and her stern upside down, about 5 m apart
(`wreckParts.test.ts`).
The physics brings the Lusitania down listed 25°–77° to starboard; the
rule settles the rest. The Titanic has no `wreck`, so her rests are
1.0's. Terminal speeds come out about
13 m/s (bow) and 10 m/s (stern). The run ends when every part rests, or at
`END_T` (`t = 22800`, 6 h 20 min after the first event: 6:00 AM for the
Titanic, 8:30 PM for the Lusitania) if any part still floats. Each floating body freezes
once it has stopped moving and taking water for 5 minutes (after a break,
each half on its own; for a torpedo ship the water also counts as still
when its net flow averaged over about `STEADY_AVG_S`, 2 minutes, is under
0.05 m³/s: a 24 m² torpedo hole trades a cubic metre or two with the sea
in a slow cycle of tiny steps around her level, which never lets the
instant value settle. An iceberg ship keeps the 1.0 test exactly: on it,
boiler room 5's What-if never settles because of its pump, and 1.0 holds
it that way); when every part is frozen or on the floor the run
logs `floating-steady` and holds its pose to `END_T` at one frame a
second. Not while a torpedo is still to come (1.4: openings with a later
`t` not yet open, the Carpathia's `finisher`): a frozen hull would never
take its water, so the U-boat's return alone, at 10:50 AM, did nothing.
The Lusitania's last timed hole opens at 8 s, long before the 30-minute
earliest freeze, so her runs are unchanged.

**Events.** `forecastle-under`: the deck of the foremost superstructure box
(the forecastle), at its middle, reaches the sea. `bridge-under`: the boat
deck at the forward end of the longest box (the bridge). `funnel-falls`:
the sea reaches the funnel's base (the wave up the boat deck), or its part
leans past its stays (22° for the forward funnel, 6° more for each one
aft); on the real night funnel 0 goes just before the break, the rest
after it, one by one. A funnel with `falls: false` never falls (the
Fitzgerald's welded stack: the stays rule is the liners'). `lights-flicker`: trim 10° or a funnel down;
`lights-out`: the breakup, or 4 m of water in the aftmost engine space (the
dynamos).

`bow-under` fires once, the first of: every compartment of the whole hull
forward of midships under the sea (before a break: the bow has gone from
view; on the real night 31 s before the break), or the bow body wholly under
after a break (if the first never fired). `stern-under` fires when the last
of her goes under (`sankAtT`). `bow-lands` / `stern-lands` when each end
first touches the floor, which may be while she is still afloat (a whole
hull: a contact forward of its middle is the bow's, aft the stern's); a
hull that sinks in one piece logs both at the same moment. `explosion` is
a scripted event (the Lusitania's second explosion). Events found during a
step carry the time at its start; the first frame after shows them.
`SimFrame.groundedParts` lists the parts touching the floor (afloat or
landed), empty while none do. Every event carries `t` (shown) and `realT` (real) seconds after the
collision. Scripted events fire only while she is afloat and whole;
`last-boat` follows the last `boat-lowered`.

**Lights.** `power` is 1, then from `lights-flicker` a fixed pattern of dips
(a hash of the time, ten frames a second), then 0.

**Hoses (the Normandie).** `ShipSpec.hoses` (`HoseSpec`: `id`, `side`,
`into`, `fromT`, `toT`, `m3s`) pours water aboard from outside: from shown
`fromT` to `toT` each hose adds `m3s` × `FIRE_WATER[opts.fireWater]`
(`little` 0.25, `real` 1, `lot` 1.5) to the boxes it names, shared by the
room each has left (`pourHoses`, `Body.hoseIn`); what a full box cannot hold
runs off. The rate is what stays aboard (most hose water runs off a ship),
a stated input. In a box with rooms the water lands only in the rooms that
reach the hose's side (the streams come in through that side's windows).
From there it is water like any other: a level surface in its room, out
through openings under it, down through floor openings. Only the whole
hull afloat takes it (nothing after a break). `SimFrame.hoseM3s` gives each
hose's rate now (0 while off; the nearer frame's when sampled, no fade).
`SimTrack.holes` lists the run's own hull holes (the given openings and,
with `shoal`, the shoal strips; not portholes, casings, sea cocks or deck
openings), and each frame's `SimFrame.holeM3s` the sea's inflow through
each now (m³/s, to 1e-3, 0 until it opens; `sampleTrack` blends it): a
read of the state in `frame()` by `seaInflow`'s orifice law on its four
strips (ram head included), wherever a break moved it, never fed back.
A ship with trapped air is read without the air's head. The scene's
white water at the holes (`damageFx/holeJets.ts`) draws from it.
A run with hoses and no `boxWaterAtSide` would weigh box water on the
centre line; the Normandie sets `boxWaterAtSide`, so her box water weighs
at its level-surface centroid (`solveLevel`'s `wy`): the free-surface
effect her list rests on (`boxFreeSurface.test.ts`, fast lane: a box's
water heeled 20° to port lies more than 8 m to port).

**Rooms in a box (the Normandie).** `superstructure[i].rooms` (`wallsY`,
`doorM2`) cuts a box, in the sim only, into rooms side by side between
fore-and-aft walls (`boxSlice`'s `band`; the scene, X-ray, walk and dive
still see one box). Each room is its own cell with its own level surface,
so water poured on one side stays on that side; it crosses a wall only
through `doorM2` (total along the box, in pieces at most 10 m long at the
floor) by the orifice law (`crossFlow`, both ways). Only an outer room's
lower edge lets the sea in (`sideOpen`). `SimFrame.boxWater` sums a box's
rooms. A box's floor openings (`drainM2` at each of `drainY`) run down to
the box or hull space under them the same way (the Normandie's are 0).

**Tween decks (the Normandie).** `Compartment.tweenDeck` (`z`, `wallsY`,
`downM2PerM`, `doorM2PerM`) cuts a hull space at a deck: the space under
the deck keeps the compartment's index and id (`SliceClip.zHi`: it has no
deck edge, so no downflooding of its own), and rooms over it to the deck
edge, side by side between `wallsY` (`SliceClip.zLo` and `band`), are
added after every compartment's cell. An opening or scuttle above the deck
lands in the room on its side, where the water lies under its own level
surface: high and to one side, as her accounts say the river water lay
("thousands of tons accumulated on her upper decks"). It goes down
through `downM2PerM` (stairways, hatches, lift trunks: m² per metre of the
space's length, shared by the rooms by breadth) and across the walls
through `doorM2PerM`, both point openings at the deck by the orifice law
(`tweenLinksOf`). Volumes add up: the space under and the rooms over it
equal the uncut space (`boxFreeSurface.test.ts`). Waterplane quantities of
a cut space come from its full-breadth stand-in, as a wing's do.

**Steady and the floor (the Normandie).** A run with box or tween-deck
openings is not steady while water still runs through them
(`Body.drainFlow` over 1e-4 m³/s). `slowOnFloor` keeps the slow step and
frames after the floor is first touched (she lies on the mud for hours
before she rolls over); every other ship goes to fast steps for good.
A `"fire"` run that ends with her on the mud ends `aground`. Every one of
these is gated by a spec field the earlier ships do not set, so their
tracks are unchanged.

## A coast: seabed, drift path, heeling moments, blackout, rest aground (1.9)

Built for the Costa Concordia (her figures and sources come with her data,
in "The Concordia's data and sources"). Each piece is an optional
`ShipSpec` field, `undefined` for every earlier ship, and gated on it: the
Titanic, Lusitania, Fitzgerald, Carpathia and Britannic goldens hold to
1e-9 (`*Golden.test.ts`).

- **The seabed** (`seabed`, physics of contact on a stated floor). Depth
  from the distance offshore: `shore` is a polyline in the earth frame
  (x along her heading at the first event, y to port, origin her midships
  then), `seaSide` says which side is sea; the distance is the nearest
  segment's by projection, signed by side (at a corner, by both segments'
  normals). `profile` gives [metres offshore, depth] pairs, linear, held
  past its ends (inshore of its first point: its first depth). A rock
  bump (`rocks`) at r from its centre inside `radiusM` lifts the floor to
  `topDepthM + (r/radiusM)²·(d − topDepthM)`, d the profile's depth there
  (so it meets the profile at its edge). `floorAt(spec, x, y)` is pure and
  allocation-free; without a seabed it is −`seaDepthM` exactly. The floor
  contact afloat (1.1's springs, dampers and friction) looks up the floor
  under each hull vertex at its earth x, y (her origin plus its ship x, y
  turned by her heading; pitch and roll's few metres of shift are left
  out), skipped while her hull is clear of the highest floor within reach
  (`floorTopNear`). The fall, the landing and R22's stern-down test read
  the floor under the body's lowest point.
  Two speed-ups change no result (the Concordia's tracks are bit for bit
  the same with and without them): `shoreDistance` scans only the shore
  segments that can be nearest in the point's 25 m cell (worked out once
  per cell: those within the cell's diagonal of the nearest from its
  centre); and the floor contact and the rest aground skip a hull vertex
  whose clearance over the floor at its last lookup is more than the
  floor can have risen since (`floorNear`: the distance it has moved ×
  `seabedSlopeNear`, the profile's steepest slope plus each nearby rock
  bump's rise over its radius, renewed every 10 m). A skipped vertex is
  one whose depth into the floor is ≤ 0, which the contact ignores
  anyway. Before them the Concordia's real night took about 15 s, nearly
  all of it the floor under every vertex in each 0.6 s step aground.
- **The hold on the floor** (a rule, not physics). On a seabed or a drift
  path, once her way is lost on the floor her origin's earth x, y are held
  where she touched: no sway, no slide.
- **The drift path** (`headway.path`, a rule, not physics, as the
  Britannic's `turn` is). [shown s, earth x, earth y, heading°] points;
  her origin follows a Catmull-Rom curve through them (each end point its
  own outer neighbour), her heading turns linearly between points the
  shortest way round; both hold past the ends. Pose and position only:
  heave, pitch, roll and the flooding never see it (her 0.02 m/s drift is
  off; leeway is folded into the path's heading and positions). Her way
  through the water (the ram head's speed) is the path's speed. Lost for
  good at her first floor touch. While the path still carries her (before
  its last point, her way not lost) she never freezes as steady: a frozen
  hull would glide on through rocks and shore without touching them. `SimOptions.toSea` follows `pathToSea`
  instead (the same points until it parts; the curve agrees up to the
  second-to-last shared point).
- **Heeling moments** (`heel`, physics with cited inputs). `wind`: M =
  ½ ρ_air C_d A V² cos β |cos β| h, ρ_air 1.225 kg/m³, β the wind's angle
  off her beam from her heading (`fromDeg` is where it comes from, + to
  port of her heading at the first event); it acts in the roll equation
  like any moment, during settling too (she starts heeled by it). The
  projected area is not reduced with heel (stated). `rock`: a mass (t) at
  a ship-frame point from shown `t`, part of her weight and centre of mass
  from then (its own buoyancy is the data's to state), in the floating
  body whose length holds its x (after a break, that part only). Tests:
  `heelMoments.test.ts` (static angle M/(Δ·g·GM) within 5%).
- **The blackout** (`blackout`, a rule, its threshold calibrated).
  `lights-out` the step the named compartment's water is `depthM` deep,
  in place of the 1.0 dynamo rule; the pumps stop with the lights (as
  before); `SimFrame.power` after it is `emergencyLight` (her batteries'
  emergency lighting), never 0. A `compartmentId` that is none of hers is
  a data error: the run throws.
- **The rest aground** (`aground`, a rule, not physics, like `wreck`). A
  whole floating body touching the floor with its way lost and listed at
  least `minListDeg` toward the side of `restDeg` logs `aground`; from
  there her roll follows `pace` ([real s, deg]) starting from wherever
  physics left her (points she is already past are skipped), never back,
  to `restDeg`. Each step she rolls on the hull point lowest then (its
  earth x, y kept) and is re-seated so her deepest point is as deep in the
  floor as when the rule began (the Lusitania's `seated` rule); pitch,
  heading and the water aboard stay (no more flooding). At `restDeg` it
  logs `floating-steady` and the run ends, outcome `"aground"` (a lost
  ship that did not go under; also at `endT` once the rule has begun). A
  pace that stops short of `restDeg` rests where it ends (at its last
  time), so a run never grinds on to `endT` at the slow aground step.
- **Time aground** (`agroundTimeScale`, a rule of presentation). Once
  `aground` fires, shown time runs that many times slower than real (as
  `descentTimeScale` does under water); frames carry `realT`.
- **Water in the superstructure** (`boxWaterAtSide`, physics). Water in a
  box weighs at its own transverse centre (the low side it came in by),
  not on the centre line (the 1.0 rule: cabins cut it up). With it a box
  flooded to the sea's level is buoyant only by the 5% water cannot fill.
  `superstructureGz.test.ts`: a 14 m box hull with a 30 m deckhouse along
  her whole length, 0–90° in 10° steps, matches the analytic GZ of its
  section within 3% (or 3 cm), dry and flooded; without the flag the
  flooded deckhouse keeps up to 1.5 m of false righting lever past 40°.
- **Her spill along the bulkhead deck** (`spillBreadth`, physics with a
  stated input). The share of the breadth at a bulkhead top that water
  spills across, in place of SPILL_BREADTH (0.1) for her: her closed
  splashtight doors are the weir.
- **Weight moved across her** (`heel.muster`, physics with an estimated
  input). A heeling moment massT·g·(−y), ramped in from `fromT` to `toT`:
  her people at their muster stations and her boats swung out on one
  side. A moment only; no weight is added.
- **Her drift only without power** (`headway.pathWhenOpen`, a rule). The
  drift path is followed only in a run whose hull openings reach one of
  the named spaces (her motor and switchboard rooms); any other run keeps
  her way (`startMs`, straight on).
- **A rocks ship's door, her real night's** (a rule). Her `kind: "door"`
  doors are open only in a run holding all of her real openings (a hand
  opened hers that night); a What if keeps them shut.
- **A rocks ship's What if** (`gash`). A compartment the real night did
  not tear gets `gash` (side, heights, area) at its middle, in place of the
  iceberg's 0.2 m² on the starboard side.
- **Steady, for a rocks ship.** Her gashes and door trade water with the
  sea in a slow cycle around her level, as a torpedo's holes do: the
  averaged flow counts toward `floating-steady` (the torpedo and mine
  ships' test).
- **Scripted events in real time** (`agroundTimeScale` ships). Their
  `scripted` times are real seconds after the first event (shown time runs
  fast once she is aground); every other ship's stay shown seconds.
- **A rocks ship's strike and boats** (`cause: "rocks"`, rules). A run
  with no hull opening never struck: no `collision` event (she sails
  safely past). Her `scripted` events (her boats) follow her abandoning
  ship, which only her drift brings (her power lost: `pathWhenOpen`); a
  run that keeps her power sails on and lowers none. Every other cause
  keeps its `collision` and its scripted events in every run.

## Trapped air and named spaces (the Poseidon)

Built for the Poseidon, a ship that floats upside down. Both pieces are
physics, each gated on an optional field (`ShipSpec.trappedAir`,
`superstructure[i].id`) that every earlier ship leaves out: the six
goldens (Titanic, Lusitania, Fitzgerald, Carpathia, Britannic, Concordia)
and `concordiaToSeaFixture` hold unchanged.

**Why.** Without it a space's water rises until its head inside meets the
sea's: right for a ship the right way up, whose air escapes up through
her decks. Upside down every space would fill to the sea's level and she
would sink at once. A real capsized hull floats on the air caught in it.

**Trapped air** (`trappedAir`, `air.ts`, `body.ts`, `flooding.ts`). Each
cell of a body (a hull compartment or part of one, a superstructure box)
has an air mass m in atmosphere·m³ (the volume it would fill at the
surface), one `Float64Array` per body (`Body.air`):

- **Sealed or open.** A cell is open when some way out of it touches its
  air (is above its water's surface, earth z) and is above the sea: a
  strip of an opening, a point of its deck edge (hull) or lower edge
  (box), an open deck opening (`cellSealed`). An open cell's air is at
  the atmosphere's pressure: m = V, its air volume (V = capacity ×
  permeability − water), and its head h = 0. A sealed cell keeps its m.
  A full cell has none: with a way out above the sea it drains as
  before (air comes in there); with every way out under the sea it holds
  its water, an upturned glass.
- **Boyle** (isothermal, [BOY]): a sealed cell's gauge head is
  h = p_atm/(ρg)·(m/V − 1) (`airHeadM`; p_atm = 101,325 Pa, `P_ATM`), so
  10.08 m of sea water per atmosphere of overpressure.
- **Water** through every way in (hull openings, deck edge and box flood
  points, the burst vents) by the orifice law, the inside head raised by
  h: q = Cd·A·√(2g·Δh), Δh = sea head − (inside head + h). Where a point
  is in the air (above the water inside) the inside head is h alone. So a
  sealed space's water stands below the sea's level by its air's head;
  her buoyancy comes out of the hydrostatics unchanged (her envelope's
  sea clip; the dry part of each cell is displaced sea, its water is her
  weight).
- **Air out** where a point in the air is under the sea and the air's
  pressure beats the sea's there: the orifice law for a gas,
  Q = Cd·A·√(2Δp/ρ_air) at the pocket's pressure (ρ_air = 1.225 kg/m³ ×
  p/p_atm, isothermal), counted back to the surface (× p/p_atm)
  (`gasOutflow`). Plus her stated slow leaks (`trappedAir.leakM2`, m² per
  cell by its kind, `box` for boxes: the ducts, stairways and door seals
  a real ship is full of), out of the cell's top to the sea's head there
  (or the open air if the top is out of the sea). The burst vents
  (`VENT_BURST_M`) count as a way out for her air too. **Air never comes
  back in under water** (`gasOutflow` is 0 for Δp ≤ 0); it comes back only
  through a way out above the sea, which opens the cell.
- **The ceiling (a rule, not physics).** A point in the air within
  `AIR_CEILING_M` (0.5 m) of the cell's top is in its ceiling: air,
  lighter than the sea, escapes up through it as fast as water comes in
  (an exchange flow: each m³ of water in lets a m³ of air out, so the head
  stays). The 0.5 m band and the 1:1 exchange are chosen, not derived:
  one pocket per cell cannot model air and water passing each other
  through one hole, so this stands in for it. So a hatch at the top
  of a space under the sea cannot hold its air: an upright ship with
  trapped air sinks as one without does (the long box ship, four holds
  holed: under at 380 s against 355 s). Lower in a space the air leaves only when its pressure
  beats the sea's.
- **Between cells** water spills, crosses and runs through doors on each
  side's pressure at the gap (its water's head plus its air's), and only
  water passes: the side the pressure drives from must have water at the
  gap. **No air passes between cells** (each keeps its own pocket).
- **The step.** One pocket per cell; its head is found from the last
  step's water and m before the flows. Two caps keep the 1 s step from
  overshooting: the water in (or out) one step may close no more than
  `FLOW_CAP` of the gap to the water at which h would meet the largest
  driving head (`capAirFlow`), and the air out no more than `FLOW_CAP` of
  the gap to the mass at which h meets the sea's at its shallowest way
  out. Allocation-free: the per-cell arrays are made with the body; at a
  break each cell's air goes with it, a cell cut in two sharing its air
  by the halves' air volumes.
- **Deep**, Boyle squeezes the air and she loses lift as she goes down:
  honest, no rule.

Missing `trappedAir`: exactly the 1.0 code path (`seaInflow`, `spill`,
`crossFlow`, `doorFlow` take the air's heads only when she has some).

**Named spaces** (`superstructure[i].id`). An `Opening.compartmentId` may
name a box: the hole opens into that box (at its own side, the deck's
breadth or its `halfBreadthM`), at once or at its time (`boxAt`, after a
break too). For a ship with trapped air a box floods over its **lowest
edge at the pose** (`edgeVertex`: the two lowest of its section's four
corners; upright its lower corners, keel up its roof's edges, on its side
the wall underneath); every other ship keeps the 1.0 ship-frame lower
corners. A box with an id puts `SimFrame.boxWater` (0..1 per box, spec
order, its parts summed after a break) in every frame (`sampleTrack`
blends it); missing otherwise. A box may stand on another (`baseZ`, its
floor above the keel: a tier over a tier, the Poseidon's ballroom on
decks 12–13); missing, it stands on the deck edge (`sheerZ`), as every
earlier ship's.

**Tests** (box test ships, `__tests__/`): `trappedAir` (a sealed space held
keel up with its open face 10 m down at the Boyle answer ±1%; a box ship
turned keel up floats at her Boyle draught ±2%; a 0.01 m² leak at about
5.6 m of head at the gas orifice rate ±5%, emptying the pocket down to
the sea's level; air never rising under water; an upright ship open to
the air floods frame for frame as without it, and holed past saving
sinks as without it), `boxSpaces` (an opening
into a named box, the orifice law through it, flood points at the pose,
`boxWater`), `keelUpGz` (the tower ship's GZ 0–180° in 10° steps against
the analytic section within 3%; keel up with her deckhouse flooded and
her hull's air sealed she floats keel up 3.5 m out with her air at
5.55 m of head, and a nudge of 5° in roll and 2° in pitch dies away
within 120 s).

**Physics vs rules.** All of this is physics (Boyle's law, the orifice
laws for water and gas, hydrostatics) but one rule: the ceiling exchange
(its 0.5 m band and its 1:1 exchange, chosen). The stated inputs are the
leaks (`leakM2`, a stated range of 0.001–0.05 m² per cell) and where her
openings are.

**Limits.** Isothermal (a real pocket squeezed fast warms a little and
cools back); one pocket per cell (a real space's air can be caught in
several places under its decks and beams); no air between cells; the gas
orifice is incompressible (past a pressure ratio of about 0.53 real flow
chokes: near the surface, a pocket at more than about 9 m of head leaks
slower than this says); the water and air through one point
are one or the other each step, except at the ceiling; a box with trapped
air and no opening above its lower edge is a diving bell and keeps its
air (give a ship's boxes the openings she has: windows, doors).

## The wave, capsized, short ends and the dive keel up (the Poseidon)

Built for the Poseidon, rolled over by one giant wave. Each piece is gated
on an optional field every earlier ship leaves out (`ShipSpec.wave`,
`blackout.listDeg`, `capsizeTimeScale`, `rideOut`, `endS`, a `wreck` with
`restDeg` ≥ 150, `cause: "wave"`): the six goldens and
`concordiaToSeaFixture` hold unchanged.

**The wave (`spec.wave`, `wave.ts`): a rule, not physics.** The sim has
no honest model of a breaking wave's impact on a ship (a slamming load
on her side and superstructure, green water over her decks), and no real
cruise ship has been rolled over by one ([ND] the _Norwegian Dawn_, 2005,
and [LM] the _Louis Majesty_, 2010: windows smashed decks above the sea,
both upright after). So the roll-over is stated, as the Concordia's rest
on the rocks and the Lusitania's rest on her side are:

- **Its group** (`wave.group`, a `WaveGroup`) joins her storm
  (`stormOf(spec, variant)`, `withWave`): the shared linear wave field
  (`waves.ts`) draws it and every deck opening sees it; it is locked on
  the sea's crest at her and re-locked on her real path, as any group.
  Its size is sourced: [DRA] the Draupner wave (25.6 m crest to trough in
  a sea of Hs ≈ 12 m, 1 January 1995) and [QE2] the _Queen Elizabeth 2_'s
  wave in Hurricane Luis (about 29 m, reported, 1995); [ROG] a rogue wave
  is one over twice the sea's Hs. Her values are in her data (Task 4).
- **The roll rule.** From the group's time as locked (`waveStartT`: its
  `t`, never before the first event) her roll is set each step by a
  smoothstep (3u² − 2u³: no kick at either end) from where it was to
  `peakDeg` (+ to starboard) over `rollS` real seconds (`ruleRoll`),
  turned about her centre of mass at the end of each physics step. Her
  heave, pitch, flooding, trapped air, the girder and her yaw stay
  physics around it. At `rollS` it lets go at the peak with her roll rate
  zeroed; from then physics owns her roll. The run takes small steps
  (`FAST_STEP_S`) from the wave on.
- **Out of her ride.** The group carries `ride: false` and `waveRide`
  skips it: her quasi-static, small-angle ride on a 30 m breaking wave
  would be nonsense, and the rule owns her roll. Her swell's ride stays
  and fades out over `rollS` from the wave (`swellFade`: 1 − smoothstep,
  the weight `waveRide` puts on the components): her ride is for a ship
  right way up. The scene rides her by the same `swellFade`
  (`stormRide.ts`).
- **The variants** (`SimOptions.wave`): `"real"`; `"smaller"` (the group
  at `smaller.heightM`, the rule's peak `smaller.peakDeg`); `"ahead"`
  (the group from `ahead.dirDeg`, no rule, and in her ride: she pitches
  up and over it, kinematic as the Fitzgerald's seas). Physics decides
  what happens after the rule in each.
- **Spots** (`cause: "wave"`): her What-if spots are `wave.spots` (what
  the wave smashes; `whatIfSpots`), every one real (`whatIfRealIds`), and
  a run's openings are the chosen spots' (`whatIfOpenings(spec, ids,
variant)`): the same for the smaller wave, only the `fwd` spots from
  ahead (it breaks over her bow). Each opening opens at its own `t`.

**Blackout by list (`blackout.listDeg`): a rule.** `lights-out` the step
her list passes `listDeg` (however far round she has rolled), then
`SimFrame.power` is `emergencyLight` (her batteries), never 0, and the
pumps stop, as the Concordia's water rule (which still applies). The
threshold is calibrated, not sourced: [SOL] SOLAS II-1 Reg. 26 and IACS
UR M46 ask machinery to work at 15° static and 22.5° dynamic heel; past
that her generators trip and lubrication fails, and her 60° is a stated
margin over it.

**`capsized`** (an event and an outcome, appended to the sets). The event
fires once, when the rule lets go with her list past `CAPSIZED_DEG`
(150°), or whenever physics takes a wave ship's whole hull afloat past
it. Once it fires, shown time runs `capsizeTimeScale` times slower than
real (as `agroundTimeScale`; 6 for her): her keel-up float plays in
minutes, frames carry `realT`, and her clock stays true.

**`rideOut` (a rule).** A run whose ship is whole, afloat and never
`capsized` ends `floated` (event `sheltered`: "She rode it out") the
first step at or after `afterS` shown seconds from the wave on which her
list is within `maxListDeg`. A capsized one never ends this way, even
one physics rights again.

**`endS` (a rule).** Her end (shown s after the first event) replaces
6:00 AM. There a body afloat keel up (cos roll < 0) ends with the
outcome `capsized`; one afloat the right way up `floated`, as before.

**The steady test in her storm.** Every other storm ship never runs it
(the next wave over her deck can always come). A wave ship runs it once
her rogue wave has passed (`groupPassed`: the group's envelope 8 widths
beyond her at its group speed, where `waves.ts` cuts it off) instead of
after 1800 s, with the Carpathia's pose box (`settled`) on: her hull's
physics is on still water, so a hull that has stopped can freeze; her
ride (kinematic) goes on in the scene.

**The dive keel up (`wreck.restDeg` ≥ 150): a rule.** In 1.0 a whole
hull going under eases its roll upright and its pitch to 40° bow down
(`descent.ts`): she would turn right way up on the way down. A whole
hull whose wreck rests keel up and that goes under more than half over
(cos roll < 0) keeps its roll as it falls, eased toward `restDeg` on the
side it lies (40 s, as the 1.0 roll), never back through 90°; her pitch
dives as in 1.0. She meets the floor with her lowest point, her
superstructure counted, and settles to `restDeg` keel up. Any other
hull dives as in 1.0; one that has rolled on round past 180° eases to
the nearest upright (a whole turn on), never a full circle back (exactly
1.0 for |roll| ≤ 180°, every earlier ship). A wave ship's whole hull
that has `capsized` (`Body.capsized`) dives keel up however she went
under, also from her beam ends or past them: under the sea her last air
is in her hull, on her keel side, above her centre of mass, so keel up
is the way she hangs, and the rule eases her there (40 s) rather than
modelling her air on the way down. The Fitzgerald's stern capsize
(`wreckParts.stern`) is untouched.

**The keel-under rule (`Body.keelUnder`): a rule, not physics.** A
capsized whole hull whose wreck rests keel up has the same rule from the
moment her keel amidships goes under the sea, still afloat (latched;
`stepKeelUnder`): her roll is eased toward keel up on the side she lies
(`keelUpRoll`, 40 s, never back through 90°), turned about her centre of
mass; her heave, pitch, flooding and air stay physics. Why: from then she
has no waterplane, and one air pocket per cell, each with a free surface
its full width, is all that decides her roll; real air is caught in many
pockets under decks and beams (Limits). Left to the pockets she rolled
from 229° to 352°, nearly right way up, as she went under, and the dive
rule turned her back under water (the anti-goal on screen). Real capsized
ships ([SEW]) went under keel or bow up.

**The box flood (`wave.boxFlood`): a rule, not physics.** During the
real wave's roll rule each named box fills to at least `fill` of its
volume, linearly from `fromU` to `toU` of `rollS`; its air (if it has
any) goes out with the volume the water takes, at its pressure. From
the hand-off physics carries that water (it is real box water:
`boxWater` reports it). Why a rule: the sim has no model of a breaking
wave's impact or of the water it throws aboard (see Limits), and a real
superstructure is not watertight (doors, glass, stairways, lifts). Why
it is needed: without it, a ship rolled by the rule keeps her
superstructure full of open air (the Poseidon's: about 290,000 m³, five
times her displacement): she rides up on it (keel 43 m out of the sea at
190°) and physics rolls her on round in a second (static GZ keel up,
dry: −2.65 m at 190°; with her boxes full: +1.37 m). Only the real wave
(not the smaller one, not from ahead), and only the boxes behind an open
What-if spot (`spots`: its glass broken; every spot on her real night).
A What-if that keeps a box's windows whole keeps that box dry, and
physics decides what she does with it (calibration). The spots'
openings stay honest openings on top.

**What is physics, what is a rule.** Physics: everything during the rule
but her roll, and everything after it (her keel-up attitude, her
flooding, her air, her trim and sinking, the dive's speed). Rules: the
roll's peak and pace, the blackout threshold, `rideOut`'s end, `endS`,
the box flood, the dive keeping its roll (and a capsized hull's going
back keel up), the keel-under rule, the rest keel up.

**Tests** (box test ships, `__tests__/testShips.ts`: `waveShip`, the
tower ship with trapped air in an Hs 3 m swell with a 30 m wave from
port; `keelUpShip`, a 100 m box as stable keel up as upright):
`waveRule` (the smoothstep within 0.5° every step, the hand-off at the
peak with her roll rate 0, heave, pitch and flooding moving during it,
`lights-out` the step her list passes 60° and power 0.2 after,
`capsized` once at the hand-off, shown time ×6 after it, the group out
of her ride and the swell's faded on screen too; the smaller wave
peaking at 45° and righted within 120 s; from ahead never past 15° and
the group in her ride; the What-if spots), `capsizeEnds` (`rideOut` for
the smaller wave and from ahead at `afterS`, never for a capsized run;
`endS` keel up ends `capsized`; the steady test after the group has
passed, before 1800 s), `diveKeelUp` (her list at least 150° all the way
down and 180 ± 10° at rest, her superstructure no deeper in the floor
than a plough; without the rule she turns upright on the way down).

**Limits.** No breaking-wave impact model: the rule stands in for it,
and the wave's water on her decks and in her rooms is not modelled but
by the box flood (a rule, above); her spots' openings let the sea in by
the orifice law. The
ride is not fed back into the physics (as for every storm ship). The
tower test ship, her deckhouse 30 m tall and still full of air when the
rule lets go, rolls straight back over (physics: an upturned ship
floating on a sealed deckhouse is far less stable than one the right way
up); her roll's inertia is her beam's (`ROLL_GYRATION`), so a tall hull
turns over faster than a real one would.

## Lapse physics (the Andrea Doria, 1.45)

A time-lapse story (`clockLapse`) plays hours of her clock in minutes of
the player's. Every other ship's sim steps shown seconds, so a lapse
only changes the clock on screen. The Andrea Doria's eleven hours must
still be eleven hours of physics (her spec's R5: a time-lapse film of
real physics), so `lapsePhysics: true` runs her on her clock instead
(`lapseRun`, `run.ts`):

- Her spec's times stay shown seconds, as every ship's. The run moves
  every time it can have onto her clock (`storyClockS`): her openings'
  `t`, her scripted events', her headway's `profile`, `turn` and drift
  `path`, her hoses' `fromT` and `toT`, her sea cocks' `t`, her
  `blackout.atT`, `endS`, `shelter` and the run's `endT` (the hoses, sea
  cocks, path and blackout since the Queen Elizabeth, 1.47).
- `aground` runs only with `paceFromStart` (the Normandie's and the Queen
  Elizabeth's rule): its pace's times are then lengths of the rule's own
  roll, physics seconds on her clock, so they need no moving.
- The sim steps her clock seconds; every time it writes (frames, her
  break, her sinking, the run's end) is re-timed to shown seconds by
  `shownAtClock` (the world's `shown`).
- A spec with any other timed field (`cargoOff`, `iceGrip`, `bomb`,
  `wave`, `storm`, `heel`, `pumpsOn`, an `aground` paced from the first
  event, `rideOut`, `headway.pathToSea`, a shrinking door, timed
  casings, shoal or deck openings) is refused with an error rather than
  run half on each clock.
- A crossover (`ships/crossover.ts`) copies `lapsePhysics` with the lapse:
  every ship in the Doria's night runs on her clock.

`__tests__/lapsePhysics.test.ts` (fast lane, a box ship) checks that an
hour of her clock plays in the lapse's shown time, that the run is the
clock run's physics frame for frame, re-timed, that a lapse without it
still runs in shown seconds, that timed openings move onto her clock,
that her hoses, sea cocks, drift path and blackout move too, and that a
story it cannot run on one clock throws. Her run is about 11 s in
Node (4 s to 9.35 h, the rest her capsize and sinking at the sim's fast
step); the Titanic's is 0.6 s.

## The blow (the Queen Mary, 1.48)

The Poseidon's wave is a rule: `wave.peakDeg` sets how far she rolls.
The Queen Mary's is physics with stated inputs (`wave.blow`, her spec's
R4): a breaking crest's slam on her side, as a heeling moment, with
nothing setting or limiting her roll. A wave has exactly one of the two
(`buildWorld` throws on neither or both).

The slam (`blowTerms`, `blowStruck`, `blowAim`, `blowStep`, `wave.ts`),
from the breaking-wave impact model of Goda, Haranaka and Kitahata
(1966) [GODA] and Wienke and Oumeraci (2005) [WO], with the load on the
relative normal speed squared (standard slamming physics):

- Pressure ½ ρ C_s v², C_s = 2π the slamming coefficient [WO] and v the
  crest's speed against her struck band: v = c |sin β| − (her roll rate
  × the band's lever about G), c = gT/2π the wave's speed (its group's
  period). The sim has no sway, so her band's speed is her roll's alone.
  While v > 0; it never reaches 0 (below).
- The band it strikes: from η_b(1 − λ) to η_b over the still sea, with
  η_b = 0.78 H the breaking crest's height (`crestRatio`) and λ = 0.46 the
  curling share of it that strikes (`curl`) [GODA].
- The struck area: her own side within the band (her hull from the keel
  to `sheerZ(x)`, unioned with each superstructure box from its base to
  its top), along `lengthM` of her (never more than her LBP) centred on
  midships, measured once at the blow's start with her heel and heave
  then (`earthZ`). A low ship whose side stops under the band takes less,
  or none.
- The moment: pressure × area × the lever ℓ (the struck area's centroid
  height − G's height), turning her away from where the wave comes from
  (β the wave's direction off her bow, as the wind's: full on the beam,
  nothing from ahead). Signs: a wave travelling toward her port side
  heels her to port. On a side at rest it is ½ ρ C_s (c sin β)² · area
  · ℓ (`blowPeakMoment`).
- In time it is triangular, Goda's: e(t) full at the strike, gone after
  τ = λ η_b / c, the time the curl takes to sweep its own height.
- Over each step (`blowStep`), the blow alone gives dv/dt = −K e(t) v²
  with K = ½ ρ C_s · area · ℓ² / I (her roll inertia with its added
  water, `rollInertia`), so 1/v grows by K ∫e: exact in closed form from
  her roll rate at the step's start, with the triangle integrated exactly
  (`blowImpulse`). The step's angular impulse is I (v_a − v_b) / ℓ. It is
  the same at any step size (stepping the blow in 3, 7 or 40 steps gives
  the whole blow's impulse to 1e-9); her other moments act through the
  step as always. The run takes `FAST_STEP_S` from a second before the
  blow on.
- So the blow can never roll her band faster than the crest moves: her
  rate stays under c |sin β| / ℓ however light she is, and a light ship
  with a tall side takes far less than the still side's impulse.
- It enters the roll equation as `heelM` on the whole hull only; roll is
  never written. Her righting lever, roll inertia and damping (the
  model's, unchanged) take it from there; `capsized` still fires past
  `CAPSIZED_DEG`.
- The rogue group is out of her swell ride (as the Poseidon's); with a
  blow the swell's ride fades out over `fadeS` at the wave and back in
  once the group has passed (`swellFade`, `groupPassT`).

`smaller` (the What if's smaller wave) gives its own height; the blow's
terms follow it. From ahead (sin β = 0) there is no blow.

Physics against the Poseidon's rule: the rule is a calibrated peak; the
blow's peak comes out of her hull, her inertia and the wave, so a crossover
ship takes the blow on her own side at her own size, and a light one is
bounded by the crest's speed instead of spun. For the Queen Mary the
relative speed costs about 29% of the still side's impulse: her band
reaches about 4.6 m/s (0.30 rad/s × 15.2 m) against the crest's 20.3 m/s,
so the slam has lost about 40% by its end.

Limits:

- No wave-slope roll forcing from the giant crest itself, no green water
  on her decks, and no sway (the blow turns her; it does not push her
  sideways).
- Her superstructure is sealed (R5): nothing floods through a door or
  window, however far she heels.
- Only the side within the band is struck; the crest's shape over her
  length is a flat `lengthM`.
- The relative speed is her roll's alone at the band's centroid (one
  lever for the whole band), from her rate at each step's start; her
  heave, sway and the crest's own slowing as it breaks are not in it.
- A light ship with tall sealed decks still goes far: the American
  Heritage in her wave rolls past her beam ends (about 120°) and comes
  back, floating.

`__tests__/waveBlow.test.ts` (fast lane, the box ship): the terms and
the struck band on a box, a tall side and a deckhouse with a gap, none
on a low side; the exact integral at three step sizes; no rule, roll
never set, fast steps before the blow; the relative-speed slam (the still
side's moment at the start, the closed form for the whole blow, the same
in 3, 7 or 40 steps, nothing on a side already moving at the crest's
speed); the rate jump within 3% of the relative-speed impulse / inertia;
a light box under a tall deckhouse never rolls faster than c / ℓ (the
still side's slam would spin her past it); port and starboard flip the
sign, ahead is about nothing and the smaller wave under a quarter; the
swell fades out and back; and `troops` (below).

### Troops (`spec.troops`, `SimOptions.troops`)

`troops: { massT, z }` is a load inside her displacement and KG: the
people aboard. `SimOptions.troops: false` (not a What if: her spec's
R8 drops it; the tests use it) runs her without it (`withoutTroops`, `run.ts`):
displacement less `massT`, KG back to (D·KG − m·z) / (D − m). Default
on. A crossover keeps the host's own `troops`.

## Gusts and heeled sails (the Vasa, 1.55)

The Vasa's wind is physics with stated inputs, as the Queen Mary's blow:
nothing sets or limits her heel. Two additions to `heel.wind`
(`windHeel`, `windKnAt`, `run.ts`); a wind with neither runs exactly as
before (bit-identical: `gustWind.test.ts` checks the moment ignores her
heel and the time without them).

- **Gusts** (`heel.wind.gusts`): each `{ t, riseS, holdS, fallS, kn }`.
  The wind's speed at shown second t is the steady breeze (`kn`), or the
  strongest gust then: a smoothstep rise from the breeze to the gust's
  speed, a hold, and a smoothstep fall back. The settle (300 s before
  t = 0) feels the breeze alone, so she starts at the breeze's heel; the
  step feels the gusts.
- **Heeled sails** (`heel.wind.heelPower`, n): the moment
  ½ ρ_air C_d A V² sin α |sin α| h falls as cosⁿ of her heel, and is 0
  past her beam ends (her sails and side in the sea). A heeled sail shows
  less of itself to the wind and its centre drops toward her waterline;
  cos² is the US Navy's wind-heel lever (DDS 079-1). Without a power the
  moment ignores her heel (every other ship's wind).
- **Sails** (`heel.wind.sails`): the sails' own area and lever within
  `areaM2` and `leverM`. Only a crossover reads them (below).
- **`SimOptions.gusts: false`** runs her in the breeze alone
  (`withoutGusts`); a What if.
- **`spec.ballast` and `SimOptions.ballast: true`** (`withBallast`):
  extra ballast stowed: its mass on her displacement at its height, her KG
  recomputed, and its space's permeability the one her file worked out
  (the stone's own room taken out). A What if; default off.
- **`PortholeRow.heightM`**: a row's opening height (default
  `PORTHOLE_HEIGHT_M`); her gunports are 0.6 m square.

Another ship in a sailing ship's story sets no sails: `heelFor`
(`crossover.ts`) scales only the hull's share of the story's windage
(`areaM2 − sails.areaM2`, at that share's own lever, from `leverM` and
`sails.leverM`) by her own side and upperworks, and keeps the gusts and
the power. A sailing ship in another story keeps her own hull's windage,
no sails (the story's wind scaled as every ship's).

The box-ship test (`gustWind.test.ts`, the fast lane): the wind's speed
in time; the moment's cos² and its zero past 90°; a beam wind heeling a
box to the angle where M₀·cos²φ meets Δ·g·sinφ·(GM + ½BM·tan²φ) (within
5%); a held gust leaning her to that angle at the gust's speed and back;
the breeze alone the same run as no gusts; and the ballast.

## API notes

- A track always has at least one frame (the ship at t = 0, a placeholder
  until she has settled); `sampleTrack` throws on a track with none.
- `sampleTrack(track, t)`: binary search; a frame's own time returns that
  frame, before the first or after the last returns those; otherwise
  positions, water and HUD values are lerped and angles turned the short way.
  At the break (one body to two) it returns the nearer frame's bodies.
- `eventsBetween(track, t0, t1)`: events with `t0 < t ≤ t1`, so
  consecutive windows see each event exactly once (`(-1, 0]` has the
  collision).
- `trimDeg` / `listDeg` are the whole ship's, after the break the stern's.
- `createSimRunner(spec, openings).advance(budgetMs)` builds the ship on the
  first call and then steps until the budget is spent, checked after every
  step, so a call can run one step (at most about 0.5 ms here) past it. For
  a hard 8 ms ceiling per frame the UI passes 6. `track()` is the track so
  far (live arrays; `outcome` is only meaningful once `done`).
- `SimOptions.probe` (tools and calibration only) is called after every step
  with the bodies and the girder's state; `scripts/shipwreck-sim.ts` does
  not need it.
- `ShipSpec` additions beyond the brief, both optional physical data:
  `Compartment.permeability` (default by kind, below) and `ShipSpec.tcg`
  (transverse centre of mass, + to port).
- 1.1 additions: `Compartment.span` / `crossFlowM2`, `Opening.t`,
  `ShipSpec.portholes` / `headway` (optional), `ShipSpec.clockStartS` and
  `cause` (required; the Titanic's are 11:40 PM and `"iceberg"`),
  `SimOptions.portholesOpen`, `SimProbe.lowestZ` (earth z of the lowest hull
  vertex of any body), `SimFrame.groundedParts`, `ShipSpec.wreck`
  (optional), `PortholeRow.followsSheer` (optional), `whatIfSpots`.
- 1.3 additions: `ShipSpec.waterDensity`, `storm`, `deckOpenings`,
  `shoalOpenings`, `pumpsM3s`, `shelter`, `wreckParts` (all optional),
  `headway.halfLifeS` optional; `SimOptions.storm` / `hatchesTight` /
  `topsideDamage` / `shoal`; events `hatch-fails` (index: the hatch
  number) and `sheltered`. `waveElevation(storm, x, y, t, scale)` allocates
  nothing; `waveField(storm, scale)` packs the same field for the shader
  (Float32Arrays: amplitude, k, direction cos and sin, ω, phase; and
  `GROUP_STRIDE` values per group). The sim and the scene take the storm
  through `stormOf(spec)` (groups placed and locked), scaled by
  `STORM_SCALE[opts.storm]`.
- 1.3, the Fitzgerald (Task 2): `StormSpec.ramp` (the sea building through
  time: [t, factor] pairs on the components, linear between, held beyond;
  `rampAt(storm, t)`, `significantHeight(storm, scale, t)`, and
  `waveField` packs it as `ramp`/`rampCount` for the shader);
  `Compartment.cargoT` (declared cargo, laid along the space first; the
  kind shares then split the rest of the displacement), `pumped` (overrides
  which spaces the pumps reach: a laden ore hold cannot be pumped) and
  `burstM2` (the opening once the space's deck is `VENT_BURST_M` under:
  default `VENT_BURST_M2`; a ballast tank's own vent pipes);
  `DeckOpening.tight` (a clamped cover: no leak, `HATCH_TIGHT_FAIL_FACTOR`
  × the head, as `hatchesTight` does); `cause: "storm"`; the scripted and
  event kind `radio` (a message: index in the ship's own numbering);
  `lockGroups(storm, path?)` locks a group with no place of its own onto
  the crest along a `ShipPath`; `stormOf` uses `predictedPath(spec)`, and
  the sim re-locks on her real path `GROUP_RELOCK_S` before each group and
  returns the field it ran as `SimTrack.storm` (the scene must draw that);
  `wreckParts.stern.rollDegS`;
  `RunOpening = Opening | DeckOpening` with `isDeckOpening` and
  `hullOpenings`. `simulate` / `createSimRunner` take run openings: the
  hull ones, and deck openings, which replace the ship's own
  `deckOpenings` if the run gives any (none given: hers, as Task 1).
- 1.3, the Fitzgerald's storm (Task 2b): `waveRide.ts` (`waveRide`,
  `rideDz`, `rideWeight`, `RIDE_FADE_S`, `rollSlopeFactor`) and
  `DeckSea.ride`/`rideN` (the deck samples' ride); `DeckOpening.kind`
  `"split"` (topside damage, with `"vent"`); `ShipSpec.funnels[i].falls`
  (`false`: never `funnel-falls`); `ShipSpec.descentTimeScale` (default
  `DESCENT_TIME_SCALE`); `SimTrack.stormScale` (the run's `STORM_SCALE`
  beside the unscaled `storm`); `Cell.deckIn` / `seaIn`. The script takes
  `--storm=none` (still water, no shelter, to 9:00 PM) and calibration
  overrides (`--fail-head`, `--leak`, `--split`, `--vent`, `--sisters`,
  `--sisters-at`); `--no-damage` leaves out all of her damage.
  Round 2 (R13): `boardingElevation`, `boardingRow`, `WaveFieldArrays.meanK`;
  `deckWater.ts` (`makeDeckWater`, `deckFlows`, `deckWaterVolume`,
  `DECK_ON_CW`, `DECK_OFF_CW`); `ShipSpec.openDeck`; `Body.deckWater`;
  `DeckCellOpening.onDeck` / `bay` / `row`; `orifice` exported.
  1.3 (task 6): every frame of a ship with an open deck carries
  `SimFrame.deckWater`, each bay's green water (m³, aft to forward, as
  `openDeck.bayX`) while she is whole, interpolated by `sampleTrack`; the
  scene draws it at the level the sim's `deckLevel` gives (exported from
  `deckWater.ts`; `levelFor` calls it). Ships without an open deck (the
  liners) record none, so their tracks and goldens are unchanged.
- 1.4 additions (the Britannic, Task 1): `cause: "mine"`; `BulkheadDoor`
  and `ShipSpec.doors`; `headway.profile` / `turn` / `ram`;
  `SimOptions.doorsClosed` / `enginesStopped`; `HEADWAY_STOP_HALF_LIFE_S`;
  `speedAt`, `headingAt` and `headwayOf` beside `headwayRun` (which takes
  an optional `opts` last); `Body.doors` / `ramHead`, `turnTo`;
  `CellOpening.ram`; `seaInflow`'s optional `ram` head. All optional and
  `undefined` for the other ships, whose tracks are pinned by the three
  golden tests.
- 1.4, the Britannic (Task 2): `ShipId` `"britannic"` (last in
  `SHIP_IDS`); `PortholeRow.inboard` (a row above an inner skin opens into
  the room, not its wing void); `cause: "mine"` What-ifs: `whatIfSpots`
  gives the main spaces (not the voids), `whatIfOpenings` →
  `mineOpenings` (her real spot `hold3` is `realNight` exactly; any other
  spot one hole of the real hole's area and heights at its middle, in its
  starboard void if it has one; several spots three seconds apart, aft
  first, as torpedoes), `whatIfRealIds` → `["hold3"]`, `torpedoHitXs`
  gives the mines' x too. The `kind: "damage"` doors (her torn bulkheads)
  open only in a run that holds her real hole (`holdsRealMine`;
  `openDoors(doors, closed, damage)`); the 6/5 door in every run unless
  `doorsClosed`. A mine ship counts as steady on the averaged inflow (as a
  torpedo ship) and with a roll rate under `STEADY_MINE_ROLL_RADS`.
- What if is multi-select for every ship. A storm ship's `whatIfSpots`
  are each hatch's deck-opening id (No. 1 first), `VENTS_SPOT` ("vents":
  her topside damage, the broken vents and the split at her deck edge,
  with any hull damage of hers that is not a grounding strip) and
  `shoalSpot(k)` per strip of `shoalOpenings`. `whatIfOpenings` gives
  every hatch in her order, chosen ones as they are and the rest `tight`,
  the vents, splits and that hull damage if "vents" is chosen, and each
  chosen strip. Her real run holds the strips (R14), so her real ids
  include every `shoal-k`; `SimOptions.shoal` adds each strip the run does
  not already hold.
  `whatIfRealIds(spec)` gives the spots of the real damage for every ship
  (iceberg: the compartments opened; torpedo: the spot of the real hit;
  storm: every hatch, "vents" and the strips her real run holds), and the editor's `realWhatIfIds` uses
  it. The ids agree with Task 1's flags: her real ids run exactly as her
  real afternoon, and no ids run exactly as `hatchesTight` with
  `topsideDamage: false` and no hull openings (both tested).
- 1.31, the Olympic (Task 1): `ShipId` `"olympic"` (after the Titanic in
  `SHIP_IDS`); `cause: "collision"` (What if, words and scene treat it as
  the iceberg's until their own tasks; the sim floods by `realNight` like
  any ship); `ShipSpec.rammer` (`RammerSpec` in `lib/shipwreck/ram/`: what
  struck her, `hitX`, side, angle, speed, run-in; data only, the sim never
  reads it), moved by `crossover` by share of length like her openings. A
  collision ship counts as steady on the averaged inflow too (as a torpedo,
  mine or rocks ship): her two holes of about 1 m² trade water with the sea
  in small steps around her level. Her data and calibration are in
  `ships/olympic.ts`'s header; `olympic.test.ts` and
  `olympicCrossovers.test.ts` (sims lane) pin her run and R13's table.
- 1.31, the Olympic (Task 2): her What if gives a chip the real afternoon
  did not open `spec.gash` (her real tunnel hole's band and area,
  starboard), through the rocks ship's path in `whatIfOpenings`; the Hawke
  strikes `rammerHitXFor(spec, ids)` (`ram/hit.ts`: the aftmost chosen
  chip's middle, the real `hitX` for her real chips).
  `ShipSpec.crossoverBoats`: her boats' order in another ship's story when
  her own story lowers none (the Olympic's: the Titanic's); `crossover`'s
  `scriptedFor` reads it before `scripted`. The story replay is unchanged:
  a host whose rooms are longer than hers (the Carpathia) shows only the
  back peak's water, as no room of hers has its middle in her back shaft
  tunnel (the poses still settle her by the stern).
- 1.35, the Icon of the Seas (Task 1): `ShipId` `"icon"` (last in
  `SHIP_IDS`); `ShipSpec.noWreck` (a ship with no story of her own plays
  `noWreck.story` when no wreck is chosen); `WreckId` (`ShipId` without
  her) for `ShipSpec.story` and every story-keyed map; `WRECK_IDS`,
  `isWreckId`, `defaultWreckOf` in `ships/index.ts`; `storyIdOf` returns a
  `WreckId` (her own spec's is `noWreck.story`). `specFor` sends her to
  her default story; nothing else in the sim changes (her data and
  outcomes: "The Icon of the Seas's data").
- `__tests__/lusitaniaGolden.test.ts` holds the Lusitania's real afternoon
  and two What-ifs (the hit at the turbine room and at the real spot, both
  with the portholes shut) to the 1.1 sim: every event, the outcome, and
  every 50th frame's poses, water, trim and list to 1e-9, against
  `fixtures/lusitaniaGolden.json` (`UPDATE_GOLDEN=1` rewrites it; only for
  a change meant to move her).
- `__tests__/titanicGolden.test.ts` runs the Titanic's real night and six
  What-ifs through both the current sim and `__tests__/v1_0/`, a frozen copy
  of the 1.0 sim and Titanic (never edit it), and requires identical tracks:
  every event and every frame, to the last bit. Comparing on the same machine
  keeps it exact across V8 versions and OSes. The What-ifs: hold 1 + boiler
  room 4, the first five, boiler room 5 alone, and the three most listed a
  search of 1.0 What-ifs found (up to 19°; one breaks, one sinks whole, one
  floats); a change that moves them is wrong for the Titanic.
  `__tests__/testShips.ts` has the box ships the 1.1 tests use.
- `whatIfSpots(spec)`: the compartments a What-if offers (every one for an
  iceberg ship; for a torpedo ship the twelve main spaces, not the side
  bunkers). `whatIfOpenings` for a torpedo ship moves the real hit: each
  real opening keeps its area, heights and time and goes as many spaces
  forward or aft of the chosen one as it was of the real one (No. 1 boiler
  room, the room beside the first bunker it opened). There it goes into the
  space's starboard bunker, if it has one and the opening was in a bunker
  or is the torpedo's own hole in the shell (t = 0: it cannot reach the
  room behind a bunker without opening it); else into the space (the
  second explosion, inside). Openings that would fall off either end are
  dropped. So
  `whatIfOpenings(lusitania, ["br1"])` is her real afternoon, and a hit at
  any boiler room opens its starboard bunker and the room (ruling R1). An
  iceberg ship's What-if is exactly 1.0's.
  Several chosen spots are several torpedoes: hit k of n (aft first,
  `torpedoHitXs`) lands `hitTimeS(k, n) = k·HIT_STAGGER_S` (3 s) after
  the first, which lands at 0, and each of its openings opens that much
  later (`Opening.t`), so the scene's water columns and the flooding
  agree. One hit is untouched (the real afternoon stays bit-identical:
  `lusitaniaGolden`).
  `torpedoHits(spec, ids)` gives every torpedo of a run in landing order
  (`x`, `t`, `side`, `finisher`); for the Lusitania it is `torpedoHitXs`
  at `hitTimeS`, on her starboard side.
- **Torpedo ships with their own hits** (`spec.torpedo`, a `TorpedoSpec`;
  the Carpathia's). Missing on a torpedo ship: the rule above, unchanged
  (`__tests__/torpedoSpec.test.ts` holds `whatIfOpenings` for every
  Lusitania set of one to three spots to `fixtures/lusitaniaWhatIf.json`,
  written by the 1.3 code). The format: the `side` she was struck on,
  the `order` hits land along her length (`aft-first` or `fwd-first`),
  `staggerS` between them, one torpedo's `hole` (`areaM2`, `zLow`,
  `zHigh` above the keel, and `lengthM` along her side), an optional
  `hitX` per spot (the ship-frame x of the hole's middle; missing, the
  compartment's middle), an optional `finisher` (a later torpedo:
  `spotId`, the compartment it strikes, and its shown time `t`) and the
  `realSpots` that give her real run.
  - `whatIfSpots`: every compartment without a side span (full breadth or
    centre), aft to forward, then `FINISHER_SPOT` ("finisher") if she has
    a `finisher`. `whatIfRealIds` is `realSpots`, so her `realNight` is
    `whatIfOpenings(spec, realSpots)` and her real ids give it back.
  - `whatIfOpenings`: one hit per chosen compartment spot (repeats and
    unknown ids add none), ordered by `order` and hit k landing
    `k·staggerS` after the first (which lands at 0); `FINISHER_SPOT` adds
    one hit at `finisher.spotId` at `finisher.t`. Each hit's hole runs
    `lengthM` centred on its x and is **split by overlap**: every
    compartment on the struck side it overlaps (full breadth, or a wing on
    that side; not a centre space behind a wing) gets a piece with the
    hole's heights and side and the area shared by overlap length (they
    sum to `areaM2`), at the middle of its overlap and at least 0.5 m
    inside the compartment. A hole across a bulkhead opens both spaces.
    A hole off her ends (overlapping nothing) opens the hit's own space.
    Pieces open at their hit's time (`Opening.t`, none at 0).
  - Events: for these ships only, the sim logs `torpedo-hit` when a later
    hit lands (each distinct later time her holes open is one torpedo),
    while some part of her still floats; `index` is the hit number, the
    hit at the first event being 1 (`collision`), so the second torpedo is 2. A run whose only hit comes later (the finisher alone) logs it as 1.
    The Lusitania and the other ships never log one.
  - A full-breadth hold floods level, so a hit there gives her no list of
    its own: a list toward the struck side needs a wing on that side (or
    her own `tcg`); `torpedoSpec.test.ts` checks a port wing lists her to
    port and the mirror to starboard.
- `__tests__/fitzgeraldGolden.test.ts` holds the Fitzgerald's real
  afternoon and one What-if (her real damage with `hatchesTight`) to the
  1.3 sim the same way, against `fixtures/fitzgeraldGolden.<arch>.json`
  (arm64 and x64; the x64 one was written in a `linux/amd64` Node 24
  container, which also passes the Lusitania's x64 fixture).
- `__tests__/concordiaGolden.test.ts` holds the Costa Concordia's real
  night to the 1.10 sim the same way (written before the Poseidon touched
  the sim), against `fixtures/concordiaGolden.<arch>.json` (arm64 and x64,
  the x64 one from a `linux/amd64` Node 24 container); her to-sea runs are
  `concordiaToSeaFixture`'s.

## Titanic's data and sources

- Particulars: LBP 850 ft (259.08 m), LOA 269.1 m, beam 92 ft 6 in
  (28.19 m), depth to C deck 64 ft 6 in (19.66 m).
- The night's condition (S. Halpern, "A Matter of Stability and Trim", after
  Wilding): mean draught 32 ft 3 in (9.83 m), 48,300 long tons (49,075 t);
  the load condition was 34 ft 7 in, 52,310 tons. GM 2 ft 7.5 in (0.80 m,
  Hackett & Bedford 1996 from Olympic's inclining), so KG = this hull's KM
  (11.58 m) − 0.80 = 10.78 m (Halpern: KM 11.68 m, KG 10.88 m).
- Hull form: generated in `titanic.ts` (parallel middle body x −62…+55 m,
  hollow fine ends, flare, a 4.4 m bilge radius, plumb stem, counter stern
  overhanging 9 m) and fitted to Halpern's figures: at 9.83 m it displaces
  49,124 t (+0.1%), waterplane 5,564 m² (Halpern 5,564), LCF −3.2 m (−3.05),
  KB 5.26 m (5.32), BM 6.32 m (6.36); Cb 0.674 at the load draught (H&W's
  0.684 is on slightly different dimensions).
- Subdivision (British Wreck Commissioner's report, compartment table, feet
  from the forward perpendicular): A 46, B 91, C 142, D 193, E 247, F 304,
  G 361, H 418, J 478, K 514, L 583, M 640, N 703, O 757, P 814. Bulkhead A
  to C deck, B to D, C–J to E, K–P to D (the report; the spec's sketch had A
  to D). Deck heights: Halpern (F deck 36 ft 9 in), the report (D–C 10 ft
  6 in, boat deck 92 ft 6 in), the usual 9 ft spacings; sheer 3.4 m forward
  and 1.2 m aft at C deck (E deck meets the stem about 58 ft up), a little
  more on D and E.
- Superstructure (the report): forecastle 125 ft and poop 105 ft on B deck,
  bridge deck 550 ft with 50 ft wells, the boat and A decks 500 ft from the
  bridge, 190 ft from the bow. Funnels about 34.7 m apart from x = +54 m
  (over boiler rooms 6/5) to −50 m (the dummy, over the turbine room).
- Damage: 1.15 m² (12.4 ft²: Wilding's 12 ft², the 1996 sonar survey's six
  thin openings), 1.5–7 m above the keel along the starboard bow from the
  front peak to boiler room 5's forward bunker. The split between
  compartments is an estimate that fits how fast each one filled.
- Rockets every 7 minutes from 12:45 AM; 20 boats from Boat 7 at 12:45 to
  Collapsible A at 2:05 (A and B actually floated off; they close the
  list); steam venting 11:50 PM to 12:30 AM.

## Lusitania's data and sources

Sources: the Mersey inquiry's report ("The ship", "The torpedoing of the
ship"; rmslusitania.info and titanicinquiry.org transcriptions); Thomas
Galbraith's evidence to it (Q 6–21: LOA 785 ft, LBP 760 ft, breadth
88 ft, depth 60 ft 4½ in, draught 36 ft, displacement 41,440 tons, 12
transverse bulkheads, heavy plating to the shelter deck); rmslusitania.info
"Facts and figures" (LOA 787 ft, LBP 760 ft, beam 87 ft 6 in, draught
33 ft 6 in, depth 60 ft 4¼ in, displacement 38,000, 22 lifeboats and 26
collapsibles in May 1915); Peeke, Jones & Walsh-Johnson, "The Lusitania
Story", and Ramsay, "Lusitania: Saga and Myth" (trials at 33 ft and
31 ft 6 in, the layout, the afternoon), as cited by Wikipedia's "RMS
Lusitania" and "Sinking of the RMS Lusitania"; Ballard, "Exploring the
Lusitania" (the hit by the forward boiler room, a nearly empty starboard
bunker, the bow on the floor, the wreck on her starboard side in 93 m);
Schwieger's war diary (starboard "right behind the bridge", running
depth 3 m). Where they disagree:

- **Length and breadth.** LOA 787 ft (239.88 m) and LBP 760 ft (231.65 m)
  (Galbraith's 785 ft and Mersey's 755 ft are other measures). Beam 87 ft
  8 in (26.72 m), the moulded figure most plans give; 87 ft 6 in and 88 ft
  (extreme) are within 0.05 m and 0.1 m of it.
- **Decks.** Her own letters: Boat (A), Promenade (B), Shelter (C), Upper
  (D), Main (E), Lower (F), the orlop and the tank top. The hull's top is
  the Shelter deck at 18.40 m (the 60 ft 4½ in depth); the decks below about
  9 ft apart (D 15.60, E 12.95, F 10.40, orlop 7.80, tank top 1.52 m over a
  5 ft double bottom); B 21.15 m, Boat 24.0 m. Sheer 3.0 m forward and
  1.3 m aft (estimates from her profile).
- **Displacement and draught.** Sources give 38,000, 41,440 and 44,060
  tons. 44,060 tons at 33 ft 6 in would need a block coefficient of 0.69,
  the Titanic's fullness, impossible for a 25-knot hull (Froude number
  0.27); 38,000–41,440 tons at 33–36 ft gives 0.60–0.61. The hull here is
  fitted to Cb 0.610 at 33 ft 6 in (39,485 t, between the two). On 7 May,
  six days out of New York at 21 knots with six boilers shut, she had
  burnt about 4,000 t of coal (about 700 t a day): at about 4,500 t per
  metre that is 0.9 m off her load draught, so 9.35 m (30 ft 8 in), where
  the hull displaces 35,654 t (`displacementT` 35,650; the 31 ft 6 in
  trial draught is close).
- **Stability.** No source gives her GM. Wikipedia (after Peeke et al.)
  says flooding three coal bunkers on one side could make it negative:
  three side bunkers' waterplane here (about 245 m² at 11.4 m out) takes
  about 1.0 m off BM, so her intact GM was under about 1.2 m; liners of
  her day were not under about 0.5 m. KM at 9.35 m is 10.54 m; KG 9.70 m
  gives GM 0.84 m: about 17° within the first minute and up to about 25°,
  as the survivors described (calibration below). LCG −2.6 m,
  over the centre of buoyancy, so she floats level; no TCG.
- **Hull form.** Generated in `lusitania.ts` like the Titanic's: parallel
  middle body x −34…+24 m, long hollow entrance and run, a 3.6 m bilge
  radius, a nearly plumb stem with a rounded forefoot, a counter stern
  overhanging 7.4 m. Waterplane 4,324 m², KB 5.03 m, BM 5.51 m at 9.35 m.
- **Her plans.** Positions along her length (bulkheads, funnels, the
  superstructure's ends, boats) are measured off the profile and hold
  plan of her general arrangement as reproduced on Wikimedia Commons ("RMS
  Lusitania deck plans", public domain; the file notes alterations during
  construction and later changes to the boats). Scale: AP and FP (frames 0
  and 300) are 2,155 px apart for 760 ft, 2.84 px per foot; the stern and
  stem then measure 786 ft overall (787). Each feature to about ±3 px,
  ±1 m. The profile's LWL is 95 px (33.5 ft) over the keel line: her load
  waterline.
- **Subdivision.** Twelve bulkheads on the hold plan (Galbraith's count;
  Mersey's "eleven principal" sections leave one out), at x (m): collision
  bulkhead 102.2; trimming tank or cargo to 90.9; chain locker to 86.7;
  magazine, reserve coal or cargo to 74.9; the transverse coal bunker to
  65.7; No. 1 boiler room to 36.5; No. 2 to 12.4; No. 3 to −10.9; No. 4 to
  −36.3; the L.P. engine (turbine) room, with the H.P. engine rooms in its
  wings, to −63.5; the condenser room to −71.5; the auxiliary machinery
  room to −81.1; the steering gear (with the tunnels' after ends) to
  −111.7; the after peak. Each boiler room is centred under its funnel
  (51.1, 24.5, 0.8, −23.6 against funnels at 51.2, 25.3, −0.6, −26.4). The
  sim joins the chain locker to hold 1 and the condenser and auxiliary
  rooms into one (twelve sections, as Mersey) and keeps the turbine room
  full breadth. The collision bulkheads reach the Shelter deck, the rest
  the Upper deck (D): an assumption, no source found gives their tops.
- **Side bunkers.** The longitudinal bulkheads 9.5 m from the centre line
  (the boiler rooms 62 ft across, the bunkers about 3.9 m wide at the
  waterline), each boiler room a centre cell with a port and a starboard
  wing the same length; the wings mirror each other. Coal doors open
  while steaming and jammed by coal (Mersey/Wikipedia: they could not be
  closed) leave 0.1 m² per wing (`crossFlowM2`). Side bunker permeability
  0.9 (nearly empty at the end of the crossing, Ballard); the transverse
  bunker, still holding coal for the last of the crossing, 0.6 (an
  estimate).
- **Superstructure.** Off the profile: the house front (the navigating
  bridge over the Promenade deck's front) at x 72.0 m, about 45 m from the
  stem head, as photographs show; the boat deck's after end at −63.2 m; the
  second class house's after end at −104.3 m. Forward of the house front
  her side is plated up to the Promenade (B) deck all the way to the stem
  (a long foredeck, no well); aft of the second class house the Shelter
  deck is open to the stern (no raised poop). Sim boxes: the second class
  house (−104.3 to −63.2) and the foredeck (72.0 to the stem) to the B
  deck at their middles, and the house under the boat deck (−63.2 to 72.0)
  to halfway between B and the boat deck. Funnels at x 51.2, 25.3, −0.6,
  −26.4 m (their bases), 23.5 m from their bases on the boat-deck casings
  to the top (estimated from the profile's height to the aerials,
  165 ft over the waterline), all working.
- **Her name in May 1915.** Disputed: Schwieger's war diary says he read
  "Lusitania" in golden letters on her bow; popular accounts say Cunard
  had painted her name out for the war. The data carries no paint; the
  model follows its own README.
- **The real afternoon.** The torpedo (one hole across bulkhead D, into
  the transverse bunker, 8 m², and No. 1's starboard bunker, 6 m², 4–8.5 m
  over the keel) at 2:10 PM; the second explosion at t = 8 s (scripted
  `explosion`, and timed openings: No. 1 boiler room 6 m² and No. 2's
  starboard bunker 4 m², 2–6 m). About 24 m² in all, inside the 10–30 m²
  a 1915 torpedo and an explosion inside the hull make. Where: the Mersey
  report says between the third and fourth funnels (from Captain Turner),
  Schwieger "right behind the bridge", most survivors between the first
  and second funnels, rmslusitania.info's notes "under the bridge and
  forward of the first boiler room"; Ballard by No. 1 boiler room. We take
  the bridge and No. 1, the account the wreck and the U-boat agree on. The
  second explosion's cause is not named; that it reached No. 2's
  starboard bunker is our assumption (an explosion low in the hull, on
  the side the hit opened).
- **Portholes.** Rows 1 m over the Lower (F) deck forward (over the holds)
  and aft (over the after spaces), and over the Main (E) deck from the
  after peak to the collision bulkhead, both sides, following the sheer
  (`followsSheer`; her plan: "all the portholes further forward are a few
  feet higher from the water line owing to the sheer of the decks"; at
  the ends the rows are up to 2.4 m above their middles). Captain Turner
  ordered them closed (Mersey); survivors and the wreck say many were
  open on the warm afternoon. 0.025 m² per metre: a 16-inch scuttle
  (0.126 m²) about every 2 m, about 40% open. `portholesOpen: false`
  shuts them. Her plan also says that amidships the ports are about 9 ft
  (F), 18 ft (E) and 26 ft (D) above the water line; if that is her load
  line (the profile's LWL) our rows are 1.5–1.8 m low (see "Known
  limits").
- **Headway.** 18 knots (9.26 m/s) at the hit, halving every 300 s: she
  carried her way about 2 nautical miles (Wikipedia: about 2 nmi from the
  hit to the wreck), 3,600 m by the time her bow touched.
- **Boats.** 48: 22 wooden lifeboats on davits, 11 a side (odd numbers to
  starboard, 1 and 2 forward), evenly from x 56 m (just aft of the
  bridge) to −52 m, as the profile's boats run from abreast the bridge to
  abaft the fourth funnel; and 26 collapsibles: 18 under the wooden
  boats 3–19 and 4–20 (labelled `3A`…`20A`), 8 on the after deck four a
  side (`S1`–`S4`, `P1`–`P4`; their real numbers are not in our sources).
  The six that got away, all from starboard, as `boat-lowered`: 1 at
  2:15, 9 at 2:17, 11 at 2:18, 13 at 2:19:30, 15 at 2:21, 21 at 2:24
  (order from the survivors' accounts; the times are estimates within the
  18 minutes). The hit broke No. 5 to splinters (Mersey).
- **Steam.** `steam-start` at t = 10 s (just after the second explosion)
  and `steam-stop` at 2:14 PM. Lookout Leslie Morton saw "a cloud of coal
  dust and steam" shoot up at the hit; her steam pressure fell from
  195 psi to 50 psi and falling after the explosions (No. 1 boiler room's
  lines and boilers flooded and broken), and her power failed at about
  2:14 (Wikipedia, "Sinking of the RMS Lusitania", after the survivors'
  and engineers' accounts). After the second explosion, accounts also
  have thick grey smoke pouring from her funnels and ventilators. The
  times are estimates; the venting is sourced, its exact end is not.
- **Floor and clock.** 93 m of sea (Ballard), the clock from 2:10 PM.
  `wreck: { restDeg: 75, minListDeg: 10 }`: her wreck lies on its
  starboard side (Ballard), a rule for her rest (see "The way down").
- **Girder.** hog 5.0 GN·m, sag 4.6 GN·m: her shallower section (18.4 m by
  26.7 m) gives about 15 m³ of section modulus at the Titanic's
  proportions, in the high-tensile steel of her upper strakes and decks
  (about 330 MPa). The real afternoon's peak is 0.50 of it afloat and 0.82
  with the bow on the floor, so she does not break, as she did not.

## The Fitzgerald's data and sources

Sources: the U.S. Coast Guard Marine Board of Investigation's report
(16732/S.S. EDMUND FITZGERALD, 15 April 1977, with the Commandant's
action; transcribed at us-data.org): vessel data (LBP 711 ft, LOA 729 ft,
breadth 75 ft, depth 39 ft, 13,632 gross tons, 7,500 hp steam turbine),
the holds, hatches, coamings, covers and clamps, the ballast tanks and
their vents, the pumps, the cargo and its loading, the load lines, the
last voyage minute by minute, the weather reports, the wreck survey; the
NTSB's Marine Accident Report NTSB-MAR-78-3 (4 May 1978): Figure 2 (the
inboard profile, the tank-top plan with ballast tanks 1–8 a side, the
midship section with the hopper-sided hold, the L-shaped tanks and the
tunnel under the spar deck), the taconite's weight and voids, the hatch
covers' 4 ft design head, the analysis of the sinking; Hultquist, Dutter
& Schwab, "Reexamination of the 9–10 November 1975 'Edmund Fitzgerald'
Storm Using Today's Technology", Bull. Amer. Meteor. Soc. 87(5), May
2006 (NOAA/GLERL's hindcast); her 1958 general arrangement (Great Lakes
Engineering Works hull 301, Detroit Historical Society 2013.042.192:
the houses' tiers and lengths, read off a low-resolution scan);
Wikipedia, "SS Edmund Fitzgerald" (the 1969 record cargo, DWT). Where
they disagree, or say nothing:

**What floods her, in plain words (ruling R14).** Her real run is the
sim's best reconstruction of all the damage reported or argued: her
topside damage (two broken vents, a split along her starboard deck edge
where the fence rail went down), her leaking hatch covers, a graze on Six
Fathom Shoal (three 0.05 m² strips along her forward bottom, into the
ballast tanks), and the storm. Each can be switched off in What if. The
graze floods her forward tanks faster than her two pumps clear them: she
lists 1.6° by 4 PM, 5.0° by 5:30, 7.1° by 7:00, and settles 0.4 m. The
storm's waves come over her deck through the covers, vents and split
(about 490 m³ by 7:00 PM, all of her holds' water); riding the waves, a
222 m laker with 3.6 m of freeboard ships green water rarely. What sinks
her is the three sisters: they put more than 3.5 m of water over her
coamings at 7:11:37 PM, the covers give way, and she dives. **The storm
is what sinks her:** in still water all of her damage leaves her
floating at 9:00 PM (6.0° of list); without the sisters she reaches
Whitefish Bay. **Topside damage alone gives no list** (riding, the sea
tops her deck edge too rarely for the vents and split to out-run her
pumps: rulings R12, R13); **the graze gives the reported list.** Why the
graze is in the real run: the list she reported at 3:30 PM, before any
cover gave way, needs water in her tanks faster than her pumps, which
only damage under the water gives here. Experts still disagree on the
cause: the USCG Marine Board found the hatch covers' leakage the cause
and did not accept a grounding; the Lake Carriers' Association and her
master's track past Caribou Island argue for the shoal (below); the NTSB
put it to the covers collapsing under boarding seas.

- **Size and frame.** LBP 711 ft (216.71 m), LOA 729 ft (222.2 m): a
  nearly upright stem (her photographs: the 1971 bow slide, USACE
  "underway"), raked 0.5 m from the waterline (the forward perpendicular)
  to the spar deck and straight on down to a tight forefoot (1.5 m round),
  and a round stern 5.0 m past the after perpendicular, which takes most
  of the 18 ft between LOA and LBP. Beam 75 ft (22.86 m), depth 39 ft
  (11.89 m) to the spar deck at side. Sheer 0.9 m forward and 0.45 m aft
  (an estimate: a laker's nearly straight deck). Camber 18 in, coamings
  24 in (3 ft 6 in over the deck at side at the centre line, USCG).
- **Draught and displacement.** 27 ft 2 in forward, 27 ft 6 in aft at
  Superior (the bill of lading): 8.33 m mean, trim 0.10 m by the stern
  (she settles 0.12 m by the stern). Winter freeboard 11 ft 6 in (the 1973
  load line): 3.56 m here. No source gives her displacement or lightship.
  The hull is a full laker's, block coefficient 0.842 with the bluff,
  nearly plumb bow (0.835 with the first data's raked bow), which gives
  34,750 t in fresh water; less the cargo (26,535 t) and about 130–180 t
  of fuel (50,013 gallons taken on, a day burnt) that leaves about
  8,050 t of lightship, which Watson's steel estimate for her size (about
  6,000 t at ocean scantlings, a laker needing about half the ocean ship's
  girder) plus her machinery and outfit agrees with. LCG 1.32 m forward
  (LCB 1.53 m): she settles 0.11 m by the stern, as she left Superior.
- **KG and GM.** The USCG: no inclining was ever done, no stability
  booklet existed, a laden ore carrier being "very high" in inherent
  stability (dense cargo carried low). KG 5.40 m: the taconite's centre
  about 4.8 m up (12,750 m³ of pellets in the hopper-sided holds, about
  half full, piled under the hatches), a lightship centre about 7.5 m.
  GM 3.80 m (KM 9.21 m); the test keeps 2.5–5 m.
- **Holds.** Three, 177, 144 and 198 ft, joined by non-watertight screen
  bulkheads between hatches 7 and 8 and 13 and 14 (sluices in their lower
  part let water drain aft): in the sim each screen is a weir at the tank
  top. 860,950 ft³ (24,379 m³) moulded. 21 hatches, 11 × 48 ft, on 24 ft
  centres; No. 1 is put 87 ft aft of the forward perpendicular so that the
  wreck's bow section (276 ft from the stem) ends between hatches 8 and 9,
  as surveyed; that puts the collision bulkhead (the holds' forward end)
  66 ft from the forward perpendicular and the engine room's forward
  bulkhead 18 ft aft of No. 21. The after peak's bulkhead 20 ft forward of
  the after perpendicular (an estimate).
- **Ballast tanks.** Eight a side, L-shaped: under the hold's hopper to
  the centre line and up the side under the tunnel (NTSB Figure 2). A
  cell here is a whole-depth column, so each side's tanks by a hold (Nos.
  1–3, 4–5, 6–8) and its tunnel are one wing outboard of y = 7.43 m. That
  y makes the hold cells hold the holds' 24,379 m³ plus the double bottom
  under them (3,875 m³, which the holds' permeability leaves out), and it
  gives a flooded wing about the heeling moment the real L-tank and
  tunnel would (the wing's water sits further out; the double bottom's
  share, near the centre line, is left dry). Permeability 0.95.
- **Cargo.** 26,116 long tons (26,535 t) of taconite (USCG; the figure is
  approximate: half was weighed). Stowed by the normal profile (USCG:
  about 28% in the middle half of the hold's length, 36% in each end
  quarter): 41.1% in No. 1, 15.5% in No. 2, 43.4% in No. 3. Bulk density
  130 lb/ft³ (2.08 t/m³, USCG; the NTSB says 127–140), and the voids hold
  up to 27.5 lb of water in a cubic foot (NTSB): a void share of 0.44. The
  pellets' own pores (6–7% water by weight, NTSB) fill too slowly to count.
  So each hold's permeability is its share of 860,950 ft³ less the
  pellets' solid volume, over its cell: 0.563, 0.721, 0.574.
- **Hatch covers.** One-piece steel covers on gaskets, 68 Kestner clamps
  each; the survey found nearly all the clamps it saw undamaged, so most
  were not done up (USCG). Leak 0.30 m² a cover (tuned, below): 7.5 mm
  round the cover's 40 m gasket. They were
  designed for a 4 ft head (46 CFR 45.145); the NTSB found 12.5 ft of
  static head enough to fail one: failure at 3.5 m of green water over the
  coaming here (about three times the design head, a little under the
  NTSB's; tuned, below). A failed cover opens the whole 49.05 m² hatch.
- **Vents, the deck-edge split, and the damage nobody saw.** Each
  ballast tank had two 8 in vents, 18 in over the deck (with their
  mushroom caps). She lost two: at the starboard deck edge over the No. 1
  tanks (the USCG thought the damage most likely forward; the survey found
  a vent torn away, with a hole in the deck at its base, on the starboard
  side of the bow section), 0.05 m² each. With them "a fence rail down":
  here a split along her starboard sheer strake where the fence rail went
  (the model's `FENCE_GAP`, from No. 5 hatch's vent to just aft of No. 3
  hatch), a crack 5 mm wide on average over 20 m, its middle 0.3 m under
  the deck edge: 0.1 m² in four deck openings of kind `split` into the
  No. 1 starboard tanks. All see the second-order sea with her ride; the
  vents stand in the green water on her deck too. The NTSB:
  with four 7,000 gpm and two 2,000 gpm pumps, "the flooding must have
  been occurring through openings other than just the damaged ballast
  tank vents". In this model no topside opening of an honest size can
  out-run her two pumps: riding her following sea (the linear sea here;
  second order adds about 0.2 m to these crests), the sea stands over
  her starboard deck edge forward 0.08% of the time (0.98% at a 5° list),
  which takes 682 m² of opening (57 m² at 5°) to match 0.88 m³/s; on her
  still-water pose 44 m² (8 m² at 5°). With the deck water and the
  second-order crests, splits of 0.05 to 3 m² and vents of 0.03 to 0.1 m²
  still leave her tanks dry by 7:00 PM. The first data
  put the undetected damage under the waterline (0.30 m² into the No. 1
  tanks, 0.02 m² into the forepeak) as a stand-in, which flooded her the
  same in calm water (69% of her water by 7:00 PM); that is gone. Her
  real run's hull damage is the shoal graze (next).
- **The graze on Six Fathom Shoal (R14).** About 2:45 PM she passed
  north of Caribou Island close to Six Fathom Shoal, inside the course the
  Anderson held off it (the Anderson's master's testimony, USCG); the
  Canadian Hydrographic Service's 1976 survey found the shoal reaching
  about a mile further east than charted (the Lake Carriers'
  Association's case for a grounding). Here: three 0.05 m² splits along
  her forward bottom (0–0.6 m up), into the No. 1 starboard and port
  tanks at No. 4 hatch and the No. 2 starboard tanks at No. 10:
  `shoalOpenings`, and `realNight` the same strips. Their size is tuned
  to her 3:30 PM list against her pumps (about 5° by 5:30 PM; on the
  first data 0.03 m² the pumps held and 0.3 m² sank her by 4:30); their
  places follow a rake along
  her forward bottom. Each is a What-if spot; `--no-damage` or no shoal
  spots leaves them out. The strips open at 3:30 PM (shown 0), not at the
  graze about 2:45 PM, so the sim's list lags the record (a list reported
  by 3:30) by about 30–45 minutes.
- **Pumps.** "Yes, both of them": two of her four 7,000 gpm main ballast
  pumps, 0.883 m³/s. They work the tanks, the peaks and the engine room;
  not the holds (a laden hold cannot be pumped: the pellets choke the
  suction, USCG and NTSB testimony).
- **Deep down.** A ballast tank has no hatch or skylight to burst; its
  trapped air leaves by its own vents: `burstM2` two 8 in bores per tank
  (0.195 m² for the wings of three tanks, 0.130 m² for two) instead of
  the 1.0 rule's 3 m².
- **Houses.** From the general arrangement: aft, a house from the stern to
  just aft of No. 21 hatch (x −69 m), a second tier under the funnel
  (x −106 to −76 m); forward, the raised forecastle from the collision
  bulkhead to the stem, the texas tier on it (x 90 to 104 m) and the
  pilothouse on top (left out: its void and glass). Boxes are full
  breadth, flat at their tiers' decks (8 ft 6 in apart, an estimate). The
  Pilothouse deck (its floor) is 0.7 m over the texas deck: the
  pilothouse stands one tall tier on it (the 1971 bow slide: about as tall
  as the forecastle tier, 3.3 m to its visor, its windows in the upper
  third), its floor a step up on its void. The decks are named for her (no "Boat" deck, so the liner's `bridge-under`
  landmark does not fire). Lifeboats on the poop deck aft, one raft on
  the texas deck aft of the forward house, starboard, one aft of the
  after house (USCG).
- **Water.** Lake Superior in November, fresh: its surface about 6–7 °C
  on 10 November (NOAA CoastWatch GLSEA, the 1995–2025 average), the deep
  lake about 4 °C, the density of fresh water there 999.9–1,000.0: 1,000
  kg/m³. Floor at 530 ft (162 m), the wreck's depth.
- **Speed and shelter.** The Anderson made 14.6 mph throughout; it closed
  from about 17 miles astern at 3:35 PM to 9–10 at 7:00–7:10 and told her
  it was "gaining about a mile and a half an hour": she made about
  12.8 mph (5.72 m/s), held steady (`headway` without a half-life). At
  7:10 she was about 16 miles from Whitefish Point: there by 8:25 PM
  (`shelter`, t = 17,700 s).
- **The clock and her messages.** Shown time 0 is 3:30 PM, her first
  report (the vents, the fence rail, the list). Scripted `radio` 0 at
  4:10 PM (both radars gone) and 1 at 7:10 PM ("We are holding our own"),
  for the story's words; neither changes the physics.
- **Wreck.** USCG survey: the bow section (276 ft) upright, the stern
  (253 ft) upside down, 170 ft (52 m) apart at their closest, the middle
  broken up between them over about 200 ft. `wreckParts.stern`: capsize
  to 180°; the bow keeps the 1.0 rest (upright). Her funnel has
  `falls: false` (a welded stack; no source has it coming off), and her
  dive plays in real time (`descentTimeScale` 1, ruling R11).
- **Girder.** About 8 m³ of section modulus (a laker needs about half an
  ocean ship's girder, USCG; ocean rules give about 15–16 m³ at her size)
  at 235–250 MPa: 2.0 GN·m hog and sag. Afloat the real afternoon uses at
  most 0.25 of it (the NTSB: no failure on the surface); she breaks as
  her bow strikes the floor at any strength from 1.6 to 3.0 GN·m (at
  2.0, at most 0.19 of it afloat to 7:10 PM).

### The Fitzgerald's storm

- **Height.** The hindcast (GLERL–Donelan wave model driven by RAMS
  winds): about 4 m at 1 PM, approaching 6 m over south-east Lake
  Superior at 4 PM, over 7 m at 7 PM, over 7.5 m at 8 PM (7.8 m in the raw
  output), the worst of it where and when she was lost. Fitted to 7.6 m,
  ramped: 5.7 m at 3:30 PM, 6.0 at 4:00, 7.1 at 7:00, 7.6 by 8:00. The
  Anderson logged 12–16 ft at 3:20 PM, 12–18 ft at 4:52 and some waves
  of 25 ft about 6 PM (visual heights read low against the hindcast).
  The real run's scale is recorded on the track (`SimTrack.stormScale`)
  so the scene draws the What-if's calmer or worse sea.
- **Period.** 11 s peak: JONSWAP's fetch-limited growth for 25 m/s over
  about 300 km gives Hs 7.0 m and a peak near 12 s; the paper calls the
  waves steep and short; 11 s is a 189 m wave, a little shorter than she
  is.
- **Direction.** The hindcast's waves ran west to east, "nearly
  perpendicular" to her track; the Anderson logged the wind at 304° and
  300° (58 and 50 kt) and the seas from the north-west. The wind sea is
  taken from the Anderson's 300°: toward 120°, 21° to port of her 141°
  heading, over her starboard quarter, spread ±30°. Seed 1975.
- **The three sisters.** A group of three (`count` 3) at about 7:12 PM,
  5 m crest to trough on top of the sea. `stormOf` locks it onto the
  sea's crest along her predicted path; the sim re-locks it on where she
  really is `GROUP_RELOCK_S` (300 s) before (her own position, way and
  surge: she runs about 37 m ahead of the headway alone by then, and a
  lock at a fixed point put the crest 72 m astern of her). Locked so, its
  biggest crest passes her at 7:11:55 PM, 2.8 m from her midships (the
  biggest waves she meets in it, crest to trough at her midships, are
  15.2, 13.6 and 12.8 m linear (15.4 m to second order), a little over
  the paper's 14 m Rayleigh maximum for 7 m seas; the largest earlier in
  the afternoon are 10.9, 9.8 and 9.8 m). With the green water and the
  second-order crests, a failure head of 2.6 m fails covers at 4:57 PM
  and one of 5.0 m none at the sisters: the afternoon's worst head over a
  coaming is about 2.6–2.7 m, the sisters' 4.5–5.0 m.

## The Carpathia's data and sources

Sources: _The Engineer_, 8 August 1902, p. 136, "A floating dock and a new
Cunarder" (the launch report, read from the page scan on Grace's Guide:
558 ft long by 64 ft 3 in beam, about 12,900 tons gross, "four complete
steel decks, a steel orlop deck in Nos. 1 and 2 holds, and a bridge deck
290 ft long" with "a boat deck" above it, third-class cabins "on the main
deck" in "the whole of the space forward of the boiler-room", "about
12,000 tons dead weight", two quadruple-expansion engines, "seven large
single-ended boilers" with Howden's forced draught at 210 lb);
titanicinquiry.org's particulars (540.0 ft, 64.2 ft, "Draft (or Depth):
37.4 ft", 13,603 gross, "one funnel, four masts; twin screws; 3 decks, 8
bulkheads", funnel red with a black top and three black rings); Tyne
Built Ships (540.0 × 64.5 × 37.4 ft, 13,555 grt; her last voyage
"Liverpool to Boston in ballast", torpedoed "170 miles WxN of Bishop
Rock"); Maritimequest (558 ft, 64 ft 5 in, "41 (depth)", 13,555 grt);
Wikipedia, "RMS Carpathia" (LOA 558 ft, beam 64 ft 6 in, load draught
34 ft 7 in, 20 lifeboats in 1912, seven single-ended boilers, four masts
with cranes; the morning: the torpedo track on the port side, the hit
"near the No. 3 hatch", the engines disabled by the second, the wireless
and two boats wrecked, rockets, "settle by the head and list to port", 11
boats, a third torpedo "near the gunner's rooms", sunk at 11:00 AM, upright
in about 150 m); thegreatoceanliners.com (GOL: between "No. 4 hold and the
stoke hold", the second "within seconds" in the engine room, rockets, the
convoy scattering, eleven boats, two wrecked, the third "near No. 5 hatch"
an hour later, "about ten minutes" to sink); _Advanced Diver Magazine_,
"RMS Carpathia: the last voyage of Titanic's rescuer" (a narrative; used
only for the bunker beside the struck hold and the watertight doors
"ordered closed"); **the one photograph of her sinking** ("R.m.s
carpathia Sinking.jpg", Wikimedia Commons, public domain, very likely
taken from U-55's deck): she goes down **by the head**, her forward part
under with only a mast top showing, the funnel low, the two after masts
upright, the stern raised clear, no list to see; her photographs on
Wikimedia Commons: "RMS-Carpathia.jpg"
(starboard side, before 1914, nearly broadside), "Steamship CARPATHIA -
broadside view.png" (port side, 19 April 1912, Library of Congress),
"RMS Carpathia.jpg" (starboard bow quarter) and "Carpathia Malta.jpg"
(1912, from aft), with a 2017 profile drawing ("RMS Carpathia
drawing.png", not a primary source) to cross-check. Her general
arrangement (Swan, Hunter & Wigham Richardson, 1903) is in the Osher Map
Library's Morse collection (University of Southern Maine, barcodes
2000043 and 2000228), not online; where it would settle a figure, ours is
argued below and marked as an estimate. Where they disagree:

- **Length and breadth.** LOA 558 ft (170.08 m: _The Engineer_,
  Wikipedia, Maritimequest); LBP 540 ft (164.59 m), the registered length
  (titanicinquiry, Tyne Built Ships). Beam 64 ft 6 in (19.66 m: Wikipedia,
  Tyne Built Ships' 64.5 ft); _The Engineer_'s 64 ft 3 in at launch and
  titanicinquiry's 64.2 ft are within 0.08 m. The stem stands 1 m before
  the forward perpendicular at the upper deck; the counter overhangs the
  after one by 4.5 m (her photographs).
- **Depth and decks.** Three figures: 37.4 ft (titanicinquiry, Tyne Built
  Ships), 41 ft (Maritimequest) and her 34 ft 7 in load draught. 37.4 ft
  leaves under 3 ft of freeboard at 34 ft 7 in, so it is not a depth to her
  top deck: we read it as the registered depth of hold, and 41 ft (12.50 m)
  as her moulded depth to the **main deck**, her freeboard deck (6 ft 5 in
  of freeboard at load, with a long bridge deck and a forecastle). The main
  deck must be above the waterline, since _The Engineer_ puts third-class
  cabins on it; her photographs show two rows of ports in the black hull
  under the white bridge deck house, one 'tween deck each. So her four
  complete steel decks are, from the top: **Upper** 15.10 m (the top of the
  hull and the well decks), **Main** 12.50 m (41 ft), **Lower** 9.90 m and a
  **Fourth** deck 7.30 m, 8 ft 6 in apart; the **Orlop** (holds 1 and 2)
  4.50 m; the **Tank top** 1.52 m over a 5 ft double bottom. The
  forecastle and the **Bridge** deck are one tier over the upper deck
  (17.70 m), the **Boat** deck one more (20.30 m). She has no poop (R21,
  below): abaft the bridge deck house the upper deck runs open to the
  stern. "Main" and "Bridge"
  are her names (_The Engineer_); "Upper", "Lower", "Fourth" and the deck
  spacing are ours. Sheer 1.8 m forward and 0.9 m aft (estimates from her
  photographs).
- **Hull form.** Generated in `carpathia.ts` like the Lusitania's: a
  14-knot intermediate liner (Froude number 0.18), parallel middle body
  x −30…+22 m, fuller ends than the express ships, a 2 m bilge radius, a
  nearly plumb stem with a rounded forefoot, a counter stern. Block
  coefficient 0.717 at her 34 ft 7 in load draught (25,074 t), 0.698 at her
  ballast draught; KM 7.74 m there, the waterplane 2,479 m², LCB −0.91 m.
- **Lightship and her ballast draught.** No source gives her
  displacement (an "8,600 tons" in some infoboxes is her net tonnage,
  8,660). At her load draught the hull displaces 25,074 t; less her
  12,000 tons (12,192 t) dead weight (_The Engineer_) her lightship is
  about 12,880 t. On 17 July she was two days out of Liverpool for Boston
  "in ballast" (Tyne Built Ships; uboat.net, as the spec cites it) with 57 passengers: about
  1,500 t of coal (some 10 days' steaming at 14 knots and 110–160 t a day,
  less two days burnt), about 700 t of fresh water, stores and people, and
  her double-bottom and peak tanks full of water ballast (about 3,400 t:
  the double bottom under the holds is about 2,600 m³ at 5 ft deep, the
  peaks most of the rest). That is 18,500 t, a draught of 8.00 m (26 ft
  3 in) on an even keel, under the
  load draught (the upper bound) and a ballast ship's usual 0.7 of it. The
  draught is a tuned value inside the 7.4–8.4 m these estimates allow
  (calibration below).
- **Stability.** No source gives her GM. KG 6.60 m gives GM 1.14 m in
  ballast (the test allows a liner's 0.3–1.5 m): her lightship's centre
  (about 0.54 of the 15.1 m depth, 8.2 m) brought down by some 5,600 t of
  water ballast, coal and stores low in her. LCG −0.91 m, over the centre
  of buoyancy (no trim in still water). TCG 0.02 m to port (see the
  calibration): undamaged she floats 1.0° to port.
- **Her profile** (measured off the photographs, scaled to the 290 ft
  bridge deck, each to about ±5 m; feet aft of the stem head): forecastle
  0–42 ft (to x 70.48 m; the 1912 starboard view gives about 42 ft, the
  2017 drawing about 26 ft; Task 2's 60 ft was at the README's ±5 m edge);
  the forward well to 145 ft (39.08 m), the foremast in it at 95 ft
  (54.32 m); the 290 ft bridge deck house from 145 to 435 ft (39.08 to
  −49.31 m), the mainmast on it at 200 ft (22.32 m) and the mizzen at
  382 ft (−33.15 m); the bridge house on the boat deck from 217 to 262 ft
  (17.14 to 3.42 m: its front some 17 ft abaft the mainmast, 45 ft long, a
  gap of about 16 ft with cowls before the funnel's casing, as the 1912
  starboard view and the LoC broadside show; Task 2 had the bridge at
  250 ft, hard against the funnel), the boat deck from its front aft to
  the house's end; the funnel at 290 ft (−5.11 m; the photographs put it
  0.47–0.50 of her length from the stern).
- **No raised poop (R21).** Three photographs agree (the 1912 starboard
  view, "RMS-Carpathia.jpg"; the Malta view from aft, "Carpathia
  Malta.jpg"; the 2017 drawing): abaft the bridge deck house one
  continuous planked deck at the upper deck's height runs to the stern
  behind open rails, and the black hull stops at it. On it stand the
  jigger mast at 493 ft (−66.99 m; the LoC broadside gives about 493 ft,
  the drawing 497 ft; Task 2 had 470 ft), a boat platform on stanchions
  just forward of it (488–467 ft, −65.46 to −59.06 m, a tier up: the
  Malta view), No. 5 hatch forward of that (x −57) and a white deckhouse
  at the stern, 510–540 ft (−72.17 to −81.31 m), one tier high, its walls
  4.6 m either side of the centre line with a walkway outside them (the
  Malta view; its length from the drawing, about 30 ft; ours to ±2 m).
  `CARPATHIA_BRIDGE_DECK`, `CARPATHIA_BOAT_DECK`, `CARPATHIA_BRIDGE_HOUSE`,
  `CARPATHIA_WELLS` (the forward well), `CARPATHIA_AFTER_DECK`,
  `CARPATHIA_STERN_HOUSE`, `CARPATHIA_BOAT_PLATFORM`, `CARPATHIA_MASTS`
  and `CARPATHIA_SUPERSTRUCTURE` export them for the model and the walk
  map. Sim boxes (they may not overlap: each runs up from the upper deck
  edge): the stern deckhouse to the bridge deck, at its own footprint
  (`halfBreadthM` 4.6: a deckhouse inboard of an open deck; the sim's
  hull is finer at the counter than the model's, so the box is clipped to
  the sim's deck abaft about −76 m: about 175 m³, the house's own
  9.1 × 9.2 × 2.6 m is 218 m³); the house forward of the bridge to the
  bridge deck; the house under the boat deck half a tier higher (the
  boat deck's houses); the forecastle to its deck. The bridge house
  itself and the boat platform are look only.
- **Funnel.** One, on the boat deck at x −5.11 m, its top 41 m over the
  keel (about 20 m from its base: in the photographs her tall, slender
  funnel stands some 3.4 times its 19½ ft width over the boat deck, and
  its top about 0.7 of the way from the water to the main truck; an
  estimate, ±2 m; the model README has the measurements). `topZ` is look
  only: the sim reads the funnel's `baseZ` (the funnel-falls rule), so
  Task 3 raised it from the first draft's 36 m without moving the sim.
  Stayed, so the liners' stays rule applies
  (`falls` missing): on the real morning it goes at 11:02:22 (10° by
  the head), as the sea reaches its base on the boat deck. Paint (`CARPATHIA_LIVERIES`, `CARPATHIA_FUNNEL_PAINTS`): her default
  livery `dazzle-1918` (the model's README cites the 1918 dazzle;
  Wikipedia: her funnel "apparently painted battle grey") with a dark
  battle-grey funnel `0x4a4f55` (the 1918 sinking photograph shows it
  nearly black against her hull); `cunard-1912` Cunard red `0xcc5a28`
  with a black top `0x141416` (titanicinquiry; the shade after Layton,
  model README "Liveries"); the recipe's `grey-1918` a lighter battle
  grey `0x7d8289` all over.
- **Subdivision.** Eight bulkheads, nine compartments (titanicinquiry: "8
  bulkheads"). The general arrangement is not online, so the positions are
  ours, argued from her hatches, masts and machinery and the accounts:
  collision bulkhead 74.0 (5% of LBP from the FP); No. 1 hold to 52.0 and
  No. 2 to 33.0 (their hatches either side of the foremast in the forward
  well, the orlop in both); No. 3 to 12.0 (its hatch under the mainmast's
  derricks through the house front); the boiler room to −8.0 (seven large
  single-ended boilers in two rows, 20 m, under the bridge and the funnel:
  GOL's "stoke hold below the bridge"); the engine room (two
  quadruple-expansion sets side by side, 17 m) to −25.0; No. 4 hold to
  −48.0 (under the mizzen's derricks); No. 5 to −62.0 (its hatch on the
  after deck, x −57); the after peak from there to the stern, under the
  boat platform and the stern deckhouse, with the steering gear: 25 m (a
  tuned value, below; the first draft's −73.0 made No. 5 25 m long and
  the after peak 14 m). Hold numbering: holds
  1–3 forward and 4–5 aft. GOL's "between the No. 4 hold and the stoke
  hold" for the first hit would number the holds 1–4 forward of the boiler
  room; Wikipedia's "near the No. 3 hatch" fits ours, and two holds aft fit
  her length (one hold from the engine room to the after peak would be
  48 m). Ruling R3 is kept: the first hit at the boiler room's forward
  bulkhead, opening No. 3 hold (Wikipedia's hatch) and the stokehold
  (GOL's); GOL's "No. 4" is noted as the disagreement. The third torpedo
  strikes "about No. 5 hatch" (GOL), aft under the after deck, near "the
  gunners' rooms" (Wikipedia), which we put in the stern deckhouse.
- **Bulkhead tops.** None is sourced. Forward of the engine room they stop
  at the main deck (12.50 m plus sheer): the 'tween deck over Nos. 1–3 and
  the boiler room is one third-class space (_The Engineer_: "the whole of
  the space forward of the boiler-room on the main deck"). The collision
  bulkhead, and the bulkheads abaft the engine room under her after cargo
  'tween decks, go to the upper deck (an assumption the calibration needs:
  below).
- **Side bunkers.** Seven large single-ended boilers (a 1903 Scotch boiler
  of 210 lb is about 15½ ft across) cannot stand four abreast inside her
  64½ ft, so they stand at most three abreast (about 50 ft with their
  gaps), leaving about 6 ft each side: the side coal bunkers usual beside
  a single-ended boiler room of the day (the Lusitania's; _Advanced Diver_
  also has "the adjacent coal bunker" beside the struck hold). The boiler
  room is a centre cell with a port and a starboard wing, the inner
  bulkheads 7.9 m from the centre line (`CARPATHIA_WING_Y`), mirroring each
  other. Bunker permeability 0.4: two days out the bunkers were nearly full
  and only the voids between the coal take water. Coal doors open while
  she steamed and jammed by the coal (the Lusitania's; Mersey: they could
  not be closed) leave 0.07 m² per bunker (`crossFlowM2`): the room and
  then the starboard bunker fill slowly through them, which is her settle
  through the morning (GOL: "now sinking more rapidly") and why her port
  list eases to about 1° by 10:50 (the photograph shows none). This is how
  she lists to port: the hit floods the port bunker and the starboard
  bunker stays dry (Task 1: a full-breadth space floods level and gives no
  list).
- **Permeability.** Holds 0.95: empty in ballast (void spaces; her
  refrigerated holds' insulation is not counted). Boiler room 0.8 and
  engine room 0.85 (the defaults). Peaks 0.95.
- **The torpedoes** (`torpedo`): port side, forward first, 8 s apart
  (R4: GOL "just seconds later"). One 1918 torpedo's hole (a First World War
  U-boat torpedo's warhead of about 200 kg: an estimate): 20 m² over 7 m of her side
  (inside the 15–25 m² and 5–8 m of a merchant ship's torpedo damage),
  4 m high, centred at a U-boat's usual 3 m running depth below her
  waterline (Schwieger set 3 m for the Lusitania): 3.00–7.00 m over the
  keel. `hitX`: the first at the boiler room's forward bulkhead (12.0: 10 m²
  into No. 3 hold, 10 m² into the port bunker), the third about No. 5 hatch
  (−57). The second strikes the engine room's middle (−16.5, 20 m²). The
  third (`finisher`) at 10:50 AM (R5): `realSpots` boiler, engine,
  `FINISHER_SPOT`, and `realNight` is `whatIfOpenings(carpathia,
realSpots)`, built in her file.
- **Headway.** 10 knots (5.14 m/s), halving every 60 s (R9: an assumption;
  she was zig-zagging at convoy speed, her engine room flooded by the
  second hit): about 450 m before she stops.
- **No portholes** (R10): a darkened ship in convoy, her side scuttles shut.
- **Boats.** Twenty lifeboats, ten a side (Wikipedia, 1912; her 1918 count
  is not in our sources), odd numbers to starboard, 1 and 2 forward: a pair
  on the bridge deck's forward house (x 30), seven pairs along the boat
  deck from the bridge aft (x 6.5 to −45.1, 8.6 m apart for 26 ft boats:
  model README), a pair on the boat platform
  forward of the jigger (x −62.26: the Malta view and the 1912 starboard
  view show a boat there) and the tenth pair on the stern deckhouse's
  roof (x −77: no photograph shows where it went; ours); each boat's keel
  1 m over its deck, the forward pair's deck the forward house's roof,
  level with the boat deck (as the photographs show them; Task 3 moved
  them up from the bridge deck), the after pairs' a tier over the after
  deck (`CARPATHIA_BOATS`; the model may refine them from photographs,
  keeping the indices). Eleven away (GOL, Wikipedia) from 9:25 to
  9:55 AM, both sides: 13, 15, 1, 16, 11, 3, 14, 2, 5, 12, 4. Two were
  wrecked by the second hit (GOL): we mark port boats 8 and 10, abreast
  the engine room where it struck (`wreckedAtT` 8 s, the second hit's
  time in the real morning; ours, the accounts do not number them) for
  the scene to hide or break. Those, port boat 6 and the two after pairs
  are not lowered. Order and times are ours. In a What if whose first
  torpedo comes late (the U-boat's return alone) her steam, rockets and
  boats count from that hit (`scriptedFromFirstHit`), not from 9:15 AM.
- **Steam and rockets.** `steam-start` at 10 s, `steam-stop` at 9:25 AM
  (her broken boilers and lines: no source times it). Four `rocket`s at
  9:17, 9:20, 9:24 and 9:29 AM (GOL: rockets to call the patrol vessels;
  R13). No `radio` (R14: the wireless was wrecked).
- **Floor and clock.** 150 m of sea (Wikipedia, ET; cunardshipwrecks.com
  150 m, the stern shallowest at 143 m; GOL 514 ft). The clock from 9:15 AM
  (R6 reads it as British Summer Time). Her wreck is upright with the stern
  "perfectly intact with a list to port" (cunardshipwrecks.com): `wreck:
{ restDeg: -4, minListDeg: 0 }`, a rule: landing listed to port at all,
  she lies at 4° (or her list, if more); landing to starboard she would
  keep it (the TCG below decides it). **The 4° is ours**: no source gives
  her list in degrees.
- **How deep she lies in the floor** (the real morning at rest, roll
  −4.0°, 4.3° bow down: the bow plough rule puts her stem 15 m into the
  mud and her after end bedded): her keel is about 11.3 m under the floor
  amidships, 17.4 m at the stem and 5.2 m at the sternpost; the screw
  hubs about 1.9 m under, so her screws, rudder and bilge are hidden in
  the wreck shot. Her main deck stands about 1.1 m over the floor
  amidships, the boat deck about 8.9 m (the survey: midships "nearly 10 m
  off the sea bed", a match), the stern's top about 13 m (about 137 m
  deep; the survey has the stern the shallowest part at 143 m: ours is
  about 6 m shallower). The mud is not modelled (a rule, like the rest).
- **Girder.** hog 1.9 GN·m, sag 1.7 GN·m: the Lusitania's scaled by her
  section (breadth × depth², 0.50) and mild steel's 250 MPa for the
  Lusitania's 330. The real morning's peak afloat is 0.88 of it (10:59 AM,
  as her bow goes): she does not break.

## The Britannic's data and sources

Sources (keys as in the spec): Chirnside, "The 'Olympic' Class Ships"
and his HMHS Britannic FAQ and "Would higher watertight bulkheads have
saved Titanic?" (markchirnside.co.uk) [CH]; Wikipedia, "HMHS Britannic",
largely after Chirnside [WP]; Atlantic Liners [AL]; White Star History
[WSH]; Kea Divers (keadivers.com) [KD]; titanicology.com, "Modifications
to Olympic following the Titanic disaster" (the 1913 inner skin) [TI];
Encyclopedia Titanica's watertight-door analysis and its forum on the
firemen's passage (the Titanic's layout, which the sisters shared) [ET];
the Formal Investigation's reconstruction of her position (Encyclopedia
Titanica transcription) [FI]; MarineTraffic's light list (Agios Nikolaos
light, 37.6673° N 24.3139° E) [MT]. Where they disagree:

- **Length and breadth (R2).** LOA 882 ft 9 in (269.1 m) and the LBP of
  her sisters (259.08 m) [CH: "all of Harland & Wolff's documentation is
  in agreement"; the "903 ft" is a newspaper error]. Breadth 94 ft
  extreme (28.65 m) [CH, WP], 18 in more than the Titanic's 92 ft 6 in.
  The hull is the Titanic's offsets copied (never shared: the Titanic's
  arrays stay hers), every half-breadth scaled about the centre line by
  94/92.5, the same frames and the same deck heights and sheer
  (`britannic.ts`).
- **Load (R4).** Her load condition: 34 ft 7 in (10.54 m), 53,200 long
  tons [WP]; this hull displaces 54,053 t (53,200 long tons) there, so the
  widened Titanic lines agree with her figures. On 21 November she was
  outbound from Naples (two days, about 1,100 t of coal at her sisters'
  650 t a day at service speed) with no patients aboard (about 250 t of
  people and their kit less than a full hospital ship): about 52,700 t,
  so `draught` 10.30 m (33 ft 9 in), where the hull displaces 52,653 t
  (`displacementT` 52,650). An assumption from the coal, not a measured
  draught.
- **Stability.** No source gives her GM. KM at 10.30 m is 11.73 m (0.20 m
  more than the Titanic's at the same draught: the wider beam). KG
  10.93 m gives GM 0.80 m, the Olympic's from her inclining (Hackett &
  Bedford, as the Titanic's): her extra beam is offset by her higher
  weights (the gantry davits) and the low coal burnt since Naples. Range
  0.7–1.3 m. TCG 0.02 m to starboard (coal drawn unevenly, as the
  Titanic's 0.02 m to port): 1.4° to starboard at rest. LCG −2.78 m, over
  the centre of buoyancy (level trim).
- **Subdivision and the raised bulkheads (R3).** The Titanic's fifteen
  bulkheads at the same frames. Six raised to B deck (WP's design
  section; its sinking section and AL say five): D (forward of boiler
  room 6), F (boiler rooms 5/4: "the stepped-up extension ... to the
  underside of B-deck" [CH's FAQ]) and K (aft of boiler room 1), the three
  CH names in his FAQ and forum notes, with E, G and H, the boiler-room
  bulkheads between them (our assumption, the "six" of most sources).
  The rest as the Titanic's: A to C deck, B to D, C and J to E, L–P to D.
  A top above C deck (the hull's top) never spills: water reaching C
  deck goes on into the superstructure boxes, as for every ship.
- **Inner skin.** Along all six boiler rooms and the reciprocating and
  turbine engine rooms [WP, AL, WSH]; on the Olympic of 1913, about 30 in
  inboard of the shell below G deck and 36 in above it, tank top to F
  deck [TI]. Each such space is a centre cell with a narrow starboard and
  port void (`span`, no cross flow: the skin is watertight), `span.y` the
  hull's half-breadth at the space's middle at her waterline less 0.85 m
  (so boiler room 6's void follows the narrowing hull). Void permeability
  0.95. The void cells run full height (the skin stops at F deck): above F
  deck that is about 0.85 m of her cabins at the side, a few per cent of
  the room's volume.
- **The mine (`realNight`).** "Between holds two and three" on the
  starboard side [WP]: one hole in hold 3's shell 2 m aft of the hold 2/3
  bulkhead, 2.5–7.0 m over the keel (a moored mine at 5–7 m under the
  sea), 12 m² (range 5–25 m², a 1916 moored mine's charge of about
  150–200 kg; its size moves her time by about a minute across 5–25 m²:
  the doors and the tunnel set her pace). The wreck lies on that side, so
  the hole has not been seen [WP].
- **Torn bulkheads and the door (`doors`, R7).** All with the real mine
  only (`kind: "damage"`), except the 6/5 door:
  - hold 2/3 bulkhead (C), torn where the mine went off against it: 1 m²
    at 2.5–7 m (range 0.5–5);
  - the firemen's tunnel: a watertight passage on the tank top from the
    stair tower aft of bulkhead B through holds 2 and 3 to a door at the
    foot of bulkhead D into boiler room 6 [ET], "seriously damaged", the
    water flowing into boiler room 6 [WP]: 1.5 m² at the tank top (1.6–3.6
    m; range 0.5–3: the tunnel's section is about 3 m²);
  - the stair tower, which rises from the tunnel aft of B and opens at G
    deck into the crew spaces over hold 1 [ET]: 0.5 m² at G deck (range
    0.3–2). With the torn tunnel it is how hold 1 fills: "the first four
    watertight compartments were filling rapidly" [WP], hold 1 among them;
  - the forepeak bulkhead (A), damaged [WP]: 0.5 m² at 3–7 m (range 0.2–2);
  - the boiler room 6/5 watertight door (`kind: "door"`), which "failed to
    close properly" [WP]: a sliding door stopped short, the gap under it
    0.5 m² (1.1 m wide, 0.45 m high; range 0.1–1.0 m², a full door about
    2 m²). Divers later found several doors open [KD/WP]; the sim has
    only this one, and `doorsClosed` shuts it.
- **Portholes (R8).** "Most of the lower-deck portholes forward" were
  opened by the nurses to air the wards, against orders; those on E deck
  went under about 15 minutes after the mine [WP]. A row 1 m over E deck
  from bulkhead G (about amidships) to the forepeak bulkhead, and 1 m over
  F deck over the holds (D to A), both sides, following the sheer;
  0.02 m² per metre (16-inch scuttles, 0.126 m², about every 3 m, about
  half of them open; range 0.015–0.045). Above the inner skin's top, so
  `inboard`: they open into the room, not the void (`PortholeRow.inboard`,
  1.4). Her other scuttles shut.
- **Her run for Kea (R9, R10, R11).** About 20 knots at the mine, the
  most allowed in coastal waters [FI] (service speed 21 kn [WP]). The
  speed profile: 20 kn at 8:12; 14 kn by 8:15 through her turn (her
  steering gone, she steered on her shafts, the port one faster [WP]);
  2 kn by 8:18, slow enough to lower boats (they were lowered with her
  screws still turning [WP]); stopped at about 8:35 (no source gives the
  time, R9), coasting (`HEADWAY_STOP_HALF_LIFE_S`); slow ahead, 3 kn,
  again at 8:50 [WP]; stopped at 9:00 [WP], coasting. 4.73 km (2.6 nmi)
  by 9:06. Her strike was "about 3 miles off Port St Nikolo light,
  bearing N 48° W" [FI] (Bartlett: Kea about 3 miles), or 4 nmi
  (Divernet, Greeka); the wreck (37°42′05″ N 24°17′02″ E [WP]) lies 1.5
  nmi off Kea's north-west point [KD], so she covered 1.5–2.5 nmi:
  ours is at the top of that. A faster run for Kea does not fit the
  wreck's place. The turn: from her course for Mudros up the channel
  (N 18° E, the bearing of Mudros) to about east (the wreck lies about
  east of the [FI] position, toward Kea's nearest shore): 70° to
  starboard over 8:12:30–8:16 (`headway.turn`). The ram head forward of
  x = 63 m (her forward quarter, the stem at 130 m): Cp 0.5 (range
  0.2–1.0: the bow's pressure field on a hole in a moving hull, 1 at the
  stagnation point).
- **Shelter (R18).** None. On her R9 profile she stops at 9:00 with
  4.7 km run and 1.5 nmi still to go to Kea [KD]: no run that follows
  the profile reaches the beach, so `shelter` would never fire (with her
  engines stopped she coasts 2.2 km). A What if that keeps her going
  after 9:00 would need its own profile (controller's call).
- **Boats (R5).** 48 [WP]: five gantry sets of six [WP: each could handle
  six; eight designed, five fitted], one to starboard forward abreast
  the first funnel by the officers' quarters (x 54 m) and four aft by
  the fourth funnel (x −38 and −61 m, a pair each side); a set's six
  boats share its x (two rows across, three tiers high: the model
  README). Welin davits for the rest, double-banked: six at the port
  forward position (its gantry never fitted; x 42, 53, 63.5 m) and six
  a side amidships between the second and third funnels (x −11, 0.5,
  12 m). Positions measured off her photographs (model README). 35 launched and stayed
  afloat [WP]: `boat-lowered` from 8:25 to 8:50, one about every 44 s,
  aft first. Which boats went when is not in our sources.
- **Funnels.** The Titanic's positions and heights; the fourth a dummy
  (as her sisters'). All four may fall: they "collapsed one after the
  other" as she capsized [WP].
- **Floor, clock, wreck.** 120 m (400 ft, 122 m [WP, GOL]; 119 m in one
  dive guide), the clock from 8:12 AM. `wreck: { restDeg: 90,
minListDeg: 10 }`: she lies on her starboard side [WP, WSH].
- **Girder.** hog 6.0 GN·m, sag 5.5 GN·m. The Titanic's 4.9 GN·m is
  about 18 m³ of section modulus at about 250 MPa; the Britannic's wider
  beam (+1.6%) and inner skin (two 12.7 mm plates 9.6 m deep low in the
  section, about +2.5% of the second moment) make about 18.75 m³, and the
  warm Aegean (about 18 °C, against the Titanic's −2 °C) leaves the
  same riveted steel tougher: 250–320 MPa, 4.7–6.0 GN·m. She did not
  break (her bow bent on the floor [WP, GOL]); her peak is 0.97 of 6.0
  GN·m (9:03:19, as her bow strikes); at 5.3 GN·m she breaks 21 s before
  the bow lands. The top of the range: a concern (see "Known limits").

## The Concordia's data and sources

Sources (keys as in the spec): the Italian Marine Casualties
Investigative Body's report, _Cruise Ship Costa Concordia, Marine
casualty on January 13, 2012_ (2013), gCaptain's mirror, page numbers the
report's own [MIT]; Safety at Sea's flooding simulation (5 Sep 2012) as
the report quotes it, §4.7.9 [SaS]; Wikipedia, "Costa Concordia
disaster" [WPD], "Costa Concordia" [WPS], "Parbuckle salvage" [WPP];
EMODnet Bathymetry's depth service (rest.emodnet-bathymetry.eu, cells
from the Italian Hydrographic Institute's survey IIM_4475-1) [EMO];
OpenStreetMap's coastline of Isola del Giglio (© OpenStreetMap
contributors, ODbL) [OSM]. Where they disagree:

- **Particulars (R3).** LBP 247.4 m, beam 35.5 m, 114,147 GT [MIT §2.1];
  LOA 290.2 m [WPS]. Her departure draught 8.12 m even keel [MIT §4.7.2],
  56,600 t [MIT §4.7.1].
- **Deck 0 at 11.2 m, not 14.18 m.** [MIT p.103]'s shell expansion
  labels the decks "Deck C 2200, Deck B 5600, Deck A 8400, Deck 0 11200
  da L.B." (mm above the base line), and the 8.12 m waterline is drawn
  just under deck A. [MIT §2.1] lists "Height: 11.2 mt, Draft: 14.18 mt"
  (the two labels swapped: 14.18 m is no draught). The spec read 14.18 m
  as deck 0; we take deck 0 (the bulkhead deck, every bulkhead's top) at
  11.2 m, the figure's, and 14.18 m as deck 1 (the register's depth).
  It matters: with 11.2 m the bulkhead deck goes under aft as she sinks
  about 2 m and trims about 1.2° ([SaS] keypoint 10: heave 2.25 m, pitch
  1.19°, "the flood water on the bulkhead deck can be clearly seen"); at
  14.18 m it never would. Decks 2–14 every 2.8 m above deck 1 (deck C to
  A's spacing; stated): deck 14 at 50.6 m, her top deck about 52 m up.
- **Her hull.** No lines plan is public. Stations (61) from a stated
  form: flat bottom, superellipse sections (exponent 9 in the parallel
  midbody, x −52 to +26 m, finer to the ends), the run's bottom rising
  from x −78 m to 9.6 m at the transom (x −139 m), a forefoot rising
  from x 104 m to the waterline's end at 128 m, then a raked stem to its
  top at deck 3, x 151.2 m (LOA 290.2 m from the transom); the deck
  flaring to the beam aft of x 50 m. The fullness is set so she
  displaces 56,764 t at 8.12 m (+0.3%; Cb 0.777 on LBP: derived from
  the displacement, not from a plan). LCB −5.80 m, KM 16.87 m. The
  spec's Cb band of 0.68–0.72 was wrong: 56,600 t at 8.12 m on LBP
  247.4 m and beam 35.5 m needs Cb = 56,600 / (1.025 × 247.4 × 35.5 ×
  8.12) ≈ 0.774.
- **Stability (R3).** No source gives her intact GM. KG 14.6 m: GM 2.27
  m, inside the spec's 1.5–3 m (cruise ships of her size sail about 2–3
  m). [MIT §4.7.10]'s NAPA study (flooding stages, not in time) gives
  for WTC 4–8 flooded (DS04-08) GM 1.03 m but no range of stability and
  no area under the GZ curve (the margin line 0.84 m under, progressive
  flooding aft of frame 44): "a stability inadequacy and the ship's
  capsizing". The spec's "no range of stability" and the GM are both
  right: a positive GM upright with the lever curve gone at once. Three
  neighbouring compartments: GM 0.67–1.19 m, every criterion met; four:
  4–7 range 0.09° (GM 0.91 m), 5–8 margin line under (GM 0.785 m). Ours,
  flooded, loses about 1.5–2 m of GM to WTC 4 and 7's free surfaces
  while they fill. TCG 0 (no seed: the
  starboard list comes from the wind and her muster, below). LCG −5.80
  m, over the centre of buoyancy (even keel).
- **Frames and subdivision (R4).** Frames 0.725 m apart in the damaged
  zone [MIT §4.7.2]; frame 0 taken at the aft perpendicular and the
  spacing kept end to end (stated: the report gives neither; its
  flooding plans put the damaged block about a sixth to two fifths of
  her length from the stern, as this does). WTC 4–8 at the side-shell frames of [MIT
  §4.7.6]'s table and Figure 33: 44, 60, 76, 100, 116, 140 (x −91.8,
  −80.2, −68.6, −51.2, −39.6, −22.2 m). The rest are in no text we can
  read: WTC 1–3 aft of frame 44 (bulkheads at frames 8 and 24: steering
  gear, stern thrusters, stores) and WTC 9–19 forward to a collision
  bulkhead at frame 324 (about 5% of LBP aft of the FP), bulkheads every
  18 frames (13 m) and 20 near the bow, each inside the two-compartment
  standard (her damage standard is 10.71 m [MIT §4.7.2]; [MIT §4.7.7]
  names pairs to 18/19). 19 in all. Every bulkhead to deck 0 (11.2 m).
  Kinds: WTC 4–8 machinery (permeability 0.85), the rest holds (0.75),
  the ends peak/stern (0.95).
- **The gash (R5).** [MIT §4.7.2]: deformed from 330 mm aft of frame 52
  to 413 mm forward of frame 124 (52.9 m); the main breach frames 52–101
  (35.9 m), from the bilge strake to 1 m under the waterline; tear A
  across frame 116, 1.12 m × 0.05 m, into WTC 8's double bottom; WTC 4, 5
  and 6 opened by "some square metres" [§4.7.6], WTC 7 only through its
  ladder space ("progressively"). One opening per compartment, port side,
  2.2 m (deck C, "well over two metres from the keel line" [§4.7.1]) to
  7.12 m (1 m under her waterline), at the middle of its torn frames; tear
  A at 0.6–1.6 m. Each opens as the rock passed it running aft (frame
  124 at t = 0, frame 52 at 7 s: her 15.5 kn falling to 8.3, about 7.5
  m/s). Areas: calibration. The 97 t rock that stuck at frame 52 stays in
  her side (R21): its submerged weight, 97 × (1 − 1.025/2.7) = 60.2 t
  ([SaS]: density 2.7 t/m³, 10.7 m to port), from 213 s [SaS], at frame
  52, 4 m up.
- **The door (R6).** The main watertight door into the motor room (WTC
  5 → 4) was opened at 21:45:46 and WTC 4 flooded through it [SaS
  keypoint 1]; every other door was closed [MIT §4.7.3]. Ours is open
  from the strike (39 s early), at deck C, its open area calibrated
  (below). A hand opened it that night: a What if that is not her whole
  real damage keeps it shut (a rule: `run.ts`; each real hole is matched
  by its compartment and x, so a copied list of her holes is her real
  night).
- **Her pumps.** Four bilge pumps, 240 + 265 + 240 + 240 m³/h [MIT
  §4.7.7]: `pumpsM3s` 0.27; they stop at the blackout (none worked [MIT
  §4.7.7]).
- **Mooring decks.** "Some flooding of Deck 1 at the aft mooring deck"
  at 22:54 [SaS keypoint 10]: a row of openings at deck 1 + 1 m over
  her after 20 m, both sides (`portholes`), 0.03 m²/m (about 0.6 m² a
  side: a few fairleads; calibrated so they wet as she lies over, not
  before).
- **The blackout (R7).** At 21:45:58 (51 s) the generators and engines
  were lost; the emergency generator ran only in fits; batteries kept the
  emergency lighting [MIT §3, §4.9]. `blackout` on WTC 6 (the main
  switchboard room), depth calibrated; `emergencyLight` 0.25 (a dim,
  constant level: a presentation rule).
- **Weather.** Speed from [MIT §2.3] ("WIND 17 KNOTS E-NE"); direction
  from [SaS] as [MIT §4.7.9] quotes it ("wind (NE 18 knots)"): from 45°
  (`fromDeg` −55, 55° to starboard of her 350°) at 17 kn. ([MIT]'s E–NE
  would be about 67°; [SaS]'s NE is the one its moments used.)
- **Her earth frame and the coast (R8, R9).** Origin her midships at the
  strike, x along 350°, y to port (260°). Latitude and longitude to
  metres by a local equirectangular projection about 42.36° N (radius
  6,371,008.8 m; under a metre's error over 3 km), in the data file
  (`concordiaEarth`). Her midships at the strike: the east tip of Scola
  piccola (42.3556634° N, 10.9302657° E [OSM]), the easternmost of Le
  Scole, at her port side at frame 124 (where the tear began): 33.8 m
  forward of it along 350° and 17.75 m to starboard. The shore: [OSM]'s
  coastline from 42.343° N to Punta del Fenaio (her north cape, where
  the coast turns west, so the sea beyond the island is sea), simplified
  to 20 m (Ramer–Douglas–Peucker), 83 points. Le Scole's four islets as
  rock bumps (their [OSM] centroids and outline radii, tops at 0 m).
- **The seabed (R9).** Depth by distance offshore, linear: 0 m at the
  shore, 8 m at 25 m, 18 m at 70 m, 28 m at 150 m, 45 m at 200 m, 66 m
  at 260 m, 78 m at 300 m, 98 m at 460 m, 104 m at 760 m, 110 m at 1.2
  km, 146 m at 2 km, 150 m beyond. From: [MIT §3] 27 m where she lay
  (04:39) and about 100 m where the anchor was tried at 22:13–22:17
  [§4.6]; [WPD] about 20 m; [WPP] the 30 m ledge; [WPS] a 70 m trough
  beside her; [EMO] cells 42–43 m at 105–134 m offshore, 50–72 m at about
  200 m, 86 m at 295 m, 97–102 m at 460–760 m, 109 m at 1.2 km, 146 m at 2
  km (EMODnet's 115 m cells smear the shelf she lay on, so the inner
  profile follows [MIT] and [WPD]). The 22:58 fix lies 141 m offshore:
  21 m deep. Two rock spurs she lay on [WPP] under her starboard quarter
  and bow where her drift brings her (earth (1156, 499) and (1026, 574),
  25 m radius, tops 14.5 and 18 m; `SPURS` in the data): not surveyed
  (no public survey gives them), placed. Their tops are a calibration,
  shallower than every cited depth (20 m [WPD], 27 m [MIT], the 30 m
  ledge [WPP]): the 14.5 m spur sets her first touch at 22:39, where her
  starboard bilge, 12–13° over and down by the stern, reaches; with its
  top at 15 m she touches only at 23:06. Because of it her lowest point
  at rest is about 15 m, and the test band for it was widened from the
  spec's 20–32 m to 12–32 m (below, "Her lowest point at rest"). Contact normals are vertical (no slide: a stated limit;
  she did not slide).
- **Her drift (R8, a rule).** At 21:45:07 she struck at 15.5 kn; "the
  speed decreases to 8.3 knots, loses propulsion ... and adrift proceeds
  with direction of 350°" [MIT §3]; at 22:11 "practically motionless
  (0.3 knots), begins then to drift and to shift the bow to starboard,
  heading SW for the combined action of wind, NE, and rudder" [MIT §3];
  "at 22:12 ... in position 42°22′24″ N 010°55′36″ E" [MIT §3]; touched
  aft about 22:39 [MIT §2.4.5]; 22:58 "practically still in its final
  position", 42°21′50.76″ N 010°55′17.40″ E [MIT §2.4.5]. The path:
  her way decaying exponentially from 8.3 kn to 0.3 kn at 22:11 along
  350° (scaled 1.5% so it reaches the 22:12 position, which lies on her
  350° line 1.95 km on); her bow round to starboard through east and
  south to 200° (yaw −210°) by 22:35; a drift back south-south-west to
  the coast by Punta Gabbianara at about 0.6 m/s, 55 m short of the 22:58
  fix at 22:40, ending at the fix at 22:58. A point a minute before the
  strike (on her line at 8.3 kn) shapes only the curve's start: her
  speed from t = 0 is the 8.3 kn. **The 22:14 AIS fix is not on it**
  (42°22.1′ N 010°55.32′ E [MIT §2.4.5]): it lies 1.47 km along and 442
  m to port of the strike, 560 m south and 470 m west of the 22:12
  position, which she could not cover in two minutes at 0.3 kn; the
  22:12 position agrees with her decaying way (1.92 km in 26 minutes from
  8.3 kn), so we keep it and leave the AIS one out (the spec asked for the
  AIS fix: the test checks the 22:12 one, within 100 m). Her drift is
  hers only in a run that opens WTC 5 or 6 (`pathWhenOpen`: her power;
  a rule): any other run keeps her way, 15.5 kn on 350°.
- **Blown out to sea (R16).** `pathToSea`: hers to 22:15 (a shared point
  at 27.5 min, so the curves agree past 26 min), then an east-south-east
  drift into deep water at her drift's pace, her bow round to the east,
  ending 2.4 km offshore in 147 m.
- **The heeling moments (R10).** Wind: ½ ρ_air C_d A V² cos β |cos β| h
  with A 10,500 m² (her profile above the 8.12 m waterline: hull to deck
  3 about 3,400 m², superstructure to deck 11 about 5,700 m², the top
  tier and funnel about 1,400 m²), h 23.5 m (its centroid 19.4 m over the
  waterline, plus half her draught to the centre of the underwater
  side), C_d 1.0 (range 1.0–1.2). The rock: above. **Her muster** (new,
  `heel.muster`): 4,229 people aboard [MIT] at about 75 kg is 317 t; we
  take 230 t of weight shifted 15 m to starboard (3,450 t·m), ramped in
  from 21:55 to 22:40. The arithmetic behind it (estimates, no source
  counts either): about half her people, 2,100 at 75 kg = 159 t, from
  about her centreline to the starboard boat stations on deck 4 at her
  side, 15 m out: 2,380 t·m; her 13 starboard lifeboats [MIT §4.5],
  about 15 t each with their gear (assumed), swung out about 4 m: 780
  t·m; together about 3,160 t·m, 210 t at 15 m (190 t with a lighter
  boat or a shorter outreach). 230 t is 9% over that, inside the 150–250
  t range; the calibration table says why it is not 190 t. [MIT §4.7]: "most
  probably also due to the passengers assembling on the starboard side
  and to the life-boats outreach on the same side, the ship started
  listing to the starboard side". An estimate (range 150–250 t): no
  source counts who stood where. It replaces the spec's `tcg` seed (R10),
  which would list her to starboard from the start, where she listed to
  port first.
- **The spill along deck 0** (new, `spillBreadth` 0.02, physics). The
  1.0 spill lets water over a bulkhead top across 10% of the breadth (a
  liner's passages). Her deck 0 is crossed by nine splashtight doors,
  closed, leaking until they give way [MIT §4.7.4, SaS]: one or two about
  1 m wide on each bulkhead, so 2–5% of her 35.5 m if open, less closed;
  0.02. At 0.1 her deck 0 carried the sea aft into WTC 1–3 within 25
  minutes and she held 80,000–100,000 t by 22:30, sinking by the stern
  (the report: "over 20,000 tons" at the epilogue).
- **Boats (R19).** 26 lifeboats [MIT §4.5], 13 a side on deck 4, from x
  −64 to +76 m (the model task checks the photographs); starboard ones
  lowered from 22:55, one every 2.5 min, then port from 23:20; three port
  boats (the forward three: assumed) never lowered (23 of 26 used [MIT
  §2.4.6]). Her `scripted` times are real seconds (shown time runs 6×
  once she is aground: run.ts compares them with real time for an
  `agroundTimeScale` ship).
- **Girder (R24).** IACS UR S11 wave moments for L 247.4 m, B 35.5 m, Cb
  0.77: C = 10.75 − ((300 − L)/100)^1.5 = 10.37; hogging 190·C·L²·B·Cb =
  3.3 GN·m, sagging 110·C·L²·B·(Cb + 0.7) = 3.65 GN·m; still water of the
  same order; ultimate about 1.5× their sum: hog 10 GN·m, sag 11 GN·m
  (range 8–13). She does not break (she did not).
- **Superstructure.** Boxes above deck 3: the aft terraces to deck 9
  (x −138 to −112 m), the main block to deck 11 (x −112 to 112 m), the top
  tier with the pools, spa and sports deck to deck 14 (x −70 to 96 m, 14
  m either side of the centre line), the forward block to deck 8 (x 112
  to 128 m): coarse, from photographs (the model task refines the look;
  the sim needs only their volume). One funnel at x −78 m, deck 14 to 10
  m above, `falls: false`.
- **The rest aground (R11, R12).** `aground`: rest 65° (the salvors'
  rotation [WPP]), at least 10° to starboard to begin, the report's pace
  30° at 23:11:24, 40° at 00:00, 65° by 00:41 [MIT §3, §4.6];
  `agroundTimeScale` 6. `wreck` 65°/10° for a deep-water landing (R16).

## The Poseidon's data and sources

The Poseidon is made up (the first such ship): her particulars, her
subdivision, her superstructure and her openings are **ours**, chosen in
the range real cruise ships of 2000–2010 have; the wave, the sea and the
physics are sourced. Nothing comes from the film's art. Sources:

- [CR] Wikipedia: the Concordia class (290 m, 35.5 m, 8.2 m draught, 13–14
  passenger decks, 26 boats), the Carnival Conquest class (290 m, 35.4 m,
  8.2 m), the Grand class (290 m, 36 m, 8.5 m), the Voyager class (311 m,
  38.6 m, 8.8 m, 18 boats a side): the ranges her particulars sit in.
- [DRA] Haver (Statoil, 2004): the Draupner wave, 25.6 m crest to trough
  in Hs ≈ 12 m, 1 January 1995. [QE2] the _Queen Elizabeth 2_ in
  Hurricane Luis, 1995: about 29 m, reported (Wikipedia, "Rogue wave").
  [ROG] Kharif, Pelinovsky & Slunyaev (2009): a rogue wave is over twice
  Hs. [ND] the _Norwegian Dawn_ (2005, ~21 m, decks 9–10 windows) and
  [LM] the _Louis Majesty_ (2010, ~8 m, deck 5 windows): cruise ships'
  glass smashed high above the sea.
- [ATL] The North Atlantic in winter: an abyssal plain about 4,000 m deep
  (GEBCO); a winter swell of Hs 3–4 m (ERA5 climatology): hers 3 m, 12 s
  peak, from her port beam, 20 kn of wind.
- [SOL] SOLAS II-1 Reg. 26 / IACS UR M46 (machinery at 15° static, 22.5°
  dynamic heel): her 60° blackout is a stated margin over it.
- [BOY] Boyle's law; [SEW] the _Sewol_ (2014) and the _Princess of the
  Stars_ (2008) floated keel up for hours on their trapped air.

Her data (`ships/poseidon.ts`, each "ours"):

- **Particulars (R3).** LOA 305 m, LBP 265 m, beam 36.0 m, draught 8.4 m
  even keel. 61 stations from a cruise ship's form (as the Concordia's):
  a parallel midbody x −25 to 15 m, a flat bottom, a raked stem to 157 m
  and a transom at −148 m whose run lifts the bottom from x −88 m; the
  waterline narrows 50% to the transom. Her fullness was tuned (Task 4)
  from a first try that displaced 62,140 t to 57,946 t at 8.4 m (block
  coefficient 0.705; `displacementT` 57,500, 265 × 36 × 8.4 × 0.70 ×
  1.025): the midbody shortened (−50…18 → −25…15 m), the sections' exponent
  6 amidships falling by 4.6 to each end, the waterline's aft taper
  0.3 → 0.5 (her LCB from −10.9 to −5.8 m, `lcg` −5.8). KM 16.09 m; KG
  14.1 m (ours) for an intact GM of 2.0 m (R3: 1.5–3).
- **Decks.** Deck 0, the bulkhead deck, at 14.5 m; decks 1–14 every 2.8 m
  (the Concordia's spacing). Her hull's side shell runs to deck 1 (17.3
  m, `depth`, `sheerZ`); every bulkhead stops at deck 0.
- **Subdivision (R4).** 20 compartments: the after peak bulkhead 22 m
  from the transom, the collision bulkhead 5% of LBP aft of the forward
  perpendicular (SOLAS II-1 Reg. 12: 5–8%), 18 spaces of 13.6 m between
  (under a two-compartment floodable length of about 14–15 m). Her
  machinery amidships aft (WTC 3 propulsion motors, 4 switchboards, 5–7
  three generator rooms, 8 boilers and purifiers), bow thrusters in WTC 19. **Side tanks** (ours, added in calibration): from WTC 3 to WTC 18 a
  longitudinal bulkhead 5 m in from each side, in five tanks a side
  (WTC 3–5, 6–8, 9–11, 12–14, 15–18; fuel, ballast and fresh water,
  voids; permeability 0.95), each its own watertight space with no way
  in but its stated leak; 30 spaces in all, inside the X-ray's 32. Without
  them her keel-up hull's water (squeezed in by Boyle through her deck
  edges, about 10–30% of each space) has a free surface 36 m wide, and
  she lolls 15–25° off keel up and loses her air in minutes (static GZ
  keel up, boxes full: +1.37 m at 190° dry, −0.32 m with 10% hull water).
- **Superstructure (R4).** Named boxes in tiers: `aft-lower`,
  `mid-lower`, `fwd-lower` (decks 1–6, from deck 1 to 7), `aft-upper`,
  `mid-upper`, `fwd-upper` (decks 7–11), `top-aft` (decks 12–13 aft of
  her funnel, 14 m either side), and `ballroom`: x −18 to 12 m (30 m),
  15 m either side, on decks 12–13 with 4 m more for the dome's volume
  (a cap 30 m across and 9 m high holds about 3,560 m³; the dome's crown
  stands about 9 m over deck 14, above the box's top, which is a volume
  equivalent). Her funnel at x −70 m, raked, its top 78 m over her keel
  (the sim reads only its foot and `falls: false`). No `boxWaterAtSide`: box water weighs on
  the centre line (the 1.0 rule: cabins cut it up), else a part-full box
  is one free surface and no fill short of full is stable keel up.
- **The wave (R7).** `wave.group`: 30 m, one crest, 15 s, from her port
  beam (dirDeg −90), at t = 0 (23:58:00); the rule's peak 190°, `rollS`
  25 s; smaller 15 m / 45°; ahead dirDeg 0.
- **The spots (R9)**, all on her port side, opening at t = 0 (areas ours,
  `SPOT_M2`): `stern` the aft mooring and marina doors (15 m², deck 0 to
  1, into WTC 1); `aft-win`, `mid-win`, `fwd-win` glass broken in the
  lower tiers' window rows on decks 3–6 (120, 150, 110 m²; `fwd-win` also
  the bridge front on deck 8, 25 m², into `fwd-upper`); `vents` the
  funnel casing and engine-room intakes (12 m² over WTC 5–7, at the
  hull's top: keel up they open downward); `ballroom` the dome's glass
  (40 m²); `lobby` the deck 5 atrium doors (30 m², `mid-lower`) and the
  gangway doors (12 m², WTC 11). From ahead only `fwd-win`.
- **Box flood (rule)**: every named box to full (`fill` 1, the smallest
  fill that left her keel up in calibration), the top boxes and the
  ballroom from 35 to 75% of the roll, the upper tiers from 40 to 85%, the
  lower tiers from 50 to 100%; each behind its spots: `aft-lower`,
  `aft-upper`, `top-aft` behind `aft-win`; `mid-lower`, `mid-upper`
  behind `mid-win` or `lobby`; `fwd-lower`, `fwd-upper` behind `fwd-win`;
  `ballroom` behind `ballroom`. `stern` and `vents` open only her hull.
- **Trapped air (R8)**, leaks per space: hull 0.01 m², engine rooms
  0.004 m², boxes 0.03 m² (range 0.001–0.05).
- **Power.** Blackout by list at 60° (`blackout.listDeg`, a rule; the
  water rule on WTC 6 at 2 m as well), emergency light 0.25.
- **Time and ends.** `capsizeTimeScale` 6; `rideOut` 300 s at 10°;
  `endS` 870 shown s (about 1:25 AM real once scaled: 25 s real, then
  845 × 6); `wreck` 180° / 120°; `seaDepthM` 4,000, a flat floor.
- **Girder (R17).** IACS UR S11 for L 265 m, B 36 m, Cb 0.70: C = 10.54,
  wave moments 3.5 GN·m hogging and 4.1 GN·m sagging, still water about
  the same; their sum × an ultimate factor of 3.2 (ours): hog 22.7 GN·m,
  sag 26.2 GN·m. She does not break (R17). 1.8 (12.8 / 14.8 GN·m) broke
  her at 20 s in What-ifs whose box flood fills only her middle (hogging
  20.1 GN·m: `mid-win` or `lobby` with the ballroom) or only her ends
  (sagging 22.4 GN·m: `aft-win` + `fwd-win`), the worst of all 128 spot
  sets; 3.2 keeps every one under 0.9 of her strength. A load a real
  breaker, which floods her all along, would not give: the rule's.
- **Boats (R16).** 24 in the deck-4 recess, 12 a side, x −84 to 84 m;
  never lowered (no `boat-lowered`).

## The Olympic's data and sources

RMS Olympic on the afternoon of 20 September 1911, when the cruiser HMS
Hawke struck her off Cowes: the first ship in the game that survives, by
physics, not a rule. Sources (the spec,
`docs/superpowers/specs/2026-12-05-shipwreck-olympic-design.md`, has every
figure): Wikipedia, "RMS Olympic" [WP-O], "Olympic-class ocean liner"
[WP-class], "Olympic–Hawke collision" [WP-H], "HMS Hawke (1891)" [WP-Hk]
and "Edgar-class cruiser" [WP-E]; Wootton Bridge Historical, "Olympic"
[WB]; the Titanic Inquiry Project's HMS Hawke page [TIP-Hk]; the Titanic's
data (above) for everything the sisters share. Where they leave gaps:

- **Her hull (R1).** The Titanic's: stations, decks, sheer, compartments
  and bulkhead tops, superstructure, funnels, mass and stability (her night
  condition, 9.83 m and 49,075 t: a loaded liner leaving port; no 1911
  loading figures exist), every array copied, never shared
  (`ships/olympic.ts`; a test checks equal and not the same object).
- **Time and place (R2, R3).** Her clock starts at 12:46 PM (round the
  Bramble buoy at about 12:43 PM, the crash shortly before 1 PM [WB]), in
  20 m of sea (the deep channel off Cowes: a round figure, ours, deep
  enough that her settled stern stays clear of the floor, as it did).
- **Her holes (R4).** "About 50 ft from her stern" [WP-H, WB] lands at
  bulkhead P (814 ft from the forward perpendicular), between the back peak
  (`aft-peak`) and the back shaft tunnel (`tunnel-2`): the "two watertight
  compartments" that flooded. The Hawke's bow struck 1 m aft of it (`hitX`
  −119.57 m). Two starboard openings: 2.5 m aft of P in the back peak, from
  2 m under her waterline to 0.8 m above it (the gash above and below the
  water), 1.2 m²; 1.5 m forward of P in the tunnel, 4.3 to 1.3 m under it
  (the gash tapering below), 1.0 m². "Two large holes" [WB]: the areas are
  ours (calibrated below).
- **Her way (R5).** About 16 knots at the hit [WB] (8.23 m/s); engines
  stopped after it: she coasts with the sim's engines-stopped half-life
  (`HEADWAY_STOP_HALF_LIFE_S`, 150 s), straight on, no turn.
- **Shelter (R6).** Cowes Roads, where she anchored overnight [WP-O, WB]
  (`shelter.name`), at 40 shown minutes.
- **Nothing scripted (R9).** Nobody left the ship: no rockets, boats or
  falling funnels (`scripted: []`). In another ship's story she lowers the
  Titanic's 20 boats in the Titanic's order (`crossoverBoats`).
- **HMS Hawke (R12, `lib/shipwreck/ram/hawke.ts`).** 387 ft 6 in (118.1 m)
  overall, 60 ft (18.29 m) beam, about 24 ft (7.24 m) draught, 7,350 t, two
  funnels, two masts [WP-Hk, WP-E, TIP-Hk]. Data only (`ShipSpec.rammer`):
  the sim never reads it. Her side (starboard), angle (30° off the
  Olympic's course) and speed (17 knots) are ours: no source gives the
  angle or her speed, only that she ran beside the Olympic to starboard and
  swung into her quarter [WB].
- **What if (R16).** A chip the real afternoon did not open gets
  `olympic.gash`: her real tunnel hole's band (z 5.5–8.5 m), area (1.0 m²)
  and side.

## The Icon of the Seas's data

The Icon of the Seas is a real cruise ship sailing today (delivered by
Meyer Turku in November 2023, in service January 2024), one of the
largest ships in the world. She has **never sunk**: she is the first ship
in the game with no story of her own (spec
`docs/superpowers/specs/2026-12-06-shipwreck-icon-design.md`, R1). Sources:

- [WP-I] Wikipedia, "Icon of the Seas":
  https://en.wikipedia.org/wiki/Icon_of_the_Seas
- [WP-IC] Wikipedia, "Icon-class cruise ship":
  https://en.wikipedia.org/wiki/Icon-class_cruise_ship
- [BM] Baird Maritime, "Vessel review: Icon of the Seas":
  https://www.bairdmaritime.com/passenger/cruise/vessel-review-icon-of-the-seas-royal-caribbeans-newest-lng-powered-ship-can-house-5600-guests
- [ST] Ship Technology, "Icon of the Seas":
  https://www.ship-technology.com/projects/icon-of-the-seas/
- [CD] CruiseDig, "Icon of the Seas":
  https://cruisedig.com/ships/icon-of-the-seas
- [SS] an unattributed spec sheet (LBP 351.31 m: low confidence, used
  because it sits where the Oasis class's ratio, 330 m on 362 m, puts it).

Her data (`ships/icon.ts`):

- **No wreck (R1, R2).** `noWreck: { story: "titanic" }`; `WreckId`
  (`ShipId` without her) and `WRECK_IDS` (`ships/index.ts`) are the
  stories, and every map keyed by a story is `Record<WreckId, …>`.
  `specFor("icon")`, `specFor("icon", null)` and `specFor("icon", "icon")`
  are `specFor("icon", "titanic")` (`defaultWreckOf`): her own spec is
  never played. Its story fields are placeholders: the Titanic's
  `seaDepthM` and `clockStartS`, `cause: "iceberg"`, `realNight: []`,
  `scripted: []`. A crossover takes `story` from `storyIdOf`, so it is
  always a `WreckId`.
- **Particulars (sourced).** LOA 364.75 m, beam 48.47 m, draught 9.25 m
  [WP-IC, BM]; 248,663 GT [BM] (250,800 before delivery [ST]); 20 decks, 22 knots [WP-I, BM, CD] (`serviceSpeedKn`, what
  she rams at); year 2024. LBP 351.3 m [SS]. Her transom at x −181 m, her
  stem's top at 183.75 m (the FP at 175.65 m; her bulb's nose at 180 m).
- **Hull (ours).** 61 stations on the Poseidon's form at her size: a
  parallel midbody x −30 to 20 m, a flat bottom, superellipse sections
  (exponent 6 amidships, 4.6 less to each end), the waterline narrowing
  50% to the transom, the run lifting the bottom from x −118 m to 10.3 m
  at the transom (clear of her 9.25 m waterline), the forefoot rising from
  170 m into the bulb. The form's functions are `ships/cruiseHull.ts`
  (1.40, shared with the Wonder of the Seas). Tuned from a first try with the midbody −40…30 m
  (112,675 t, block coefficient 0.698) to 110,125 t at 9.25 m (0.682).
- **Mass (R3, ours).** No source publishes her displacement: 351.3 ×
  48.47 × 9.25 × 0.68 × 1.025 = 109,800 t, `displacementT` 110,000 (her
  hull gives 110,125 t, 0.1% over). LCB −4.30 m (`lcg` −4.3). KM 23.68 m;
  KG 21.2 m (ours) for an intact GM of 2.48 m (cruise ships 1.5–3 m, as
  the Poseidon's R3). Intact, she floats upright and level for 10 minutes
  (`iconData.test.ts`).
- **Decks.** "1" (the bulkhead deck) at 15.5 m, then every 2.85 m to
  "20" at 69.65 m. Her hull's side shell runs to deck 2 (18.35 m,
  `depth`, `sheerZ`, `sheerRefDeck: "2"`); every bulkhead stops at
  deck 1.
- **Subdivision (R4, ours).** 15 compartments: the after peak bulkhead
  25 m from the transom, the collision bulkhead 5% of LBP aft of the FP
  (158.09 m), 13 spaces of 24.2 m between (the Poseidon's 13.6 m is 5.1%
  of her length; hers 6.9%: fewer and longer, so she fits the limits
  below). WTC 1 steering and pod motors, 2 stern thrusters, 3 switchboards,
  4–6 three engine rooms (six LNG engines [BM]), 7 gas fuel tanks, 14 bow
  thrusters, 15 the front peak. Five side-tank groups a side (as the
  Poseidon's: a longitudinal bulkhead 6 m in from each side, WTC 3–4,
  5–6, 7–8, 9–10, 11–13, permeability 0.95). 25 rooms: a What if in an
  iceberg, rocks or collision story offers each as a spot, within the
  analytics' `SHIPWRECK_MAX_OPENED` (25).
- **Superstructure (R4, ours; 1.35.1).** Five named boxes (25 + 5 = 30
  spaces, inside the X-ray's 32): `lower` (decks 2–7, x −180 to 168),
  `upper` (decks 8–15, x −177 to 128), `top` (the pool deck's houses,
  decks 16–17, 26 m either side, between the water park and the dome),
  `aquadome` (x 71 to 119, 27 m either side, deck 16 to 1 m over deck 18:
  the part of the glass dome over deck 16, which the model draws; its
  part under deck 16 is inside `upper`) and `waterpark` (the water park
  and Thrill Island, x −150 to −106, 27 m either side, decks 16–18).
  From deck 8 up the boxes carry `overhangM` 8.25 (`ICON_OVERHANG_M`): her
  upper works stand that far outboard of her hull a side, about 65 m over
  her balconies against 48.47 m at the waterline [CM]. `overhangM` is new
  and optional (the box's sides that far outside the deck edge, the
  narrower of it and `halfBreadthM`); no other ship sets it, so their runs
  are unchanged. Her displacement, KG and LCG are unchanged: KG is set
  for her GM, and the boxes sit 26 m over her waterline, so they matter
  only far over or upside down. The sim treats each tier as one box (no
  Central Park split, no stern canyon). Her two funnels are one in the
  sim, at x −92 m on deck 18 (`falls: false`); the model draws the pair.
- **Girder.** IACS UR S11 for L 351.3 m, B 48.47 m, Cb 0.68 (C = 10.75):
  wave moments 8.3 GN·m hogging and 9.8 GN·m sagging, still water about
  the same; their sum × the Poseidon's ultimate factor 3.2: hog 53.2 GN·m,
  sag 62.5 GN·m.
- **Air, power.** `trappedAir` as the Poseidon's (hull 0.01 m², engine
  rooms 0.004 m², boxes 0.03 m²); no `boxWaterAtSide` (as hers). Blackout
  on WTC 5 at 2 m or by list at 60°, emergency light 0.25.
- **Boats.** 36, 18 a side on deck 5, x −126 to 126 m (`ICON_BOATS`).
  Her own story lowers none (she has none); `crossoverBoats` lowers them
  in pairs (starboard and port together, aft to forward, 2 minutes apart),
  spread over the story's own lowering time.
- **Paint.** Her own colours (white, a navy boot top and blue wave
  sweep, a white funnel casing with a navy top; no company marks), then
  the cruise fun paints (`cruiseFun()`).

Her outcomes in every story (`specFor("icon", wreck)`, real runs,
portholes open; "Like" is the story replay, `storyReplay.ts`, so it is
the story ship's own run laid on her; "Surprise!" is her physics):

| Wreck      | Like the …                    | Surprise!                                |
| ---------- | ----------------------------- | ---------------------------------------- |
| Titanic    | breaks at 154 min, gone 156   | floats (575 t aboard, 2.3° list)         |
| Olympic    | floats, Cowes Roads at 40 min | floats, Cowes Roads at 40 min (1,071 t)  |
| Lusitania  | gone at 18 min                | floats (574 t, 2.3° list)                |
| Fitzgerald | breaks and is gone at 223 min | floats (5,232 t, 14.3° list)             |
| Carpathia  | gone at 108 min               | sinks, gone at 180 min                   |
| Britannic  | gone at 54 min                | floats (4,838 t, level)                  |
| Concordia  | aground at 75 min (65° list)  | floats (4,201 t, 12.3° list)             |
| Poseidon   | turned over, gone at 8 min    | turned over, keel up at her end (15 min) |

Her size decides most "Surprise!" runs: a story's holes are moved onto
her by share of length and draught, but keep their areas, and she has
more than twice the Titanic's buoyancy. The iceberg's and the torpedo's
starboard holes land in one starboard side tank (as on the Poseidon:
`crossover.ts` puts a hole in the wing on its side first), whose trapped
air holds the sea back: about 575 t aboard. Only the Carpathia's three
torpedoes (main rooms, `torpedoFor`) and the Poseidon's wave sink or turn
her.

In ram mode (`ramPairs.test.ts`, the Olympic's story, both ships' fates
pinned), her bulk shows. Struck, she settles onto the floor at an 11–16°
list from every rammer except the Lusitania and the Carpathia, which leave
her afloat at about 13°. As the rammer (about 110,000 t at 22 knots) she
sends the Lusitania, the Carpathia and the Poseidon to the floor, sinks
the Fitzgerald in 7 minutes and leaves the Titanic, the Olympic, the
Britannic and the Concordia afloat; she floats home after every ram. Three
of her pairs (`icon>fitzgerald`, `icon>poseidon`, `poseidon>icon`) reach
`APPROACH_MAX_M` before using all of the rammer's energy (absorbed 25%,
59% and 78%), so they join `LIMITED`. No other pair's row changed.

### Surprise! measured, and the damage drawn on her (Seas upgrades R5)

Every wreck the three giants can pick, run by their own physics
(`likeStory: false`, real runs, portholes open; measured 9 December 2026
for spec `2026-12-09-shipwreck-seas-upgrades-design.md`, R5). Each cell:
outcome, most list, most trim, most water aboard. The Legend's numbers are
the Icon's to the tonne (the same hull). "Holes went to" is the rooms the
story's openings were moved into (`crossover.ts`: a hole goes into the
side tank on its side first, `tanksN-s`/`-p`, 6 m in from her side; a
mine's and a torpedo's into her main room there, `wtcN`; the wave's also
into her superstructure boxes).

| Wreck (cause)        | Holes went to (Icon / Wonder)                           | Icon and Legend                | Wonder                          |
| -------------------- | ------------------------------------------------------- | ------------------------------ | ------------------------------- |
| Titanic (iceberg)    | tanks5-s                                                | floated, 2.3°, 0.03°, 575 t    | floated, 2.7°, 0.03°, 623 t     |
| Olympic (collision)  | wtc1 / wtc2                                             | floated, 0.0°, 0.09°, 1,073 t  | floated, 0.0°, 0.21°, 2,320 t   |
| Lusitania (torpedo)  | tanks5-s                                                | floated, 2.3°, 0.03°, 575 t    | floated, 2.7°, 0.03°, 623 t     |
| Empress (collision)  | tanks3-s / tanks4-s, tanks3-s                           | floated, 12.0°, 0.02°, 3,549 t | floated, 23.3°, 0.13°, 9,118 t  |
| Fitzgerald (storm)   | tanks5-s, tanks5-p, tanks4-s (the shoal, on her bottom) | floated, 14.3°, 0.19°, 5,232 t | floated, 15.4°, 0.19°, 4,993 t  |
| Carpathia (torpedo)  | tanks1–4-p / tanks1-p, 3-p, 4-p                         | sank at 252 min, 33°, 24°      | floated, 25.3°, 0.13°, 10,467 t |
| Britannic (mine)     | wtc13                                                   | floated, 0.0°, 0.35°, 4,838 t  | floated, 0.0°, 0.38°, 4,731 t   |
| Concordia (rocks)    | tanks2-p, tanks1-p                                      | floated, 12.2°, 0.11°, 4,198 t | floated, 8.3°, 0.08°, 2,200 t   |
| Poseidon (wave)      | wtc1, tanks1–3-p, `lower`, `upper` (port)               | turned over, gone at 11 min    | capsized, keel up at her end    |
| Normandie (fire)     | tanks1-p, 4-p, 5-p (her open side doors)                | aground, 23.4°, 17,918 t       | aground, 79°, 18,413 t          |
| Arizona (bomb)       | tanks1-s, 4-s, 4-p, 5-s, 5-p                            | floated, 2.6°, 0.13°, 5,029 t  | floated, 2.2°, 0.14°, 4,920 t   |
| Heritage (collision) | tanks3-p, `lower`                                       | aground, 11.4°, 3,221 t        | aground, 11.3°, 3,056 t         |

A side tank fills to the sea's level through its hole in 20–40 minutes
(its trapped air vents: honest physics) and then holds. The Olympic's and
the Britannic's stories end level with a main room partly full: from over
the sea, nothing at all would show.

**Ruling (R5).** The physics stays. Each run's openings are drawn on her
hull where the sim put them, from each opening's time, in any crossover
run (Surprise!, Like the …, What if) of the three giants only
(`showsHullDamage`: `noWreck` and `isGiant`; the Storstad and the Atlantic
Asphalt unchanged): an iceberg's, rock's or shoal's seam a long thin
scrape (each mark reaching halfway to the next along her side, so the
seam reads as one); a torpedo's, mine's, bomb's or wave's a ragged round
hole about √area across; a ram's a crumpled dent wider than its hole and
reaching 4 m over her waterline (the rammer's stem stands over the sea).
A fire opens no hull: none. White water pours in at each hole within 6 m
of the surface while the track's fill of its room is rising and below
full (`components/shipwreck/scene/hullDamageMarks.ts`, `HullDamage.tsx`,
the jets in `Effects`' points). Her end card, when she floats and every
hole only opened a side tank, adds "The sea only filled a small tank
behind the hole." (`doubleHullNote`, `ships/names.ts`).

**Follow-up (physics, every crossover): holes as deep as the damage.** A
ram's, torpedo's, mine's or bomb's hole is moved into the 6 m side tank
on its side and stops there; a real blow of that size tears past the
tank's inner wall into the main room behind it. Opening the main room too
(by the blow's depth: a ram's crush, a warhead's size) would change most
rows above and every crossover onto a ship with wings, so it is its own
change with its own measurement.

## The Legend of the Seas's data

The Legend of the Seas (2026, the Icon class's third ship; not the 1995
ship of the same name) is the Icon's sister in steel (spec
`2026-12-09-shipwreck-legend-wonder-design.md`, R3): `icon.ts` builds both
with `iconClassShip`, so her hull, 20 decks, compartments, boxes, 36
boats, 110,000 t (ours), KG, girder and 22 knots are the Icon's above.
Sources show no structural change: LOA 365 m (the class's 364.75 m),
250,800 GT [MT, CM-L]; entered service July 2026 [WW-L, RCB]; her
differences are inside her, in the AquaDome's lights and her slides'
colours [RCB, CC]. Only her id, name, year and paint are her own
(`legend.ts`). She has no wreck (`noWreck: { story: "poseidon" }`): with
none chosen she plays the Poseidon's New Year's wave, as the Icon does
there (first picked the Concordia's rocks; Giglio on top of her model put
that scene at 473k triangles, over the Icon's ceiling).

- [MT] https://www.meyerturku.fi/en/products/world-class-cruise-ships/legend-of-the-seas/
- [CM-L] https://www.cruisemapper.com/ships/Legend-Of-The-Seas-2113
- [WW-L] https://www.wikiwand.com/en/articles/Legend_of_the_Seas_(Icon_Class)
- [RCB] https://www.royalcaribbeanblog.com/2026/07/06/how-legend-of-the-seas-different-icon-and-star-of-the-seas
- [CC] https://www.cruisecritic.com/articles/royal-caribbean-legend-of-the-seas-vs-icon-of-the-seas

## The Wonder of the Seas's data

The Wonder of the Seas (Royal Caribbean, 2022, the Oasis class's fifth
ship; built by Chantiers de l'Atlantique, Saint-Nazaire; maiden voyage 4
March 2022) is a real cruise ship sailing today. She has **never sunk**
(spec `2026-12-09-shipwreck-legend-wonder-design.md`, R2):
`noWreck: { story: "titanic" }`, so with no wreck chosen she plays the
Titanic's night, as the Icon does. Sources (checked 9 December 2026):

- [WP-W] Wikipedia, "Wonder of the Seas":
  https://en.wikipedia.org/wiki/Wonder_of_the_Seas (infobox: 362.04 m,
  47.4 m waterline, 64 m max beam, 9.3 m draught, 73.2 m height, 22
  knots, three 20 MW Azipods, four bow thrusters; text: 236,857 GT, 18
  decks; maiden voyage 4 March 2022)
- [BM-W] Baird Maritime, "Vessel review: Wonder of the Seas":
  https://www.bairdmaritime.com/passenger/cruise/vessel-review-wonder-of-the-seas-royal-caribbeans-largest-ship-boasts-6800-guest-capacity
  (362.1 m, 64 m, 9.3 m, 236,857 GT, 18 decks, 22 knots)
- [WP-OS] Wikipedia, "Oasis of the Seas":
  https://en.wikipedia.org/wiki/Oasis_of_the_Seas (the class: 9.322 m
  draught, 22.55 m depth, 72 m over the waterline, 18 lifeboats of 370,
  displacement about 100,000 t as an estimate; it gives no waterline
  length: the 330 m is the spec's R5)

Her data (`ships/wonder.ts`, on the Icon's recipe: the hull form,
subdivision and boats are `ships/cruiseHull.ts`, shared with `icon.ts`,
whose spec is byte-for-byte unchanged):

- **Particulars (sourced).** LOA 362.12 m (the spec's figure; 362.1 m
  [BM-W], 362.04 m [WP-W]), beam 47.42 m at the waterline and 64 m over
  her balconies [WP-W, BM-W], draught 9.32 m [WP-OS] (9.3 m [WP-W,
  BM-W]), 18 decks, 22 knots, year 2022. LBP 330 m (R5). Her transom at
  x −185 m (20 m abaft the AP: her wide stern runs on aft of her pods'
  line, under the AquaTheater), her stem's top at 177.12 m (12 m ahead of
  the FP), her bulb's nose at 170 m.
- **Hull (ours).** 61 stations on the Icon's form at her size: a parallel
  midbody x −20 to 14 m, superellipse sections (6 amidships, 4.6 less to
  each end), the waterline narrowing 70% to the transom, the run lifting
  the bottom from x −100 m to 10.4 m at the transom. Tuned from the
  Icon's numbers at her size (102,893 t, Cb 0.688, LCB −6.0 m) to
  100,184 t at 9.32 m (Cb 0.670, LCB −3.57 m).
- **Mass (R5, ours).** 330 × 47.42 × 9.32 × 0.67 × 1.025 = 100,159 t,
  the class's estimate [WP-OS]; `displacementT` 100,200 (her hull gives
  100,184 t), so she is a giant (`isGiant`, ≥ 100,000 t). `lcg` −3.6.
  KM 22.12 m; KG 19.6 m (ours) for an intact GM of 2.52 m. Intact, she
  floats upright and level for 10 minutes (`wonderData.test.ts`).
- **Decks.** Her hull's side shell to 22.55 m, the class's depth
  [WP-OS], which we call deck 2 (`depth`, `sheerZ`, `sheerRefDeck: "2"`);
  deck 1, the bulkhead deck, at 19.65 m; then every 2.9 m to deck 18 at
  68.95 m. Her funnel's top 72 m over her waterline (81.32 m) [WP-OS].
- **Subdivision (R6, ours).** The Icon's recipe: 15 compartments (the
  after peak bulkhead 25 m from the transom, the collision bulkhead 5% of
  LBP aft of the FP at 148.5 m, 13 spaces of 23.73 m between), every
  bulkhead to deck 1. WTC 1 steering and pod motors, 2 propulsion
  converters, 3 switchboards, 4–6 three engine rooms (six main engines
  [BM-W]), 7 fuel tanks, 14 bow thrusters, 15 the front peak. Five
  side-tank groups a side as the Icon's. 25 rooms (the What if's 25).
- **Superstructure (R6, ours).** Five named boxes (25 + 5 = 30 spaces):
  `lower` (decks 2–7, x −155 to 165: the theatres, the Royal Promenade,
  the boats' recess, the Boardwalk's floor), `upper` (decks 8–15, x −182
  to 138, overhang 8.29 m: the two balcony towers with Central Park and
  the Boardwalk between them, ONE box, a volume equivalent; the model
  draws the open slot), `top` (the pool deck's houses, decks 16–17 under
  deck 18, 26 m either side, x −140 to 112), `bridge` (the rounded block
  at the towers' front, decks 8–15, x 138 to 152, the bridge on deck 14,
  overhang 8.29 m for its wings) and `aquatheater` (her stern aft of
  x −155, decks 2–7: the AquaTheater's bowl, its pool on deck 6 and its
  seats rising to deck 8, open aft, with the mooring decks and rooms
  under it; one box so `lower` and it do not overlap, which the spec's
  "decks 6–8" box would). `WONDER_OVERHANG_M` = (64 − 47.42) / 2. No two
  boxes overlap. Her two funnels, side by side on her towers aft of
  midships, are one in the sim at x −58 m on deck 18 (`falls: false`);
  the model draws the pair.
- **Girder.** IACS UR S11 for L 330 m, B 47.42 m, Cb 0.67 (C = 10.75):
  wave moments 7.07 GN·m hogging and 8.37 GN·m sagging, still water about
  the same; their sum × 3.2: hog 45.2 GN·m, sag 53.5 GN·m.
- **Air, power.** As the Icon's: `trappedAir` (hull 0.01 m², engine rooms
  0.004 m², boxes 0.03 m²); blackout on WTC 5 at 2 m or at a 60° list,
  emergency light 0.25.
- **Boats.** The class's 18 lifeboats of 370 [WP-OS], 9 a side on
  deck 5, x −110 to 90 m (`WONDER_BOATS`), lowered in pairs only in
  another ship's story (`crossoverBoats`). (Not the Icon's 18 a side: the
  source says 18 in all.)
- **Places (R11).** Central Park (deck 8, in the slot, x −40 to 64),
  the AquaTheater (deck 6, her stern), the Ultimate Abyss's top (deck 16,
  x −165), the bridge (deck 14, x 146) and the middle engine room (WTC
  5). Positions ours, placed by eye from photographs.
- **Paint.** Her own colours (white, a navy boot top, the blue wave
  sweeping up her bow, white funnels with a navy top; no company marks),
  then the cruise fun paints.

Her Surprise! run in every wreck, and the damage drawn on her hull, are
in the Icon's "Surprise! measured" table and ruling above.

In the Titanic's night (`specFor("wonder")`, real run, portholes open:
"Surprise!") the iceberg's six holes all land in her forward starboard
side tank (`tanks5-s`), whose trapped air holds the sea back: she floats
with about 620 t aboard and a 2.7° list at 6:00 AM, as the Icon does
(575 t, 2.3°). In the Hawke crash and the Empress's night she floats; at
the Thalia Street Wharf and in the fire at Pier 88 she ends aground (as
the Icon); she plays every other wreck to an end
(`crossoverRuns.test.ts`). In ram mode see the ram README (her bow's
limited pairs).

## The Normandie's data and sources

SS Normandie (French Line, 1935) and the fire at Pier 88, New York, 9–10
February 1942 (spec `docs/superpowers/specs/2026-12-06-shipwreck-normandie-design.md`).
Sources:

- [WP-N] Wikipedia, "SS Normandie": https://en.wikipedia.org/wiki/SS_Normandie
- [WP-L] Wikipedia, "USS Lafayette (AP-53)":
  https://en.wikipedia.org/wiki/USS_Lafayette_(AP-53)
- [USNI] US Naval Institute Proceedings, "Peril in New York" (Feb 2002):
  https://www.usni.org/magazines/proceedings/2002/february/peril-new-york
- [NYA] New York Almanack, "The Sinking of the S.S. Normandie at NYC's
  Pier 88" (2014):
  https://www.newyorkalmanack.com/2014/09/the-sinking-of-the-s-s-normandie-at-nycs-pier-88/
- [HN] HistoryNet, "The Fate of the SS Normandie":
  https://www.historynet.com/the-fate-of-the-ss-normandie/
- [AH] American Heritage, "Death of the Most Civilized Ship":
  https://www.americanheritage.com/content/death-most-civilized-ship
- [NHHC] Naval History and Heritage Command, Capt. B. E. Manseau's talk on
  the salvage (see the spec for the link).

Not found, so every one is a ruling with its range below: her 1942
draught and loading, KG/GM, watertight subdivision, deck heights, the
depth at the berth, the hose and fireboat rates, a list-against-time
table.

Her data (`ships/normandie.ts`):

- **Hull.** LBP 293.2 m, LOA 313.6 m, beam 35.9 m, depth 28.0 m to the
  promenade (strength) deck [WP-N]. Stations are drawn to her design
  draught 11.2 m and 68,350 t loaded [WP-N]: a fine hull (block
  coefficient 0.57), a short parallel middle (−30 to +18 m), a bulbous
  forefoot and a raked clipper stem, a cruiser stern 8 m aft of the rudder
  post (ours, 6–10 m), and the whaleback forecastle as the sheer's rise
  (4.2 m forward, 1.4 m aft: from her photographs). At 68,350 t in sea
  water she floats at 11.12 m (0.7% under the design draught).
- **Decks.** 12 [WP-N]. Their heights are ours: the promenade deck at
  28.0 m [WP-N], the hull's decks under it 2.8 m apart (2.7–3.0 m, a
  liner's) down to a 2 m tank top; the boat deck 3.6 m over the promenade
  deck (her tall public rooms: 3.2–4 m) and the sun deck 3.2 m over that.
- **Subdivision (R1, ours).** 13 compartments, aft to forward: steering
  gear, shaft tunnels, propulsion motor room, turbo-generator room, four
  boiler rooms (29 boilers [WP-N]), stores and baggage, holds 3, 2 and 1,
  fore peak (collision bulkhead 18.6 m aft of the forward perpendicular,
  6.3% of LBP: SOLAS 5–8%). Bulkheads to C deck (16.8 m), the peaks to
  the promenade deck. Holds empty for the conversion: permeability 0.9
  (0.85–0.95).
- **Tween decks.** Every space but the peaks is cut at **E deck (11.2 m)**,
  the deck just over her 1942 waterline (9.84 m) and under every one of
  her river-side openings: the space under it and two rooms over it,
  port and starboard of the centre line (`wallsY: [0]`). Down from them
  `TWEEN_DOWN_M2_PER_M` = 0.001 m² per metre of length (stairways,
  hatches and trunks left shut or screened for the conversion; ours
  0–0.002, see the calibration), across the centre line
  `TWEEN_DOOR_M2_PER_M` = 0.001 (0–0.005).
- **Superstructure.** Five boxes: `aft` (the stern terraces), `promenade`
  (the promenade deck's house: the Grand Salon where the fire began
  [WP-L], the smoking room, theatre, winter garden and enclosed
  promenades), `boat` (inboard of her boats, to the sun deck), `sun` (the
  houses round her funnels) and `bridge`. The three that burned
  (`promenade`, `boat`, `sun`, "the three upper decks" [WP-N]) have rooms
  3 m wide side by side (`ROOM_WALLS` every 3 m from −15 to +15 m: her
  cabins, galleries and passages, with sills and furniture), each wall
  with `ROOM_DOOR_M2` = 0.0005 m² of open area along the whole box (door
  gaps and sills; ours 0–0.001). No floor openings (`DRAIN_M2` 0: any
  water that reached her hull from above is in the hoses' retained rate).
- **Funnels.** Three, raked, smaller fore to aft, the third a dummy
  [WP-N, USNI]; the forward one's top 56.1 m over the keel [WP-N]. They
  lay down with her: `falls: false`.
- **Openings that day (R7).** "Submerged openings (cargo ports, then
  portholes)" [WP-N, HN]; the sources say they let the water in, not how
  much. Four port side doors and cargo ports (x −80, 40, 64, 88 m), shut
  but leaking (worn gaskets, hoses and cables run through for the
  conversion): 0.007 m² each (ours 0.005–0.01), sills 13.0 m, tops
  15.0 m (E and D decks, 11.2–14.0 m). Open scuttles on C and B decks
  (rows at 17.8 and 20.6 m, rising with the sheer, x −120 to +120, both
  sides): 0.004 m² per metre (0.4 m scuttles about every 2 m, about one in
  thirty open for the workmen; ours 0.002–0.008). Her D-deck scuttles,
  close over the water, shut.
- **Sea cocks (R17, What if only).** Yourkevitch offered to open them and
  settle her on the bottom [WP-N]: 12 openings, port and starboard in the
  motor, generator and four boiler rooms, 0.2 m² each (ours 0.1–0.4) at
  1.0–1.6 m over the keel, open from 4:00 PM (ours: the earliest he could
  have), added only with `SimOptions.seaCocks`.
- **Hoses (R6, R7).** The fireboats on her port (river) side, "far greater
  volume" [NYA], two thirds; the pier's hoses on her starboard side, one
  third; both into `promenade`, `boat` and `sun` from 2:30 PM to 8 PM (the
  fire under control about 5:45–6:00 PM, the work wound down by 8 PM
  [WP-L, USNI]). Retained rate `HOSE_M3S` = 0.31 m³/s (0.207 port, 0.103
  starboard): 6,187 t aboard by 8 PM, about the 6,000 t of [WP-N]
  (accounts run from 3,000 t over four hours to 16,000 t [AH]).
- **Her condition in 1942 (R2, ours).** Being converted to a troopship:
  no passengers, little fuel or cargo. 58,000 t at 9.84 m in the Hudson
  (R2's 9–10.5 m), KG 11.6 m, GM 3.0 m upright (R2's 1–3 m), LCG −3.0 m,
  upright (`tcg` 0). Her boilers cold and her own fire main disconnected
  [WP-N]: no pumps (`pumpsM3s` 0).
- **The place.** Moored bow in, the pier on her starboard side (R3).
  Hudson water 1008 kg/m³ (R4: between fresh and sea). A flat floor 14 m
  down (R5, ours 12–16 m). Clock from 2:30 PM (`clockStartS` 14.5 h);
  the run ends at 6:00 AM (`endS`) if nothing ends it first.
- **Rest (R8, a rule for the rest only).** `aground`: once she is on the
  mud and 45° or more over, the rule lays her at her surveyed 79° to port
  [WP-L] over 900 s (`paceFromStart`: from when it takes her). Nothing
  rolls her before that but physics.
- **Liveries (R15).** `french-line-1935` (default: black hull, red
  boot-topping, white upperworks, red funnels with black tops) and
  `lafayette-1942` (navy grey all over), both from photographs (no written
  colour source); fun: `fun-cunard`, `fun-war-grey`.
- **Ram mode.** `serviceSpeedKn` 29 [WP-N].

## The Arizona's data and sources

USS Arizona (BB-39), Pennsylvania-class battleship (1916, rebuilt
1929–31), and the air raid on Pearl Harbor, 7 December 1941 (spec
`docs/superpowers/specs/2026-12-07-shipwreck-arizona-design.md`, rulings
R1–R14). Sources:

- [WP-A] Wikipedia, "USS Arizona (BB-39)": https://en.wikipedia.org/wiki/USS_Arizona_(BB-39)
- [WP-M] Wikipedia, "USS Arizona Memorial": https://en.wikipedia.org/wiki/USS_Arizona_Memorial

Not found, so each is a ruling with its range: her 1941 beam, draught and
loading, KG, watertight subdivision, deck heights, the depth at her berth,
the blast's hole areas, how open her doors stood.

| Value                 | Data                                                                                                                                                  | Source / ruling                                                         |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Length                | 185.3 m overall, 182.9 m LBP                                                                                                                          | 608 ft [WP-A]; LBP ours (R1)                                            |
| Beam, depth           | 32.4 m over the bulges, 13.0 m                                                                                                                        | 97 ft as built + ~9 ft of bulges [WP-A]; depth ours 12.5–14 m (R1)      |
| Draught, displacement | 9.3 m, 38,258 t                                                                                                                                       | ours 8.9–9.6 m; 37,654 long tons after the rebuild [WP-A] (R2)          |
| KG (GM)               | 12.6 m (about 2.5 m)                                                                                                                                  | a battleship's 2–3 m (R2, ours)                                         |
| Subdivision           | ten spaces, bulkheads to the main deck                                                                                                                | magazines 0.7 permeable (R3, ours)                                      |
| The raid              | alarm 7:55; near misses 8:00:30, 8:03, 8:05; the big bomb 8:06:00 by turret 2; the magazine 8:06:07                                                   | [WP-A] for 8:06 and the turret; the rest ours (R4)                      |
| The blast             | 36 m² at turret 2's magazine, 24 m² at turret 1's, 12 m² forward boiler room, 8 m² forward stores; both bulkheads of turret 2's magazine torn (10 m²) | ours: [WP-A] says her forward part collapsed (R4)                       |
| Open doors            | 3.0 m² each, aft of the blast                                                                                                                         | ours 1.0–3.5 m², a Sunday morning in port (R5)                          |
| Harbour depth         | 13.2 m, mud                                                                                                                                           | ours 12–14 m: her main deck awash on the bottom, as the wreck lies (R6) |

## The Empress of Ireland's data and sources

RMS Empress of Ireland (Canadian Pacific, 1906) and the Storstad, 29 May
1914, on the St. Lawrence off Pointe-au-Père (spec
`docs/superpowers/specs/2026-12-07-shipwreck-empress-design.md`, rulings
R1–R5, R7; every number and its source is in the header of
`ships/empress.ts`). Sources: Lord Mersey's Commission of Inquiry (1914),
titanicinquiry.org, parts 1–5 [Inq1]–[Inq5]; Wikipedia, "RMS Empress of
Ireland" [WE]; PBS, Lost Liners [PBS].

| Value                 | Data                                                                                                                                                                                                          | Source / ruling                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Length, beam          | 167.64 m LBP (550 ft), 173.7 m overall (570 ft), 19.96 m (65½ ft)                                                                                                                                             | [Inq1], LOA [WE]                                                                                          |
| Decks                 | upper 12.19 m (40 ft), shelter 14.63 m (the hull top), main, lower, orlop 8 ft apart; tank top 1.37 m                                                                                                         | [Inq1]'s spacings, anchored on the upper deck                                                             |
| Draught, displacement | 8.23 m (27 ft), 18,090 t                                                                                                                                                                                      | draught [Inq4]; tonnes what the hull displaces there (ours, R1)                                           |
| KG (GM)               | 6.86 m (1.02 m)                                                                                                                                                                                               | "just over 40 in" [Inq4]                                                                                  |
| Subdivision           | ten bulkheads to the upper deck at 34½ … 517 ft from the bow; both boiler rooms with 2 m side bunkers; the main deck over the rest                                                                            | [Inq1]; the bunkers "not water tight" [Inq1]; 2 m (Gentry's ruling)                                       |
| The hole              | at No. 5, starboard, 4.27 m wide, 0.31–14.33 m (26 ft under to 20 ft over): 33.8 m² under, 26.0 m² over; 15% while her bow is in it, all of it 5 s on                                                         | [Inq4] [PBS]; "about five seconds" [WSk]; split half to each boiler room, 15% ours                        |
| Open doors            | the starboard main-deck door in each of Nos. 3–9, 1.39 m² each, 6.5 m off the centre line; the engine room's stokehold door shut                                                                              | "nearly all the watertight doors on the starboard side between main and upper decks remained open" [Inq4] |
| Scuttles              | three rows each side, one in three open: the lowest forward (No. 4 to No. 1, 5 ft over the load line), the after alleyways over the main deck (No. 10 to 6), between the upper and shelter decks (No. 9 to 2) | [Inq1]; each row's "open" ports [Inq4]; the share ours                                                    |
| Water                 | 40 m, 1,020 kg/m³, calm; she was stopped                                                                                                                                                                      | depth [WE] [PBS]; density ours (the brackish estuary); stopped [Inq3]                                     |

## The American Heritage's data and sources

The riverboat American Heritage (American Cruise Lines, 2015) and the
tanker Atlantic Asphalt, 13 November 2026, at the Thalia Street Wharf,
New Orleans (spec `docs/superpowers/specs/2026-12-08-shipwreck-heritage-design.md`,
rulings R1–R5; every number and its source is in the header of
`ships/heritage.ts`). Sources: Wikipedia, "2026 New Orleans ship
collision" [WC] and "American Heritage (ship)" [WH]; the NTSB [NTSB];
Maritime Executive [MX]; WorkBoat [WB]; gCaptain [GC]; NBC News [NBC];
Yahoo News [YH]; her photographs.

| Value                 | Data                                                                                                                                                                             | Source / ruling                                                                              |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Length, beam          | 86 m LBP, 90 m overall (the wheel's overhang), 16 m                                                                                                                              | LOA and beam [WH]; LBP ours (R1)                                                             |
| Hull                  | flat bottom, hard chine, spoon bow, square transom; 3.6 m to the main deck, no sheer; the main-deck house to deck 2 (6.5 m), 1 m inboard, to x +33 m                             | depth [WH]; lines ours from the photographs                                                  |
| Decks                 | main 3.6 m, then every 2.9 m: 6.5, 9.4, 12.3, 15.2; deck 5's houses to 18.1                                                                                                      | five decks [WH]; heights ours                                                                |
| Draught, displacement | 2.3 m, 2,743 t (fresh water)                                                                                                                                                     | draught [WH]; tonnes what the hull displaces there (ours)                                    |
| KG (GM)               | 5.92 m (4.69 m)                                                                                                                                                                  | a written weight estimate, 5.4–6.4 m (ours, R1)                                              |
| Subdivision           | seven bulkheads to the main deck, eight spaces; main-deck rooms over all but the fore peak, walls 4 m off the centre line                                                        | ours (no plan published; river rules: a collision bulkhead)                                  |
| The hole              | port, crew rooms 3, x −5.7 to +0.8 m, 0–8.6 m: 11.7 m² under her waterline, 7.2 m² to the main deck, 15.6 m² in her port main-deck room, 12.6 m² in deck 2's house; 15% for 40 s | the ram model, the wharf pinning her, her side to deck 3 (`ramSideTopZ`) (R4); `HOLD_S` ours |
| Open doors            | the passage doors from crew rooms 3 aft to the engine room and forward to crew rooms 2, ajar, 0.33 m² each                                                                       | ours, calibrated (R5)                                                                        |
| Main-deck openings    | a row each side along the house, 4.0 m, 0.01 m²/m                                                                                                                                | ours, calibrated (R5)                                                                        |
| Water                 | 7.6 m at the wharf out past her beam, 15 m at 60 m off, 25 m at 150 m; 1,000 kg/m³, still                                                                                        | 25 ft [YH]; the rest ours (R2)                                                               |
| Her lines             | she stays at the wharf until she touches the floor (`headway.path`, one point: a ruling)                                                                                         | moored [GC] (R3)                                                                             |
| The wharf face        | the shore line, 0.5 m off her starboard side; beside any ship at her wharf, her own side (`wharfFaceY`, moved by `crossover`)                                                    | ours (R2, R3)                                                                                |

The Atlantic Asphalt (rulings R6–R8; every number and its source in the
header of `ships/asphalt.ts`): VesselFinder, IMO 9798428 [VF]; [WC];
[MX]; her owners' filing [HS]; her photographs.

| Value                 | Data                                                                                                                                                                                    | Source / ruling                                                                                         |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Length, beam, depth   | 152 m LBP, 160 m overall (transom to bulb), 23.5 m, 13.2 m to her main deck                                                                                                             | LOA and beam [VF]; LBP and depth ours (13.2 fits 17,764 DWT; 8.5 cannot)                                |
| Hull                  | full lines, a parallel middle body x −42 to +36 m, a 22° raked stem, a bulbous bow, a transom                                                                                           | ours, from the photographs                                                                              |
| Draught, displacement | 6.9 m, empty and in ballast; 19,973 t (fresh water), Cb 0.81                                                                                                                            | draught [VF], in ballast [MX] [HS]; tonnes what the hull displaces (ours)                               |
| KG (GM)               | 5.98 m (3.80 m)                                                                                                                                                                         | ours: a ballasted tanker's 3–5 m                                                                        |
| Subdivision           | double hull: six pairs of cargo tanks (empty, 0.97) inside full wing ballast tanks (0.05), 2 m deep                                                                                     | ours, typical of her type                                                                               |
| Her blow              | 7 knots at 75°, her bow pressed in 40 s; approach 7.5 m (her stem's front to the riverboat's centreline), crush 8.3 m; of its 126.9 MJ, 47 MJ to the wharf and the riverboat's far side | speed and angle (R4); the rest the ram model's, the wharf pinning the riverboat (`heritageHit.test.ts`) |
| Her crushed bow (R7)  | floods her fore peak alone (her collision bulkhead holds): about 380 t, 0.35° by the head, upright, floating steady                                                                     | `asphalt.test.ts`                                                                                       |

## The Endurance's data and sources

Shackleton's Endurance in the Weddell Sea, 18 October to 21 November 1915
(spec `docs/superpowers/specs/2026-12-11-shipwreck-endurance-design.md`,
rulings R1–R7; every number and its source is in the header of
`ships/endurance.ts`). Sources: Shackleton, _South_ (1919) [S];
Wikipedia, "Endurance (1912 ship)" [WP]; Tuhkuri, "Why did Endurance
sink?", _Polar Record_ (2025) [PR]; Royal Museums Greenwich [RMG]; NPR
[NPR]; Frank Hurley's photographs.

| Value                 | Data                                                                                                                                                                                                                     | Source / ruling                                                                |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| Length, beam, draught | 43.9 m over her hull, 38.2 m LBP, 7.6 m, 3.5 m                                                                                                                                                                           | LOA, beam and draught [PR], [WP]; LBP ours (her 8.4 m engine room is 22% [PR]) |
| Hull                  | full-bodied, rounded bilges, a raked stem and a counter stern; main deck 5.3 m at her side amidships, sheer to 6.7 m at the stem; Cb 0.59                                                                                | ours, from the photographs                                                     |
| Displacement          | 617 t (what that hull displaces at 3.5 m), LCG over the centre of buoyancy                                                                                                                                               | ours (not published)                                                           |
| KG (GM)               | 2.90 m (0.42 m), from a written weight estimate; range 2.7–3.1 m                                                                                                                                                         | ours (header: timber, iron, engine, coal, stores, rig, ballast)                |
| Spaces                | seven, between six timber bulkheads to her main deck that leak at every join (`kind: "leak"`, 0.01 m²); the coffer-dam caulks one to 0.002 m² from 25 Oct 06:00                                                          | ours (no plan published); the coffer-dam [S] (R3, a time rule)                 |
| Permeabilities        | 0.31–0.68: one less her timber (336 m³: sides 18–30 in, bow 52 in) and what she carried, space by space                                                                                                                  | sides and bow [WP], [PR]; the rest ours                                        |
| Openings              | only those South names, at their times: the sternpost's started planking (24 Oct 18:45), six butts on her starboard side (26 Oct 19:00), the rudder-post and stern-post torn out and her deck edge opened (27 Oct 16:00) | [S] (R2); areas below                                                          |
| Pumps                 | 0.012 m³/s, every space, from 24 Oct 20:00 (steam up) to 27 Oct 17:00 (fires drawn): `pumpsOn`                                                                                                                           | times [S] (R3); rate calibrated                                                |
| The ice               | `iceGrip`: her pose from South's heel, lift, list and trim (R4) until 21 Nov 16:55; then the floe's hold on her stern (below)                                                                                            | [S], [PR] (R4)                                                                 |
| What came off her     | `cargoOff`: boats, rations, sledges and camp gear (26 Oct), the mainmast above its break (28 Oct), the wheel-house, wood and planking (1 Nov), 2.5 t of provisions salvaged (5 Nov): 17.1 t                              | what and when [S]; most tonnes ours                                            |
| Sea                   | 3,008 m, still; no shelter                                                                                                                                                                                               | her wreck's depth [NPR]                                                        |
| Her rest              | upright and level, her bow ploughed 1 m into the floor (`bowPloughM`; the liners' 15 m would bury her to her deck)                                                                                                       | upright [NPR], [RMG]; flat, undisturbed floor [WP]; 1 m ours                   |

## The Andrea Doria and the Stockholm's data and sources

The Andrea Doria's night, 25–26 July 1956, and the Stockholm that struck
her (spec `docs/superpowers/specs/2026-12-12-shipwreck-doria-design.md`,
rulings R1–R7; every number and its source is in the headers of
`ships/doria.ts` and `ships/stockholm.ts`, "ours" where none is
published). Sources: Wikipedia, "SS Andrea Doria" [WP-AD] and "MS
Stockholm (1946)" [WP-St]; S. Halpern's analysis from both ships' course
recorders (2008) [Hal]; andreadoria.org [ADo]; SNAME, "Alive on the
Andrea Doria" [SNAME]; PBS, Lost Liners [PBS].

| Value        | The Andrea Doria                                                                                                                               | The Stockholm                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Size         | 213.8 m overall, 199 m LBP (ours), 27.5 m beam, 9.1 m draught [WP-AD]                                                                          | 160 m overall, 150 m LBP (ours), 21 m beam, 7.9 m draught [WP-St]              |
| Displacement | 30,010 t (what her hull gives at 9.1 m; ours)                                                                                                  | 15,260 t (ours, the same way)                                                  |
| GM           | 1.05 m (ours, calibrated within "over 3.3 ft" [SNAME])                                                                                         | ours (header)                                                                  |
| Spaces       | eleven, bulkheads to A Deck [WP-AD]; the deep-tank room is three cells (five tanks a side, empty, and a middle passage) [ADo]                  | bulkheads to her Main Deck; the collision bulkhead 15 m behind her stem (ours) |
| Over A Deck  | tween rooms each side and a middle one; A Deck's openings down, doors across, a weir over the bulkhead tops (all ours, calibrated)             |                                                                                |
| Casings      | her engine and boiler casings, 2 m² each, open to the sea only past her beam ends (`casings`; ours, calibrated)                                |                                                                                |
| The blow     | about 11:10 PM [Hal]; 21.8 knots, then 15.6 a few seconds after [Hal]; the Stockholm at 18.5 knots, 56° [Hal]                                  | her bow crushed (`crushOpenings`): only her fore peak floods                   |
| Her hole     | the measured V, 15.24 m (50 ft) wide at her Upper Deck to a point under the water [ADo] [PBS], into the starboard tanks and the generator room |                                                                                |
| Sea          | 75 m [WP-AD], calm, fog                                                                                                                        | the Doria's                                                                    |
| Her time     | `DORIA_CLOCK_LAPSE` (×1 for ten minutes, ×8 through the night, ×3 from 8:30 AM) with lapse physics (above)                                     |                                                                                |
| Her rest     | on her starboard side on the 75 m floor [WP-AD]                                                                                                | no wreck (`noWreck`, as the Storstad)                                          |

## The Queen Elizabeth's data and sources

The fire in Hong Kong harbour, 9–10 January 1972, as the Seawise
University (spec
`docs/superpowers/specs/2026-12-12-shipwreck-queen-elizabeth-design.md`,
rulings R1–R11; every number and its source is in the header of
`ships/elizabeth.ts`, "ours" where none is published). Sources:
Wikipedia, "RMS Queen Elizabeth" [WP-QE] and "List of shipwrecks in
1972" [WP-1972]; Royal Museums Greenwich [RMG]; Ocean Liners Magazine
[OLM]; NAFI and History.com [NAFI]; Zolima CityMag [ZOL].

| Value     | The Queen Elizabeth                                                                                        |
| --------- | ---------------------------------------------------------------------------------------------------------- |
| Size      | 314.2 m overall, 294 m LBP (ours), 36.0 m beam, 11.8 m draught [WP-QE]                                     |
| Condition | 62,000 t light for her refit, KG 13.0 m (ours: GM 1–3 m upright, as the Normandie's)                       |
| Spaces    | 14, bulkheads to D Deck (ours); tween rooms over F Deck; her houses' rooms every 3 m (`rooms`)             |
| The fire  | 11:00 AM on Sunday 9 Jan (ours: "late morning"), in several places at once [OLM]                           |
| Hoses     | fireboats both sides, 0.125 m³/s in all, 58% from starboard, 11:30 AM to 7:00 AM (ours, calibrated)        |
| Openings  | side doors (0.007 m², sills 14.6–16.6 m) and two scuttle rows (18.4, 21.2 m), all ours                     |
| Moorings  | a one-point drift path holds her where she lay until she touches the floor (ours, as the Heritage's lines) |
| Lights    | out at 12:30 PM, no emergency light (`blackout.atT`, a rule)                                               |
| Sea       | 15 m (ours: the western anchorage, 12–18 m), harbour water 1,020 kg/m³                                     |
| Her time  | `ELIZABETH_CLOCK_LAPSE` (×1 for ten minutes, ×10 to 3 AM, ×3 after) with lapse physics (above)             |
| Her rest  | on her starboard side [RMG], 75° (ours: her photographs, 70–85°; `aground` with `paceFromStart`)           |

## The Queen Mary's data and sources

The giant wave of December 1942, a troopship crossing in a winter gale
(spec `docs/superpowers/specs/2026-12-12-shipwreck-queen-mary-design.md`,
rulings R1–R12; every number and its source is in the header of
`ships/mary.ts`, "ours" where none is published). Sources: Wikipedia,
"RMS Queen Mary" [WP-QM] and "List of rogue wave incidents" [WP-RW];
Smithsonian Magazine [SM]; Warfare History Network [WHN]; Ocean Liners
Magazine [OLM]; "The Queen Mary's Stabilizers" [STAB]; Goda et al. (1966)
[GODA] and Wienke and Oumeraci (2005) [WO] for the blow.

| Value     | The Queen Mary                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------ |
| Size      | 310.7 m overall, 294.1 m LBP, 36.0 m beam, 11.8 m draught [WP-QM]; her sister's lines, copied (R1)           |
| Condition | 77,392 t, KG 13.0 m without her soldiers (ours: GM about 1.6 m upright, 1930s express liners 0.8–3 m)        |
| Soldiers  | 11,339 aboard at 110 kg each with kit (ours, 90–130 kg): 1,250 t at 24 m (ours: C to boat deck); `troops`    |
| Loaded    | 78,642 t, KG 13.175 m, GM 1.43 m (below)                                                                     |
| Spaces    | 14, bulkheads to D Deck (ours, as her sister's); four boiler rooms, two engine rooms                         |
| Houses    | sealed (R5): no door or window floods                                                                        |
| The wave  | one 28 m crest [WP-RW], 13 s (ours, 12–15 s), from her starboard beam (ours: she heels to port), a minute in |
| The blow  | `MARY_BLOW`: λ 0.46, C_s 2π, η_b/H 0.78 [GODA] [WO], 150 m of her side (ours, 75–200 m)                      |
| Storm     | a winter gale: Hs 8 m (ours, 6–10 m), 12 s, 45 kn, from her starboard beam                                   |
| Clock     | 2:30 PM ship's time (ours: "a December afternoon"); `rideOut` within 5° after 240 s, `endS` 360 s            |
| Sea       | 3,000 m (ours: the open North Atlantic, about 700 miles from Scotland)                                       |
| Speed     | 28.5 kn service [WP-QM]                                                                                      |

Her righting lever (GZ, m), pitch held at her settled trim, superstructure
sealed:

| Load               | GM (m) | 10°  | 20°  | 30°  | 40°  | 50°  | 60°  | 70°  | 80°  | 90°  |
| ------------------ | ------ | ---- | ---- | ---- | ---- | ---- | ---- | ---- | ---- | ---- |
| With soldiers      | 1.43   | 0.27 | 0.65 | 1.20 | 1.93 | 2.96 | 4.48 | 5.66 | 6.64 | 7.34 |
| Without (77,392 t) | 1.64   | 0.31 | 0.72 | 1.29 | 2.04 | 3.07 | 4.60 | 5.82 | 6.81 | 7.53 |

Her lever still rises at 90° (her sealed houses): with them tight she
cannot capsize from 52°, let alone her 39° (R5).

## The Vasa's data and sources

The Swedish warship's maiden voyage, Stockholm harbour, 10 August 1628
(spec `docs/superpowers/specs/2026-12-13-shipwreck-vasa-design.md`,
rulings R1–R12; every number and its source is in the header of
`ships/vasa.ts`, "ours" where none is published). Sources: Wikipedia,
"Vasa (ship)" [WP]; the Vasa Museum's "The accident" [VM-ACC] and "Short
facts" [VM-FAQ]; the Carnegie Mellon case study after Borgenstam and
Sandström (1995) and the inquest [CMU]; WGBH (2016), Fred Hocker [WGBH].

| Value     | The Vasa                                                                                                                                                    |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Size      | 47.5 m LBP, 11.7 m beam, 4.8 m draught [WP]; 53.3 m over stem and stern (her hull; 69 m sparred)                                                            |
| Hull      | ours, from the museum's photographs and model: narrow V-ish bottom, widest at 5.5 m, strong tumblehome                                                      |
| Condition | 1,210 t [WP] in 1,004 kg/m³ water (ours, 1,002–1,006); floats at 4.79 m; KM 5.86 m                                                                          |
| Mass      | an estimate (ours: timber, castles, guns, rig, 120 t of stone, stores): KG 5.56 m                                                                           |
| Stability | KG 5.561 m, GM 0.3 m (ours, 0.2–0.45 m: the 30 men's test, "rocking violently" [CMU])                                                                       |
| Spaces    | one hold from stem to stern, cut at her lower gun deck (`tweenDeck`, no walls); permeability 0.767                                                          |
| Gunports  | 12 a side on each gun deck, 0.6 m square; lower sills 1.2 m over her waterline (ours, 1.0–1.4), all open                                                    |
| The wind  | from her starboard beam (SSW [CMU]); breeze 4 m/s, gusts 6 and 8 m/s (ours, 3–5 and 5–10)                                                                   |
| Windage   | four sails 600 m² at 20 m (ours, 500–700) and her side and castles 380 m² at 4 m; C_d 1.2 (ours, 1.0–1.4)                                                   |
| Clock     | t = 0 at 3:44:30 PM (ours; she set sail "between 15:00 and 16:00" [VM-FAQ]); first gust 3:45:00, second 3:46:00; a minute's run-in; headway 1 m/s (2 knots) |
| Sea       | 32 m [WP]; she sank about 120 m from shore                                                                                                                  |
| What if   | gunports shut; 150 t more stone at 1.5 m (ours); no gusts                                                                                                   |

Her righting lever (GZ, m) at GM 0.3 m, from her hull (trim free):

| Heel | 5°    | 10°   | 15°   | 20°   | 30°   | 40°   | 50°   | 60°   | 70°   |
| ---- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| GZ   | 0.026 | 0.045 | 0.058 | 0.064 | 0.069 | 0.086 | 0.147 | 0.274 | 0.309 |

Flat from 15° to 30°: a little more wind leans her a lot further. Her
tumblehome and castles lift it past 40°, but by then (about 15°) her
lower gunports are under.

## The Lexington's data and sources

The aircraft carrier USS Lexington (CV-2) in the Battle of the Coral Sea,
8 May 1942 (spec `docs/superpowers/specs/2026-12-13-shipwreck-lexington-
design.md`, rulings R1–R14; every number and its source is in the header
of `ships/lexington.ts`, "ours" where none is published). Sources:
Wikipedia, "USS Lexington (CV-2)" [WP] and "Lexington-class aircraft
carrier" [WPc]; Bureau of Ships War Damage Report No. 16 [WDR]; Captain
Sherman's action report [SHR]; the deck log [LOG]; the 2018 finds [PR]
[NT] [NG]; the profile drawing NARA 76058200 (her frames).

| Value     | The Lexington                                                                                                                                   |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Size      | 259.08 m LBP, 270.66 m overall, 32.13 m beam [WP]; frames 4 ft apart                                                                            |
| Hull      | ours, a battlecruiser's fine lines: Cb 0.55, a clipper stem, a cruiser stern; hull to the hangar deck (16.4 m), the hangar a box to 22.9 m      |
| Condition | 9.3 m (ours, 9.0–9.9: the class's deep load 30 ft 5 in [WPc]); 43,563 t; KM 14.41 m; LCB −5.55 m                                                |
| Mass      | an estimate (ours: hull, machinery, armour, flight deck, guns, air group, fuel, gasoline, stores): KG 11.40 m, a solid GM of 3.01 m             |
| Stability | KG 12.206 m, GM 2.2 m (ours, 2–3 m; 0.81 m over the estimate: its spread and her tanks' free surface)                                           |
| Spaces    | ten, bulkheads at frames 10–190, tops at her second deck (12.2 m, ours); frames 50–165 split into a centre and two wings outboard of 10 m       |
| Wings     | permeability 0.6 (ours, 0.4–0.6: her empty sluice tanks [WDR]); weeps 0.01 m² into her boiler rooms (ours, 0.005–0.02)                          |
| Torpedoes | two to port, frames 60–65 and 85 [WDR]: 10 m² each (ours, 6–15), 2–6 m under her waterline                                                      |
| Bombs     | no hull openings [WDR]; the near miss's fragments 0.05 m² at frame 87 (ours, 0.02–0.1)                                                          |
| Oil moved | 375 t across 23 m (ours: calibrated so she is level 1 h 20 min after the hits [WDR]), 11:25 AM to 12:40 PM                                      |
| Blasts    | scripted at 12:47, 1:19, 2:42, 3:25 and 5:27 PM [WDR] [WP]; two torn bulkheads (2 m², ours); the 3:25 blast's hole 3 m² above her waterline     |
| Her way   | 25 knots, 30 at once, 25; 20 after the 2:42 blast (ours); stopped by 4:50 PM [WDR]                                                              |
| The end   | abandon ship 5:07 PM [SHR]; the escort's torpedoes 7:15, 7:20 and 7:46 PM (ours), two to port, one to starboard [WDR], 15 m² each (ours, 10–20) |
| Clock     | t = 0 at 11:20 AM; ×1 for the attack, ×8 and ×6 through the afternoon, ×2 for the end, ×12 to midnight; 90 s of run-in; lapse physics           |
| Sea       | 3,000 m [WP]                                                                                                                                    |
| What if   | fuel lines emptied; only the bombs (no torpedoes); not sunk that evening                                                                        |

## The Felicity Ace's data and sources

The car carrier Felicity Ace, 16 February to 1 March 2022: a fire in her
car decks off the Azores, two weeks burning, adrift and under tow, and
her sinking (spec `docs/superpowers/specs/2026-12-14-shipwreck-felicity-
design.md`, rulings R1–R16; every number and its source is in the header
of `ships/felicity.ts`, "ours" where none is published). Sources:
Wikipedia, "Felicity Ace" [WP]; Maritime Executive [ME1] [ME2]; Jalopnik
[JAL]; MarineLink [MLB] [ML]; NBC News [NBC]; ClickOnDetroit/AP [CD];
VesselFinder [VF]. Nobody was hurt.

| Value         | The Felicity Ace                                                                                                                                          |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Size          | 199.99 m overall, 32.26 m beam, 9.7 m draught [WP] [VF]; 190 m LBP (ours)                                                                                 |
| Hull          | ours, a car carrier's: a long parallel middle, a bluff bow, a wide transom; watertight to her freeboard deck (deck 5, 12.9 m, 3.2 m over the sea)         |
| Car decks     | 12 (ours); 1–4 in her hull, 5–12 one plated box to her top deck at 34.9 m, open from end to end, with a centre-line wall of casings (10 m² of gaps, ours) |
| Condition     | 39,100 t (what that hull displaces at 9.7 m; her real load is not published), no trim                                                                     |
| Stability     | KG 12.3 m, GM 2.0 m (ours: a loaded car carrier's 1.5–3 m)                                                                                                |
| Spaces        | eight (ours): steering gear, engine room, five lower car holds, fore peak; every bulkhead to the freeboard deck only                                      |
| Lower holds   | permeability 0.9, cut at deck 4: 0.02 m² per metre down the ramps, 0.002 m² per metre across (ours)                                                       |
| Cooling water | what stayed aboard: 1 m³/s shown for 498 s, 510 t, into her car decks' starboard side (ours), Day 7 08:00 to Day 10 06:00 [CD] [NBC]                      |
| Day 14        | four openings of 2 m² in her starboard side (ours), 10.6–11.4 m up, 0.9 m over her waterline upright, at 08:40, 08:42, 08:44 and 08:46                    |
| Vents         | twelve of 2 m² under her top deck, 32.8–33.8 m up (ours)                                                                                                  |
| Left out      | the weight the fire burnt off her, the waves themselves (a flat sea), any pump (nobody aboard)                                                            |
| Her way       | 18 knots at the fire (ours), stopped in 3 shown minutes; drifts east, then towed north-east for Faial (a look, not distances)                             |
| Sea           | 3,000 m [WP] [ML]                                                                                                                                         |
| What if       | the fire never starts; calm seas on the tow                                                                                                               |

Her clock: 0 is 06:00 on Wednesday 16 February 2022, Day 1 (the fire's
hour is not published: ours). The lapse is display only (the physics runs
in shown seconds):

| Shown s | Her clock     | Rate to the next |
| ------- | ------------- | ---------------- |
| 0       | Day 1, 06:00  | ×30              |
| 300     | Day 1, 08:30  | ×506             |
| 2,500   | Day 14, 06:00 | ×25              |
| 2,860   | Day 14, 08:30 | ×5               |
| 2,980   | Day 14, 08:40 | ×1.1             |
| 4,060   | Day 14, 09:00 | ×1               |
| 4,660   | Day 14, 09:10 | ×1 (runs on)     |

## The $1 Yacht's data and sources

The motor yacht Winter Haven, sold for one dollar, craned into a flooded
quarry in North Carolina in 2023 and sinking at once (spec
`docs/superpowers/specs/2026-12-15-shipwreck-dollar-yacht-design.md`,
rulings R1–R14; every number is in the header of `ships/winterhaven.ts`).
Sources: the video's summary and captions [FT]; TIME [TIME]; a dive on her
[SCB]; the lake's scuba map [MAP] and history [HIST]; pictures of her [PH].
Everybody swam, and everybody was fine.

**Nearly every number here is ours.** No source gives her builder, size,
weight or plans, where the water got in, or why. What is known: her looks
[PH], that she went by the stern leaning a little to starboard [PH],
"within the first few minutes" [TIME], and 35 ft of water [MAP].

| Value     | The $1 Yacht                                                                                                                           |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Size      | 17.0 m overall, 16 m LBP, 4.6 m beam, 0.825 m draught (ours, scaled from the people and the boat beside her)                           |
| Hull      | ours: a V bottom with a hard chine, a wide square transom, a raked stem, a flat deck 2.5 m over the keel (2.9 m at the bow)            |
| Condition | 22 t (what that hull displaces in fresh water, 998 kg/m³); 0.1° by the stern                                                           |
| Stability | KG 1.2 m, GM about 1.7 m (ours); her gear 0.08 m to starboard (ours): 2.6° of list, and the side she leans to as she fills             |
| Spaces    | three (ours): the stern with her motors, the long cabin, the bow cabin; permeability 0.9, 0.96, 0.96                                   |
| Bulkheads | not watertight (ours): 0.12 m² of gaps round doors, pipes and wires in each                                                            |
| Leaks     | four of 0.042 m² low in her stern, 0.25–0.45 m up (ours: NO SOURCE SAYS where; the size is calibrated)                                 |
| Higher up | a hatch of 0.4 m² into each room at deck height; her big windows, 0.12 m² per metre of row once they are under (old seals; ours)       |
| Pumps     | none that work (ours)                                                                                                                  |
| Clock     | t = 0 as she floats off the crane, 10:00 AM on a spring morning (ours: the day is not published); real time throughout, 15 s of run-in |
| Lake      | 10.7 m [MAP], flat calm                                                                                                                |
| What if   | plug the leaks; leaks in the back, the middle or the front                                                                             |

**A small boat's numbers** (`ShipSpec.smallCraft`, hers alone, and hers in
every story). She is 22 t where the next smallest ship is about 350 t, and
she rolls and bobs in two or three seconds where a liner takes ten or more.
So her slow step is 0.25 s (1 s for a ship), a room's water level is solved
to 2 litres (0.2 m³), her stern crushes 0.3 m into the mud, and her keel
presses 0.1 m into it. Without the field nothing changes, to the last bit.

**The quarry grows for a guest** (`ships/quarry.ts`, two rules, ours). The
lake is as many times bigger as the guest is longer (`lakeScaleFor`: 169 m
deep for the Titanic, 230 m for the Icon), never smaller than it is. And a
tired hull leaks by the square metre, so the leaks grow with the guest's
skin under water (`leakScaleFor`: 124 times for the Titanic, 21 m² in all),
at the same shares of her length.

## The Queen Anne's Revenge's data and sources

Blackbeard's ship at Topsail (now Beaufort) Inlet, June 1718; sources in
`ships/revenge.ts`, design in
`docs/superpowers/specs/2026-12-28-shipwreck-revenge-design.md`.

**Known:** taken near Martinique on 28 November 1717; about 200 French tons;
estimated by others at 25.6 to 29.4 m by 7.2 to 8.3 m; 30 guns found; she ran
aground on the bar; everybody got off; found in 1996 in about 7 m of water;
early charts show as little as 12 feet over the bar at low tide.

**Estimated (ours, as nobody drew her or wrote it down):** her exact size
inside those ranges, hull form, displacement, KG and GM, deck heights, her
rooms, how her guns stood; the hour (6:45 PM), wind, speed (6 knots) and low
tide; the bar's shape; the size of her open seams; her lean to port; the
foremast's fall; the current that takes her off after five minutes (it must
have taken far longer). High tide is 0.95 m over low, today's mean range.

## Calibration

Everything tuned is a physical quantity; no timing is scripted.

| Parameter              | Value                                                                                     | Why                                                                                                                                                                                                                                                          |
| ---------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Opening areas, heights | 1.15 m², 1.5–7 m                                                                          | Inside the documented 1.1–1.2 m² and the spec's 1–7 m band.                                                                                                                                                                                                  |
| Permeability           | peak 0.95, hold 0.75, boiler 0.8, engine 0.85, shaft 0.8, stern 0.95; superstructure 0.95 | Boilers, coal, cargo and machinery fill part of each space (SOLAS-style values). Without it she settled about an hour early: empty compartments take more water before they reach the sea's level.                                                           |
| Pumps                  | 0.45 m³/s, under 3 m                                                                      | Titanic's five 250 t/h ballast and three 150 t/h bilge pumps. They hold boiler room 5's small leak, as they did that night, until boiler room 6 spills into it.                                                                                              |
| Spill breadth          | 0.1 of the beam, Cw 1.0                                                                   | Water reached the next room along passages and stairs (Scotland Road), not over the whole width of E deck.                                                                                                                                                   |
| Downflooding           | 0.02 m²/m of deck edge; boxes 0.035                                                       | Hatches, stairways, doors and portholes; sets how fast the last 20 minutes go.                                                                                                                                                                               |
| Burst vents            | 20 m, 3 m²                                                                                | Air does not stay trapped deep down; keeps any What-if from leaving a hull hanging vertical.                                                                                                                                                                 |
| Girder strength        | hog 4.9 GN·m, sag 4.5 GN·m                                                                | Of the order of a 1911 riveted section (about 18 m³ of section modulus at about 250 MPa). The real night's peak moment clears it by more than 5%: ±5% strength still breaks inside 2:05–2:25.                                                                |
| Engine casing factor   | 0.85                                                                                      | The casings over the engines cut through every deck. The moment is nearly flat from x −30 to −5 m late in the night; this puts the break at the engine room's forward bulkhead (K), between funnels 3 and 4, where she broke, instead of over boiler room 2. |
| Torn zone at the break | 25 m, 40% of the section                                                                  | The fracture tore shell, decks and bulkheads either side. Without it the bow floated vertically for hours on air in its dry after boiler rooms.                                                                                                              |
| TCG                    | 0.02 m to port                                                                            | Coal drawn unevenly and stores: enough to pick a side when flooding takes her stability away (she leaned to port). The damage is to starboard but the water inside lies level, so it gives no starboard list.                                                |
| Damping                | heave and pitch 0.5, roll 0.15 of critical, Cd 1.0                                        | Strong, as the brief asks; the slow phases are effectively quasi-static.                                                                                                                                                                                     |
| Coal doors             | 1.5 m over the bottom                                                                     | Doors from the wing bunkers to the stokeholds opened at the plates, a double bottom's height over the keel.                                                                                                                                                  |
| Portholes              | 5 m pieces, 0.4 m tall                                                                    | A 16-inch scuttle; short pieces so a row goes under progressively as she lists and trims.                                                                                                                                                                    |
| Floor stiffness        | lightship on the keel sinks 1 m; damping 3 s × k                                          | Soft mud: a stem alone ploughs a few metres (about 4–6 m in the box tests) before enough hull bears. 3 s is about critical for a short contact and over-damped for a long one.                                                                               |
| Floor friction         | μ 0.5 below 0.05 m/s                                                                      | Steel on clay mud; regularised so the implicit solve stays smooth.                                                                                                                                                                                           |
| Rest on the floor      | 1.0: upright; `wreck`: her survey's side (a rule)                                         | The Titanic's halves land within a few degrees of upright and rest as 1.0. The Lusitania comes down listed to starboard and lies over to 75° (Ballard: on her starboard side).                                                                               |

### The Lusitania's calibration

Every value below is physical; no time is scripted but the explosion and
the boats. Tuned against the history (list about 15° within minutes, up to
about 25°; down by the head; the bow on the floor with the stern up; gone
in 18 minutes; at rest on her starboard side), all other things fixed:

| Parameter                | Value                                  | Why                                                                                                                                                                                                                                                                                |
| ------------------------ | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hit and second explosion | 8 + 6 m² at t = 0, 6 + 4 m² at t = 8 s | 24 m² in all, inside 10–30 m². With only No. 1's bunker and room open (12 + 6 m²) she lists at most 4.2° and floats: the list needs more than one starboard bunker ("three bunkers on one side").                                                                                  |
| Coal doors               | 0.1 m² per side bunker                 | Jammed open with coal. At 1 m² (doors wide open) the port bunkers fill through the rooms: 11° at 2:15 and at most 16°, under the survivors' 15° within minutes.                                                                                                                    |
| Side bunker permeability | 0.9                                    | Nearly empty bunkers (Ballard). The transverse bunker 0.6.                                                                                                                                                                                                                         |
| KG (GM)                  | 9.70 m (0.84 m)                        | Inside the 0.5–1.2 m the bunkers allow. With her plans' layout: GM 1.09 m gave 17° at 2:15 and a landing list that ranged 0°–42° with the smallest changes; 1.24 m 14°; 0.84 m: 17.6° at one minute, 21.7° at 2:15, at most 24.8°, and 25°–77° as she goes under across the sweep. |
| Porthole open area       | 0.025 m²/m                             | Sets the time (after the hit, GM 0.84): 0.008 → 31:46, 0.016 → 21:39, 0.020 → 19:35, 0.025 → 18:05, 0.030 → 17:07. Shut, she floats upright.                                                                                                                                       |
| Girder                   | hog 5.0, sag 4.6 GN·m                  | At 4.0/3.7 GN·m she breaks at 2:27:25, as the bow lands (peak use 0.82 at 5.0/4.6); she did not break.                                                                                                                                                                             |
| Headway half-life        | 300 s                                  | 18 knots carried about 2 nautical miles (3,680 m to 18 minutes).                                                                                                                                                                                                                   |
| Rest                     | `wreck`: 75°, from 10°                 | A rule, not tuned: her survey's side. Her last-minute roll is touchy (25°–77° at going under across the sweep; 0°–40° at GM 1.09 m), so physics alone would not reliably lay her on her side.                                                                                      |
| Steady average           | 2 minutes                              | Not tuned to her timing, torpedo ships only: lets a big hole's slow exchange with the sea count as still (without it the What-ifs that float, such as hold 1, never log `floating-steady` and run to `END_T`, 8:30 PM on her clock).                                               |

### The Fitzgerald's calibration

Tuned against the history (a starboard list by 3:30 PM, a "bad list" by
5:30, water rising all evening, still afloat and "holding our own" at
7:10, gone a few minutes later bow first with no call for help, the bow
on the floor, the stern upside down) and the brief's checks, everything
else fixed. Her real run has all the reported damage (R14: topside, the
covers, the shoal graze), she rides the waves, their crests are second
order and green water stands on her deck.

**The sisters' time decides the outcome (ruling R15).** Robustness to
the sisters' time (R13's check: sink her by 7:45 PM from any time in
7:06–7:18) asked for more than the physics gives, and is dropped: the
real loss was itself contingent on the big seas, which is what the
"three sisters" account says. Instead `realStorm.test.ts` pins the data's
time inside the window the record gives. Captain Cooper of the Anderson
reported two very large seas overtaking his ship about 6:30 PM, roughly
10 miles astern of her, about 30 minutes of group travel before they
would reach her: the re-locked group (`track.storm.groups[0].t`) must
sit in 7:00–7:15 PM. Her own outcome
with the group moved (`npx tsx scripts/shipwreck-sim.ts --ship=fitzgerald
--sisters-at=<h:mm>`, the real run otherwise):

| Sisters at | First cover | Outcome                         |
| ---------- | ----------- | ------------------------------- |
| 7:06 PM    | none        | **floats**: Whitefish Bay 8:25  |
| 7:08 PM    | 7:08:03     | sinks 7:17:30                   |
| 7:10 PM    | none        | **floats**: Whitefish Bay 8:25  |
| 7:12 PM    | 7:11:37     | sinks 7:12:45 (the data's time) |
| 7:14 PM    | none        | **floats**: Whitefish Bay 8:25  |
| 7:16 PM    | 7:16:14     | sinks 7:17:45                   |
| 7:18 PM    | none        | **floats**: Whitefish Bay 8:25  |

So 7:06, 7:10, 7:14 and 7:18 float and 7:08, 7:12 and 7:16 sink her. At
the floating times the sea under the group is in a lull (at 7:10 the
highest crest under her midships within a period of the lock is 0.6 m,
against 3.1 m at 7:12); on the topside damage alone even 8 m sisters
(waves over 17 m) fail no cover at 7:10. The story may say she very
nearly made it.

| Parameter       | Value                                | Why                                                                                                                                                                                                                                                                         |
| --------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The sea's ramp  | 5.7 m → 7.6 m, 3:30 → 8 PM           | The hindcast, not tuned. The worse storm (9.5 m at its height) fails a cover at 4:57 PM.                                                                                                                                                                                    |
| Hatch leak      | 0.30 m² a cover                      | About a 7.5 mm average gap round the cover's 40 m edge (11 ft 7 in × 54 ft), inside the 2–10 mm kept as honest for covers with most clamps undone. Not tuned: 0.1–0.5 m² let in 40–206 t by 7:00 PM and the bow goes under at 7:13:23–7:13:32 in each.                      |
| Failure head    | 3.5 m                                | About three times the 4 ft design head, under the NTSB's 12.5 ft (3.81 m). 2.6 m fails covers at 4:57 PM (she sinks at 6:41); 2.8–4.5 m put the bow under at 7:12:05–7:16:30; 5.0 m fails none. Tuned: about the middle of that window.                                     |
| Deck-edge split | 0.1 m², 0.3 m under the deck edge    | A 5 mm crack over 20 m of sheer strake where the fence rail went (the USCG's "fence rail down"). Not tuned: 0.05–3 m² all leave the tanks dry (the pumps win) and the bow under at 7:13:18–7:13:27.                                                                         |
| Broken vents    | 0.05 m² each                         | An 8 in pipe torn off with the deck round its base. 0.03–0.1 m² change nothing.                                                                                                                                                                                             |
| Three sisters   | 5 m on top of the sea, 3 waves, 7:12 | Kept. None and she reaches Whitefish Bay, graze and all. Their time decides whether (above). With the topside damage alone (round 2): at 6 m 7:08, 7:12, 7:14 and 7:16 sink her (7:14 not until 7:53); at 7 m and 8 m all but 7:10, the waves she meets then 17 m and more. |
| Deck water      | dam break on, critical flow off      | Not tuned: (8/27)·√g and √g·(2/3)^1.5, the textbook discharges (Ritter; Goda et al. 1976; Buchner 2002).                                                                                                                                                                    |
| Crests          | Tayfun second order                  | Not tuned: k_m from the spectrum.                                                                                                                                                                                                                                           |
| Tank burst      | their vents (0.13–0.195 m²)          | Physical, not a tuning knob: deep down a tank's air leaves by its own two vents, not the 1.0 rule's 3 m².                                                                                                                                                                   |
| Shoal strips    | 0.05 m² each, 3 strips               | In her real run (R14). Tuned to her reported list against her pumps: 5.0° by 5:30 (1,349 t aboard) and she sinks at 7:12:45; in still water 4.8° at 5:30, 6.0° at 9:00 PM, and she floats. (First data: 0.03 m² the pumps held; 0.3 m² sank her by 4:30.)                   |
| Girder          | 2.0 GN·m                             | Not tuned to timing: 1.6–3.0 GN·m all break as the bow strikes, none afloat.                                                                                                                                                                                                |
| Hull            | Cb 0.842, 34,750 t, LCG 1.32 m       | The nearly plumb stem (photographs); the displacement follows the hull at her draught, trim 0.11 m by the stern.                                                                                                                                                            |

The first data's README claims the drift audit found wrong, corrected:
without the sisters she went down at 7:27:55 PM (not 7:21); a 3.3 m
failure head failed cover No. 7 at 6:42:02 PM (not "3.4–3.6 all pass");
only 0.25–0.35 m² of the old shell split met the window (0.2 floated,
0.4 sank at 7:04:49, 0.5 at 6:57:24). Those runs used the still-water
pose and the underwater splits, which are both gone.

**Sweeps (this data, R14).** Each line is one run of
`npx tsx scripts/shipwreck-sim.ts --ship=fitzgerald <flags>`:

| Flags                                    | First cover | Bow under | Outcome                                |
| ---------------------------------------- | ----------- | --------- | -------------------------------------- |
| (none: the real run)                     | 7:11:37     | 7:12:03   | sank 7:12:45, broke as the bow lands   |
| `--sisters=none`                         | none        |           | Whitefish Bay 8:25                     |
| `--sisters-at=7:06` `7:10` `7:14` `7:18` | none        |           | Whitefish Bay                          |
| `--sisters-at=7:08`                      | 7:08:03     | 7:16:47   | sank 7:17:30                           |
| `--sisters-at=7:16`                      | 7:16:14     | 7:17:04   | sank 7:17:45                           |
| `--storm=none`                           | none        |           | floats to 9:00 PM (1,568 t, list 6.0°) |
| `--no-damage` (no graze, no topside)     | 7:11:37     | 7:13:27   | sank 7:15:16 (121 t by 7:00, no list)  |
| `--tight`, `--storm=calmer`              | none        |           | Whitefish Bay                          |
| `--storm=worse`                          | 4:56:55     |           | sinks 5:01:54                          |

Round 2's sweeps (topside damage alone, which `--no-damage` plus the
flags below with the shoal spots off reproduce): failure head 2.6 m
fails covers at 4:57 PM (sinks 6:41), 2.8–4.5 m put the bow under at
7:12:05–7:16:30, 5.0 m none; leak 0.1 / 0.5 m² let in 40 / 206 t by 7:00;
splits of 1 and 3 m² and vents of 0.1 m² change nothing before 7:00.

### The Britannic's calibration

**Her off-centre seed (`tcg: -0.02`, spec R21).** The 2 cm to starboard is
an assumption, not a sourced figure. A search for a pre-strike asymmetry on
21 November 1916 (coal, stores, trim, hospital fittings) found none:
Wikipedia, the Western Front Association's "The Loss of the Britannic", Al
Jazeera (2016) and the Dominion (27 Nov 1916) all put the starboard list
after the blast, from starboard flooding. With no source giving a side and
a magnitude there is nothing honest to replace it with, so it stays. Replace
it only when a source gives both (then recalibrate).

Every value is physical and inside its stated range ("The Britannic's
data"); nothing is scripted but the explosion, the boats and her 9:00
whistle (a `radio` 0 event, "engines stopped; two long blasts on the
whistle" [WP]; a signal with no physics, for the caption and the sound).
Against the history (E-deck portholes under about 15 min after the mine, a list to
starboard, the bow on the 120 m floor before the stern is under, gone in
55 min, on her starboard side), one at a time from the chosen values
(real morning: under at 54:01; bow lands 51:55):

| Parameter           | Value                 | Sensitivity (stern under after the mine)                                                                                                                                                 |
| ------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mine hole           | 12 m²                 | 5 m² → 55:21, 25 m² → 53:54: the holds fill in minutes either way.                                                                                                                       |
| 6/5 door gap        | 0.5 m²                | 0.1 → 78:26, 1.0 → 50:47. Shut (`doorsClosed`): she floats (five spaces).                                                                                                                |
| Tunnel              | 1.5 m²                | 0.5 → 70:48, 3 → 50:38.                                                                                                                                                                  |
| Torn 2/3 bulkhead   | 1 m²                  | 5 → 53:14.                                                                                                                                                                               |
| Stair tower         | 0.5 m²                | 2 → 53:29.                                                                                                                                                                               |
| Porthole open area  | 0.02 m²/m             | 0.015 → 63:13, 0.045 → 37:46. Shut: she floats (trim 5.1°, 26,500 t). The E-deck row over boiler room 4 is what sinks her (rows from F, 36.9 m, forward only: she floats, in the sweep). |
| KG (GM)             | 10.93 m (0.80 m)      | Sets the capsize: GM 1.00 m: at most 11.5° before the bow lands; 0.60 m: 67.5°. At GM 1.0 m she breaks even at 5.8 GN·m.                                                                 |
| TCG                 | 0.02 m to starboard   | 0.01 → at most 17.8°, 0.04 → 37.5° before the bow lands. 0: she never rolls (a symmetric hull with full-breadth spaces).                                                                 |
| Ram Cp              | 0.5                   | 0.2 → 54:09, 1.0 → 54:00: her way is gone by 8:18, so the ram works only in the first minutes.                                                                                           |
| Girder              | hog 6.0, sag 5.5 GN·m | Peak 0.97 as the bow strikes. 5.3 GN·m: breaks at 49:48, 21 s before the bow lands.                                                                                                      |
| Steady (mine ships) | roll rate 2e-4 rad/s  | Not timing: a mine in a double-skin void trades water in pulses that rock her by about 1e-4 rad/s; at 1e-5 four of the six boiler-room spots never log `floating-steady`.                |

What if (her real spot, multi-select toggles; `realMorning.test.ts`):

| Portholes | Doors      | Engines | Outcome                            |
| --------- | ---------- | ------- | ---------------------------------- |
| open      | stuck open | run     | sinks 54:01 (the real morning)     |
| open      | stuck open | stopped | sinks 54:03                        |
| open      | closed     | run     | floats, steady at 35:00 (14,170 t) |
| open      | closed     | stopped | floats, steady at 35:00            |
| shut      | stuck open | run     | floats, steady at 64:38 (26,500 t) |
| shut      | stuck open | stopped | floats, steady at 66:36            |
| shut      | closed     | run     | floats, steady at 40:51            |
| shut      | closed     | stopped | floats, steady at 40:45            |

A mine at any boiler or engine room fills only its starboard void and
she floats (list about 3–4°); a mine at hold 1 or the forepeak alone,
without the real mine's torn bulkheads, floats too.

### Storm parameters (1.3)

Shared by any ship with a storm; the Fitzgerald's own values are hers.

| Parameter             | Value                                | Why                                                                                                                                                                                                                          |
| --------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Deck samples          | every 0.25 s                         | A crest over a hatch lasts a few seconds; four samples a 1 s step follow it without a smaller step for the whole ship.                                                                                                       |
| Spectrum              | JONSWAP γ 3.3, 24 bins, 0.65–2.2 fp  | A fetch-limited wind sea (Superior's long north-west fetch); 24 jittered bins keep a long record from repeating.                                                                                                             |
| Directional spread    | ±30°                                 | A short-crested wind sea (a cos²-like spread is about this wide).                                                                                                                                                            |
| What-if storms        | calmer × 0.6, worse × 1.25           | 4.6 m: a gale the lakers took routinely; 9.5 m: about the most hindcast for Superior.                                                                                                                                        |
| Tight hatch covers    | no leak, × 2 the failure head        | An assumption: all Kestner clamps done up and the gaskets whole hold about twice the head that a cover with clamps missing does.                                                                                             |
| Way after going under | halves in 45 s                       | Drag of the flooded hull's section against its mass and added mass (above).                                                                                                                                                  |
| Stern capsize         | 10°/s real, or the ship's `rollDegS` | A rule, from when the stern is wholly under. The Fitzgerald's 50°/s: her stern is wholly under as she breaks and strikes the floor about 4 s later (real), so it is over (180°) in the water, not on the floor (ruling R10). |
| Ride                  | quasi-static Froude–Krylov           | Her heave, pitch, roll on the waves for the deck openings and the scene (above). Not tuned: L, B, T are her LBP, beam, draught.                                                                                              |
| Roll slope factor     | r = 0.73 + 0.6·OG/d, in [0, 1]       | IMO 2008 IS Code's effective wave slope coefficient: 0.52 for her (KG 5.40 m, draught 8.33 m).                                                                                                                               |
| Ride fade             | 10 s from bow under                  | Her waterplane goes as the bow dips; the ride is hers only while she floats.                                                                                                                                                 |
| Crests for boarding   | Tayfun's second order                | η + (k_m/2)(η² − ζ²): storm crests stand higher than linear ones (above). The deck openings and the deck water see it; buoyancy, the ride and the lock stay linear.                                                          |
| Green water on deck   | bays, dam break on, critical off     | A laker's open deck (`openDeck`): onto it over the edge (8/27)·√g·h^1.5 per metre, off it √g·(2h/3)^1.5, along it by the same weir; its weight not in her trim and list.                                                     |
| Ramp                  | the ship's own (`StormSpec.ramp`)    | A storm builds: the Fitzgerald's follows the hindcast. The groups keep their own heights.                                                                                                                                    |

### The Carpathia's calibration

Every value below is physical; no time is scripted but the steam, the
rockets and the boats. Tuned against the history (a list to port of a few
degrees, settled by the head, afloat 95 minutes until the third torpedo,
then gone **bow first** within minutes, as the sinking photograph shows,
upright on the floor listed to port) and the spec's pass criteria, all
other things fixed. The first draft (ballast draught 7.44 m, KG 7.2 m,
holds 0.85, bunkers 0.6, coal doors 0.1 m², the boiler room at −12…8 m,
every bulkhead to the main deck, No. 5 hold to −73 m) listed 20° 13 s
after the hit, trimmed 0.3° by the head, and after the third torpedo went
down stern first in under 3 minutes (10:53 AM), breaking as her stern
struck the floor. A second round (7.80 m, coal doors shut, No. 5 hold to
−73 m) met every criterion but went down stern first at −58° (11:00:27
AM): the photograph rules that out. The table's alternatives change one
value from the final set.

**What decides which end goes first.** No. 5 hold's water (the third
torpedo's) is about 2,000–3,000 t abaft her centre of flotation and comes
in within a minute; what is left forward of the boiler room (Nos. 1 and 2,
the peak) is buoyant and dry unless the water in No. 3 has started over
its forward bulkhead. So she goes bow first only if her forward holds are
already filling when the third torpedo comes, and her end then has to be
steep enough to beat the stern down but not so steep that her bow strikes
the 150 m floor (she is 170 m long) while her stern still floats: a plunge
past about 58° does that, and the impact breaks her girder at any honest
strength (it takes over 4 times hers). Her settle through the coal doors
times the first; the length of No. 5 hold sets the second.

| Parameter           | Value                     | Why                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ballast draught     | 8.00 m (18,500 t)         | Inside the 7.4–8.4 m her lightship, coal, stores and tanks allow. 7.9 m: gone at 11:04:08 (doors 0.08); 8.1 m: her forward holds overflow before 10:50 and she is gone at 10:50:16 (bow strike, breaks).                                                                                                                                                                                                      |
| Coal doors          | 0.07 m² per bunker        | Jammed open with coal (the Lusitania's 0.1). They settle her through the morning (sinkage 11.15 m at 9:25, 12.38 at 10:50, No. 3's water just under its forward bulkhead's top). 0.06: gone at 11:04:17; 0.08: 10:59:46; 0.088: 10:55:15 and the dip down to 0.05°, but no later than without the third torpedo (and with No. 5 a metre shorter her bow strikes the floor and she breaks); shut: stern first. |
| After peak bulkhead | −62 m (No. 5 hold 14 m)   | Under the boat platform (Task 2 had it near a poop front at −64.6, which R21 removed). At −64.5 she goes down stern first at −48°; at −73 (the first draft), −55°. A shorter No. 5 (G at −50 or −51) takes the dip away but steepens her end past 60°: her bow strikes the floor and she breaks.                                                                                                              |
| KG (GM)             | 6.60 m (1.14 m)           | The first minute's list (the port bunker floods in seconds): 9.7° at 6.60 m; at 7.80 m draught (the second round) 9.0° at 6.5 m, 12.7° at 6.75 m, 15.6° at 6.9 m (past the spec's 15°).                                                                                                                                                                                                                       |
| Bunker permeability | 0.4                       | Nearly full of coal two days out. At 0.6 (second round): 13.3° in the first minute, and she lands listed to starboard.                                                                                                                                                                                                                                                                                        |
| Hold permeability   | 0.95                      | Empty in ballast. At 0.85 (second round) she trims 0.6° by the head (0.8° at 0.95) and the third torpedo does not sink her.                                                                                                                                                                                                                                                                                   |
| Machinery positions | boiler room −8…12 m       | The first draft (−12…8) trimmed her 0.3° by the head; 4 m forward (still under the bridge and the funnel) 0.8°.                                                                                                                                                                                                                                                                                               |
| After bulkhead tops | the upper deck (F, G, H)  | At the main deck No. 5 hold's water spills into No. 4 and the after peak at once and she goes down by the stern.                                                                                                                                                                                                                                                                                              |
| TCG                 | 0.02 m to port            | She lands with almost no list; without it she lands to starboard (the rule keeps it). Coal drawn from her starboard bunkers first, or stores: an assumption. Undamaged she floats 1.0° to port.                                                                                                                                                                                                               |
| Torpedo hole        | 20 m², 7 m long, 4 m high | Not tuned: 15 m² ends within 2 minutes of 20 m², and the dip after the third torpedo is the same (the hold fills in about a minute either way).                                                                                                                                                                                                                                                               |
| Rest                | `wreck`: −4°, from 0°     | A rule, not tuned: upright, a little to port (cunardshipwrecks.com).                                                                                                                                                                                                                                                                                                                                          |

**Fourth round (Task 4b: R21 and R22).** Her boxes changed with her
profile: the poop box (full breadth, −86.8 to −64.55 m, 22 m) became the
stern deckhouse (−81.31 to −72.17 m, 4.6 m either side); the forecastle
box shortened from 60 to 42 ft (its after end 64.99 → 70.48 m); the
boat deck's front (the box boundary under it) moved from 250 to 217 ft
(7.08 → 17.14 m). No tuned value moved: the boxes only bear once she is
going, and the ending barely changes (stern-under 6,469.2 → 6,468.0 s,
57.2° by the head at it both times, the dip the same 0.77° for 494 s,
peak girder use 0.87 → 0.88). One at a time from the final set: no stern
house at all 6,468.0 s and 57.7°; the stern house at full breadth
6,467.9 s and 57.4°; the old poop box 6,468.1 s and 57.6°; the 60 ft
forecastle 6,472.2 s and 56.9°; the bridge at 250 ft 6,465.0 s and
56.7°. None breaks her. The way down is the new `pivotDrag` rule (see
"The way down") with `descentTimeScale` 1.

The real morning: −3.6° at 9:25, easing to −1.0° by 10:50; 0.8–1.0° by
the head until 10:50 (sinkage 12.38 m); the third torpedo brings her to
**0.8° by the stern from 10:50:13 to 10:58:26** while No. 5 hold fills
and her forward holds start to take No. 3's water; by the head again from
10:58:26, her bow under at 11:00:48, the forecastle at 11:01:33, the
bridge at 11:02:08, the funnel at 11:02:22, and her stern the last part
under at 11:02:48 AM (6,468 s) with her bow down 57°; her bow strikes
the floor as her stern goes, and her stern comes down to it 16 s later
(at most about 12 m/s), at rest 31 s after stern-under. No breakup (peak
0.88). At rest −4.0° to port, 4.3° bow down (her stem in the mud), the
lowest point at −167 m. Without the third torpedo she goes down by the
head at 11:15:51 AM (in that What-if her bow strikes the floor first and
she breaks at 11:15:35).

The spec's bow-first criterion first asked for her by the head at every
frame; the eight minutes at up to 0.8° by the stern after the third
torpedo did not meet it. No configuration we found inside honest ranges
met it and the rest together: a by-the-head trim before 10:50 large
enough to absorb No. 5's water (about 1.7°) comes only in the last few
minutes before her forward holds overflow, so she sinks before 10:55 or
before the third torpedo, and a shorter No. 5 hold makes her end steep
enough to strike the floor. Ruling R20 allows the dip (up to 1° by the
stern for at most 10 minutes after the third torpedo): **met**, 0.77°
for 8 min 14 s (`carpathiaMorning.test.ts`, the R20 envelope).

The two shared changes she needed (no-ops for the other ships: every golden
and their What-if tests pass unchanged): a run does not freeze as steady
while a torpedo is still to come (the U-boat's return alone was otherwise
never taken in; `torpedoSpec.test.ts` checks it on the torpedo test ship),
and a whole hull that falls onto its after half settles as a stern does
(`sternFirst`; `seabed.test.ts` on a box). Her bow-first end no longer
uses `sternFirst`. See "The way down".

### The Concordia's calibration

Every value below is a physical quantity inside its stated range ("The
Concordia's data and sources"); the drift path, the blackout threshold,
the rest aground and the emergency light are rules. Calibrated against
the report, in order: the fill times (WTC 5 about 3 min, WTC 6 about 7,
WTC 4 and 7 about 40 [MIT §4.7.1]), the blackout at 51 s, the water
aboard (over 20,000 t [MIT §4.7.1]; SaS keypoint 10: heave 2.25 m, pitch
1.19° at 22:54), the list (port first, over to starboard 22:10–22:15,
10° at 22:30 [MIT §1, §3]) and her stern touching about 22:39.

"Full" in the tests: a compartment's water level with the sea outside
(within 0.25 m) or 95% of its volume under deck 0, whichever comes
first. The spec's "95% of its volume under deck 0" alone is reached only
once the sea outside is over deck 0 there: WTC 5 and 6 stand level with
the sea at 2.8 and 8.0 min, but hold 95% under deck 0 only at 14 and 19
min, when she has sunk and trimmed enough.

| Parameter              | Value                                 | Range, why                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gash, WTC 5            | 5.0 m²                                | "Some square metres" [MIT §4.7.6]. Level with the sea in 2.8 min (real about 3). 10 m²: 1.4 min.                                                                                                                                                                                                                                                                                                                          |
| Gash, WTC 6            | 2.5 m²                                | The same. Level in 8.0 min (real about 7). 7 m²: 2.9 min.                                                                                                                                                                                                                                                                                                                                                                 |
| Gash, WTC 4            | 0.1 m²                                | The rock stuck in it at frame 52 (R21): a small gap around it. With the door, full at 32.5 min.                                                                                                                                                                                                                                                                                                                           |
| Gash, WTC 7            | 0.28 m²                               | "Through the ladder space ... progressively" [MIT §4.7.6]. Full (95% under deck 0) at 45.3 min; 0.25 m²: 49.5 min.                                                                                                                                                                                                                                                                                                        |
| Tear A, WTC 8          | 0.056 m²                              | 1.12 m × 0.05 m [MIT §4.7.2], not calibrated.                                                                                                                                                                                                                                                                                                                                                                             |
| The door, WTC 5 → 4    | 0.22 m², deck C, 2 m high             | A door left barely open (0–2 m²): WTC 4 full at 32.5 min (real about 40). Fully open (2 m²): WTC 4 in 7 min, and its big free surface is gone before the drift (she lists less after the turn).                                                                                                                                                                                                                           |
| Spill breadth          | 0.02                                  | Her closed splashtight doors (0.01–0.05, data section). At 0.1 (the liners'): 80,000–100,000 t by 22:30, sinking by the stern. At 0.02: 21,400 t when she touches, 21,406 t at rest (the rule holds her water; the report: over 20,000 t).                                                                                                                                                                                |
| Mooring deck openings  | 0.03 m²/m, deck 1 + 1 m               | A few fairleads (0.6 m² a side). At 0.25 m²/m they flooded WTC 1 from 22:10 at 12° of list and the stern went down (trim 7° by 22:30).                                                                                                                                                                                                                                                                                    |
| KG (GM)                | 14.6 m (2.27 m)                       | 1.5–3 m (R3). In the sweeps (other values then a little different): 14.0 (2.87 m): under 2° all night, never touches; 14.7: 5.5° to port at 21:55; 14.9: 6.6° to port; 15.37 (1.5 m): 25° to port, the stern flooding by 22:15.                                                                                                                                                                                           |
| Wind C_d               | 1.0                                   | 1.0–1.2 (spec). Area 10,500 m², lever 23.5 m (her profile).                                                                                                                                                                                                                                                                                                                                                               |
| Muster                 | 230 t, 15 m to starboard, 21:55–22:40 | 150–250 t (data section; the people-and-boats arithmetic gives 190–210 t). 190 t passes every test but touches at 22:39:44 at 12.04°, 0.04° inside the ≥ 12° band (7.6° at 22:30): too fine a margin to hold across machines. 230 t: 12.9° at the touch, 8.5° at 22:30. Without it her list after the turn stays under 3° to starboard (the rock's 6.3 MN·m to port outweighs the quartering wind) and she never touches. |
| Blackout depth, WTC 6  | 2.0 m                                 | A rule: lights out at 58 s (real 51 s). 1.5 m: 25 s; 3.0 m: 67–88 s.                                                                                                                                                                                                                                                                                                                                                      |
| Spur under her quarter | top 14.5 m, 25 m radius               | Placed, not surveyed. Where her starboard bilge, 12–13° over and down by the stern, first reaches: 14.5 m. 15 m: she touches only at 23:06 (KG 14.6).                                                                                                                                                                                                                                                                     |
| Girder                 | hog 10, sag 11 GN·m                   | UR S11 × about 1.5 (8–13 GN·m). Peak use well under 1.                                                                                                                                                                                                                                                                                                                                                                    |

**The list is sensitive.** Damaged, with WTC 4 and 7 still filling,
her GM is a few decimetres: KG ±0.1 m or the muster ±20 t moves the list
at 22:39 by about a degree, and whether her quarter reaches the spur at
22:39 or half an hour later. The chosen values sit inside every band,
with these margins: port at most 4.8° (≤ 5), 5.0° to starboard at 22:20
(> 0), 8.5° at 22:30 (6–14), 12.9° at the touch (12–25), WTC 7 full at
45.3 min (≤ 50), WTC 4 at 32.5 (≥ 30). Floating-point differences
between machines could move a margin under a degree; the tests run in
the sims lane (not CI's unit job).

**Her lowest point at rest: 14.6 m, not the spec's 20–32 m (PROPOSED:
12–32).** The rest-aground rule rolls her on the point that bears and
keeps it as deep in the floor as when the rule began, so her lowest point
at rest is where her starboard bilge first touched. That is about 15 m:
12–13° over, down by the stern 1.6°, her bilge aft reaches 14–15 m; a
floor of 20 m there she never touches (her list levels off about 13–15°
on the real night's moments). [MIT §3]'s 27 m at 04:39 and [WPD]'s 20 m
are after she had settled and flooded through the night, which the rule
does not model. The test checks 12–32 m (the floor at the touch band).

What if (`concordiaWhatIf.test.ts`, sims lane):

| Spots                           | Outcome                                                                                         |
| ------------------------------- | ----------------------------------------------------------------------------------------------- |
| Any one of WTC 1–19             | floats (water 600–4,600 t, list under 2°); lights out only with 6                               |
| Any two neighbours              | floats (2,100–8,300 t, list under 2°)                                                           |
| WTC 4–6, 5–7, 6–8               | floats (12,600, 12,500, 14,200 t; list 2.3°, 2.4°, 4.0°)                                        |
| WTC 4–7, 5–8 (four)             | rest aground by the island (39,200, 41,700 t; list 17–18°): [MIT §4.7.10] calls four "critical" |
| The real five, blown out to sea | sinks: stern first in 147 m (see Known limits)                                                  |
| WTC 5 + 6, blown out to sea     | floats                                                                                          |
| None                            | sails on past the island: no water, lights on                                                   |

Any set without WTC 5 or 6 keeps her lights and her way (15.5 kn on
350°); a set with either drifts back to the island by her path (it
loses her motors or her switchboard) and floats there.

### The Poseidon's calibration

Every tuned value stays in its stated range; each step and why:

1. **First run (as drafted, no box flood).** Keel 43 m out of the sea at
   190° (her dry superstructure holds her up), boxes under 2% full at
   the hand-off, rolled on round to upright within 3 s. Spot areas ×10,
   or 2,000 m² more per upper box, still 235–430°. Hence the box flood
   (a rule, the controller's ruling) and no `boxWaterAtSide`.
2. **Hull.** 62,140 t / GM −0.1 m → 57,946 t / GM 2.0 m (Her data).
3. **Box flood, every box full.** She stays keel up at the hand-off but
   lolls to 158–166° and loses her air in about 11 minutes: the hull's
   free surface (static GZ above). Hull leaks 0.001–0.004 m² and KG
   13.1–14.6 m changed little. Hence the side tanks: 3 m wings lolled to
   164°, 4 m to 166–170°, 5 m and 6 m held 180° with no spots.
4. **Side tanks 5 m (first one per compartment, then five long tanks a
   side to fit the X-ray's 32 slots: under at 52.7 → 49.0 min), the
   ballroom in the box flood.** Without it the ballroom reached 85–89%
   at 5 real minutes through its dome (box leak 0.03–0.05 m²); with it,
   full by 18 s.
5. **Leaks (first pass).** Her sinking was not a smooth leak-out: she
   floated keel up while her hull's air held her high, then, low
   enough, rolled off her keel as her deck edges reached the surface and
   her air went, at a time sensitive to every input (hull leak 0.0015 →
   52.7 min, 0.002 → 35.5 min, 0.001 → afloat at `endS`).
6. **The keel-under rule (review).** With it she no longer rolls off: at
   hull leak 0.0015 she floated keel up to 82 min. Her sink time is now
   her leaks', smoothly: hull leak 0.006 → 60.7 min, 0.01 → 45.0, 0.015
   → 36.2, 0.02 → 32.3 (all spots). Chosen: hull 0.01 m², engine 0.004,
   box 0.03, KG 14.1 m, side tanks 5 m.
7. **The box flood behind its spots (review).** Each box floods only when
   one of its spots is open. A box flooded at one end or in her middle
   alone bends her hard ("Her data", Girder: ×3.2).

Results (real night, `poseidonNight.test.ts`):

- The rule: 90° at 12 s, 190° at 25 s; `lights-out` at 9.4 s;
  `capsized` at 25 s.
- Afloat keel up 44.5 real minutes: 173.5–190° (180.0–180.5° from 4
  minutes on); at 10 minutes 180.0°, trim 0.16°, her keel 9.0 m out of
  the sea (15.7 m the most); trim −0.3° to 3.6° by the bow as she goes;
  keel and propellers in the air 44.5 real minutes.
- From `capsized` to her rest she is never under 170° from upright.
- The ballroom 90% full at 18 s (met by the box flood, a rule: through
  its dome alone, 85–89% at 5 minutes).
- Her hull's air carries 73% of her weight at 10 real minutes; her
  total air never rises from step to step from the wave on.
- Her keel goes under at 44.9 real minutes (the keel-under rule from
  then); `bow-under` 2,697 real s (45.0 min, 00:42:57 AM) at 183°,
  `stern-under` 2,843 s at 180°; she lands at 180.0° on the floor at
  3,212 s. Shown: 556 s, 616 s from the first frame (10.3 min). No
  breakup; `sank`.

What if (`poseidonWhatIf.test.ts`, sims lane; every pair on the real
wave was run):

| Wave    | Spots                                  | Outcome                                                                                                                                               |
| ------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Real    | all seven                              | `sank`: under at 45.0 min, keel up all the way                                                                                                        |
| Real    | none, `stern`, `vents`, `ballroom`     | `capsized` at `endS`: her rooms stay dry, she rolls on past her side (312–320°), then slowly back to keel up (182–185°) as water seeps into her rooms |
| Real    | `aft-win`, `mid-win`, `lobby`          | `capsized` at `endS`: over toward her side (283–290°), back keel up (180°)                                                                            |
| Real    | `fwd-win`                              | `sank`: under at 49.4 min                                                                                                                             |
| Real    | `stern`+`vents`, `ballroom`+`vents`    | `capsized` at `endS`                                                                                                                                  |
| Real    | `fwd-win`+`lobby`, `mid-win`+`fwd-win` | `sank` bow first: under at 3.5 and 3.8 min (front and middle full, back dry)                                                                          |
| Real    | `aft-win`+`mid-win`, `aft-win`+`lobby` | `sank`: under at 13.7 and 13.0 min (back and middle full, front dry)                                                                                  |
| Real    | other pairs (all run)                  | `stern`+`aft-win` 65.1, `aft-win`+`vents` 45.6, `vents`+`fwd-win` 46.2, `ballroom`+`fwd-win` 46.0, `stern`+`fwd-win` 49.4 min; the rest `capsized`    |
| Smaller | any (none, each alone, all)            | `floated`: leans 45°, upright again, rides out at 300 s                                                                                               |
| Ahead   | any                                    | `floated`: no list, no water (her ride carries her over the crest; it never reaches her windows), rides out at 300 s                                  |

Every run ends inside `endS` with an outcome and finite poses. Keeping
windows whole keeps those rooms dry: with none broken, or only her
doors, vents or dome, she floats upside down to the end; a set that
floods only one end or her middle sinks her soonest (minutes), bow or
stern first. In the sinking What-ifs she may roll as far as 60° from
upright before her keel goes under (physics, afloat); the keel-under
rule holds her keel up from then.

### The Olympic's calibration

Every value is physical and inside its stated range ("The Olympic's
data"); nothing is scripted. Against the history ("two compartments
flooded", "settled slightly by the stern" [WP-H], "stern down several
feet" [WB], anchored in Cowes Roads), from the chosen values (real
afternoon, `olympic.test.ts`, sims lane):

| Parameter         | Value                              | Why and sensitivity                                                                                                                                                                                                                                                                                                              |
| ----------------- | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hole areas        | 1.2 m² (peak), 1.0 m² (tunnel)     | Both spaces fill to the sea's level "in a few minutes": 95% of their final water at 3.3 and 4.8 min (halved 6.7 and 9.5; doubled 1.7 and 2.4). Then the flooding has nowhere to go: her D deck bulkhead tops stand about 7 m clear of the sea, and every other compartment stays under 2%.                                       |
| Water aboard      | 1,428 t                            | The back peak 19% and the tunnel 34% of their volume up to their bulkhead tops (the rest is above the sea), each within 5 cm of the sea's level.                                                                                                                                                                                 |
| Trim              | 1.92 m (6 ft 4 in) more stern-down | The two spaces' volume decides it, not the areas: 1.92 m halved, chosen and doubled. Over the 0.6–1.5 m the spec first aimed for: any hole fills the same two spaces to the sea, and the copied compartments and permeabilities (R1) set how much. Still "several feet" [WB]; `olympic.test.ts` holds 0.6–2.1 m (up to 7 ft).    |
| List              | 1.43° to port, ends 1.29°          | The Titanic's `tcg` (0.02 m to port); both flooded spaces are full breadth, so it moves only 0.14°.                                                                                                                                                                                                                              |
| Steady rule       | averaged inflow (collision)        | Her two holes of about 1 m² trade water with the sea in small steps around her level (±0.1 m³/s) forever, so `run.ts` counts a `"collision"` ship as steady on the averaged inflow too, as torpedo, mine and rocks ships already were. Gated on the cause: only her runs and crossovers into her story change; the goldens pass. |
| `floating-steady` | 35:00                              | She has settled by about 7 min, but the steady test starts at 30 min (a 1.0 rule) and needs 5 min still.                                                                                                                                                                                                                         |
| Shelter           | 40 min (Cowes Roads)               | After `floating-steady`, so both events log and the run ends `floated` (the spec's 25 min would end `floated` without `floating-steady`).                                                                                                                                                                                        |

Every ship in the Hawke crash (`olympicCrossovers.test.ts`) floats,
settles by the stern and reaches Cowes Roads at 40 min, `floating-steady`
first: the Titanic 1.92 m stern-down, the Lusitania 3.22 m, the
Fitzgerald 5.99 m (her engine room 94% full), the Carpathia 2.76 m, the
Britannic 2.06 m, the Concordia 0.84 m and the Poseidon 0.89 m. In other
ships' wrecks the Olympic sinks as the Titanic does (the Titanic's and
the Carpathia's: breaks at 154 and 157 min) or turns over (the
Poseidon's), and floats in the rest. In What-ifs in the Hawke crash's
20 m of sea a ship often ends `floated` with part of her on the floor
(the words say so: `floorRest` in `story.ts`); only the Fitzgerald (every
chip or the aft half) and the Carpathia (every chip) end `sank`.

### The Normandie's calibration

Nothing rolls her over but physics: the hoses' water lying high on her
port side in the rooms of her burning decks, the river coming in through
her low port openings into her port tween-deck rooms and lying there, and
the mud. The rest rule (R8) takes her only once she is on the mud and 45°
over. Every value below is inside its stated range ("The Normandie's data
and sources"). Bands (spec R7, `normandie.test.ts`, sims lane): hose water
by 8 PM 4,000–8,000 t; at least 2° to port by 4:30 PM; 8–25° to port at
midnight; passes 45° between 1:45 and 3:45 AM; rests on the mud 70–88° to
port with part of her above water, `aground`.

| Parameter                       | Value                  | Range, why                                                                                                                                                                                                     |
| ------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Displacement, draught           | 58,000 t, 9.84 m       | A light liner (R2: draught 9–10.5 m).                                                                                                                                                                          |
| KG (GM)                         | 11.6 m (3.0 m)         | GM 1–3 m (R2). The most sensitive input: KG 11.1 never passes 15°; KG 12.1 passes 45° at 9:11 PM.                                                                                                              |
| Hose rate (retained)            | 0.31 m³/s              | Band: over 0.25 and under 0.37 m³/s, bracketed by the sweeps, not swept inside (0.25 never over: most 11.7°, floats; 0.37 over at 9:15 PM, before the midnight band). 6,187 t by 8 PM, about [WP-N]'s 6,000 t. |
| Port share of the hoses         | 2/3                    | "Far greater volume" from the fireboats [NYA].                                                                                                                                                                 |
| Room walls in the burning decks | every 3 m, ±15 m       | Cabins, galleries, passages (ours).                                                                                                                                                                            |
| Room doors (per wall)           | 0.0005 m²              | 0–0.001. 0: most 14.5°, floats; 0.0002: over 3:39 AM; 0.001: 1:29 AM.                                                                                                                                          |
| Tween deck                      | E deck, 11.2 m         | Just over her waterline, under every river-side opening.                                                                                                                                                       |
| Tween deck down                 | 0.001 m²/m             | Stated 0–0.002; effective band about 0.0005–0.0015 (0: over 1:59 AM; 0.0005: 2:17 AM; 0.002: peaks 44.9°, never over; 0.004: peaks 38°). See below.                                                            |
| Tween deck across               | 0.001 m²/m             | 0–0.005. No effect (0 and 0.005 give the same run: the centre-line wall stands clear of the port room's water).                                                                                                |
| Side doors (four, port)         | 0.007 m² each          | 0.005–0.01. 0: most 16°, floats; 0.005: over 4:26 AM; 0.01: 1:08 AM.                                                                                                                                           |
| Open scuttles                   | 0.004 m²/m             | 0.002–0.008. 0: most 24°, on the mud; 0.002: over 5:22 AM; 0.008: 1:37 AM.                                                                                                                                     |
| Depth to the mud                | 14 m                   | 12–16 m (R5). 12: on the mud at 15°, stays there; 16: over 1:52 AM.                                                                                                                                            |
| Rest rule                       | 79°, from ≥ 45°, 900 s | Her surveyed 79° [WP-L]; R8.                                                                                                                                                                                   |

**The real run** (`npx tsx scripts/shipwreck-sim.ts --ship=normandie`):

| Time     | List to port | Water aboard   | What                                              |
| -------- | ------------ | -------------- | ------------------------------------------------- |
| 3:30 PM  | 1.1°         | 1,125 t        | hoses only                                        |
| 4:30 PM  | 2.7°         | 2,250 t        | band ≥ 2°                                         |
| 6:00 PM  | 6.2°         | 3,937 t        |                                                   |
| 8:00 PM  | 14.9°        | 6,238 t        | hoses stop: 6,187 t from them, the rest the river |
| 10:00 PM | 17.7°        | 6,612 t        |                                                   |
| Midnight | 20.4°        | 7,179 t        | band 8–25° (one account: 16°)                     |
| 1:10 AM  | 26.1°        | about 8,500 t  | her port bilge reaches the mud                    |
| 2:00 AM  | 36.2°        | 17,017 t       | the river pours into her port tween decks         |
| 2:30 AM  | 43.2°        | 22,497 t       |                                                   |
| 2:38 AM  | 45.0°        | about 23,000 t | passes 45° (real 2:45); the rest rule takes her   |
| 2:53 AM  | 79.0°        | 23,778 t       | at rest on the mud, `aground`                     |

Margins: 0.7° at 4:30 PM, 4.6° under the midnight top; 45° comes 53
minutes after the window opens and 67 minutes before it closes.

**Why the tween decks (the sweeps before them).** Without `tweenDeck` (one
cell from keel to deck, as every earlier ship) the same inputs give 14.6°
at 8 PM, 16.7° at midnight and a most of 19.3°, floating at 6 AM: the
river through her port openings falls to her keel, lowers G and steadies
her, and on the mud her flat floor rights her. Across GM 1.5–3 m, depth
14–16 m, hose water 4,000–9,300 t and side openings 0–0.2 m², no run
without them went past 46°: with GM 1.5 and the `lot` water she stopped
at 46° (her deck edge under, her upper boxes spilling), a run that also
missed every earlier band. Her upper hull decks are
real floors that held water ("thousands of tons accumulated on her upper
decks"), so the cut is the physics the single cell left out, gated on her
spec.

**The downflow is the honest weak point.** Real stairways and trunks
are square metres each; 0.001 m² per metre (0.024 m² per 24 m space) says
they were shut, screened or blocked for the conversion, which the
sources neither confirm nor rule out. At 0.002 she peaks at 44.9° and
never goes over; at 0.004, 38°. With more open area the river reaches
her keel and steadies her, as without the cut. So her capsize in the sim
rests on water staying in the tween decks, as the accounts describe, and
the range is set by that, not by a plan of her openings.

**She is sensitive.** KG ±0.5 m moves the capsize from 9 PM to never;
the side doors, scuttles and room doors each move it by hours across
their ranges. The chosen values sit inside every band; small changes to
the sim's physics may move the time of the capsize by tens of minutes.

What if (`normandieWhatIf.test.ts`, sims lane; physics decides each):

| Run                    | Outcome                                              |
| ---------------------- | ---------------------------------------------------- |
| A little water (¼)     | most 2.0°, floats at 6 AM (`floated`)                |
| A lot of water (1½×)   | passes 45° at about 7:50 PM, rests at 79°, `aground` |
| Real water + sea cocks | most 8.7°, sits on the mud upright (4.3°), `aground` |
| A little + sea cocks   | most 1.9°, on the mud upright, `aground`             |
| A lot + sea cocks      | most 13.1° before she settles, then 4.6°, `aground`  |

The fire at Pier 88 for every ship and the Normandie in every wreck
(`normandieCrossovers.test.ts`, sims lane): the story's hoses pour into
all her own boxes, each rate scaled by her boxes' deck area against the
Normandie's three burning boxes', port two thirds; her own compartments
(no tween decks), the story's openings moved by share of length. None
goes over by 6 AM. The Fitzgerald (most 0°: 400 t, level in her
deckhouses) and the Carpathia (21°) end `floated`; the Titanic and the
Olympic (26°, 2,300 t from the hoses), the Lusitania (17°), the
Britannic (19°), the Concordia (25°), the Poseidon (26°) and the Icon of
the Seas (23°, 17,900 t) end `aground`. The Normandie in the other wrecks floats
(no wing bunkers: a hole on one side does not list her), except the
Poseidon's wave, which turns her over.

### The Arizona's calibration

No rule sinks her: the blast's holes and her open doors let the harbour
in, and the 13.2 m floor stops her, upright (no capsize). One value is
swept, the open door area (bulkheads to the main deck): 2.0 m² → stern on
the bottom 12.9 min after the big bomb; 3.0 → 8.7 (kept: "about nine
minutes"); 3.5 → 7.6. Bands (`arizona.test.ts`, sims lane): `aground`,
list under 10° all the way, stern on the bottom 7–11 min after the big
bomb; with the big bomb missing (What if, no spot) she ends `floated`.

With bulkheads to her second deck (10.6 m, only 1.3 m over her
waterline), any trim spilled water space to space and she rolled over in
ram mode, even as the rammer; the armoured deck closed those spaces, so
the bulkheads stand to the main deck (R3).

### The Empress's calibration

No rule sinks or rolls her: she keeps the pose she lands in (`wreck`
with `minListDeg` 360), and her lights go out by the sim's dynamo rule,
not one of hers. Her list comes from what the inquiry found [Inq4]: the
starboard bunkers flooding the length of both boiler rooms, their water
reaching the rooms "only through bunker doors" and to port "relatively
slowly"; the open starboard doors and scuttles above the main deck, whose
water lies on her low side in her main-deck rooms (`tweenDeck`), "thus
wholly destroying the vessel's stability"; the Storstad's bow in the hole
for about five seconds [WSk]; and every room's free surface (each cell's
water keeps a level surface as she heels). Tuned only what no source
gives, each inside its honest range, against R5 (a starboard list at
once; past 45° at 8–12 min; gone at 11–17 shown minutes; on her
starboard side, roll 45–110°; both boiler rooms full within about 2 min;
lights out at 4.5–7 min).

Each value's neighbours, the rest held (past 45° / gone / lights out,
minutes; the base is 11.7 / 12.3 / 5.6):

| Parameter                    | Value                     | Why, and its neighbours                                                                                                                                                                                           |
| ---------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bunker bulkhead off centre   | 8.0 m (2 m side bunkers)  | Gentry's ruling: three boilers abreast leave about 2 m a side (the earlier 5 m bunkers were tuned for list).                                                                                                      |
| Side bunker permeability     | 0.7                       | Hours out of Quebec with 2,300 t aboard [Inq4] the bunkers were nearly full below the lower deck (coal about 40% voids), and the wing cell runs on up through her side rooms, nearly empty.                       |
| Bunker leaks (coal doors)    | 0.02 m² per bunker        | "Not water tight" [Inq1], water reaching port "relatively slowly" [Inq4]. 0.5 or 2 m²: the starboard water crosses and the list washes out (3–8°); 11.0 / 11.2 / 8.5.                                             |
| The hole's split             | half into each room       | The stem went in at least 25 ft [PBS], through a 2 m bunker. 0.3: rooms 0.74 full at 2 min, 12.3 / 13.0 / 6.3; 0.15: rooms under half full at 2 min, 13.8 / 14.9 / 8.3.                                           |
| Bow in the hole              | 15% for 5 s               | "About five seconds" [WSk]; the 15% is R10's gap round her stem (ours). The whole hole at once: 11.6 / 12.2 / 5.5. It is the What if's seam.                                                                      |
| Main-deck doors' place       | 6.5 m off the centre line | Ours: in the alleyway inboard of the side cabins, in the starboard room (`BulkheadDoor.y`, new: a door at her side sits lower on a list; every earlier ship's doors stay on the centre line). 9 m: the same.      |
| Main-deck rooms' walls       | 4 m off the centre line   | Ours: side cabins and alleyways each side, the middle between. One wall on the centre line: 9.6 / 10.1 / 4.3.                                                                                                     |
| Down from the main deck      | 0.005 m²/m (engine 0.05)  | Stairways and closed hatches over the holds; the engine casing over the engine room. 0.1 everywhere: gone at 8.5, never past 45°. The engine's 0.02: 12.0 / 14.2 / 10.6; 0.2: gone at 10.6 at 10°, lights 2.9.    |
| Across the main deck's walls | 0.002 m²/m                | Cabin doors shut at 2 AM, leaking. 0.005: 11.1 / 11.7 / 5.3; 0.02: 9.9 / 10.3 / 4.7.                                                                                                                              |
| Scuttles open                | 0.0085 m²/m on each row   | A 10-inch scuttle (0.051 m²) about every 2 m, about one in three open: "some" [Inq4]. The lowest forward row at 0.003: gone at 16.7, never past 45°, at rest at 14°. The two higher rows shut: 11.6 / 12.8 / 6.1. |
| KG                           | 6.86 m (GM 1.02 m)        | [Inq4]'s GM.                                                                                                                                                                                                      |
| Upper houses' breadth        | 3 m promenade walks       | Ours, her profile (unchanged).                                                                                                                                                                                    |

The result (`empress.test.ts`, sims lane): about 10° to starboard at 1
minute, 14–16° from 2 to 6 minutes (the inquiry's estimate was 15–20°),
easing to 10° by 10 minutes as the forward holds fill low through the
forward scuttles; both boiler rooms over 0.8 full at 2 minutes; lights out
at 5.6 minutes (the water through the open No. 6 main-deck door, down the
engine casing, 4 m deep in the engine room: the accounts' "five or six
minutes" [WSk]); down by the head from 8 minutes, her bow on the 40 m
floor at 10.5, past 45° at 11.7, gone at 12.3, at rest on her starboard
side at 67° (the wreck's 65° [PC]).

| Shown minute        | 2   | 4   | 6   | 8   | 10  | 12  |
| ------------------- | --- | --- | --- | --- | --- | --- |
| List (° starboard)  | 14  | 16  | 15  | 13  | 10  | 71  |
| Trim (° by the bow) | 0.8 | 1.0 | 1.3 | 1.9 | 6.5 | 12  |

What if: every door shut, 13.7 minutes (past 45° at 12.7); every scuttle
shut, 22 minutes, never past 45° (rests at 29°); both, 50 minutes (the
inquiry thought she would have floated with the doors above the main
deck shut, at 15–20° [Inq4]: she floats 9° for most of an hour, then the
water over her bulkhead tops takes her). "Storstad backs out" off (R10:
only the 15% round her stem opens, and her bow stays in): 18.2 minutes;
with every scuttle shut, 29.8; every door shut, 18.9; both, 63.2. A
compartment chip off her real spot opens the same gash staged the same
way (15% at the blow, the rest at 5 s: `holeStages` in `run.ts`), so the
toggle means the same wherever the bow hits.

Not reached honestly, and reported rather than tuned away: she is gone at
12.3 minutes, inside R5's band but about 2 minutes before history's 14;
she goes over as her bow lands, lying on her side only about half a
minute (history: on her side at about 10 minutes, for a minute or two
[WSk]); and she goes down by the head, where the accounts have her bow
rising last. A slower end needs her to float on her side longer, which
is the sim's flooding of a hull on its side (its deck-edge and box
flooding constants, every ship's), not hers to tune.

### The Storstad and the Empress's crossovers

The Storstad (`ships/storstad.ts`, R6) is a ship with no wreck of her
own: 134.1 m, 17.71 m beam, laden to 7.77 m [Inq1] [WS]; moulded depth
8.74 m to her upper deck [Inq1] and a shelter deck one 8 ft tween over it
(her stem "above the shelter deck" broke [Inq4]; the tween's height
ours), 11.18 m over her keel, the top of her hull; her hull's 14,460 t at
that draught (Cb 0.764, ours), GM 0.9 m (ours, KG 6.17 m), eight
compartments, the collision bulkhead 7.3 m behind the stem [Inq1] and to
the shelter deck, the others to the upper deck, about 1 m over her laden
waterline (ours); her houses on the shelter deck (ours).

The blow (R7, `storstad.test.ts`): the ram model on the two real specs
(79°, 10 knots, the Empress stopped) crushes her bow 6.2 m (the
inquiry's "at least 25 ft", 7.6 m, is not reached: her shelter-decked bow
is stiffer) and holes the Empress 67.8 m², 31.8 m² under the water (the
inquiry's 32.5 m² or more), 0.5–14.4 m over the Empress's keel: her
stem's top is her shelter deck's sheer, 6.2 m over the water (the real
hole reached 14.3 m). The Empress's `rammer` pins those numbers. Her
crushed bow (R8) floods only her fore peak (about 130 t) in the
Empress's water: she floats steady, 0.2° by the head.

In her own default story (the Empress's night) the blow swaps (R9,
`crossover`): the Empress strikes her, and the Empress's hole, moved by
share of length, floods her machinery; she settles level and is gone at
101 minutes.

Crossovers (`empressCrossovers.test.ts`, real runs, portholes open):

- Every ship in the Empress's night floats but the Lusitania (gone at 27
  min, at 52°), the Storstad (above) and the Arizona (rolls over, gone at
  24 min); the Titanic and the Olympic float steady, the Poseidon and the
  Icon at 12–13°.
- The Empress in other wrecks: sinks in the Titanic's (171 min, level),
  the Lusitania's (68), the Carpathia's (breaks, 98), the Concordia's
  (breaks at 34) and the Poseidon's (turned over); floats in the
  Olympic's, the Fitzgerald's and the Britannic's; aground in the
  Normandie's and the Arizona's.
- The Storstad in each wreck: sinks in the Titanic's (57 min), the
  Lusitania's (15), the Carpathia's (8), the Concordia's (rolls over, 20)
  and the Poseidon's; floats in the Olympic's, the Fitzgerald's (about
  2,800 t aboard), the Britannic's and the Normandie's; aground in the
  Arizona's.

### The American Heritage's calibration

Her list and her roll to the floor are physics; her rest on her side is a
rule (`aground`, as the Normandie's R8), and it takes her only while
physics is still rolling her on (`onlyWhileHeeling`). The ram model's
hole (R4: the wharf pins her, the tanker's bow stops at her centreline)
opens crew rooms 3 under her main deck, her port main-deck room over it
and deck 2's house over that; crew rooms 3 fill within a minute and sink
her 0.5 m. Through the passage doors under her main deck, ajar, the
engine room aft and crew rooms 2 forward fill slowly (shut, she floats
upright, her main deck clear: `doorsClosed`). At about 10 minutes her
main deck's edge is under, and the river pours through the hole into her
port main-deck room and lists her to port from about 15 minutes. Tuned
only what no source gives, each inside its honest range, against R5 (a
port list; past 60° at 17–28 shown minutes, 22 the record; at rest on her
port side, 70–100°, part of her above the water).

Each value's neighbours, the rest held (past 60° / on the floor, shown
minutes; the base is 21.0 / 17.8, landing at 21° to port):

| Parameter                    | Value                      | Why, and its neighbours                                                                                                                                                                                                                                                       |
| ---------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The passage doors            | 0.33 m² each, ajar         | River rules ask for no watertight doors. 0.27: 23.8 / 20.7; 0.4: 18.7 / 15.6. The engine room's alone: she lists to starboard and sits on the floor at 30° (no rule: the wrong side). Crew rooms 2's alone: she floats upright. Shut: she floats level, her main deck clear.  |
| KG                           | 5.92 m (GM 4.69 m)         | The weight estimate. 5.4: 21.8 / 18.6; 6.4: 19.7 / 16.6.                                                                                                                                                                                                                      |
| Main-deck openings' area     | 0.01 m²/m each side        | Doors open as the passengers got off, gaps round the rest. 0.005: 23.3 / 20.2; 0.02: 18.9 / 15.8; shut: she lists to starboard and sits on the floor at 28° (no rule).                                                                                                        |
| Main-deck openings' height   | 4.0 m                      | Their middle, 0.4 m over the main deck. 3.8: 19.2 / 16.0; 4.3: 26.2 / 23.1.                                                                                                                                                                                                   |
| Down from the main deck      | 0.005 m²/m                 | Stairways and hatches. 0.0025: 21.2 / 18.0; 0.01: she lands listed 20° to starboard and settles upright on the floor.                                                                                                                                                         |
| Across the main deck's walls | 0.002 m²/m                 | Cabin doors. 0.001: 21.3 / 18.1; 0.004: 20.7 / 17.5.                                                                                                                                                                                                                          |
| Accommodation permeability   | 0.95                       | SOLAS's figure for accommodation (unchanged).                                                                                                                                                                                                                                 |
| Her lines                    | held at the wharf          | Without them the sim's slow drift (0.02 m/s) carries her off the wharf into water deep enough that physics alone turns her over, keel up, by 30 minutes.                                                                                                                      |
| The rest's start             | 20° to port, while heeling | Her port bilge meets the 7.6 m floor at about 21° (a 16 m beam over 7.6 m of water, sunk to 4 m: no physics on that floor gets her past about 28°). There her weight, water and buoyancy, the floor's push left out, heel her on (−1.2 MN·m to port): the gate holds at once. |
| The rest's pace              | 310 s, to 85°              | With the floor lowered to 40 m, physics alone takes her from 21.5° to 85° in 311 s (KG 5.4: 457; 6.4: 229) and past 60° at 20.5 minutes (the real run: 21.0). 85°: her photographs.                                                                                           |

The result (`heritage.test.ts`, sims lane): level for 15 minutes (her
draught 2.8 m at 2 minutes, 3.6 at 10, 3.9 at 15, 4.1 at 17), listing to
port from 15; her port bilge on the floor at 17.8 minutes at 21°; past
45° at 19.7 and past 60° at 21.0 (the record: on her side by 12:50, 22
minutes [NTSB]); at rest on her port side at 85° at 23.0 minutes, her
starboard main-deck edge about 9 m out of the river, 2,605 t aboard.

| Shown minute  | 5   | 10  | 15  | 16  | 17  | 18  | 20  | 22  | 23  |
| ------------- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| List (° port) | 0   | 0   | 1   | 4   | 11  | 24  | 48  | 73  | 85  |

Not reached honestly, and reported rather than tuned away: physics takes
her only to about 21–28° at the wharf; from there to her side is the rest
rule, which starts at 20° (the Normandie's starts past 45°, which her
floor cannot let any physics reach), only while physics is still rolling
her on. That gate weighs the moment she is handed over, not the whole
roll: with the water then aboard held still she would stop at about 30°;
what carries her on is the water still coming in as she lists, which the
deep-floor run shows (the test checks both the time past 60° and the
pace). The gate keeps the rule off any ship physics holds: the Icon at the
wharf, sitting on the floor at 11° with the rule's least list lowered to
5°, stays there (ungated, the rule would roll her on to her side).

The hole is the ram model's with the wharf pinning her (126.9 MJ lost,
none of it to her way): her bow stops where her damage stops, its front at
her centreline at the first height it gets there (7.5 m on, 7.3 m into
her), and the wharf and her far side take the 47 MJ left. It opens one
space under her main deck (the T1 model, driving the bow on until all the
energy went into steel, opened two and crushed the tanker's bow 28 m), so
her passage doors, ajar, carry the river on to the engine room and crew
rooms 2 (two doors, ours: a ruling; with the engine room's door alone,
the base's port list is a coin toss).

Crossovers: the American Heritage floats in the Empress's night, the
Hawke crash and the Olympic's (level, her two or three holed spaces
full); in the fire at Pier 88 the hoses' water high in her five tall
decks turns her over at 85 minutes (`capsized`). Every other ship in her
afternoon is struck by the Atlantic Asphalt (`heritageCrossovers.test.ts`)
and ends `aground`: a moored ship sitting on the river bed is aground
(I1), and each that draws more than 7.6 m starts on her floor, lands at
once and fills to the river's level there. None is rolled over by her
rest rule (its 20° start and the gate): the Icon lists 11.4° at most, the
Poseidon 9.9°, the Normandie 7.4°, the rest 2° or less. Each lies at her
wharf by her own half-beam (`wharfFaceY`), her side on the face. The
Atlantic Asphalt in her own story is struck by the American Heritage
(the swap, R8, pinned at the wharf: her stem stops where the Asphalt's
damage stops) and floats: a 12 t dent in a full wing ballast tank. In the
Titanic's night she takes 390 t and floats steady, in the Empress's 12 t, in the
Hawke crash 3,300 t (sheltered), at Pier 88 240 t.

Steering works (R9, `rammer.passBy`): the tanker steams past, no hole
opens and the run records nothing of the blow (no `collision` event, as a
rocks ship that misses); she stays upright and dry at the wharf. The same
holds for every ship in her afternoon and for the swap.

### The ice's hold (the Endurance's R4)

The pack ice is a rule, as the wave and the rest aground are
(`spec.iceGrip`, `run.ts` `stepIceGrip`). From the first event until
`releaseT` her pose is the pace's (her heave, roll and pitch from
South), her rates zero, and nothing else moves her. Her water stays
physics: her openings, leaking joins and pumps flow at the heads that pose
gives (`stepFloat` with `flowsOnly`), stepped through the story-clock
seconds each shown step stands for (`clockLapse`), so her weeks of
leaking are weeks of flow. The sub-step starts at 1 s when an opening
opens and doubles to 120 s (`GRIP_STEP_MIN_S`, `GRIP_STEP_MAX_S`), never
across a point of the pace or a pump switch; every flow closes at most
`FLOW_CAP` of its gap in a step, so long steps stay stable. Measured
once (December 2026, not a test) against 1 s sub-steps, her water is within 1% through 27 October 16:00 and within
about 5% at every later mark, and she sinks at the same second; her run
computes in about 1.3 s (it took 110 s before the doubling).

The floe lets go of her bow first (`iceGrip.sternHold`, part of the same
rule): at the release her sternpost (her after perpendicular, on her
3.5 m waterline) stays at its earth point, and physics swings her about
it (`body.ts` `stepHinged`: her weight and buoyancy about the hinge,
heave and pitch together, the drag of her hull swinging, her roll held
where the ice left it), until one shown minute has passed or she is 25°
by the head; then she is free, from the swing's rates. Those two limits
are ours: South has "her stern raised in the air". At 15° she would not
yet be free (the hinge's balance, stern held, is about 11°).

Physics without the stern hold takes her down stern first. Let go all
at once, full of water, she trims by the stern: her 52 in bow timbers
keep the sea out of her forward spaces (permeabilities 0.31 and 0.37),
and her big floodable spaces are aft (the engine room 0.68). She goes
under 43 s after the release at 39.6° stern down. Taking her story's
weight off her (`cargoOff`) changes nothing there, nor do KG 2.7 or 3.1 m,
her rudder-post opening ×0.5 or ×1.5, or her deck seams ×0.5 or ×2. Only
her centre of gravity about 1 m forward of her centre of buoyancy (she
would float 1 m by the head intact; no source says so) puts her bow
first without the hold. With it she goes under bow first 46 s after the
release (16:55:46; South: 17:00), 25.3° by the head at most and 20.8°
as she goes, and comes to rest upright on the floor at 3,008 m.

### The Endurance's calibration

Her openings' areas and her pumps' rate are calibrated against South's
pump story, each only within what the words allow, with the release and
her end left to physics (`sim/__tests__/endurance.test.ts` pins it):

| Value              | Calibrated                                               | Held in (the story holds)                                                           |
| ------------------ | -------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Pumps              | 0.012 m³/s                                               | ×0.75 leaves 23 t aboard on 26 Oct (not held); ×1.5 holds the butts (nothing gains) |
| Sternpost planking | 0.0012 m² each side                                      | ×0.5 never gains on the pumps; ×2 is never held                                     |
| Butts              | 4½ in by 3 mm each, six                                  | ×0.5 gains only 18 t by the climax (never overmasters); ×2–×3 also tell the story   |
| Rudder post        | 1.05 m² (12 in of post to her waterline), half each side | ours from the words; ×0.5–×1.5 move her sinking under 1 s                           |
| Deck seams         | 0.02 m wide                                              | ours; ×0.5 / ×2 sink her at +49 / +43 s                                             |

Her water, as the sim plays it: 30 t on 24 October 20:00, pumped down by
about 04:00 on the 25th and held near 0 through 26 October 19:00; 26 t at
21:00 that night (the boats lowered); 230 t at the climax (27 October
16:00); 262 t when the fires are drawn; about 520 t, nearly full, when the
ice lets her go. The pump-story values leave her end where it is (46 s
after the release); her deck seams move it 43–49 s and KG 2.7–3.1 m 46–47
s, always bows first, 25.3° by the head at most.

### The Andrea Doria's calibration

Tuned only what no source gives (R6), each value marked "ours,
calibrated" in `ships/doria.ts`; the sim decides every hour after the
blow (no rule lists, rolls or sinks her). `sim/__tests__/doria.test.ts`
pins the bands.

| Value                    | Calibrated       | What it does                                                                                        |
| ------------------------ | ---------------- | --------------------------------------------------------------------------------------------------- |
| GM (`DORIA_GM`)          | 1.05 m (KG 9.44) | "over 3.3 ft" [SNAME]; her first list                                                               |
| Tanks' inner bulkhead    | 1.5 m off centre | how much of her starboard side floods at once (the five tanks) and how much air the port five keep  |
| Torn bulkhead and tunnel | 0.5 m²           | the generator room's flooding from the tanks [ADo] [SNAME]                                          |
| A Deck's openings down   | 0.0005 m²/m      | how fast her tween rooms' water reaches the spaces under A Deck                                     |
| Doors across tween rooms | 0.0005 m²/m      | how fast water crosses to her low side                                                              |
| Weir over bulkhead tops  | 0.003 m          | how fast water runs fore and aft along A Deck (the night's slow growth)                             |
| Casings                  | 2 m² each        | her machinery spaces flood once she is past her beam ends, so she sinks instead of floating keel up |

What the sim gives, against R6's bands (clock time after 11:10 PM):

| Target (history)                           | Band                     | The sim                                                           |
| ------------------------------------------ | ------------------------ | ----------------------------------------------------------------- |
| List by 5 min (18° "within minutes")       | 14–22°                   | 15.2°                                                             |
| List through the first hours (about 22°)   | 18–28°                   | 15–17° to 12:40, 18° at 1:10 AM, 23° at 5:10 AM, 25.6° at 7:10 AM |
| Past 40° (about 40° when the captain left) | about 9:00 AM            | 8:15 AM                                                           |
| About 50° just after 10 AM, then 90° fast  | (none)                   | 50° at 8:40, 90° about 9:10                                       |
| Gone (10:09 AM)                            | 9.5–12.5 h               | 10.9 h, 10:02 AM                                                  |
| At rest                                    | her starboard side, 75 m | 79°, on the 75 m floor                                            |

The closest honest result, not forced: her first one and a half hours
sit a degree or two under the band's 18° (15–17°), and she rolls past 50°
about an hour and a half early, yet is gone on time. Her slow growth
through the night is the water running along A Deck over the bulkhead
tops. Without the casings her machinery spaces hold their air and she
floats keel up for good; openings down through A Deck into her machinery
instead (0.005–0.02 m²) give a flat 16.5° all night. The R1 wing
fuel tanks along her machinery are left out (nearly empty and never
holed; their cells cost run time on an iPad for no change the sim shows).

The What ifs (`whatIf.ts`, the Doria only):

- **They pass the right way** (`steering`, `canPassBy`; the Heritage's
  toggle): the Stockholm turns away and the two pass; she keeps her way
  (`steeringWorksSpec` holds her headway's first speed) and floats dry,
  level.
- **Tanks full of sea water** (`tanks`, `ships/tanksFull.ts`): her ten
  deep tanks filled from the tank top to C Deck (ours) at 0.95, 1,398 t of
  ballast low in her (KG 9.21); the cells keep only what the tanks leave.
  The blow lists her 7.6° and she floats with 4,432 t aboard, 1.4° of
  trim (that night her tanks were empty [ADo]).

### The Queen Elizabeth's calibration

One dial, the hoses (R3): their total and the starboard side's share.
Nothing else was tuned; her openings and rooms are the Normandie's
recipe at her size.

| Total (m³/s) | Starboard share | Result                                           |
| ------------ | --------------- | ------------------------------------------------ |
| 0.125        | 0.58 (chosen)   | 3° at dusk, 14° at midnight, past 45° at 3:19 AM |
| 0.125        | 0.50            | still over to starboard, past 45° at 5:28 AM     |
| 0.125        | 0.65            | past 45° at 1:21 AM                              |

Her real run: 0.1° at noon, 3.0° at 6 PM, 13.7° at midnight, 20.6° at
2 AM, 29.6° at 3 AM; bow and stern land at 3:07 AM, `aground` at 3:19,
steady at 3:34, resting at 75° to starboard; about 3.9 minutes at ×30,
about 20 s in Node. Her What ifs: a little water floats (2.6°); a lot
goes over at about 10:30 PM; the sea cocks sit her down upright (6.9°).

### The Queen Mary's calibration

Nothing tuned: the blow's inputs are the published model's [GODA] [WO]
and the ranges' middles, with the slam on the relative speed; her load
is R2's; the gale's wind (`heel.wind`, 45 kn on her starboard beam,
about 7,200 m² of her side, R3) lists her about 2° to port before the
wave. Her real run: the blow at 4.7 s shown (the group locked onto the
sea's crest), her peak 40.7° to port 4.0 s later; within 5° for good
32.1 s after the wave (her steady 2° list keeps her rolls a little
longer over 5°), and `rideOut` ends it "floated" at 244.8 s. The
reported peak is "about 52°" [WP-RW]; the inputs were not moved toward
it. Without the wind she peaks at 39.4°.

Each input at its range's ends (peak heel to port, measured without the
wind; the wind adds about 1.3° to each):

| Case                         | Peak  |
| ---------------------------- | ----- |
| Real (L 150 m, C_s 2π, 13 s) | 39.4° |
| L 75 m                       | 24.4° |
| L 200 m                      | 46.1° |
| C_s π                        | 24.4° |
| T 12 s                       | 37.0° |
| T 15 s                       | 44.1° |
| KG + 0.3 m                   | 40.5° |
| KG − 0.3 m                   | 38.5° |
| Without her soldiers         | 39.0° |
| Smaller wave (14 m)          | 6.7°  |
| From ahead                   | 0.0°  |

The peak grows with the impulse, less than linearly now (the relative
speed takes more of a bigger blow); KG barely moves it. Without her
soldiers she heels 40.1° (with the wind): the blow's half second is too
short for her stability to matter; her inertia sets the peak.

### The Queen Mary's crossovers

Every other ship in her wave (`maryCrossovers.test.ts`), peak heel:

| Ship                                               | Peak   | End                                    |
| -------------------------------------------------- | ------ | -------------------------------------- |
| Titanic, Olympic                                   | 22.6°  | floated                                |
| Lusitania                                          | 21.3°  | floated                                |
| Empress of Ireland                                 | 37.8°  | floated                                |
| Britannic                                          | 15.3°  | floated                                |
| Costa Concordia, Poseidon, Triumph                 | 35–37° | floated                                |
| Icon, Legend, Wonder                               | 7–11°  | floated                                |
| American Heritage                                  | 120°   | floated (past her beam ends, and back) |
| Atlantic Asphalt                                   | 19.6°  | floated                                |
| Normandie                                          | 41.5°  | floated                                |
| Andrea Doria                                       | 43.4°  | floated                                |
| Queen Elizabeth                                    | 40.2°  | floated                                |
| Storstad, Carpathia, Arizona, Endurance, Stockholm | 0–1°   | floated (the band passes over them)    |
| Edmund Fitzgerald                                  | 1.6°   | sank (her own hatches, 161 s)          |

No ship rolls round: the test holds every one under 150°. The Queen
Mary floats in every open-sea wreck, sinks in the Poseidon's (its rule),
and settles onto the floor in the Heritage's, the Normandie's, the
Arizona's and the Queen Elizabeth's.

### The Stockholm and the Doria's crossovers

The blow (R7, `sim/__tests__/stockholm.test.ts`): the ram model on the
two real specs (the Stockholm at 18.5 knots, 56°, the Doria at 21.8)
crushes the Stockholm's bow 12.9 m and holes the Doria 227 m², 48.7 m² of
it under the water, 27 m long, 4.2–18.2 m over her keel, dragged aft into
the boiler and generator rooms (the Doria stopped: 167 m², 54 m² under
the water, into her tanks). The measured V is 123 m², about 24 m² under
the water: the model's hole is about twice it, so her real night uses the
V, never the model's hole (ram README, "The Doria's top and bottom
widths"). The Doria's `rammer` pins the crush and approach within ±10%.
Her crushed bow floods only her fore peak (the crush stops short of her
collision bulkhead, 15 m behind her stem), about 54 t: she floats
0.1° (about 0.3 m) by the head (history: 1.1 m and 4° to
starboard with about 75 ft of her bow crushed [Hal] [ADo]; her real list
came from her own trimming, which the sim does not play).

In her own default story (the Doria's night) the blow swaps
(`crossover`): the Doria strikes her, and she floats with about 2,500 t
aboard, level.

Crossovers (`sim/__tests__/doriaCrossovers.test.ts`, real runs,
portholes open; the tables are in its header):

- Every ship in the Doria's night floats but the Lusitania (gone at 20
  min), the Fitzgerald (breaks, gone at 13 min) and the Endurance; the
  Icon class and the Wonder at 14–15°, the Poseidon at 11°.
- The Doria in other wrecks: sinks in the Lusitania's (297 min, at rest
  76°) and the Endurance's; capsizes in the Poseidon's; aground in the
  Concordia's (65°), the Heritage's, the Normandie's and the Arizona's;
  floats in the rest (in the Titanic's at 40° with 16,000 t aboard).
- The Stockholm in each wreck: a 1940s motor liner with her bulkheads to
  her Main Deck, she sinks from most holes under the water (the
  Titanic's, the Lusitania's, the Fitzgerald's, the Carpathia's, the
  Concordia's, the Poseidon's and the Endurance's); she floats in the
  Olympic's, the Empress's, the Britannic's, the Triumph's and the
  Normandie's; aground in the Heritage's and the Arizona's.

### The Vasa's calibration

Nothing tuned to the story: her inputs are the ranges' middles, her GM
the value her mass estimate gives, and her heel comes only from the
wind's moment against her own stability (`vasa.test.ts`, the sims
lane). The 30 men's test (2.4 t moved 4 m off her centre line, calm):
1.51° at rest, 1.86° at the first swing.

Her real afternoon: in the breeze she settles at 3.0° to port. The first
gust (t 30, 3:45:00 PM) leans her to 7.8° (t 45) and she comes back by
herself (3.1° by t 80). The second (t 90, 3:46:00 PM) leans her past
12° at t 100; the sea reaches her lower gunports' sills and pours in at
t 104 (14 s after the gust began, 15.9° heel, 3:46:14 PM); she is at 65°
by t 120 and on her beam ends from about t 145, and sinks at t 242.6
(3:48:33 PM, 2 min 33 s after the second gust). She settles upright on
the floor. The history: "she heeled over" in a gust, came back, and the
next leaned her until water came in at her lower ports; she sank
"within minutes" [WP] [VM-ACC].

Her What ifs (peak heel after the second gust):

| What if                | End     | Peak  |
| ---------------------- | ------- | ----- |
| Real                   | sank    | 81°   |
| Gunports shut          | floated | 16.9° |
| More ballast (150 t)   | floated | 5.0°  |
| No gusts               | floated | 3.0°  |
| Shut and more ballast  | floated | 5.0°  |
| More ballast, no gusts | floated | 1.0°  |

Each input at its range's ends (the rest as they are; when water first
comes aboard, and her heel then):

| Case               | End     | Gust 1 | Gust 2 | Water at      | Sank at |
| ------------------ | ------- | ------ | ------ | ------------- | ------- |
| Real               | sank    | 7.8°   | 81°    | t 104 (15.9°) | t 243   |
| GM 0.2 m           | sank    | 81°    |        | t 51 (14.1°)  | t 197   |
| GM 0.45 m          | floated | 5.2°   | 10.0°  |               |         |
| Sails 500 m²       | floated | 6.6°   | 13.7°  | t 108 (13.7°) |         |
| Sails 700 m²       | sank    | 9.2°   | 84°    | t 102 (16.7°) | t 238   |
| C_d 1.0            | floated | 6.4°   | 13.2°  |               |         |
| C_d 1.4            | sank    | 9.4°   | 84°    | t 102 (17.1°) | t 238   |
| Breeze 3 m/s       | sank    | 8.1°   | 82°    | t 104 (16.0°) | t 242   |
| Breeze 5 m/s       | sank    | 7.5°   | 81°    | t 103 (15.0°) | t 243   |
| Second gust 5 m/s  | floated | 3.0°   | 5.1°   |               |         |
| Second gust 10 m/s | sank    | 14.7°  | 88°    | t 47 (14.1°)  | t 231   |
| Lower sills 1.0 m  | sank    | 7.8°   | 83°    | t 102 (14.3°) | t 239   |
| Lower sills 1.4 m  | sank    | 7.8°   | 58°    | t 106 (16.6°) | t 253   |

(The first gust is 0.75 of the second in the gust rows. With the second
at 10 m/s, the first, 7.5 m/s, is enough.) She is close to the edge at
her real inputs: a 20% smaller sail area, a lower C_d, a GM of 0.45 m
or a second gust under about 6 m/s and she rides it out; the breeze and
the sill height barely move it. That is the history's point (and the
inquest's): a ship this tender sank in a light wind. Her outcome at the
middles is the physics', not a target.

### The Vasa's crossovers

The Vasa in another wreck (`vasaCrossovers.test.ts`): one open hold, so
any hole sinks her: she sinks in every open-sea wreck, settles onto the
floor in the Heritage's, the Normandie's, the Arizona's and the Queen
Elizabeth's, rolls past her beam ends in the Poseidon's wave and the
Queen Mary's blow, and in the Carnival Triumph's days the list's weight
(about 18 t at 4 m, scaled by her displacement) leans her past her lower
gunports and she sinks (`triumphCrossovers.test.ts` keeps her out of its
"every ship lists a little" table).

Every other ship in her afternoon sets no sails: the hull share of her
windage, scaled by theirs (126–19,500 m²), with her gusts and cos². All
float on to the shelter (ten minutes after the second gust) within 2° of
upright.

### The Lexington's calibration

Two inputs are calibrated, each inside its range: her GM (2.2 m, low in
2–3 m) with her wings' permeability (0.6, high in 0.4–0.6), so the
aerial torpedoes list her as the damage report says (6–7°), and the oil
her crew moved (375 t), so she is level when it says. A third input
sets when she sinks: the escort's third torpedo's time. No source gives
the times (the damage report: two hits to port "with little visible
effect", then one to starboard; sunk "about 2000"); ours are 7:15, 7:20
and 7:46 PM. A fourth is how fast her magazines flooded: the report says
the after ones were flooded and doubts the forward ones, and gives no
time or rate (ours: 4 PM, 0.2 m² aft and 0.05 m² forward,
`LEX_MAGAZINE_FLOOD`), calibrated to its attitude before the escort
fired. What the physics decides is how she lies and how she goes
(`lexington.test.ts`, the sims lane).

Her real day: the torpedoes list her 6.95° to port about a minute after
the hits (the history: 6–7° [WDR]); about 720 t of sea water in her port
wings. The oil (less than that water, about 6% of her fuel: the
starboard sluice tanks had room for it) brings her under 1.5° by about
12:23 PM and to 0.0° at 12:40, and she stays level until her magazines
flood at 4 PM. Her blasts open nothing under her waterline. Her boats
from 5:07 to 5:45 PM. With her magazines and the spaces the blasts tore
open filling, she lies 1.1° to port and level fore and aft at 5:27 PM,
and 1.6° to port and 0.15° by the head with 8,300 t aboard at 7:15 PM
(the report: "still nearly on an even keel with a small list to port
and a small trim down by the head" [WDR]). The escort's torpedoes take
what she has left: her bow goes under at 7:47 PM and she sinks at
7:52:02 PM (history: 7:52 PM [WP], 7:56 in her log [LOG]), bow first,
pitching about 68° and rolling up to about 31° on her way down, and
lands upright (roll 0.1°, pitch 2.9°).

The history says she went down "on an even keel"; the plunge is the
physics' own, and it is honest: by the end her reserve buoyancy is
nearly gone, so she loses her stability fore and aft, and the spaces
forward are the ones already full (the blasts tore the bulkheads round
the gasoline tanks and the forward magazines). In 1.61.0, with dry
magazines, she rolled to about 140° on the way down; the
magazines aft, low and on her centreline, steady her. Two torpedoes
alone sink her within seconds of the three (7:52:04 PM), one by 9:54 PM:
her flooded magazines leave her very little to spare, so the third only
settles where. The oil's moment is a fixed roll torque whatever her
pose (`body.ts`).

Her list after the hits, at the ends of her GM and wing permeability:

| GM    | 0.4   | 0.5   | 0.6   |
| ----- | ----- | ----- | ----- |
| 2.2 m | 4.53° | 5.74° | 6.95° |
| 2.6 m | 3.76° | 4.70° | 5.63° |
| 2.9 m | 3.34° | 4.13° | 4.91° |

The torpedo holes barely matter: 6, 10 and 15 m² give 6.69°, 6.95° and
7.34° (the wings fill either way). Her sinking: the escort's holes at
10, 15 and 20 m² sink her at 7:53:12, 7:52:26 and 7:52:06 PM; her
bulkheads' tops 0.5 m lower or higher at 7:50:32 and 7:53:54 PM (both
measured in 1.61.0, before her magazines flooded).

Her What ifs:

| What if               | End     | What happens                                                           |
| --------------------- | ------- | ---------------------------------------------------------------------- |
| Real                  | sank    | 6.95° list, level by 12:40, five blasts, boats, sinks 7:52 PM          |
| Fuel lines emptied    | floated | the same list and levelling; no blasts; steady, with the fleet at 1:50 |
| Only the bombs        | floated | no list, almost no water; with the fleet at 1:50                       |
| Not sunk that evening | floated | her blasts and the boats; afloat at midnight, 2.3° to port, filling    |

With the fuel lines emptied or no torpedoes there is no vapour, so no
blasts, no abandon and no escort's torpedoes (`airstrikeRun`); she
keeps her way. Not sunk that evening, her blasts open only the one hole
above her waterline and two bulkheads, and her flooded magazines go on
filling slowly: she floats on to midnight (the sim cannot say
whether the fires would have finished her). No What if was tuned to
save her.

### The Lexington's crossovers

The Lexington in another wreck (`lexingtonCrossovers.test.ts`): a big,
stiff ship with deep side protection, she floats in most stories (the
Normandie's fire lists her 23°, the Queen Elizabeth's and the Queen
Mary's 22°); the Poseidon's wave and the Endurance's ice sink her, and
she settles on the floor in the Heritage's and the Arizona's harbours.
In every story but her own her bulkheads reach her hangar deck, as she
was built (`compartmentsIntact`, 1.62; her own story's second-deck tops
are her own wreck's, her blasts having opened the decks above): the
Carpathia's three torpedoes, which sank her over second-deck tops, now
flood one space and her port wings (about 6,900 t) and she floats on.
Her own day's oil (`muster.ownList`), torn bulkheads (`kind: "damage"`)
and flooded magazines (`from: "flood"`) stay hers.

Every other ship in her day takes the story's two aerial torpedoes and
the 3:25 blast's hole (moved to the same share of her length), the
scripted blasts, and the escort's three torpedoes at evening; no ship
moves oil to level herself. Within the attack's half hour the
Lusitania, the Fitzgerald, the Carpathia, the Stockholm and the Vasa
sink; the Heritage at 12:04 PM, the Empress at 1:09, the Doria at 1:47,
the Arizona at 3:29 and the Endurance at 4:13. The rest last the
afternoon and sink to the escort's torpedoes: the Storstad at 7:22 PM,
the Titanic and the Olympic at 8:16, the Queen Mary at 8:27, the
Icon-class sisters at 9:50 and the Poseidon at 10:49.
The Britannic, the Concordia, the Carnival Triumph, the Wonder, the
Atlantic Asphalt, the Normandie and the Queen Elizabeth float to
midnight. The blasts are scripted events for every ship (the builder's
choice, R14: no ship's own gasoline tanks are looked for).

### The Felicity Ace's calibration

How much water got into her, and where, was never published: her manager
said she lost stability from the fire's damage to her structure and the
rough seas [ML]. So two quantities are ours, chosen together so she lies
about 45° to starboard near 9:00 AM on 1 March, as the reports say [WP]:
the cooling water that stayed aboard (510 t) and her four openings (2 m²
each, just over her waterline). No rule lists her or tips her over
(`felicity.test.ts`, the sims lane).

| Moment                     | The run                         | History                                                 |
| -------------------------- | ------------------------------- | ------------------------------------------------------- |
| Until the tugs cool her    | level, dry                      | burning, adrift                                         |
| After the cooling (Day 10) | 4.6° to starboard, 511 t aboard | stable, under tow, 25 February [ME2]; no list published |
| Her first opening (08:40)  | the sea at its sill, 4.6°       | rough seas on 1 March [ML]                              |
| 45° to starboard           | 9:02 AM                         | "listed to starboard", 45°, about 9:00 AM [WP]          |
| Furthest over              | 69° at 9:16 AM                  | "capsized" [WP]                                         |
| Gone                       | 9:20 AM, stern first            | sank that morning; the minute is not published          |

**How it goes.** At 4.6° her openings' sills are a little under the sea
and her lower holds begin to take it in, on deck 4 first. Deck 4 lies
flat and wide, the water runs to her low side, and her freeboard deck's
edge is under within minutes; from there the sea comes onto her open car
decks. Her engine room and steering gear fill first, so once she is over
past 65° her stern goes down and she slides under stern first, nearly on
end. The sources do not say how she went under; that is the model's.
She lands upright on the floor (the falling-body rule).

**How sure.** What else she could have been (45° at / gone at):

| Change                               | Result                         |
| ------------------------------------ | ------------------------------ |
| GM 0.3 m more / 0.3 m less           | 9:04, 9:21 / 9:00, 9:19        |
| Openings 1 m² / 4 m² each            | 9:03, 9:22 / 9:01, 9:20        |
| Cooling water 0.7 to 4 times as much | 9:02, 9:20 or 9:21             |
| Cooling water 0.6 times or less      | she floats on, 3° or less over |
| No cooling water                     | she floats on, level           |

The last two lines are the sim's flat sea: under about 3° of list her
openings stay dry, where the real rough seas would have washed into
them. So in this game the cooling water and the openings sink her
together, and neither does alone.

Her centre-line gaps must stay under about 20 m²: more, and one step
overshoots a film of water a few millimetres deep and makes water from
nothing (a test holds the water aboard to what was poured).

Her What ifs, none tuned to save her:

| What if               | End     | What happens                                                                                                 |
| --------------------- | ------- | ------------------------------------------------------------------------------------------------------------ |
| Real                  | sank    | 4.6° from the cooling, 45° at 9:02 AM, gone at 9:20                                                          |
| Calm seas on the tow  | floated | no openings; 4.6° over at 9:05 AM on 1 March, still under tow for the lee of Faial (no claim what came next) |
| The fire never starts | floated | no water, no list; Davisville, Rhode Island, on Day 6, 21 February (about 2,000 nm at about 17 knots: ours)  |

### The Felicity Ace's crossovers

The Felicity Ace in another wreck (`felicityCrossovers.test.ts`): her low
freeboard deck and open car decks let her down. She sinks in the stories
that open two or more of her lower spaces: the Titanic's (12:29 AM), the
Lusitania's (keel up), the Carpathia's, the Britannic's, the Fitzgerald's
storm, the Concordia's, the Poseidon's wave (within minutes), the
Endurance's ice, the Andrea Doria's and the Lexington's. She floats in
the Empress's, the Triumph's, the Normandie's, the Queen Elizabeth's and
Mary's, and the Vasa's, and settles on the harbour floor in the
Heritage's and the Arizona's. In the Olympic's she is 30° over and still
filling when that story's shelter ends the run, so she counts as afloat.

Every other ship in her story takes the same cooling water (by her own
deck area) and four openings just over her own waterline. Most carry on
afloat with a small list, the Wonder at 18°. The Stockholm sinks at 8:53
AM on 1 March, the American Heritage rolls right over and sinks at 9:01,
the Poseidon at 12:52 PM, and the Icon-class sisters, filling slowly all
day, at 2:39 PM: the run goes on to 3:52 PM (`endS`) so that it shows.

### The $1 Yacht's calibration

One number is tuned: her leaks' size, 0.042 m² each (0.17 m² in all, a hole
about 46 cm across), which puts her under in three to four minutes, as her
spec asks (R3). The video is edited, so her real time is not known beyond
"within the first few minutes" [TIME]. No rule lists her, trims her or sinks
her (`winterhaven.test.ts`, the sims lane).

| Shown time | The run                                                                          |
| ---------- | -------------------------------------------------------------------------------- |
| 0:00       | afloat, 2.6° to starboard, level                                                 |
| 1:00       | 4.3° by the stern, 16 t aboard                                                   |
| 2:00       | 8° by the stern, 3.4° to starboard, 35 t aboard                                  |
| 2:20       | 14°, her after deck going under, the lake coming in at the hatch and the windows |
| 2:30       | 25°, 14° to starboard                                                            |
| 3:01       | her stern on the lake floor, her bow in the air, 49°                             |
| 3:50       | her bow goes under                                                               |
| 3:51       | gone (`sank`), her bow lands a moment later                                      |
| 4:16       | at rest, upright and level, 10.7 m down                                          |

Her What ifs: the middle 4:23, level at first; the front 5:29, bow down; no
leaks, she sits there until she is tied to the rock ledge at 40 minutes;
plugged, dry, across the lake at about 5 knots by 2:15.

**How sure.** When she is gone (3:51 as she is):

| Change                                 | Gone at     | Most list before |
| -------------------------------------- | ----------- | ---------------- |
| Leaks half / twice the size            | 5:29 / 2:58 | 16° / 15°        |
| Gear on her centre line / twice as far | 4:02 / 3:31 | 0° / 26°         |
| KG 0.2 m lower / higher                | 3:51 / 3:49 | 11° / 24°        |
| Bulkhead gaps half / twice the size    | 4:06 / 3:45 | 15° / 15°        |
| Slow step 0.1 s / 0.5 s                | 3:51 / 3:51 | 16° / 16°        |

### The $1 Yacht's crossovers

**Her in another wreck** (`winterhavenCrossovers.test.ts`): a hole made in a
liner swallows her. She sinks in all but four: the Triumph's days adrift and
the Felicity Ace's (nothing there floods her), the Queen Mary's wave, which
she rides, and the Vasa's gusts (she has no sails). She goes in 27 s in the
Poseidon's wave, keel up, and lasts hours of story in the Normandie's.

**Another ship in her quarry.** Every guest sinks (1.67.1; before, 15 of the
26 floated on the yacht's leaks alone, all aft of their bulkheads). Four
rules, all ours, in `ships/quarry.ts` and `ships/crossover.ts`: the yacht's
leaks grow with the guest's skin; every other room has a leak of half that,
by its share of her length, and so has the space over each tween deck, both
sides; 2% of her upperworks' side is old windows; and she is stripped bare
(permeability 0.97 at least) with no trapped air. Without the last the light
Normandie and Queen Elizabeth fill to the brim and hover. Most go stern
first. The Endurance is gone in 1:50, the Titanic in about 9 minutes (she
breaks in two), the Queen Mary in 15, the Queen Elizabeth in 16, the Wonder
last in 18. Plugged, they all float dry.

**"Just like"** (`storyReplay.ts`). A liner's middle goes up and down tens of
metres with her ends at the surface; a 17 m boat tied to it would hang in
the air over the sea or drop to the floor in one frame. So a small craft
(`smallCraft`) keeps the story's list, trim and times, stays by the surface
until the story's ship goes, then falls at no more than 5 m/s or twice the
story ship's own speed. A guest replaying the yacht's morning uses the rule
every ship does, with heights stretched to the bigger lake.

**Ram mode.** Any bow can put only a few MJ into 22 t (3.6 MJ at most, the
Lexington's), far under Minorsky's 32.7 MJ for a ship's steel. Her hull is
thin fibreglass, so she breaks by her own line (`ramHull`; ram README, "A
weak hull"): a big ship at full speed holes her under the water and she is
gone in one to three minutes; a slow or small one cracks her over the water
or just pushes her along. As the rammer she only ever bonks off.

### The Queen Anne's Revenge's calibration

`sandbar.ts` holds the rules; `__tests__/revenge.sim.test.ts` the results.
The bar is a round rise of the real sea floor (`rocks`), 7 m deep all round
it. `headway.ploughs` lets her keel touch it without ending her way: she
stops 7 m up the sand in 4.5 s. Her seams' area goes with the energy above
3 knots, which her timbers take whole.

| Run          | Ends    | Why                                           |
| ------------ | ------- | --------------------------------------------- |
| Real evening | aground | fills, swings off, settles, about 10° to port |
| High tide    | floated | the bar is deeper than she is                 |
| Slower       | floated | touches at 3 knots, no seam opens, hauled off |
| Steers clear | floated | goes through the channel beside it            |

**Guests.** The bar is as shallow for a guest as it was for her
(`sandbarFor`) and her seams grow with her skin: every ship ends aground.
**She in the others' wrecks:** 440 t of wood with one hold, so any hole a
liner's story brings sinks her in under two minutes; she floats where nothing
opens her (the Triumph, the Felicity Ace, the Queen Mary, the Vasa) and
through the two pier fires. At the American Heritage's wharf she rocks a hair
on the floor for hours and never tests as steady, so a sandbar ship keeps the
slow step at any wharf (`slowOnFloor`): five seconds to work out, not two
minutes.

## The Arabia's data and sources

The steamboat on the Missouri, 5 September 1856; sources in
`ships/arabia.ts`, design in
`docs/superpowers/specs/2026-12-29-shipwreck-arabia-design.md`.

**Known:** 171 by 29 feet, 54 over her wheels; wheels of 28 feet; about 5 mph
up the river; "two minutes" from the tree to the bottom; the water stopped
below her upper deck.

**Estimated (ours):** hull form, weight, KG and GM, deck heights, her rooms,
the river's 4.7 m, where the trunk went in and the size of the hole.

### The Arabia's calibration

`snag.ts` holds the rules; `__tests__/arabia.sim.test.ts` the results. The
tree stops her at 0.3 m/s². Her planks take a bump of up to 0.95 m/s whole;
over that the hole grows with v². She leans about 30° as the water runs to
her low side, then the bed sets her nearly upright.

| Run                   | Ends    | Why                                    |
| --------------------- | ------- | -------------------------------------- |
| Real evening          | aground | fills in minutes, sits on the bed      |
| Slow ahead            | floated | only bumps the tree and backs off      |
| Round the snag        | floated | never touches it                       |
| Walls across her hold | floated | one room fills, the others hold her up |

**Guests.** Iron and steel hulls ride over the tree and float. The little
wooden or plastic ones are holed: the Vasa and the $1 Yacht end on the bed,
the Queen Anne's Revenge goes under. **She in the others' wrecks:** a light,
open hull, so most holes sink her within five minutes; days adrift, a gust or
a car fire open nothing and she floats. In the Hawke's crash and the Queen
Elizabeth's fire she ends keel up on the floor.

## Pass criteria (enforced by `__tests__/`)

| Criterion                                           | Result                                                                                   |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Undamaged: floats at her draught ±0.1 m, trim ±0.2° | 9.82 m, trim 0.00° (list 1.4° to port from the TCG)                                      |
| Displacement within 3%, GM 0.6–2.5 m                | +0.1%, GM 0.80 m                                                                         |
| Breakup 2:05–2:25 AM                                | 2:14:01 AM (±5% strength: 2:12:06, 2:15:51)                                              |
| Break 35–45% of LBP from the stern, funnels 3–4     | x = −27.1 m, 39.5%                                                                       |
| Trim at the break 8°–25°                            | 10.8°                                                                                    |
| Stern under 2:10–2:30 AM                            | 2:15:52 AM                                                                               |
| List under 10° before the break                     | at most 1.5° (to port)                                                                   |
| What if 1–4 forward (every subset): afloat, whole   | all 15 float, steady by 12:30 AM                                                         |
| What if 5 forward: later than the real night        | sinks 2:52:48 AM (breaks 2:50:58)                                                        |
| What if 7 forward: sooner                           | sinks 1:12:23 AM                                                                         |
| Every single compartment, first 1–8, mixed sets     | float steady, or sink with every part on the floor                                       |
| Deterministic                                       | two runs deep-equal                                                                      |
| Whole real night `simulate`                         | about 0.8–1.2 s (test allows 3 s and logs it)                                            |
| `advance(8)`                                        | slowest call about 8.5 ms                                                                |
| Lusitania: displacement within 2%, GM 0.5–1.2 m     | 35,654 t (+0.0%), GM 0.84 m; Cb 0.610 at load                                            |
| Lusitania: list ≥ 12° by 2:15, at most 15–30°       | 21.7° at 2:15, at most 24.8°                                                             |
| Lusitania: down by the head from 2:12               | trim > 0 from 2:12 on (1.5° then)                                                        |
| Lusitania: bow on the floor, stern in the air       | bow lands 2:27:25 PM, trim 26°                                                           |
| Lusitania: gone at 2:25–2:32 PM (real 2:28)         | 2:28:05 PM, no breakup                                                                   |
| Lusitania: at rest on her starboard side (≥ 45°)    | 75° (she goes under at 59°; the survey's rule)                                           |
| Titanic What-ifs as 1.0                             | 83 checked frame by frame against e5fd6da4: same                                         |
| Lusitania: explosion within 30 s                    | 8 s                                                                                      |
| Lusitania What-if: 12 spots × portholes open/shut   | all finite, all float steady or rest on the floor                                        |
| Lusitania portholes shut at the real spot           | floats (open: sinks at 2:28:05 PM)                                                       |
| Lusitania real afternoon `simulate`                 | about 0.5–0.9 s (the Titanic's 3 s budget)                                               |
| Lusitania tracks as 1.1                             | 3 runs, every 50th frame to 1e-9: same                                                   |
| Storm field: 4σ of a 6 h record                     | within 5% of Hs at three places                                                          |
| Fresh water: same mass floats deeper                | 1025/1000 by volume                                                                      |
| Box laker: calmer ships less, worse more            | < 0.5×, > 1.5× the real storm's water in 30 min                                          |
| Box laker: a hatch fails under its head of water    | `hatch-fails`, then > 5× the inflow                                                      |
| Box in 120 m: bow upright, stern upside down        | bow 0°, stern 180°, 5 m apart, none in the floor                                         |
| Fitzgerald: LOA, beam, depth, displacement, GM      | 222.2 m, 22.86 m, 11.89 m; 34,750 t, 3.80 m                                              |
| Fitzgerald: freeboard 3.2–3.8 m, cargo 26,535 t     | 3.56 m; 26,535 t (41.1/15.5/43.4% by hold)                                               |
| Fitzgerald: starboard list 1–8° at 5:30 PM (R14)    | 5.0° (topside alone: 0.0°)                                                               |
| Fitzgerald: water rising, afloat at 7:10            | 754 / 1,349 / 1,795 / 2,031+ t at 4:30–7:10                                              |
| Fitzgerald: storm's water over her deck, by 7:00    | 490 m³ (her holds'); the graze the tanks'                                                |
| Fitzgerald: still water, all damage: afloat 9:00 PM | floats, 1,568 t, list 6.0°                                                               |
| Fitzgerald: sisters' time inside 7:00–7:15 PM (R15) | 7:11:55 PM (re-locked); the table above                                                  |
| Fitzgerald: still water sinks nothing by 9:00 PM    | floats, no cover fails                                                                   |
| Fitzgerald: a cover fails, bow under 7:10–7:25      | first cover 7:11:37 PM, bow under 7:12:03 PM                                             |
| Fitzgerald: bow lands ≤ 3 min, stern top ≥ −5 m     | 7:12:44 PM (41 s), house +2.6 m, hull +0.8 m                                             |
| Fitzgerald: stern under ≤ 5 s after the bow lands   | 1.7 s                                                                                    |
| Fitzgerald: breaks after the bow lands              | as it strikes, x = 17.9 m, before the stern lands                                        |
| Fitzgerald: stern rolls in the water (R10)          | 180° as it first touches; 0° more on the floor                                           |
| Fitzgerald: rests                                   | bow 0.1°, stern 180°; sections 35 m apart                                                |
| Green water: on and off her deck in seconds         | a 4.2 m swell: yes; still water, a 1 m sea: none                                         |
| Fitzgerald: funnel stays; dive in real time (R11)   | no `funnel-falls`; shown t = real t                                                      |
| Fitzgerald ride: pitch ≤ 6°, roll ≤ 10°             | at most 2.0°, 0.6°                                                                       |
| Fitzgerald What-if: 24 runs                         | all finite, inside endT; no damage sinks later                                           |
| Fitzgerald: real spots = real run; none + calmer    | identical tracks; she reaches Whitefish Bay                                              |
| Carpathia: LOA, LBP, beam; displacement, GM         | 170.08, 164.59, 19.66 m; 18,509 t (+0.0%), 1.14 m                                        |
| Carpathia: hits at 0, 8 and 5,700 s, port side      | `torpedo-hit` 2 at 8 s, 3 at 5,700 s (10:50 AM)                                          |
| Carpathia: list to port 0.5–10° at 9:25, ≤ 15°      | 3.6° at 9:25 (1.0° by 10:50); at most 9.7° (15 s)                                        |
| Carpathia: down by the head 9:25–10:50              | 0.82° at 9:25, 1.02° at 10:50                                                            |
| Carpathia: afloat at 10:50, forecastle edge out     | sinkage 12.38 m (from 8.00), 11,387 t aboard                                             |
| Carpathia: stern under 10:55–11:50 AM               | 11:02:48 AM (6,468 s)                                                                    |
| Carpathia: bow first, stern last (the photograph)   | bow down 57° at stern-under; met under R20 (≤ 0.8° by the stern, 8 min 14 s)             |
| Carpathia: her way down is seen (R22)               | 31 s stern-under to rest in real time; stern ≤ 12.2 m/s; stern lands 16 s after the bow  |
| Carpathia: no breakup afloat; rests upright to port | none; roll −4.0°, pitch +4.3°, lowest −167.1 m                                           |
| Carpathia: without the third torpedo                | sinks later, 11:15:51 AM; all nine single hits float                                     |
| Carpathia What-if: 97 runs (sims lane)              | all finite, inside `END_T`; 3+ hits ≤ the first two                                      |
| Carpathia real morning `simulate`                   | about 0.45 s (the test allows 4.5 s)                                                     |
| Britannic: LOA, beam; displacement, GM              | 269.1 m, 28.65 m; 52,653 t (+0.0%), 0.80 m                                               |
| Britannic: explosion at the mine                    | 8:12:01 AM (1 s)                                                                         |
| Britannic: added list ≥ 2° by 8:30, growing to 8:55 | not met (−0.7°, −0.9°): `it.failing`, Known limits                                       |
| Britannic: adds 8–30° of list before the bow lands  | 25.0° (as the bow strikes, 9:03:55)                                                      |
| Britannic: down by the head from 8:17 AM            | yes (1.5° at 8:17, 3.4° at 8:27)                                                         |
| Britannic: E-deck portholes under 10–22 min         | 12:28 after the mine (real about 15)                                                     |
| Britannic: bow lands before the stern is under      | bow 9:03:55, stern 9:06:01 (up then)                                                     |
| Britannic: gone in 45–65 min (real 55), whole       | 54:01 (9:06:01 AM); girder peak 0.97                                                     |
| Britannic: rests on her starboard side (≥ 60°)      | 89.9°                                                                                    |
| Britannic: funnels fall one after another           | 9:00:26, 9:02:33, 9:03:29 (dummy 9:04:05)                                                |
| Britannic What-if: 8 toggle combinations            | all finite, in endT; any one fixed: later                                                |
| Britannic: a mine in a boiler room's double skin    | floats steady (each of the six)                                                          |
| Concordia: LOA, LBP, beam; displacement, GM         | 290.2, 247.4, 35.5 m; 56,764 t (+0.3%), 2.27 m                                           |
| Concordia: WTC 5, 6 full 2–6, 4–12 min              | 2.8, 8.0 min (level with the sea)                                                        |
| Concordia: WTC 4, 7 full 30–50 min                  | 32.5, 45.3 min (95% under deck 0)                                                        |
| Concordia: lights out 30–90 s, then emergency light | 58 s (real 51); 0.25 after                                                               |
| Concordia: port first (≤ 5°), starboard by 22:20    | at most 4.8° to port (21:55); over at 22:13; 5.0° at 22:20, never back                   |
| Concordia: 10° ± 4 at 22:30                         | 8.5°                                                                                     |
| Concordia: down by the stern from 10 min            | 0.9° at 10 min, 1.6° at the touch                                                        |
| Concordia: touches aft 48–62 min, 12–35 m, 12–25°   | 54.4 min (22:39:32), x −56.7 m, 14.6 m, 12.9°                                            |
| Concordia: aground; 65° ± 2 at 00:30–01:00          | `aground` 22:39:32; 65.0° at 00:41:00 (shown 20.3 min later)                             |
| Concordia: rest: heading 180–220°, ≤ 150 m from fix | 199.4°, 95 m                                                                             |
| Concordia: lowest point at rest 20–32 m (spec)      | 14.6 m: PROPOSED 12–32 (the rule seats her where she touched; calibration)               |
| Concordia: port shell and ⅓ of the houses out       | yes                                                                                      |
| Concordia: no breakup, no stern-under; `aground`    | yes; 21,400 t aboard at the touch, 21,406 t at rest                                      |
| Concordia: real night `simulate`                    | about 0.5 s (15 s before the floor speed-ups); to sea 8 s                                |
| Concordia What-if: 45 tests (sims lane)             | every single and pair floats; 4–6, 5–7, 6–8 float; real five to sea sinks                |
| Poseidon: LOA, LBP, beam; displacement, GM          | 305, 265, 36.0 m; 57,946 t (+0.8%), 2.0 m                                                |
| Poseidon: roll ≥ 90° by 15 s, ≥ 150° by 25 s        | yes (190° at 25 s); `capsized` once                                                      |
| Poseidon: lights out 3–20 s, then emergency light   | 9.4 s; 0.25 after                                                                        |
| Poseidon: keel up 165–195° ≥ 20 real min            | 44.5 min afloat; keel and propellers out 44.5 min; never under 170° from upright to rest |
| Poseidon: ballroom ≥ 90% within 5 real min          | 18 s (met by the box flood, a rule)                                                      |
| Poseidon: hull air ≥ 50% of her weight at 10 min    | 73%; her total air never rises, step to step                                             |
| Poseidon: under 35–60 real min, whole, `sank`       | 45.0 min; no breakup                                                                     |
| Poseidon: lands keel up (180 ± 10°) at 4,000 m      | 180.0°, keel up all the way (the keel-under and dive rules)                              |
| Poseidon: first frame to rest ≤ 15 shown min        | 10.3 min, inside `endS`                                                                  |
| Poseidon What-if: 33 runs (sims lane)               | all finite, inside `endS`; outcomes pinned per set (calibration table)                   |

## Known limits

- **A body falling onto a seabed reads the floor under its lowest point
  only** (`stepFall`, `touch`, `sternDown`): on a steep slope a point
  further upslope can sink into the floor before the lowest one lands.
  Afloat, the contact looks up each hull vertex; the hull's vertices are
  its section polygons' corners, so a narrow rock between them (under a
  flat bottom) is not felt.

- **The Concordia blown out to sea sinks by the stern, not over on her
  side.** With WTC 4–8 open in deep water [MIT §4.7.10]'s NAPA study has
  her capsize; ours lists to about 21° at 23:05, then the deck-0 spill
  floods her aft spaces and she goes down stern first (trim past 30°),
  standing on her stern in 147 m before she lands nearly upright (her
  `wreck` rule's 65° needs 10° of list as she lands). Outcome `sank`, as
  the spec asks; the capsize it expects is not what this model does.
- **The Concordia's rest is seated where she touched** (the rule), about
  15 m down, not at the 20–27 m the reports give after a night's settling.

- The list stays small (about 1–1.5° to port all night); her real list
  reached several degrees late on. In this model flooding to the sea's level
  does not take away enough stability to make her loll.
- Surge and sway are only G's own motion and a 0.02 m/s drift; no yaw while
  afloat. Waves (1.3) reach only the deck openings, which see them
  relative to her quasi-static ride (`waveRide.ts`); the ride is not fed
  back into buoyancy, the water inside or the girder. Buoyancy, the
  hull's side openings and the deck edges see the still sea.
- A wave group's envelope does not disperse; it is meant for the minutes
  around its time.
- After the break the two halves do not touch each other.
- On a seabed (1.9) the contact normal stays vertical and there is no sway:
  a slope cannot push her sideways or let her slide, and once her way is
  lost on the floor her earth x, y are held. The floor under a hull point
  is looked up at its x, y without the shift pitch and roll give it. The
  rest aground is a rule from the first touch to her rest; physics does
  not settle a heeled hull on rock.
- The rest on the floor is a rule either way: 1.0 eases a landed body
  upright (the Titanic), `wreck` lays her over to her survey's side (the
  Lusitania). Neither models the mud's give under a bilge.
- A hull held still on the floor while partly under can keep exchanging
  water between deeply submerged, nearly full cells (a 1.0 flooding
  behaviour: one fills to the brim, spills, refills). It then never logs
  `floating-steady` and runs fast steps to `END_T` (about 25 s of compute
  for a 200 m box). A sinking hull is not affected, and no Lusitania
  What-if does it (each one floats steady or sinks).
- The Fitzgerald's boarding seas are second-order crests against her
  quasi-static ride, with green water standing on her deck: no dynamic
  magnification (about 1.3 at most in her following sea), no bow
  swell-up, no impact of green water on the covers (only its static
  head), and the deck water's weight is not in her trim and list. Her
  deck is wet far less than the accounts ("heavy seas over the deck")
  suggest, and no topside damage of an honest size floods her tanks
  faster than her pumps (on the linear sea 682 m² of opening would be
  needed at the deck edge, 57 m² at a 5° list). So topside damage alone
  gives no list; the graze on Six Fathom Shoal in her real run (R14)
  gives the reported list (5.0° by 5:30 PM; 4.8° in still water). The
  graze is a reconstruction, not a finding: the USCG did not accept a
  grounding, and the cause is still argued.
- What sinks her is the three sisters: the graze lists and settles her,
  the covers let the storm's water into her holds, the sisters fail a
  cover at 7:11:37, and without them she reaches Whitefish Bay. Whether
  they do depends on the sea under them: of 7:06–7:18 every two minutes
  only 7:08, 7:12 and 7:16 sink her by 7:45 (a lull in the sea at the
  others; ruling R15 and the sensitivity table under "The Fitzgerald's
  calibration").
- Her storm's direction is the Anderson's wind (the sea over her
  starboard quarter); the hindcast's west-to-east waves would come more
  across her.
- She goes down within a minute of the first cover failing, in 41 s from
  bow under to the floor. As the bow strikes, her stern is just out of
  the water: the after house's top 2.6 m and her hull's top aft 0.8 m
  above the still water, and she is wholly under 1.7 s later (ruling R9;
  the USCG: "the submerged stern section"). The physics here decides it;
  nothing is tuned to hold the stern up.
- Her stern section lands about 6 s after the break: in the shallow lake
  the broken stern is already deep. So its capsize rule runs at 50°/s to
  be over before it lands (R10); her dive plays in real time (R11), so
  that is about 3.6 s on screen. It lies nearly in line with the bow (the
  wreck's lie 50° apart); measured as the survey did (ruling R8), between
  the sections with the torn middle (the 25 m either side of the break,
  `BREAK_DAMAGE_M`) between them, 35 m (real 52 m). Her break is at
  x = 17.9 m, near No. 10 hatch; the survey put the stern
  section's broken end near No. 18.
- The screen bulkheads are a weir at the tank top (their sluices), so
  the holds' water levels out in minutes; real sluices clogged with
  pellets would be slower.
- The Lusitania's forecastle goes under at 2:23 PM; some accounts have it
  awash within about six minutes of the hit. Her early trim here comes
  only from the water in her forward spaces; the way she still had (18
  knots, the bow down and the holes forward) would have driven water in
  faster than the still-water orifice law, and the sim has no ram
  pressure.
- The Lusitania's lights go out at 2:12 PM (4 m of water in her aftmost
  engine space, the 1.0 dynamo rule, reached early because of her list);
  the power failed at about 2:14 PM. Her steam and power failed as No. 1
  boiler room flooded and steam pressure fell, which the sim does not
  model.
- The Lusitania's porthole rows sit 1 m over her decks, and her decks
  below the Shelter deck are about 9 ft apart (estimates). Her plan says
  her portholes amidships are about 9 ft (F), 18 ft (E) and 26 ft (D)
  above the water line. Measured from the profile's load waterline that
  puts the E and F rows about 1.6 m higher than ours; measured from her
  7 May waterline, about 0.8 m. With rows 1.6 m higher she sinks in
  35 minutes at 0.025 m²/m, and in about 17 minutes only with about 80% of
  the ports open (0.05 m²/m) and GM 0.69 m. The decks and rows are kept as
  they are until her deck heights are measured too (the model draws
  them).
- The Lusitania's lower spaces under the bulkhead deck are whole
  compartments: water through an E-deck porthole goes straight into the
  compartment (or side bunker) under it, not onto E deck first.
- After the Carpathia's third torpedo she lies up to 0.8° by the stern for
  about eight minutes (10:50:13–10:58:26) while No. 5 hold fills and her
  forward holds begin to take No. 3's water, then goes down by the head
  (the sinking photograph shows her by the head; ruling R20 allows the
  dip). See "The Carpathia's calibration" for why no honest set found
  avoids it. Her end is near two edges: a little more settling
  before 10:50 and she sinks before the third torpedo; a shorter No. 5
  hold and her bow strikes the floor while her stern floats, which breaks
  her (as it does in the What-if without the third torpedo).
- Her bow strikes the 150 m floor as her stern goes under (she is 170 m
  long): her wreck's flattened bow (cunardshipwrecks.com) fits that, but
  the bow's collapse is not modelled (the spec's non-goal). Her stern then
  swings down about it at the water's pace (`pivotDrag`, R22): the mud's
  resistance to her ploughing stem, the water squeezed from under her as
  she nears the floor, and the ballast water in her (neutral in the sea,
  counted as steel by `STEEL_BUOYANCY`) are not modelled. Her stern's top
  still comes down at up to about 12 m/s: a hull pivoting on one end
  moves fastest at the other.
- She rests deep in the floor (her keel 11 m under it amidships, the
  screws hidden; "How deep she lies in the floor" under her data), from
  the plough rule; her stern's top is about 6 m shallower than the
  survey's 143 m.
- Her bulkhead positions and tops, her profile and her ballast condition
  are estimates (her general arrangement is not online): see "The
  Carpathia's data". The ending is sensitive to the draught and the coal
  doors (7.9 m: gone at 11:04; 8.0 m: 11:03; 8.1 m: 10:50, before the
  third torpedo).
- Her steady test has a second way (1.5, `STEADY_POSE_*` in `events.ts`):
  a torpedo in her forward peak fills a small, fine-ended space that
  trades water with the sea in a slow cycle (about 70 minutes), rocking
  her pitch by under 0.002° with rates just over the rate test's 1e-5
  rad/s, so the rate test never passes. A floating hull also counts as
  steady once her pose has stayed inside a box of 0.01° of pitch, 0.01°
  of roll and 1 cm of height for 600 s with the inflow, averaged, under
  `STEADY_INFLOW_M3S`. Only a ship whose U-boat comes back
  (`spec.torpedo.finisher`) uses it; every other ship keeps the rate test
  exactly. Every afloat What-if of hers now logs `floating-steady`: with
  the forward peak hit by 9:55 AM (11:00–11:12 AM after the return), and
  with the boiler room hit 1:18–2:00 PM (her coal bunkers' doors let water
  through for hours as she sinks by centimetres and rights herself;
  boiler room plus No. 3 at 1:47 PM, as the boiler room alone at 1:40).
  Two runs that were already steady log it earlier: No. 1 and No. 2 with
  the forward peak (10:11 and 10:22 AM before, 9:55 now). No outcome
  changed. `carpathiaWhatIf.test.ts` checks every afloat run logs it (by
  11:30 AM, or 2:30 PM with the boiler room hit).
- Her three torpedoes make the same hole. The third strikes the run of
  her hull aft, where it is narrower; its area is not reduced.
- The Britannic lists only from her 2 cm TCG until her last minutes
  (0.77° at 8:27 AM, at most 1.9°, against "a serious list to starboard"
  [WP]): her forward spaces are full breadth, so the water levels across
  them and flooding by the head stiffens her. Her roll to starboard
  (26° as the bow strikes, then onto her side) comes from 9:02 AM as her
  decks go under. What gave her real early list (water held on her
  starboard side in her E- and F-deck wards and cabins, the hole's side)
  needs water that stays on its side between decks, which the sim does
  not have. "A serious list" [WP] is unquantified; the sim's list stays
  small until the final capsize because her forward spaces flood full
  breadth; between-deck water held to starboard is not modelled (a
  follow-up). Her list tests measure the list the flooding adds (each
  frame's list less her dry list at 8:12): 25.0° at most before the bow
  lands (8–30°). From 8:12 to 8:50 the added list is negative (−0.4° at
  8:22, −0.7° at 8:30, −0.9° at 8:45): she rights herself from the TCG's heel
  as her low spaces fill.
- Task 2b tried between-deck cells (R21) and found the honest physics
  does not give a list that grows (`it.failing` in `realMorning.test.ts`
  holds the three tests R21 asks for; the sweeps and the prototype patch
  are kept outside the repository). With `tcg` 0, starboard and port
  wings in holds 1–3 (3–6 m in from the shell, the cabins' and wards'
  partitions; the Titanic's E deck had rooms against the shell on both
  sides, BOT report "Accommodation"), the hole into the starboard wing and
  the torn 2/3 bulkhead wing to wing, 0.5–4 m² across to the hold, and
  bands of wards inside the boiler rooms' inner skin (`span.toY`, 3–6 m,
  0.03–1 m²) fed by their own side's portholes, about 4,000 runs over the
  honest ranges of every value (hole, doors, tunnel, portholes, GM): she
  lists 2–5° to starboard in her first ten minutes (the hole's side
  floods first), and the filling holds take it back by about 8:35. By
  then every open porthole forward is under on both sides, so the held
  water evens out, and as her low spaces fill her GM rises, so no
  steady heeling moment grows her list. Her capsize side at about 9:00 is
  then set by a list of a few hundredths of a degree: often port. Narrow cross flow keeps the list longer but holds her spaces
  back (sunk at 9:20–10:40) and in most such runs her girder breaks just
  before her bow lands. Floors under the between-deck spaces (cells cut at
  F deck, so their water lies shallow on the deck) did not change this in the runs tried.
  So her starboard side and her capsize stay seeded by the 2 cm TCG
  until a source or a better model gives more.
- Her run for Kea barely matters here: with her way taken off by 8:18 (to
  fit the wreck's place, 1.5 nmi short of Kea [KD]) the ram head works
  only in her first minutes, and her engines stopped at the mine sink her
  2 s later (Cp 0.2–1.0 moves her by 9 s). The stronger effect R11 hoped
  for would need her to have run much faster for much longer, which the
  wreck's place rules out. No run that follows her profile reaches Kea
  (no `shelter`). The honest finding: her engines stopped change her
  sinking by seconds (Cp 0.2–1.0 moves it by at most 9 s); the strike to
  wreck distance wins over full speed for the nearest shore. The toggle
  stays; its test asks that engines stopped alone sinks her no sooner
  than the real run (1 s slack).
- Her girder (6.0 GN·m, the top of the honest range) clears her peak by
  3%: below about 5.8 GN·m she breaks just before her bow lands.
- Her capsize takes about 2 minutes (9:02–9:04); she "gradually
  capsized" from 9:00 to 9:07 [WP].

## The Tokio Express's data and sources

`ships/tokio.ts`, the toy spill of 13 February 1997. Sourced (the ids are
in that file's header): the date, about 20 miles off Land's End, Rotterdam
to New York, "60 degrees one way, then 40 degrees back", 62 containers
lost, one with 4,756,940 toy pieces, her length, beam, tonnage, speed.
Nothing says which side the wave struck, the hour, or how high it was.

Ours, and why:

- **The wave** (26 m over a 13 s group, on her starboard beam) is
  FITTED: its height and the blow's length were swept until her first roll
  came to 60° (61° here) and her roll back to 40° (42°). Nothing rolls her
  by rule; it is the Queen Mary's blow ("The blow").
- **Her draught, weight and `kg`**: a part-loaded box ship with a deck
  load, GM about 1.2 m. **`rollZeta` 0.07**: roll damping as a share of
  critical, since the default is a liner's with bilge keels; 3–8% is usual
  for a big box ship.
- **Her holds**: nine, with bulkheads to the upper deck (no plan was
  found). Nothing opens her hull in her own story.
- **Her boxes** (`lib/shipwreck/toys/`) are the scene's: their weight stays
  aboard in the sim (62 are about 1% of hers). They break loose once she
  leans past 38° (`LOOSE_DEG`), in any story, never on a timer.
- **"Extra-strong chains"** (`lashedSpec`) is the same run with the boxes
  held; **the smaller wave** is 11 m and does not reach 38°.

In the other stories she mostly floats; the Poseidon's wave turns her over
(`__tests__/tokio.test.ts`, sims lane, has every pairing).
