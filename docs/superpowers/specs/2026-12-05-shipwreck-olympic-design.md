# Shipwreck: the Olympic and the Hawke crash (design)

## Why

Gentry's sons (about 6 and 8, on an iPad mini 6) "would love the Olympic",
the Titanic's older sister. Every ship in Shipwreck is realistic, has a
story, works in What if and in the wreck picker (any ship in any wreck),
has a paint tray and can be walked, rooms included. The Olympic gets all
of that, and her story is the first in the game where the ship **survives**:
the HMS Hawke crash of 20 September 1911.

Goals:

- RMS Olympic as a full ship: spec, model, paints, walk and rooms, story,
  What if, crossovers both ways.
- Her story honest: the sim floods what really flooded, she settles a
  little by the stern, she does not sink, and the end card says she made it
  home.
- HMS Hawke as a simple, recognisable model that approaches and strikes,
  built so a later "ram mode" (any ship rams any ship) can reuse it.
- The cheapest ship yet: reuse the Titanic's hull, recipe, deck map and
  rooms, adding only her real, sourced differences.

Non-goals (follow-ups): ram mode itself; her 1918 ramming of U-103; an Isle
of Wight shore; the Hawke as a walkable or sinkable ship.

Anti-goals: violence (this is a collision story in plain words, nobody
hurt); a fake survival (the sim decides; no rule keeps her afloat);
breaking the Titanic, Britannic or any other ship's data or look.

## What she is (sources)

