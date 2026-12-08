# Shipwreck: the Empress of Ireland and the Storstad (design)

## Why

Gentry's sons (about 6 and 8, iPad mini 6) always want more ships. The
Empress of Ireland is the third great liner loss of 1912–15 and the
fastest: struck amidships in fog on the St. Lawrence by the collier
Storstad, she lay on her side and sank in about 14 minutes. The game
already has a collision story (the Olympic and HMS Hawke, 1.32.0) and
ram mode (1.34.0, whose calibration already names this pair). This
release adds both ships on those seams.

Goals: the Empress as a full ship (spec, model, paints, story, What if,
crossovers both ways, Line them up, ram mode, dive); the Storstad as a
real ship of the game (spec, model, paints, Line them up, ram mode both
ways) that strikes in the Empress's story; the Storstad crash a wreck
every ship can play.

Non-goals (follow-ups): walking either ship (no deck map or rooms yet);
the Storstad's own 1917 loss as a story; a Pointe-au-Père shore and
lighthouse; a fog horn cue; running the Storstad's sim live in the
Empress's own story (it runs live in ram mode; R9).

Anti-goals: a scripted sinking (the sim decides, every time); violence
or a death toll in any words (an accident, nobody hurt, as the Titanic's,
Lusitania's and Olympic's words); company logos; changing any other
ship's data or look.

## Sources

- [Inq1]–[Inq5] Lord Mersey's report, Commission of Inquiry, Empress of
  Ireland (1914): https://www.titanicinquiry.org/eoi/eoirep-part1.php …
  `eoirep-part5.php`
- [WE] Wikipedia, "RMS Empress of Ireland":
  https://en.wikipedia.org/wiki/RMS_Empress_of_Ireland
- [WSk] Wikipedia, "Sinking of the RMS Empress of Ireland":
  https://en.wikipedia.org/wiki/Sinking_of_the_RMS_Empress_of_Ireland
- [WS] Wikipedia, "SS Storstad": https://en.wikipedia.org/wiki/SS_Storstad
- [TBS] Tyne Built Ships, Storstad (1911):
  https://www.tynebuiltships.co.uk/S-Ships/storstad1911.html
- [PBS] PBS, Lost Liners, Empress of Ireland:
  https://www.pbs.org/lostliners/empress.html
- [PC] Canadian Register of Historic Places, Empress of Ireland wreck:
  https://www.lieuxpatrimoniaux.ca/en/rep-reg/place-lieu.aspx?id=15164
- [LAC] Library and Archives Canada, shipwreck:
  https://collectionscanada.ca/sos/shipwrecks/002031-4100-e.html
- [SWW] Shipwreck World, Empress of Ireland:
  https://www.shipwreckworld.com/maps/rms-empress-of-ireland
- [CP] Empress of Britain (1906) particulars and Canadian Pacific's
  funnels of the time: https://www.titanicinquiry.org/ships/empressofbritain.php,
  https://trains-worldexpresses.com/webships/200/214.htm

## What she is

| Fact             | Value                                                                                                                  | Source      |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------- |
| Built            | Fairfield, Govan, yard 443; launched 27 Jan 1906, maiden voyage 29 Jun 1906                                            | [WE]        |
| Size             | 570 ft overall, 550 ft between perpendiculars (167.6 m), beam 65½ ft (19.96 m), 40 ft moulded to the upper deck        | [Inq1] [WE] |
| Tonnage          | 14,191 GRT, 8,028 NRT; no displacement published (ours: from her hull at her draught)                                  | [Inq1]      |
| Last voyage      | mean draught 27 ft (8.23 m), 1,160 t cargo, 2,300 t coal, GM "just over 40 in" (about 1.02 m)                          | [Inq4]      |
| Machinery        | two quadruple-expansion engines, twin four-bladed screws, about 18 kn; 6 double- and 3 single-ended boilers in 2 rooms | [Inq1] [WE] |
| Subdivision      | 10 bulkheads to the upper deck, 11 compartments; boiler rooms between bulkheads 4–5 and 5–6, engine room 6–7           | [Inq1]      |
| Watertight doors | 24, all worked by hand at the door or from the upper deck; none from the bridge                                        | [Inq1]      |
| Portholes        | lowest row 5 ft over the waterline, 10-inch glass                                                                      | [Inq1]      |
| Look             | two funnels, two masts; 16 steel lifeboats (8 a side) plus collapsibles                                                | [PC] [Inq5] |

### Her night (29 May 1914, Montreal time)

