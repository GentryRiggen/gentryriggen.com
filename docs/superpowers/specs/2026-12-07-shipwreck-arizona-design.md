# Shipwreck: the USS Arizona at Pearl Harbor (design)

## Why

Gentry's sons (about 6 and 8, on an iPad mini 6) asked for the USS
Arizona, and Gentry asked for the planes' bombing runs as the exciting
part. She gets what every ship has: her own hull and model, paints, What
if, the wreck picker (any ship in any wreck), Line them up, Dive the wreck
and ram mode. Her story is the first air raid: bombs, then a magazine
explosion, then she settles upright on a shallow harbour bottom.

Goals:

- USS Arizona (BB-39), a Pennsylvania-class battleship as rebuilt in
  1929–31: about 608 ft, grey, two tripod masts with fighting tops, four
  triple 14-inch turrets, one funnel.
- Her morning at Pearl Harbor, 7 December 1941, from the alarm at 7:55 AM:
  formations of propeller planes, near misses with tall splashes, the
  8:06 AM bomb near turret 2, her forward magazine's blast seven seconds
  later (a flash, a huge orange fireball, a tall black smoke column), the
  foremast tipping forward, and her settling on the bottom in about nine
  minutes, upright, decks awash, fire, smoke and an oil sheen. Physics:
  the blast's holes and her open doors flood her; the floor stops her.
- Then the scene fades to today: the white USS Arizona Memorial across
  her sunken hull, her outline under clear water, a few drops of oil (the
  "black tears") and the flag on the memorial's flagpole. Calm.
- What if: choose where the big bomb lands, or let it miss (she takes the
  near misses and floats, as some other battleships there were later
  repaired).

Anti-goals: no people, no bodies, no blood, nothing grim in the playful
UI. The planes are plain dark silhouettes with no national insignia;
nothing shoots at them and nothing is shot down. The loss of life is
stated once, factually, in the parent line only (R9).

## What she is (sources)

| Fact         | Value                                                                                   | Source |
| ------------ | --------------------------------------------------------------------------------------- | ------ |
| Length       | 608 ft (185.3 m) overall                                                                | [WP-A] |
| Beam         | 97 ft (29.6 m) at the waterline as built                                                | [WP-A] |
| Draught      | 29 ft 3 in (8.9 m) at deep load as built                                                | [WP-A] |
| Displacement | 29,158 long tons standard, 31,917 deep (1916); 37,654 long tons on trials after rebuild | [WP-A] |
| Guns         | twelve 14-inch/45 in four triple turrets, numbered I–IV from forward                    | [WP-A] |
| Masts        | tripod masts with three-tier fire-control tops (1929–31 rebuild)                        | [WP-A] |
| Speed        | 21 kn design; 20.7 kn on trials after the rebuild                                       | [WP-A] |
| Crew         | 1,512 aboard on 7 December 1941                                                         | [WP-A] |
| Alarm        | about 7:55 AM                                                                           | [WP-A] |
| Hits         | four hits and three near misses; the last hit at 8:06 AM                                | [WP-A] |
| The bomb     | a 41 cm armour-piercing shell made into a 797 kg (1,757 lb) bomb, near turret II        | [WP-A] |
| Magazines    | exploded about seven seconds after it                                                   | [WP-A] |
| Lost         | 1,177 of the 1,512 aboard                                                               | [WP-A] |
| Fires        | burned for two days                                                                     | [WP-A] |
| After        | upperworks scrapped 1942; aft turrets removed, forward turrets left in place            | [WP-A] |
| Memorial     | 184 ft long, straddles the hull without touching it, dedicated 30 May 1962              | [WP-M] |
| Flagpole     | attached to the severed mainmast                                                        | [WP-M] |
| Black tears  | oil still rises from the wreck to the surface                                           | [WP-M] |
| Vestal       | the repair ship alongside her that morning                                              | [WP-A] |

Sources:

- [WP-A] Wikipedia, "USS Arizona (BB-39)": https://en.wikipedia.org/wiki/USS_Arizona_(BB-39)
- [WP-M] Wikipedia, "USS Arizona Memorial": https://en.wikipedia.org/wiki/USS_Arizona_Memorial

Not found (rulings below): her 1941 beam, draught and loading, her KG, her
watertight subdivision, the depth at berth F-7, her heading, the Vestal's
side, the time she took to settle, the blast's extent, her 1941 paint.

## Rulings

R1. **Her hull and parts** (`lib/shipwreck/ships/arizona.ts`). LOA 185.3 m
[WP-A]; LBP 182.9 m (her 600 ft waterline, ours); beam 32.4 m over her
1929–31 torpedo bulges (ours: 97 ft + about 9 ft); depth 13.0 m to her
main deck amidships, a sheer rising 3.2 m to an upright stem and 0.6 m to
a round cruiser stern. A full battleship hull (block coefficient about
0.68). Turrets at x 56 and 40 (No. 2 superfiring) and −48 (No. 3
superfiring) and −64; the foremast tripod at x 24 (fighting top 38 m),
the mainmast at −22 (33 m), the funnel at x 4. From her photographs.

