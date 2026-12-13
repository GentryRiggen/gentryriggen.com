# Shipwreck: the Queen Elizabeth (design)

## Why

Gentry's sons (6 and 8) love the game; realism of the core game is
sacred. Cunard's RMS Queen Elizabeth, once the biggest passenger ship in
the world, ended as the Seawise University: being refitted as a floating
university in Hong Kong harbour, she caught fire in several places at
once on Sunday 9 January 1972, and the fireboats' water, lying high up in
her burning decks, rolled her onto her side the next day. Nobody died. The
game already has the closest match (the Normandie, 1.36.0: a liner on fire
whose hoses' water rolls her over), so her story reuses that machinery and
adds what is new: open water on both sides, a story that runs from late
morning into the small hours (lapse physics, the Andrea Doria's), and Hong
Kong round her.

Goals: the Queen Elizabeth as a full ship (spec, model, two real paints
and the fun ones, story, What if, crossovers both ways, Line them up, ram
mode, dive); the capsize from honest physics only; a few minutes of play
with clear clock times.

Non-goals (follow-ups): walking her; her SEAWISE UNIVERSITY name boards
(a livery is paint only and her name boards are shared); the plum blossom
on her 1972 funnels; the Queen Mary (her sister: the line-up's spacing and
the cameras are ready for her); her rooms in X-ray.

Anti-goals: a scripted list or capsize; blame (a court of inquiry found
the fires were set on purpose by persons unknown: the game says "thought
to be set on purpose, but no one was ever caught"); company logos;
changing any other ship's data or look.

## Sources

- [WP-QE] Wikipedia, "RMS Queen Elizabeth": https://en.wikipedia.org/wiki/RMS_Queen_Elizabeth
- [WP-1972] Wikipedia, "List of shipwrecks in 1972": https://en.wikipedia.org/wiki/List_of_shipwrecks_in_1972
- [RMG] Royal Museums Greenwich, photograph of her capsized:
  https://www.rmg.co.uk/collections/objects/rmgc-object-1135774
- [OLM] Ocean Liners Magazine, "Queen Elizabeth (1940) meets a fiery end" (2021):
  https://oceanlinersmagazine.com/2021/01/09/queen-elizabeth-1940-meets-fiery-end/
- [NAFI] NAFI, "Fire breaks out on Queen Elizabeth": https://www.nafi.org/blog/fire-breaks-out-on-queen-elizabeth/
- [HIS] History.com, "Fire breaks out on Queen Elizabeth":
  https://www.history.com/this-day-in-history/january-9/fire-breaks-out-on-queen-elizabeth
- [ZOL] Zolima CityMag, "Hong Kong's Ocean Giant, Part II":
  https://zolimacitymag.com/hong-kong-ocean-giant-sea-of-fire-seawise/
- [SCMP] South China Morning Post (2024, the fire; 2021, the wreck):
  https://www.scmp.com/news/hong-kong/health-environment/article/3247767/hundreds-rescued-inferno-engulfs-former-luxury-liner-queen-elizabeth-hong-kongs-victoria-harbour,
  https://www.scmp.com/magazines/style/leisure/article/3144126/old-hong-kongs-50-year-old-shipwreck-how-worlds-largest

## Facts

| Fact    | Value                                                                                                                                                | Source          |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| Size    | 314.2 m (1,031 ft) overall, 36.0 m beam, 11.8 m draught; 83,673 GRT; two funnels                                                                     | [WP-QE]         |
| Life    | Launched 27 Sep 1938; troopship from 1940 (the secret dash to New York, March 1940); Cunard 1946–1968                                                | [WP-QE]         |
| End     | Sold 1970 to C. Y. Tung; Seawise University (a pun on his initials), a floating university                                                           | [WP-QE] [ZOL]   |
| Fire    | Sunday 9 Jan 1972, in several places at once (four, citing the SCMP); arson by persons unknown                                                       | [OLM] [WP-QE]   |
| Capsize | 10 Jan 1972, from the fireboats' water; onto her starboard side; burned until 13 January                                                             | [WP-1972] [RMG] |
| People  | Nobody died                                                                                                                                          | [NAFI] [HIS]    |
| Place   | Victoria Harbour, the western anchorage                                                                                                              | [ZOL]           |
| Wreck   | Cut up 1974–75; her keel, boilers and engines left on the floor; buried under the container terminal                                                 | [WP-QE] [ZOL]   |
| Saved   | An anchor and the letters Q and E (shown in the US); two brass fire plaques (Aberdeen Boat Club); her last ensign (Marine Police); 5,000 Parker pens | [WP-QE]         |
| Film    | The Man with the Golden Gun (1974) used the wreck as a secret base                                                                                   | [NAFI]          |

Changed or settled while checking: she capsized onto her **starboard**
side [RMG]; nobody died [NAFI] [HIS]. Not found (rulings, below): the
fire's start time, the capsize time, the harbour's depth there, her
resting angle, her 1972 funnel colours, where the fireboats lay.

## Rulings

R1. **Her data** (`lib/shipwreck/ships/elizabeth.ts`): dimensions as
above; LBP 294 m, deck heights, 14 compartments with bulkheads to D deck,
hull lines from her photographs (no plans are public): rulings with their
ranges in the file and the sim README.

R2. **The fire's water is the only cause.** The Normandie's machinery:
`hoses` pour into her burning houses (promenade, boat, sun decks, the
after house and the bridge), the water lies level in their rooms
(`rooms`, `boxWaterAtSide`), and the sea comes in through her leaking
side doors and open scuttles as she lists. No rule lists or rolls her;
`aground` only lays her at her rest (75° to starboard) once physics has
her on the floor past 45°.

R3. **The hoses** (ours: no figure found): 0.125 m³/s in all, from
11:30 AM to 7:00 AM on the 10th, 58% from her starboard side. The real
side the boats favoured is not known; the share is the calibration's one
dial (a symmetric 50% still rolls her to starboard, at 5:28 AM). Results
(sim README, "The Queen Elizabeth's calibration"): she passes 45° at 3:19
AM on Monday and lies on her starboard side.

R4. **Her moorings** (as the American Heritage's lines): a one-point
drift path holds her where she lay until she touches the floor.

R5. **The clock** (`clockLapse`, lapse physics): fire at 11:00 AM (ours,
"late morning"), ×1 for 10 shown minutes, ×10 to 3 AM, ×3 after; the run
ends at noon on the 10th or when she is at rest. Dusk about 6 PM, under
Hong Kong's January sun (`timeOfDay: "days"`). Her lights go out at
12:30 PM (a rule: a ship in refit, no emergency lights).

R6. **Paints.** Seawise University 1972 (her story's, the default): a
white hull and upperworks (red below the waterline, as every ship's); funnels her owner's line's creamy yellow
with black tops (a ruling: no colour photograph of her funnels checked).
Cunard 1946: black hull, white upperworks, red funnels with black tops
and two black bands. The fun paints as every liner's.

R7. **What if.** "Open the sea cocks" (as the Normandie's): openings low
in her machinery spaces from 2 PM sit her down on the harbour floor
upright. The fire water dial (a little, the real day, a lot) as the
Normandie's: a little and she stays upright; a lot and she goes over at
about 10:30 PM.

R8. **The scene.** Hong Kong harbour (`HongKongHarbour.tsx`): green hills
all round, the city on the shores (lit windows from dusk), junks at
anchor; the fires in four places at once, the smoke on the north-east
monsoon (ours), fireboats on both sides (each side's back off as she
heels toward them), the fire's glow at night. No people drawn.

R9. **Words.** Plain and exciting; no blame; the Bond film in the parent
line and the history note.

R10. **Line-up.** Named "Queen Elizabeth"; the labels' size floor lowered
so the row's small ships keep their names.

R11. **Dive.** 15 m, Victoria Harbour, murky green (ours), as she lay
after the fire in 1972, before she was cut up; look-only finds on her
starboard (lower) side: `anchor`, `propeller`, `windows`, `plaques`,
`funnels`, `boilers`. Their facts tell what was saved and that her keel,
boilers and engines lie under the container port.