| Fact           | Value                                                                                                                                                                          | Source                |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------- |
| Sighting       | about 1:30 am, 6–8 miles apart; fog closed in between them                                                                                                                     | [Inq3]                |
| Collision      | 1:55 am ([Inq2]; 01:56 [WE]; the Storstad's account 2:06)                                                                                                                      | [Inq2] [WE]           |
| Where          | the St. Lawrence off Pointe-au-Père near Rimouski; wreck 8.3 km offshore                                                                                                       | [PC]                  |
| Her way        | "stopped dead" (Kendall); the inquiry accepted she was stopped                                                                                                                 | [Inq3]                |
| Storstad's way | about 10 kn by the Empress's side; 5–6 kn in her log earlier; "little or no way" (her defence) rejected                                                                        | [Inq2] [Inq3]         |
| Angle          | about 7 points (79°) by the Empress's account; about 3 points (34°) by the Storstad's                                                                                          | [Inq2]                |
| Struck         | starboard side at the cross bunker between the two boiler rooms, near bulkhead 5 ("between the funnels")                                                                       | [Inq4] [WS]           |
| Hole           | about 46 ft tall, 26 ft of it under water, at least 350 sq ft under water; bow in at least 25 ft, gap at least 14 ft wide                                                      | [Inq4] [PBS]          |
| Flooding       | both boiler rooms (175 ft); starboard doors tried did not close, port ones did; some lowest open-deck portholes open                                                           | [Inq4] [WE]           |
| Kendall's ask  | by megaphone, asked the Storstad to keep going ahead (to keep her bow in the hole); the ships came apart                                                                       | [Inq2]                |
| List and end   | to starboard; lights out at 5–6 minutes; on her side at about 10; gone at about 2:10 (14 minutes)                                                                              | [Inq4] [WE] [PBS]     |
| Doors shut     | the inquiry thought that with the doors shut she would have settled with a 15–20° list                                                                                         | [Inq4]                |
| Water          | 34 °F; tidal currents up to 5 kn                                                                                                                                               | [PBS]                 |
| Wreck          | on her starboard side at about 65°, in 40 m ([WE] [PBS] [LAC]; 45 m [PC])                                                                                                      | [PC]                  |
| Wreck today    | oak chairs and tables in silt; light fittings hanging; starboard half of every room in silt; funnels gone; a bronze propeller and the rudder under the stern; bell raised 1964 | [PBS] [SWW] [PC] [WE] |

### The Storstad

| Fact        | Value                                                                                              | Source       |
| ----------- | -------------------------------------------------------------------------------------------------- | ------------ |
| Built       | Armstrong Whitworth, Low Walker, Newcastle, yard 824; launched 4 Oct 1910, completed Jan 1911      | [WS] [TBS]   |
| Size        | 440 ft between perpendiculars (134.1 m), beam 58.1 ft (17.71 m), 28 ft 8 in moulded depth (8.74 m) | [Inq1] [WS]  |
| Tonnage     | 6,028 GRT, 3,561 NRT, about 10,650 DWT; no laden displacement published (ours: from her hull)      | [WS]         |
| Draught     | 25½ ft mean, laden (7.77 m; [WS] 24 ft 6 in)                                                       | [Inq1]       |
| Cargo       | about 10,400 t of coal, North Sydney to Montreal                                                   | [WS]         |
| Machinery   | one triple-expansion engine, about 4,000 IHP, 3 boilers; about 10 kn laden, 13 at most             | [Inq1] [WS]  |
| Subdivision | 7 bulkheads, 8 compartments; collision bulkhead about 24 ft behind the stem; ice-strengthened bow  | [Inq1] [PBS] |
| Damage      | stem broken off above the shelter deck, worse on the starboard bow; "smashed in and twisted"       | [Inq4] [WS]  |
| After       | steamed to Quebec under her own power, then Montreal                                               | [WSk] [WS]   |

Not found in any source: the Storstad's layout and colours, the hole's
frame number, the number of open portholes, a 1914 colour reference for
the Empress's hull. Each is a ruling below.

## Approach (chosen)

Both ships are `ShipId`s. The Storstad is a ship of the game with no
wreck of her own (`noWreck`, as the Icon of the Seas), so Line them up,
ram mode (both ways, her own sim running live), the paint tray and the
title screen take her with the code that already lists every ship. The
Empress's story reuses the Olympic's `cause: "collision"` and the
`ShipSpec.rammer` seam with `kind: "storstad"`: `Rammer.tsx` already draws
any ship of the game as a stand-in from her own spec. Words that say "HMS
Hawke" learn the rammer's name. No second collision seam.

Rejected: the Storstad as a rammer-only kind like the Hawke (Line them
up and ram mode would each need a bespoke entry); the Empress's real
night as a ram-mode run with holes from the energy model (the inquiry
measured her hole; the measured hole is more faithful than the model,
which is checked against it instead, R5).

## Rulings

R1. **Her spec.** `ships/empress.ts`, hull lofted from the Lusitania's
liner kit to her own size (Lpp 167.6 m, beam 19.96 m, upper deck 12.19 m
over the keel, draught 8.23 m). 11 compartments between 10 bulkheads at
[Inq1]'s spacings (bulkhead 5 about 79 m from the bow; both boiler rooms
175 ft); side coal bunkers as port and starboard wing rooms alongside the
boiler rooms (as liners of her day; their breadth ours). Mass and KG set
so she floats at 8.23 m with GM about 1.0 m [Inq4]. Displacement is what
her hull gives (ours, recorded in the file).

