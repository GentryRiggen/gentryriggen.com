# Shipwreck: the Andrea Doria and the Stockholm (design)

## Why

Gentry's sons (6 and 8) love the game; realism of the core game is
sacred. The Andrea Doria is the last great liner lost at sea, struck in
fog off Nantucket by the Swedish liner Stockholm on 25 July 1956 and
sinking 11 hours later on her starboard side while the world watched from
the air, after the biggest peacetime rescue at sea. The game already has
the closest match (the Empress of Ireland and the Storstad, 1.38.0: a
liner rammed in fog by a ship that survives) and the ram model is
calibrated on this very pair (`lib/shipwreck/ram/energy.ts`,
`EFFECTIVE_PLATE_M`).

Goals: the Doria as a full ship (spec, model, paints, story, What if,
crossovers both ways, Line them up, ram mode, dive); the Stockholm as a
real ship of the game (`noWreck: { story: "doria" }`, as the Storstad)
drawn as her full detailed model, crushed bow and all, in the crash at
every tier; the ~11 hours told honestly and quickly.

Non-goals (follow-ups): walking either ship; the Stockholm's later lives
as stories; Nantucket shore and lightship.

Anti-goals: a scripted list or sinking (the sim decides); death tolls in
any words (the Empress's convention: an accident; lead with the rescue);
company logos (no SAL crowns, no Italian Line crest); changing any other
ship's data or look.

## Sources

- [WP-AD] Wikipedia, "SS Andrea Doria": https://en.wikipedia.org/wiki/SS_Andrea_Doria
- [WP-St] Wikipedia, "MS Stockholm (1946)": https://en.wikipedia.org/wiki/MS_Stockholm_(1946)
- [Hal] S. Halpern, collision analysis from both ships' course recorders (2008):
  http://www.titanicology.com/AndreaDoria/Stockholm-Andrea_Doria_Collision_Analysis.pdf
- [ADo] andreadoria.org (after Moscow, _Collision Course_):
  http://www.andreadoria.org/TheCollision/Default.htm, http://www.andreadoria.org/TheList/Default.htm
- [SNAME] "Alive on the Andrea Doria", ch. 11 (SNAME):
  http://higherlogicdownload.s3.amazonaws.com/SNAME/caad66ad-493b-4928-bd1c-add535bb6a1c/UploadedImages/AliveAndreaDoriaChp11.pdf
- [PBS] PBS, Lost Liners, Andrea Doria: https://www.pbs.org/lostliners/andrea.html
- [IL] italianliners.com: https://www.italianliners.com/andrea-doria-en
- [GOL] The Great Ocean Liners (Doria; Stockholm III)
- [MARAD] Gallant Ship award, Île de France
- [PUL] Pulitzer Prize, Harry Trask (1957)
- [UPI04] UPI 2004 (the statue); [SD] scubadiving.com (sea life)
- [NJS] njscuba.net, the wreck today (anemones on her teak decks, nets on
  her davits, a pool aft, china):
  https://njscuba.net/dive-sites/dive-sites-contents/deep-sea-chart/andrea-doria/7/
- [VRT] VRT 2025, [SM] Ships Monthly 2025 (the Astoria scrapped at Ghent)

## Facts

### The Andrea Doria

| Fact           | Value                                                                                                                                                                              | Source         |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| Built          | Ansaldo, Sestri Ponente (Genoa), yard 918; launched 16 Jun 1951; maiden voyage 14 Jan 1953; Italian Line flagship                                                                  | [WP-AD] [IL]   |
| Size           | 213.8 m overall, 27.5 m beam, 9.1 m draught; 29,083 GRT; no displacement published                                                                                                 | [WP-AD] [Hal]  |
| Speed          | 23 kn service (26 on trials); 21.8 kn at the blow, in fog                                                                                                                          | [WP-AD] [Hal]  |
| Subdivision    | 11 watertight compartments, bulkheads to A Deck; a two-compartment ship; designed to list no more than 15°                                                                         | [WP-AD] [PBS]  |
| Boats          | 16 steel lifeboats, 8 a side; the 8 port boats could not be lowered                                                                                                                | [WP-AD] [PBS]  |
| Around the hit | bow to stern: the deep-tank room (55 ft; 10 fuel tanks, 5 a side), the generator room (47 ft), boiler room, engine room                                                            | [ADo]          |
| Tanks          | the deep tanks nearly empty and not ballasted; ~500 t of sea into the starboard five, the port five floating full of air                                                           | [ADo] [SNAME]  |
| Generator room | flooded (the tunnel; or the bulkhead itself torn, Gimbel 1981); the port tanks could not be counter-flooded                                                                        | [ADo] [SNAME]  |
| Pools          | three outdoor pools, one per class, aft                                                                                                                                            | [IL] [SNAME]   |
| Colours        | **black hull** with a thin white line, white top strake forward with her name, white upperworks; funnel (top→bottom): thin black cap, wide red band, thin white, thin green, white | Commons, [GOL] |

### The night (ship's time)

| Fact      | Value                                                                                                                                                                                   | Source              |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Collision | about 11:10 PM, 25 July 1956, off Nantucket (40°30′N 69°53′W), in fog                                                                                                                   | [Hal] [WP-AD]       |
| Turns     | both saw each other on radar and misread it; the Stockholm turned to starboard, the Doria hard to port                                                                                  | [Hal]               |
| Speeds    | Doria 21.8 kn, Stockholm 18.5 kn                                                                                                                                                        | [Hal]               |
| Angle     | about 56° (headings 130° and 254°; "nearly 90°" is an older estimate)                                                                                                                   | [Hal]               |
| Where     | starboard, just abaft and below the bridge, about a third of her length from the bow (~71 m)                                                                                            | [Hal] [WP-AD]       |
| Hole      | V-shaped: ~50 ft (15 m) wide at the Upper Deck to a point under the water; in 30 ft at the Upper Deck, ~18 ft at the waterline, ~7 ft at the bottom; 7 of her 11 decks                  | [ADo] [PBS]         |
| After     | the Stockholm's bow in only briefly; the Doria dragged her round; she backed out and scraped along                                                                                      | [Hal]               |
| List      | 18° within minutes; ~25° by 10 min; ~22° for hours; ~40° when the captain left; ~50° just after 10:00; 50°→90° in ~30 min                                                               | [Hal] [ADo] [SNAME] |
| Rescue    | the Île de France came back, arrived about 2 AM with all her lights on and took 753; the Stockholm 545; Pvt. William H. Thomas 159, Cape Ann 129, Edward H. Allen 77; about 1,660 saved | [WP-AD] [MARAD]     |
| End       | capsized to starboard, gone at 10:09 AM, 26 July (about 11 hours)                                                                                                                       | [Hal] [SNAME]       |
| Photos    | Harry Trask (Boston Traveler) from a plane, 1957 Pulitzer                                                                                                                               | [PUL]               |
| Wreck     | 73–76 m, on her starboard side; top now ~58 m; "the Mount Everest of scuba diving"; collapsing, nets on her                                                                             | [WP-AD] [NJS]       |
| Raised    | the Paganin bronze of Admiral Doria (1964, cut at the ankles); stern bell (1985); bridge bell (2010); Gambone ceramic panels (1993); china                                              | [WP-AD] [UPI04]     |
| Sea life  | anemones (on the teak decks too), big cod, blue sharks nearby                                                                                                                           | [SD]                |

### The Stockholm

| Fact    | Value                                                                                                     | Source             |
| ------- | --------------------------------------------------------------------------------------------------------- | ------------------ |
| Built   | Götaverken, Gothenburg; launched 9 Sep 1946; maiden voyage 21 Feb 1948; Swedish American Line             | [WP-St]            |
| Size    | 160 m overall, 21 m beam, 7.9 m draught, 12,165 GRT; no displacement published                            | [WP-St] [Hal]      |
| Speed   | 17 kn service; 18.5 kn at the blow                                                                        | [WP-St] [Hal]      |
| Bow     | ice-strengthened (built to follow an icebreaker)                                                          | [ADo]              |
| Damage  | bow crushed (about 75 ft by [ADo]); down by the head 3 ft 7 in, 4° to starboard                           | [Hal] [ADo]        |
| After   | took 545 aboard; reached New York on 27 July under her own power; a new bow in Brooklyn                   | [WP-St]            |
| Colours | white hull, light-yellow funnel (the crowns on a blue disc are a logo: left off)                          | [GOL]              |
| Later   | Völkerfreundschaft (1960) … Astoria (2016); laid up 2020; sold for scrap June 2025, being cut up at Ghent | [WP-St] [VRT] [SM] |

## Facts changed from the brief

- Her hull was **black** (the Italian Line went to white hulls later, the
  Cristoforo Colombo in 1966): her real paint is black; "white hull" is a
  second paint, labelled as her line's later look.
- The angle is about 56° [Hal], not 90°.
- The Stockholm is not sailing: she is being scrapped at Ghent (2025–26).
- 11 compartments (not 12).

## Rulings

R1. **Her spec** (`ships/doria.ts`): a 1950s liner hull lofted to 213.8 m
LOA (Lpp ours, ~199 m), 27.5 m beam, 9.1 m draught on the night (lighter:
fuel burned; ours from her hull), bulkheads to A Deck (height ours),
11 compartments in the order [ADo] gives round the hit (deep tanks 55 ft,
generator room 47 ft, boiler room, engine room amidships); the deep-tank
room as wing cells each side (5 tanks a side: outboard and inboard,
breadth ours) and wing tanks along the machinery. GM about 1 m (">3.3 ft"
[SNAME]); displacement what her hull gives (ours). Every unsourced
number in the file header, "ours".

R2. **Her night.** `cause: "collision"`, clock 11:10 PM, sea water,
floor 75 m, calm, fog; her way 21.8 kn at the blow, stopping after it
(`headway`). The Stockholm strikes (`rammer.kind: "stockholm"`, 56°,
18.5 kn, starboard, ~71 m from the bow, the bow in briefly then out).

R3. **Her hole: the measured V,** not the ram model (as the Empress):
15 m wide at the Upper Deck tapering to a point under the water, into the
starboard deep tanks and the generator room (and whatever else the V
crosses at those positions). The ram model is checked against it, not
fitted (the ram README's "Doria's hole widths" follow-up closes with the
comparison).

R4. **Her tanks: empty.** Port and starboard deep tanks empty (air), as
[ADo]; the starboard ones flood through the hole. The generator room
floods (the torn bulkhead/tunnel, an opening sized ours). Water spills on
along A Deck once her list puts the bulkhead tops under (the sim's spill
over bulkhead tops, physics). No rule lists or sinks her.

R5. **Time, honestly.** ~11 hours is too long to watch: the story uses a
`clockLapse` (×1 for the blow and its first minutes, fast through the
night, slower for the morning capsize). The physics must still be eleven
hours of physics: the builder either runs the sim in story-clock seconds
and re-times the track to shown seconds (preferred: a time-lapse film of
real physics), or steps her water through clock seconds while her body
steps in shown seconds (the Endurance's way), whichever is affordable on
an iPad mini 6. Either is a documented, tested rule (sim README, a test
on a box ship), never a sink rule.

R6. **Calibration targets** (sims-lane test): starboard list 14–22° by
5 clock minutes; 18–28° through the first hours; past 40° by about 9:00 AM
(clock); gone at 9.5–12.5 clock hours (history 10:09 AM, 11 h); at rest on
her starboard side on the 75 m floor. The builder tunes only what no
source gives (tank breadths, the generator room's opening, A Deck's
openings, the bulkhead-top height) and records each. If physics won't
land, report the closest honest result. Amended in build (the closest
honest result, physics unchanged): she lists 15.2° at 5 minutes, then
holds 15–17° until about 12:40 AM, 18° by 1:10 AM and 23° by 5:10 AM, so
the band for the first two hours is 15–28° and 18–28° only from 2 AM
on. She passes 40° at 8:15 AM, 50° at 8:40 and 90° at 9:10, about 1.5 h
early against "about 50° just after 10 AM", yet is gone at 10:02 AM
(10.9 h; history 10:09) and rests at 79° on her starboard side on the
75 m floor. Why: her growth through the night is the water running
along A Deck over the bulkhead tops, and no tuned value of the unsourced
openings gives both an 18° first hour and an on-time end (openings down
into her machinery instead give a flat 16.5° all night). The sim README
("The Andrea Doria's calibration") records each tuned value. The test
pins the amended bands.

R7. **The Stockholm's spec** (`ships/stockholm.ts`, `noWreck: { story:
"doria" }`): 160 m LOA, 21 m beam, 7.9 m draught, ice-strengthened raked
bow, `serviceSpeedKn` 17; floats by physics with her crushed bow (a
sims-lane test: afloat, down by the head about a metre). Crossover swap
as the Storstad (the Doria strikes her in her own story).

R8. **The Stockholm is drawn as her full model** in the crash at every
tier (`FULL_MODEL_RAMMERS`, a lighter build at low tier), with her real
crushed bow after the blow (new: a crush on the full model).

R9. **What if.** Compartment chips ("The Stockholm's bow hits here"), and
toggles: **"They pass the right way"** (both turn right and pass port to
port: no blow, she sails on to New York; the Heritage's `passBy` seam),
and **"Tanks filled with sea water"** (the deep tanks ballasted: the
honest physics says how much less she lists). Optional save fields, no
migration.

R10. **Scene.** Night fog at sea (the Empress's fog, at sea not river),
the Stockholm out of the fog; the Doria's lights; her starboard
(low-side) boats lowered, the port boats left hanging; the Île de France
lit up all over standing off from about 2 AM (if affordable: a lit liner
model; else a follow-up); dawn and morning daylight for the capsize (the
"days" light pipeline on her clock), the fog gone; optionally a small
plane circling (the photographers). Her wreck on her side on the floor.

R11. **Words.** Plain and exciting. Captions: fog at sea, last night
before New York; two ships see each other on radar but guess wrong; one
turns left, one turns right; the Stockholm's strong bow goes into her
side; she leans over and the boats on the high side can't come down;
ships race to help; the Île de France lights up the night; everyone is
taken off; in the morning she rolls over and sinks. End card leads with
the rescue (about 1,660 saved, five ships). No death tolls. History
note: the Stockholm limped to New York with her bow crushed, got a new
bow, sailed for 70 more years under many names, and is now being taken
apart. The Doria lies on her side 75 m down.

R12. **Line them up / ram mode.** Both ships named; the new ram pairs
rerun and their rows added to the ram README.

R13. **Paints.** Doria: "Her Italian Line colours, 1956" (default, as
the facts table), "Her line's later white hull" (white hull, same
funnel), fun paints (`linerFun`). Stockholm: "Her Swedish American Line
colours, 1956" (white hull, yellow funnel, no crowns), fun paints.

R14. **Dive.** 75 m, on her side; look-only finds: her name on the stern,
where the admiral's bronze statue stood (raised in 1964), where her stern
bell hung (raised 1985), first-class china, a pool aft, sea life
(anemones, cod). The Stockholm: no dive.

R15. **Analytics.** `doria`, `stockholm` in ship enums, `doria` in wreck
enums, new What-if toggles if toggles are an enum; rules, dashboard and
rules tests together. Update the two tests that use `"andrea-doria"` as
an unknown ship to another unknown name.

R16. **Release.** 1.45.0 (next free minor). `doria`, `stockholm` appended
to SHIP_IDS. Changelog in plain words.