| Fact             | Value                                                                                                                                                                 | Source             |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Dimensions       | the Titanic's: 882 ft 9 in, beam 92 ft 6 in, draught about 34 ft 7 in                                                                                                 | [WP-class]         |
| Tonnage          | 45,324 GRT (Titanic 46,328: her extra enclosed space)                                                                                                                 | [WP-O]             |
| A deck promenade | open along its whole length; the Titanic's forward half was enclosed by a steel screen with sliding windows                                                           | [WP-O], [WP-class] |
| B deck           | a covered first-class promenade (scarcely used); on the Titanic that space became staterooms and the Café Parisien; the Olympic got cabins there in her 1912–13 refit | [WP-O]             |
| Boats, Sept 1911 | 20, as the Titanic                                                                                                                                                    | [WP-O]             |
| Centre propeller | four blades (the Titanic's three)                                                                                                                                     | [WP-class]         |
| 1911 paint       | White Star: black hull, white upperworks, buff funnels with black tops (as the game's Titanic, from the Titanic Inquiry Project's Olympic and Titanic particulars)    | [TIP]              |
| Dazzle           | painted in dazzle camouflage in 1917, worn through 1918: brown, dark blue, light blue and white                                                                       | [WP-O]             |

### The Hawke crash

| Fact       | Value                                                                                                                                                                                                                                                                             | Source                    |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| When       | 20 September 1911, fifth voyage, rounding the Bramble buoy at about 12:43 PM, the crash shortly before 1 PM                                                                                                                                                                       | [WP-O], [WB]              |
| Where      | the Solent off Cowes, near the Prince Consort Shoal buoy, in squally rain                                                                                                                                                                                                         | [WB], [WP-H]              |
| People     | Captain Edward Smith; pilot George Bowyer; Hawke: Commander William Frederick Blunt                                                                                                                                                                                               | [WP-H]                    |
| Speeds     | Olympic about 16 knots (the inquiry's "too fast"); the Hawke's not given                                                                                                                                                                                                          | [WB]                      |
| Strike     | the Hawke's bow struck the Olympic's starboard side near the stern, about 50 ft from it                                                                                                                                                                                           | [WP-H], [WB]              |
| Damage     | two large holes, above and below the waterline (one gash of about 15 ft tapering below it); two watertight compartments flooded; a propeller shaft twisted                                                                                                                        | [WP-H], [WB]              |
| Trim       | "settled slightly by the stern"; "stern down several feet"                                                                                                                                                                                                                        | [WP-H], [WB]              |
| Afterwards | nobody killed or seriously injured; she anchored in Cowes Roads overnight, was towed back to Southampton next morning, patched for two weeks, then mended at Belfast in just over six weeks (a shaft taken from the Titanic, which delayed her); back in service 20 November 1911 | [WP-O], [WP-H], [WB]      |
| HMS Hawke  | Edgar-class protected cruiser, launched 1891 at Chatham; 387 ft 6 in overall, beam 60 ft, draught about 24 ft, 7,350 tons; a ram ("inverted") bow, smashed in the crash and replaced by a straight bow; she nearly capsized; 9.2-inch guns in shields at each end; funnels grey   | [WP-Hk], [WP-E], [TIP-Hk] |
| Blame      | the Admiralty inquiry blamed the Olympic (the suction of her passing)                                                                                                                                                                                                             | [WP-H]                    |

Sources:

- [WP-O] Wikipedia, "RMS Olympic": https://en.wikipedia.org/wiki/RMS_Olympic
- [WP-class] Wikipedia, "Olympic-class ocean liner": https://en.wikipedia.org/wiki/Olympic-class_ocean_liner
- [WP-H] Wikipedia, "Olympic–Hawke collision": https://en.wikipedia.org/wiki/Olympic%E2%80%93Hawke_collision
- [WP-Hk] Wikipedia, "HMS Hawke (1891)": https://en.wikipedia.org/wiki/HMS_Hawke_(1891)
- [WP-E] Wikipedia, "Edgar-class cruiser": https://en.wikipedia.org/wiki/Edgar-class_cruiser
- [WB] Wootton Bridge Historical, "Olympic": https://woottonbridgeiow.org.uk/olympic.php
- [TIP] Titanic Inquiry Project (the Titanic's existing livery source)
- [TIP-Hk] Titanic Inquiry Project, HMS Hawke: https://www.titanicinquiry.org/ships/hawke.php
- U-103 (follow-up): [WP-O], 12 May 1918.

## Approaches

1. **A new `cause: "collision"` and a reusable rammer (chosen).** The
   Olympic's spec is the Titanic's copied with her story; the sim gets no
   new physics (holes, flooding and shelter all exist). The Hawke is data
   (`ShipSpec.rammer`) plus a pure pose module and one small scene
   component. Words, What if and the scene branch on the new cause. Clean
   seam for ram mode: a rammer is "what struck her, from where, how fast",
   independent of who she is.
2. **Reuse `cause: "rocks"`.** Fewer branches, but every rocks rule (the
   rock lodging, harbour-bound boats, the strike spray, Giglio words) would
   need an exception, and the words would be wrong. Rejected.
3. **A scripted Hawke with no cause.** Cheapest scene, but crossovers
   could not play "the Hawke crash" and ram mode would have no seam.
   Rejected.

## Rulings

R1. **She is the Titanic's copy.** `olympic.ts` copies the Titanic's
stations, decks, sheer, compartments, bulkheads, mass and stability (her
night condition: a loaded liner leaving port; no 1911 loading figures
exist). Copied, never shared, as the Britannic does. Her superstructure
boxes: the Titanic's (the A deck promenade is open on both, the box already
stops short of A deck; the enclosed screen added no buoyant volume worth a
box).

R2. **Her clock: 12:46 PM.** Accounts put the crash shortly before 1 PM,
three minutes after rounding the Bramble buoy at 12:43 [WB]. The scene
uses afternoon light (the Lusitania's), no rain (follow-up).

R3. **Sea depth 20 m.** The deep channel off Cowes; enough that her
settled stern stays clear of the floor, as it did. A crossover that sinks
in the Hawke story lands in 20 m: the sim's existing rules decide the end
(see R13).

R4. **Her holes.** About 50 ft from her stern [WB] is about 30 ft forward
of her after perpendicular, at bulkhead P: the two flooded compartments are
the back peak (`aft-peak`) and the back shaft tunnel (`tunnel-2`), which
the starboard shaft runs through (the twisted shaft). Two starboard
openings: one in `aft-peak` from just above the waterline to about 2 m
under it, one in `tunnel-2` under the waterline. Areas are calibrated
(the builder states the numbers and why) so both compartments fill in a
few minutes and she trims by the stern by "several feet" (target: 0.6–1.5
m more draught aft than forward at rest, and no list over 2°). Pumps: the
sim's default. Amended in build: the copied compartments decide it, not
the holes: both fill to the sea's level and she trims 1.92 m by the stern
("several feet" [WB]); the band is 0.6–2.1 m.

R5. **Her way.** 16 knots at the hit [WB], losing way after it (engines
stopped: `headway` with a short half-life), straight on. No turn.

R6. **She survives by physics, ends by shelter.** No rule holds her up.
`shelter: { t, name: "Cowes Roads" }` ends a run still afloat `floated`
once she has had time to settle (40 shown minutes in build: the sim's
steady check needs 35; she is physically settled by about 7). If physics
ever sinks her (What if), she sinks.

R7. **Her end card.** Title "She made it home!". Lines: the water filled
two rooms at her back end and she settled a little by the stern, her walls
held; she anchored off Cowes and the next morning tugs pulled her home to
Southampton. History note: nobody was hurt; she went to Belfast to be
mended, and the shipyard borrowed a propeller shaft from her sister the
Titanic, still being built, so the Titanic sailed a little later. No
"broke in two"/"sank" words anywhere in her real run.

R8. **New cause `"collision"`.** Story words: cause "HMS Hawke", just hit
"Just hit by HMS Hawke", just before "Just before HMS Hawke", period
"afternoon", real label "The real afternoon". Captions in plain words: a
navy ship turned the wrong way and bumped hard into her back end; water
came into two rooms at the back; she settled a little at the stern; her
walls held; she anchored off Cowes. No "warship attacked" framing: it was
an accident.

R9. **No scripted lifeboats, rockets or falling funnels** in her story
(nobody left the ship). `scripted: []`. Crossovers into her story inherit
that.

R10. **HMS Hawke model.** A low-detail procedural model in the style of the
Carpathia's convoy steamers: 118 m long, 18.3 m beam, 7.2 m draught; a low
grey hull (Royal Navy grey by 1911; her funnels grey [TIP-Hk]), the ram
bow's forefoot reaching forward under the water, a raised forecastle and
quarterdeck, two funnels, two masts, a gun shield fore and aft. One
material set, a few hundred triangles, one draw call (two with its
reflection at the high tier). Mounted at every quality tier: it is the
story, and it is cheap.

R11. **The strike.** The two ran down the Solent side by side, the Hawke
on her starboard side; the Hawke swung to port toward her stern and her
bow struck the starboard quarter [WB]. The Hawke's approach plays in the
run-in (`preRollS`, about 30 shown s): she closes from abreast and astern,
turns in, and strikes at about 30° off the Olympic's course (an
assumption: no source gives the angle) at the hole's x. After contact her
bow is shown smashed (the forefoot pulled in), she heels about 10° and
rights over a few seconds ("nearly capsized" [WP-O]), then falls astern
and drifts off. Speeds: Olympic 16 kn [WB]; the Hawke about 17 kn (an
assumption: enough to close; not given). A spray burst at the contact
(the existing strike spray, re-pointed). Sound: the Titanic's iceberg
collision cue (a crunch), the rest the Titanic's.

R12. **The rammer seam (for ram mode, not built now).**
`ShipSpec.rammer?: RammerSpec` = `{ kind: "hawke", hitX, side, angleDeg,
speedKn, approachS }`; `lib/shipwreck/ram/` holds the types, the Hawke's
particulars and `rammerPose(spec, t, hitPose)` (pure, from the shown time:
seek anywhere). The scene's `Rammer.tsx` draws whatever `rammer.kind`
names (only `"hawke"` now). Ram mode later adds kinds (any ShipId's model)
and a `ramOpenings(target, rammer)` that sizes holes from the rammer; the
crossover already moves `hitX` by share of length. Named `rammer`, not
`ram`, because `headway.ram` (dynamic head) exists.

R13. **The Hawke crash for every ship.** It is the Olympic's starred real
wreck in the wreck picker. A crossover takes her holes (by share of length,
same side, same height from the waterline: the existing rule) and her
`rammer` with `hitX` moved the same way; the physics decides. A crossover
that sinks says so honestly ("after HMS Hawke hit her"); one that settles
on the 20 m floor still partly above water ends however the sim already
ends that (the builder checks every ship and makes the words fit; no new
physics).

R14. **Like the story ship, when the story ship survives.** The replay
lays the Olympic's settling onto the other ship: she floats, settles by
the stern, ends `floated` at the Olympic's shelter. The toggle stays
offered. End words for a crossover that floats in a story whose real ship
also floated: "Just like the real Olympic, she stayed afloat." (never "The
real Olympic did not").

R15. **Crossover end words when the real ship survived.** `crossoverEnd`
learns that the Olympic's story ship floated: a floated crossover says
"The real Olympic stayed afloat too"; a sunk one says "The real Olympic
stayed afloat. {different}".

R16. **What if.** Her own What if is per-compartment hole chips, as the
Titanic's: each chip "HMS Hawke's bow hits here" / "not hit"; a chip the
real afternoon did not open gets `gash` (starboard, her real tunnel hole's
height band and area). The Hawke strikes the aftmost chosen chip's middle
(other holes open with it, as the iceberg's do). Her watertight doors
toggle and everything else as the Titanic's What if. A What if that sinks
her is honest.

R17. **Her model.** `olympicRecipe(spec)` = `titanicRecipe` with her
differences, gated so every other ship builds exactly as before:
(a) A deck: no enclosed screen (`promenadeEnclosedFrom` past the house's
forward end: the whole promenade open, the house windows behind it);
(b) B deck: the covered promenade's big evenly spaced openings forward
(from the bridge deck's forward end aft to about the third funnel, both
sides) where the Titanic has cabin windows (new optional recipe input,
absent = the Titanic's windows); (c) "OLYMPIC" on her bows and stern;
(d) a four-bladed centre propeller where the recipe draws blades. Nothing
else changes. The Titanic's own B deck windows are not touched in this
release (her irregular B deck spacing is a follow-up).

R18. **Paints.** Real: "Her White Star colours, 1911" (default; the
Titanic's look) and "Her dazzle, 1918" (the four colours of [WP-O] in
bold slanted bands, port and starboard different, on hull, houses and
funnels, as the Carpathia's dazzle is built; the exact pattern is not
recorded in our sources, so it is drawn in her colours and the style of
her photographs: a ruling). Fun: `linerFun` as the Titanic's.

R19. **Walk and rooms.** Her walk is the Titanic's deck map, spots and
rooms, by reference (`SHIP_WALKS.olympic = { deck: TITANIC_WALK, interior:
TITANIC_INTERIOR, spots: TITANIC_SPOTS }`): the same frames and decks, and
none of the Titanic's rooms is one the Olympic lacked in 1911 (her rooms
are the Grand Staircase, a B deck suite corridor, Scotland Road and a
third-class cabin, which both had; the Titanic's rooms model no Café
Parisien or private promenade). The walk map has no A deck promenade, so
R17's difference needs no walk change. Water inside follows her own
compartments (the same ids). If any code keys walk data on the ship id
`"titanic"` rather than `SHIP_WALKS`, it is made to read the registry.

R20. **Sounds.** The Titanic's (R11's crunch at the hit); no rockets, no
boat sounds (none scripted).

R21. **Places and help.** Places names her spots as the Titanic's. Help:
the Olympic's card says what happened in plain words; the What if help
for a collision.

R22. **Release.** One minor release (1.30.0, or the next free minor when
the PR opens), changelog in plain words, the Olympic after the Titanic in
SHIP_IDS (sisters together: titanic, olympic, …). Analytics: `olympic` in
the Shipwreck ship enum, `firestore.rules`, and the dashboard; `collision`
wherever a cause enum is mirrored. The save accepts `olympic` with no
migration (a new ship id in the existing per-ship maps).

R23. **Cost log.** Wall time and tokens go into the interior README's cost
table as the Olympic's row.

## The how, by part

- **Sim (lib/shipwreck/ships, sim):** `olympic.ts` (R1–R6, R9, R12's
  `rammer` data); `cause: "collision"` in the type and every switch;
  `crossover.ts` moves `rammer.hitX`; a sim test pins the story (floats,
  trims by the stern within R4's band, the two compartments flooded, no
  other compartment over a few cm, no list over 2°) and a crossover test
  runs every ship in the Hawke story and the Olympic in every story with
  sensible outcomes. Simulation tests go in `jest.sims.js`.
- **Words (lib/shipwreck/story, help, whatIf, places, save, analytics):**
  R7, R8, R13–R16, R21, R22.
- **Model (components/shipwreck/model):** R17, R18; `ModelViewer` shows
  her and her paints.
- **Hawke and scene (lib/shipwreck/ram, components/shipwreck/scene):** R10,
  R11, R12; her story's scene settings (afternoon); camera frames the
  strike in the run-in.
- **UI:** title chip, wreck picker card (her star: the Hawke crash), What
  if editor, end card icon (a new `collision` icon), hull diagram, help
  card, places; walk registry (R19).
- **e2e:** the Olympic's story plays to "She made it home!"; a crossover
  in the Hawke story; her walk enters a room; her paint tray.

## Left to the builder

Exact hole areas and heights (R4's band), the shelter time, the Hawke's
approach path numbers, its triangle budget, the collision icon's drawing,
the dazzle shapes, caption timings, and where in each file the new cause
slots in. Every number chosen goes in the file's header as a ruling.