R2. **Her night.** `cause: "collision"`, clock 1:55 am [Inq2], fresh-salt
estuary water 1,020 kg/m³ (ours: the St. Lawrence off Rimouski is
brackish), floor 40 m [WE] [PBS], calm. She is stopped at the blow
(`headway` 0) [Inq3]. No shelter: she sinks or floats on physics.

R3. **Her hole.** At bulkhead 5, starboard, 4.27 m wide (14 ft [PBS];
350 sq ft over 26 ft under water gives the same 14 ft [Inq4]), from 7.9 m
under her waterline (26 ft) to 6.1 m over it (46 ft tall), split at the
bulkhead into both boiler rooms and the starboard bunkers it crosses.
The real starboard doors stay open (they would not close [Inq4]).
Amended in build: side bunkers about 2 m wide (Gentry's ruling); one
starboard door open above the main deck in each of bulkheads 3–9
("nearly all" [Inq4]), the engine room's lower door closed ("effectively
closed" [Inq4]); while the Storstad's bow is in the gash 15% of it is
open, all of it once she backs out at 5 s ("about five seconds" [WSk]).

R4. **Her portholes.** A `portholes` row each side along her main deck,
5 ft over the waterline [Inq1]; open area ours (about one port in three
of the lowest row open: "some" [Inq4], no count published). They flood
only once her list puts them under. Amended in build: three rows each
side, each named in the inquiry (the lowest row forward, the alleyway row
aft, the row between the upper and shelter decks), all at about one in
three open; and main-deck side rooms, so water that comes in through the
starboard doors and ports stays on her low side (the inquiry's capsize).

R5. **Calibration targets** (a sims-lane test): she lists to starboard,
is past 45° by 8–12 minutes, sinks at 11–17 shown minutes (14 [WE]),
and rests on the 40 m floor on her starboard side (roll 45–110°; 65°
[PC]). Boiler rooms full within about 2 minutes (265 t/s [Inq4]). The
builder tunes only what no source gives (bunker breadth, porthole area,
the hole's split) and records each choice; never a rule that rolls her
over. The ram model (Storstad's bow, 79°, 10 kn, the Empress stopped)
must give an under-water hole of 20–50 m² in her real spec (the ram
README's band). If physics will not land in the band, the builder
reports the closest honest result instead of forcing it. Amended in
build: also calibrated, each recorded in `empress.ts`: bunker
permeability, the openings down from the main deck and across it, the
engine casing's opening (lights out) and the share of the gash open
while the bow is in. Result: lights out 5.6 min, past 45° at 11.7, gone
at 12.3 (Gentry's target about 14; inside the band), resting at 67° on
her starboard side.

R6. **The Storstad's spec.** `ships/storstad.ts`, `noWreck: { story:
"empress" }`: Lpp 134.1 m, beam 17.71 m, depth 8.74 m, draught 7.77 m
laden with 10,400 t of coal [WS] [Inq1], 8 compartments, collision
bulkhead 7.3 m behind the stem [Inq1]; a shelter deck 8 ft over her
upper deck (her stem broke "above the shelter deck" [Inq4]; the height
ours). Mass from her hull at that
draught (about 14,500 t: 10,650 DWT plus her light ship, ours).
`serviceSpeedKn` 10 [WS]. Layout (ours, unsourced): a three-island
collier: forecastle, bridge house amidships with one funnel just aft,
poop, two masts, four hatches.

R7. **The blow in her story.** `rammer: { kind: "storstad", hitX:
bulkhead 5, side: "starboard", angleDeg: 79, speedKn: 10, approachS: 30,
path: "straight" }` (the Empress's account, which the inquiry
preferred); `crushM`/`approachM` from the ram model's `ramDamage` for
that blow, pinned in a test. After contact the existing `rammerPose`
after-motion backs her off and away (the ships came apart [Inq2]).

R8. **The Storstad floats by physics.** A sims-lane test runs her with
the crushed bow (`crushOpenings` at R7's reach) in the Empress's water:
she floats, down by the head a little, as she did. In ram mode she runs
her own sim live (existing). In the Empress's own story the scene shows
her at her laden waterline (the follow-up runs it live there).

R9. **Host is the rammer.** A crossover of the Storstad into the
Storstad crash (her default story) swaps the blow: the Empress's stand-in
strikes her (`rammer.kind` = the story ship). Any other crossover keeps
the Storstad as the rammer, `hitX` moved by share of length (existing).

R10. **What if.** Compartment chips ("The Storstad's bow hits here"),
the gash sized as her real one; and three toggles, each on for the real
night: Portholes open, Doors open (the starboard doors that would not
close; off closes every door), and new **"Storstad backs out"** (off: the
Storstad keeps her bow in the gash, as Kendall asked: the gash's area
drops to 15%, ours, the gap round her crumpled bow, and the scene keeps
her bow at the side). The new toggle is an optional save field (missing
= the real night), not a migration.

R11. **Her model.** `empressRecipe` from the liner kit: two funnels, two
masts, white upperworks, black hull. Paint (sources thin, see above):
"Her Canadian Pacific colours, 1914" = black hull, red boot topping,
white superstructure, buff funnels with black tops (CP's Atlantic
funnels of the time [CP]; the chequered funnel came later); "EMPRESS OF
IRELAND" on her bows and stern (a name, not a logo). Fun paint through
`funPaints.ts` (`linerFun`).

R12. **The Storstad's model.** A recipe on the cargo kit (the
Carpathia's/Fitzgerald's parts): black hull, red boot topping, white
bridge house, one black funnel (her owner's marks unsourced and logos
out anyway), two masts with booms. Her name on her bows. One real paint,
one fun paint. Her stand-in for the scene comes free from her spec
(`rammerGeometry.ts`).

R13. **The scene.** Night (the Titanic's night light), calm river, fog:
the scene's existing fog/haze pushed in to a short visibility (ours:
about 600 m), no stars through it. The Storstad's run-in straight out of
the fog. Her wreck on its side on the floor, all under (40 m is twice
her beam). Budget: a `shipwreck-empress-hit` perf case; the budget grows
only by the Storstad's one draw call over a liner scene.

R14. **Words.** Cause words take the rammer's name ("Just hit by the
Storstad"). Captions: fog on the river; a coal ship came out of the fog
and bumped into her side; water poured into two big rooms; she leaned
over to the right side; she lay on her side and went under. End card:
the sim's outcome words; history note: the Storstad's bow was crumpled
but she floated and steamed to Quebec; the Empress lies on her side on
the river bed and divers visit her. No numbers of people.

R15. **Crossovers.** "Like the Empress" replays her settling onto any
ship (existing `storyReplay`); "Surprise!" picks among her outcomes as
for every ship. The Storstad crash is the Empress's starred wreck in the
wreck picker.

R16. **Line them up, ram mode.** Both ships listed by the code that
lists every ship; labels and landmarks as needed. Ram mode's `ramPairs`
rows for the new pairs are run (only those) and added to the ram README.

R17. **Dive.** The Empress: a dive site (40 m, her side) and finds from
[PBS] [SWW] [PC] [WE]: oak chairs in the silt, a light fitting, a
porthole, her bronze propeller and rudder, where her bell hung (raised
in 1964). No human remains, nothing about people lost. The Storstad has
no wreck: no dive.

R18. **No walk** for either ship (the Arizona precedent); Walk hidden.

R19. **Analytics.** `empress` and `storstad` in the ship enums, `empress`
in the wreck enums, the What-if toggle if toggles are an enum; rules and
dashboard together; `npm run test:rules`.

R20. **Release.** 1.38.0 (the next free minor), SHIP_IDS order: …,
lusitania, empress, storstad, … (the liners of her era together).
Changelog in plain words.

## Left to the builder

Exact bulkhead positions from [Inq1], bunker breadth, porthole area,
the hole's split, her superstructure boxes, the Storstad's hull lines,
fog numbers, caption timings, finds' places. Every number chosen goes in
its file's header as a ruling.