R2. **Her condition that morning**: 38,258 t (her trials displacement
[WP-A]); KG 12.6 m, GM about 2.5 m (a battleship's 2–3 m). She floats at
9.0 m. Moored, no way, no drift; no pumps once the blast took her power.

R3. **Subdivision (ours)**: ten spaces aft to forward: steering gear, turret
4 magazine, turret 3 magazine, engine rooms, after and forward boiler
rooms, turret 2 magazine, turret 1 magazine, forward stores, fore peak.
Bulkheads to the main deck: her armoured second deck (10.6 m) closed each
space's top, which the sim cannot model, so the bulkheads stand to the
deck above it. (With the second deck as their tops, any trim spilled her
water space to space and she rolled over in ram mode, even as the
rammer.) Magazines' permeability 0.7.

R4. **The blast (ours: [WP-A] says the forward part collapsed)**: at 8:06:07
her side and bottom torn open at turret 2's magazine (36 m²), turret 1's
(24 m²), the forward boiler room (12 m²) and the forward stores (8 m²),
half each side, keel to 7.5 m; the bulkheads either side of turret 2's
magazine torn (10 m² each). Three near misses (8:00:30, 8:03, 8:05; ours)
spring 0.03 m² of plates each.

R5. **Her open doors (ours)**: a Sunday morning in harbour, her watertight
doors aft of the blast stood open, 3.0 m² each (a calibration inside
1.0–3.5 m²): the water runs aft and she settles. Sweep (bulkheads to the
main deck): 2.0 m² → stern on the bottom 12.9 min after the hit; 3.0 →
8.7; 3.5 → 7.6. In other stories
her doors are shut (they were her morning's).

R6. **The harbour**: 13.2 m (about 43 ft) to the mud at her berth (ours,
12–14 m: her main deck awash once she sits on the bottom, as the wreck
lies); sea water.

R7. **Clock, place, light**: shown t = 0 is 7:55 AM (the alarm). Pearl
Harbor at 21.365° N, 157.950° W; Hawaii was then UTC −10:30, so 7:55 AM is
18:25 UTC, and the sun is worked out for it (low in the east-south-east).
Her heading 225° (ours: bow to the south-west along Ford Island's shore,
the island on her starboard side). The run ends at 8:25 AM.

R8. **Paints**: real: her 1941 dark grey (Measure 1: dark grey below the
funnel top, light grey above; from photographs, the default) and her 1916
light grey. Fun: the Great White Fleet's white and buff, 1918 zigzag
dazzle, 1943 navy blue, 1944's two greys, 1950s haze grey (paints US
warships wore in other years).

R9. **Words**: new cause `"bomb"`. Planes and bombs, never people. The
captions: the planes come; a bomb misses and splashes; the big bomb; the
magazine's blast; she settles on the bottom; she burns. The parent line
says "1,177 sailors were lost, and many still rest aboard her"; the end
card's history note says she is a memorial. No "killed", no "enemy"; no
nation is named in the playful UI.

R10. **Dive**: Pearl Harbor at 13 m, murky green harbour water, no life
drawn (none reported in the sources read). The intro says it is a pretend
visit to a memorial. Finds: turret 3's ring, her mainmast (the flagpole),
the black tears, her bow, a porthole.

R11. **The scene** (`PearlHarbor.tsx`, `AirRaid.tsx`): Ford Island (a low
green strip and a hangar row) on her starboard side, the Vestal (a simple
grey hull, one funnel) alongside to port (ours: which side is not in the
sources read); formations of three dark propeller planes on each pass
(`bomb.passes`), a propeller drone and a falling whistle; near-miss
columns; the blast (a white flash, an orange fireball, a tall black smoke
column); fires and smoke while she burns; an oil sheen; and from 8:20 the
memorial fades in over her (today). A new `shipwreck-arizona-raid` perf
scene.

R12. **What if**: spots are her compartments (where the big bomb lands);
her real spot gives her real blast; another magazine blows up the same
way there; any other space gets a 4 m² hole low down; none chosen: the
big bomb misses and she floats (the near misses always happen).

R13. **Crossovers**: any ship in the raid: the blast's holes moved onto
her by share of length (only her real spot blows up: other ships have no
magazines); the Arizona in other stories: her own ten spaces, doors shut.
She capsizes in the liners' wrecks (no bulge wing spaces: a follow-up).

R14. **Release**: Shipwreck 1.37.0. Analytics: `arizona` in the ship enum
(gameEvents, rules, dashboard together).

## Follow-ups

- Her torpedo bulges as wing spaces (she rolls over too easily in other
  ships' wrecks).
- Rooms inside her (an interior walk); her magazines in the X-ray.
- Her collapsed bow drawn as the wreck lies (the model stays whole).
- Daylight smoke darkening the sky over the harbour.
