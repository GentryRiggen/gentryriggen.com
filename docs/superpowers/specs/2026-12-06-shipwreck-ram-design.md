# Shipwreck: ram mode (design)

## Why

Gentry's sons (about 6 and 8, on an iPad mini 6) asked to pick any ship in
the game and have it ram any other ("the Fitzgerald rams the Titanic").
The Olympic release (1.32.0) built the seam for this: a `"collision"`
cause, HMS Hawke as a rammer (`ShipSpec.rammer`, `lib/shipwreck/ram/`),
the Hawke crash as a wreck every ship can play, and "tap where the bow
hits" in What if. Ram mode generalises that seam. It does not build a
second one.

Goals:

- Any ship in the registry (and HMS Hawke) can ram any other ship.
- Honest physics: each rammer at her real service speed and real mass;
  the hole from the collision energy and from where her bow meets the
  target's hull (which compartments, how big, how high); the rammer
  crumples and floods too, and the sim decides whether either floats.
- Choose where her bow hits, on either side, with camera shots that frame
  either side.
- A run-in that lines up whatever the target's speed, a stopped target
  included.
- Two ships on screen at the iPad mini 6's frame rate.
- Plain words. The end card says which ship sank: one, both or neither.

Non-goals (follow-ups): ram mode in other seas (every story but the Hawke
crash); choosing the angle; a rammer that breaks in two drawn in two
parts; analytics for ram runs; ramming with full-detail rammer models.

Anti-goals: bending the realistic core (every existing story, real run
and crossover plays exactly as before); scripted outcomes (no rule makes
either ship sink or float); violence (it is an accident, nobody is hurt).

## Real collisions (sources)

| Collision                             | Facts used                                                                                                                                                                                                                                                                                             | Source                     |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------- |
| Olympic and HMS Hawke, 1911           | Hawke 7,350 t, about 17 kn (game's assumption), about 30° off the Olympic's course, struck her starboard quarter; Olympic 16 kn; two compartments flooded (the game's calibrated holes total 2.2 m²); Hawke's ram bow smashed, she survived                                                            | Olympic spec, [WP-H], [WB] |
| Stockholm and Andrea Doria, 1956      | Stockholm about 18 kn, Doria 21.8 kn, struck nearly at right angles on Doria's starboard side amidships; Stockholm's bow went in about 30 ft (9 m); about 40 ft of Stockholm's bow was crumpled and cut away; Doria (29,083 GRT) sank about 11 hours later, Stockholm (12,165 GRT) survived            | [WP-AD], [WP-St], [PBS-AD] |
| Storstad and Empress of Ireland, 1914 | Storstad, a collier loaded with about 10,400 t of coal, struck at about 10 kn, nearly square on, Empress almost stopped; the hole under water at least 350 ft² (32.5 m²), about 46 ft tall with 26 ft of it under water, about 14 ft wide; Empress sank in 14 minutes; Storstad survived, bow crumpled | [EOI], [WP-Ss], [PBS-EI]   |
| Minorsky's method (1959)              | energy absorbed in a collision against the volume of steel damaged: E (MJ) = 47.2 · R_T (m³) + 32.7; the struck ship's sway added mass 0.4 of her mass                                                                                                                                                 | [Min], [TRID-AM]           |

Sources:

- [WP-H] Wikipedia, "Olympic–Hawke collision".
- [WB] Wootton Bridge Historical, "Olympic": https://woottonbridgeiow.org.uk/olympic.php
- [WP-AD] Wikipedia, "SS Andrea Doria": https://en.wikipedia.org/wiki/SS_Andrea_Doria
- [WP-St] Wikipedia, "MS Stockholm (1946)": https://en.wikipedia.org/wiki/MS_Stockholm_(1946)
- [PBS-AD] PBS, Secrets of the Dead, the Doria's crossing: https://www.pbs.org/wnet/secrets/the-dorias-51st-crossing-from-italy-to-new-york/155
- [EOI] Wreck Commissioner's Inquiry, Empress of Ireland: https://www.titanicinquiry.org/eoi/eoirep-part4.php
- [WP-Ss] Wikipedia, "SS Storstad": https://en.wikipedia.org/wiki/SS_Storstad
- [PBS-EI] PBS, Lost Liners, Empress of Ireland: https://www.pbs.org/lostliners/empress.html
- [Min] V. U. Minorsky, "An analysis of ship collisions with reference to protection of nuclear power plants", J. Ship Research 3 (1959).
- [TRID-AM] "Equivalent added mass of ships in collisions" (on Minorsky's 0.4): https://trid.trb.org/View/5345

Each ship's service speed and displacement are sourced in her own spec
file (the builder adds `serviceSpeedKn` with its source).

## Approaches

1. **A rammer choice inside the collision story (chosen).** Ram mode is
   the Hawke crash with a different rammer. Choosing HMS Hawke plays the
   story exactly as now. Choosing a ship from the registry swaps the
   story's damage for holes worked out from the collision. The sea,
   light, words, camera shots, What if and shelter rules all exist for
   this story, so the new work is the physics, the rammer's own sim, her
   stand-in model, a port-side camera set and the words.
2. **A rammer over any story** (the Fitzgerald rams the Titanic in the
   North Atlantic at night). More dramatic, but every story's own cause
   (the storm's hatches, the wave's box flood, the rocks' grounding, the
   torpedo's run-in) and every caption, camera and effect switch on cause
   would need a ram branch. That is the realistic core being bent.
   Rejected for now; listed as a follow-up.
3. **A new top-level Ram button.** Gentry wants the title screen kept
   clean. Rejected.

## Rulings

R1. **Where.** Ram mode lives in the wreck tray. When the chosen wreck is
the collision story (the Olympic's "HMS Hawke" card, her own or as a
crossover), a "Who bumps into her?" row appears under the cards: one big
picture button per ship (her side picture from the title screen) plus HMS
Hawke. HMS Hawke is the default and plays the story as it is now (the
"Just like / Surprise" choice stays). Any other choice is ram mode, which
is always physics (the Just like / Surprise row hides). Buttons are at
least 64 px tall, two or three to a row on the iPad mini.

R2. **Her own ship can't ram herself.** Her own button is shown greyed
with "She can't bump into herself!". The save never keeps a rammer equal
to her ship (it falls back to HMS Hawke).

R3. **The Poseidon** may ram and be rammed (her model exists). Her button
carries the film-strip mark and says "a made-up ship from a film", as the
line-up does, and so do the end card and the first caption when she is
in it.

R4. **The sea.** Ram mode plays in the Hawke crash's waters: the Solent
off Cowes, 20 m deep, the afternoon light, Cowes Roads as shelter at 40
minutes. A ship that sinks in 20 m settles on the floor as the sim
already does. The dive (when merged) dives that wreck in the story's
water.

R5. **Speeds and masses.** Every ShipSpec gains `serviceSpeedKn`, sourced
in her file. The rammer comes in at her service speed (the Hawke: 17 kn,
the story's assumption). Masses are each ship's `displacementT` (the
Hawke's 7,350 t). The target keeps the story's 16 kn, or her service
speed if that is lower; a What-if toggle stops her (an Empress-style
collision).

R6. **The angle.** Ram mode strikes square on: 90° to the target's
course. The Hawke keeps her 30°. Choosing the angle is a follow-up.

R7. **The energy (Minorsky).** Normal closing speed `v_n = v_R · sin θ`
(the target's own way runs along her side). Effective masses: the
rammer's `m_R · (1 + 0.05)` (surge, ours: Minorsky's method neglects it,
studies use 0.02 to 0.07; surge only, as Minorsky: her own yaw is not
added); the target's `m_T · (1 + 0.4)` (sway, Minorsky) over `1 + r²/k²`
for her yaw (r the hit's distance from her `lcg`, k = 0.25 × her length,
ours), so a blow near her end gives way more. Energy lost: `E = ½ · μ ·
v_n²`, with `μ = m_R'·m_T' / (m_R' + m_T')`. Damaged steel: `R_T = (E −
32.7) / 47.2` (MJ, m³). Below 32.7 MJ nothing breaks: a dent, no hole,
nothing floods.

R8. **How far in.** The bow drives in along her line, decelerating evenly,
until the damaged steel equals `R_T`: the target's side shell over the
bow's swept footprint (R9), each of her decks in the bow's band over the
plan the bow sweeps through it, and each of the rammer's decks in that
band crushed over her bow's plan along the whole approach (Minorsky's
common collapse), times an effective plate thickness. The rammer's own
side plating is not counted (Minorsky counted neither). Depth into her at
a height is the distance along the bow's line × sin θ, less the bow's
front and her side's inset there, capped at her half-breadth there (a bow
never goes through and out the other side); past the cap the approach
goes on and only crushes the rammer's bow, so the whole energy is used
(at most 60 m past the first touch, ours; the share used is reported).
One constant (the effective thickness, 10.3 mm), fitted once against the
Doria (about 9 m) and checked against the Doria's hole, the Empress and
the Hawke. Every number in the file's header.

R9. **The hole.** The bow's swept footprint in her side: at each height,
the stretch along her side it covered from first touching her there to
the stop, sliding meanwhile at `|v_R cos θ − v_T|` (the blow normal to her
side doesn't change it) for the time the bow takes to go in (`2 ·
approach / v_R`), the slide capped at 30 m (ours). Heights the bow
reaches late slide less, so the hole tapers. At an angle the footprint is
oblique: each section is its width / sin θ along her side. Up and down:
from the rammer's forefoot to the top of her stem (a tall liner's bow
strikes high, a laker's low, the Hawke's ram deep), put on the target's
waterline (both float on the same sea), clipped to the target's keel and
sheer. Openings: each compartment the hole crosses takes the footprint
inside its length, as two openings, under her waterline and over it (the
sim samples an opening at a few heights); a wing compartment (`span`) at
the side takes the hole, and the room inside it opens too only when the
bow reaches past the wing's inner wall, with the hole cut in that flat,
upright wall. The sim floods them by its existing physics.

R10. **The rammer's damage.** Her bow crushes by the whole approach (her
overhang to the first touch plus the approach). Every compartment from
her stem aft to there opens at her bow: one opening per compartment, from
her forefoot to her waterline plus 2 m, the area her bow section there
(her collision bulkhead holds when the crush stops short of it). She runs
in her own sim, in the same sea, engines stopped after the blow, from her
speed along her course just after it: the two ships share the normal way
(a plastic blow between the effective masses) and she keeps her way along
the target's side (square on: her share of the shared way, not her
service speed and not 0), losing it with the story's half-life. The sim
decides whether she floats. The Hawke has no hull data: she crumples (as
now) and never sinks (she did not).

R11. **Calibration bands** (unit tests on the pure functions, with the
three real pairs as stand-in particulars in the test, sourced):
Stockholm into the Doria: `d` 6 to 12 m; her hole 8 to 25 m along her
side, wider at the top than the bottom, into her water. Storstad into the
Empress: the under-water hole 20 to 50 m². The Hawke into the Olympic
(her real 30°, 17 kn, 16 kn): against the real hole (about 15 × 10 ft,
13.9 m² [WB]), total area 7 to 42 m² (0.5 to 3 times), 1.5 to 8 m tall,
and the hole in `aft-peak` and/or `tunnel-2` only. The Olympic's real
story itself never uses this model: her calibrated holes stay.

R12. **Where she hits.** The default hit is the target's middle
compartment, starboard (the Doria and the Empress were both struck
amidships). The What if offers: the compartment chips as a single choice
("Tap where the Fitzgerald's bow hits"), a Left/Right side toggle (port
and starboard in the aria), and Steaming/Stopped for the target. Her bow
hits that compartment's middle. The ram What if is not saved (as a
crossover's What if is not).

R13. **The run-in.** Ram mode's rammer comes straight in at her speed on
her final course for the whole `approachS` (30 s), laid out back from the
hit point: the blow lands on time whatever the target's speed, stopped
included. The Hawke keeps her beside-then-turn path. `rammerPose` gets
the path as data (`path: "beside" | "straight"`), not a ship check.

R14. **After the blow.** The rammer's place and heading come from
`rammerPose` (recoil, swing, losing way). Her height, pitch and roll come
from her own sim track (so a flooded bow goes down by the head, and a
sinking rammer sinks to the floor). Her heel is her sim's, not the
Hawke's scripted heel. If her sim breaks her, the stand-in follows her
bow part (a two-part rammer is a follow-up).

R15. **Her model.** The rammer is drawn as a low-detail stand-in built
from her own ShipSpec: hull from her stations, her superstructure boxes,
funnels and masts, coloured from her chosen paint (hull, upperworks,
funnel and its top). A few thousand triangles, one draw call (two with
the high tier's reflection), mounted at every tier, its bow crushed by
`d` in the vertex shader as the Hawke's is. The Hawke keeps her model.

R16. **Two ships on screen.** A new `shipwreck-ram-hit` scene in
`e2e/perf.spec.ts` and `e2e/perf-budget.json` (the Titanic rammed by the
Fitzgerald). No other budget entry is loosened; the Ship Builder and
Plane Builder numbers are never touched.

R17. **Camera.** The Olympic's run-in and blow shots, mirrored for a
port-side hit (the side read from `rammer.side`), and widened in ram mode
to hold both ships during the straight run-in.

R18. **Words.** Captions from the two names: "The Fitzgerald steams
straight at the Titanic's right side", "Bump! The Fitzgerald's bow hits
her", "Water comes in", and the Hawke crash's words when the Hawke is the
rammer. Never "attack". The end card title says which sank: "Both ships
sank", "The Titanic sank", "The Fitzgerald sank, the Titanic stayed
afloat" (in plain words), "Both stayed afloat". It adds that it was an
accident and nobody was hurt, as the story already says.

R19. **The run.** A ram run has two sims: the target's (the run's track)
and the rammer's, stepped together by a runner wrapper as the story
replay wraps its inner runner. The end card waits for both.

R20. **The save.** `rammer?: ShipId | "hawke"` at the top level (missing:
the Hawke), kept across ships like `likeStory`, dropped when it equals
the ship. An optional field: no migration needed (as `likeStory` was
added). With the dive's v2 save, it goes on v2 the same way.

R21. **Analytics.** None new in this release (ram runs log as Hawke-crash
crossovers). A `rammer` enum on run events is a follow-up.

R22. **Release.** One minor release (1.34.0, or the next free minor when
the PR opens), changelog in plain words.

## The how, by part

- **Physics (`lib/shipwreck/ram/`):** `serviceSpeedKn` on every spec;
  `bow.ts` (a rammer's bow shape from her spec, the Hawke's from her
  particulars); `energy.ts` (R7, R8); `openings.ts` (`ramOpenings` R9,
  `crushOpenings` R10); `ramSpec.ts` (the target's run spec and the
  rammer's run spec for a choice); `RammerKind` widened to `ShipId |
"hawke"`; `rammerPose` straight path (R13). Tests: calibration bands
  (R11); every ordered pair of ships at the default hit runs in a sim test
  in `jest.sims.js` with sensible outcomes and no throw.
- **Run and UI:** the ram runner (R19); save (R20); the rammer row (R1–R3);
  the ram What if (R12); startRun wiring; words and end card (R18).
- **Scene:** the stand-in model (R15), her pose (R14), camera (R17),
  spray on either side, perf entry (R16).
- **Release:** rebase on the dive if merged; version, changelog; e2e: a
  ram run plays to its end card, port side and a stopped target in What
  if, the Hawke default unchanged.

## Left to the builder

The effective plate thickness and how it is fitted; the stand-in model's
detail; caption timings; the exact end card lines; the picker's layout.
Every number chosen goes in its file's header as a ruling.

What the builder chose (1.34.0; every other number is in the "Every
number chosen" table of `lib/shipwreck/ram/README.md`):

- **Effective plate thickness:** 10.3 mm (`EFFECTIVE_PLATE_M`,
  `energy.ts`), fitted once so the Stockholm drives 9.0 m into the Doria
  (band 6–12 m), then checked, unchanged, against the Doria's hole
  (24.2 m along her side, wider at the top), the Empress (42.5 m² under
  water, band 20–50) and the Hawke (24.4 m², band 7–42). The ram README's
  "Calibration" table has the results.
- **The stand-in model:** her own hull lofted at about 40 stations (closer
  at the ends), her deck, houses as lofted boxes, round funnels with black
  tops, masts: 1,500–1,900 triangles, one non-indexed geometry, one draw
  call (`model/rammerGeometry.ts`). Her bow crushed into a 2–8 m pile in
  the vertex shader. Perf: `shipwreck-ram-hit` in `e2e/perf-budget.json`.
- **Caption timings:** the run-in line ("The Fitzgerald steams straight at
  the Titanic's right side", or "The Titanic has stopped. ..." for a
  stopped target) from the run's start, 30 s before the blow
  (`RAM_APPROACH_S`), until 8 s before it (`RAM_LATE_S`), then "Oh no! The
  Fitzgerald can't stop in time!"; at the blow "Bump! The Fitzgerald's bow
  hits her." with what floods ("Water comes into two rooms.", "The hole is
  high up, above the water...", or "It only dents her side.").
- **End card lines** (`ramEndWords`, `story.ts`): the title "Both ships
  sank", "The Titanic sank", "The Fitzgerald sank, the Titanic stayed
  afloat" or "Both ships stayed afloat!"; a line for each ship (sank and
  how long after the bow hit her, settled onto the bottom with part of her
  above the water, or floated on with the water kept in her rooms); "It
  was an accident, and nobody was hurt."; the made-up note for the
  Poseidon; and "This never really happened" with the Olympic's real
  afternoon.
- **The picker's layout:** HMS Hawke then every ship by her side picture,
  three to a row (an iPad mini upright), five on a wide, short screen (an
  iPad mini on its side, so the tray fits under the title), at least 64 px
  tall (80 px on a big screen); her own ship greyed with "She can't bump
  into herself!".

## Follow-ups

Deferred from this release:

- **Ram mode in other seas:** every story but the Hawke crash (approach 2).
- **Choosing the angle:** ram mode always strikes square on (R6).
- **A two-part rammer:** a rammer her sim breaks is drawn whole, following
  her bow part (R14).
- **Analytics:** a `rammer` enum on run events (R21; ram runs log as
  Hawke-crash crossovers).
- **The Concordia's bulbous bow:** her real bulb is missing from her hull
  data, so her bow meets a side with her flared stem only.
- **The "never through" cap:** a bow is capped at her half-breadth, so a
  tall bow into the low Fitzgerald goes on crushing only itself. A real one
  would cut her in two or shove her aside. Three pairs (the Lusitania, the
  Concordia and the Poseidon into the Fitzgerald) stop at the 60 m
  `APPROACH_MAX_M` with 65%, 87% and 18% of the energy used.
- **The Britannic's paints on the stand-in:** her hospital band and the
  dazzle shapes are not drawn (dazzle shows its plain colour).
- **The rammer's recoil:** the Hawke's 20 m recoil off the side is used
  for every rammer, whatever her mass.
- **Stopped targets rarely sink:** honest (no headway, so no tear along her
  side, and a smaller hole), but a child may expect more.
- **The Doria's hole width:** no source found for its top and bottom
  widths ([WP-AD] has none); the 8–25 m band is ours.
- **Full-detail rammer models:** the rammer is a low-detail stand-in (R15).
