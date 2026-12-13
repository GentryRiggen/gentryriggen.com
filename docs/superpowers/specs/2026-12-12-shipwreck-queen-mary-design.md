# Shipwreck: the Queen Mary (design)

## Why

Gentry's sons (6 and 8) love the game; realism of the core game is
sacred. Cunard's RMS Queen Mary never sank. Her story is the giant wave
of December 1942: a troopship crossing to Scotland in a gale, she was
struck broadside by a wave reported as 28 m (92 ft) high, heeled to a
reported 52°, and rolled back upright. She is the game's first ship
whose story is a near miss: she survives, and today she is a hotel in
Long Beach, California. Her big rolls gave Paul Gallico the idea for
_The Poseidon Adventure_ (1969), which the game's made-up Poseidon
already nods to.

Goals: the Queen Mary as a full ship (spec, model, two real paints and
the fun ones, story, What if, crossovers both ways, Line them up, ram
mode, dive as a no-wreck ship); the heel from honest physics only (a
wave's blow against her real stability); a story of a few minutes.

Non-goals (follow-ups): walking her; her October 1942 collision with HMS
Curacoa (a ram-mode story); "A bigger wave" What if (needs her
superstructure's doors and windows modelled so a capsize is honest);
her rooms in X-ray; the two days' sail to the Clyde played out.

Anti-goals: a scripted roll (no `peakDeg` rule); a number tuned to 52°
without saying so; company logos; changing any other ship's data or look.

## Sources

- [WP-QM] Wikipedia, "RMS Queen Mary": https://en.wikipedia.org/wiki/RMS_Queen_Mary
- [WP-RW] Wikipedia, "List of rogue wave incidents" (December 1942):
  https://en.wikipedia.org/wiki/List_of_rogue_waves
- [SM] Smithsonian Magazine (2025), "How a near shipwreck on a luxury
  ocean liner inspired The Poseidon Adventure":
  https://www.smithsonianmag.com/history/how-a-near-shipwreck-on-a-luxury-ocean-liner-inspired-the-poseidon-adventure-and-a-decade-of-disaster-movies-180987806/
- [WHN] Warfare History Network, "RMS Queen Mary's war service":
  https://warfarehistorynetwork.com/article/rms-queen-marys-war-service-voyages-to-victory/
- [OLM] Ocean Liners Magazine, "Queen Mary's Long Voyage" (2017):
  https://oceanlinersmagazine.com/2017/12/22/queen-marys-long-voyage/
- [STAB] "The Queen Mary's Stabilizers": https://www.sterling.rmplc.co.uk/history/stabiliz.html
- [GODA] Goda, Haranaka and Kitahata (1966), the breaking-wave slam on a
  pile, F = ½ ρ C_s c² λ η_b D, C_s = π; [WO] Wienke and Oumeraci (2005),
  "Breaking wave impact force on a vertical and inclined slender pile",
  Coastal Engineering 52: C_s = 2π at impact, curling factor λ = 0.46 for
  a plunging breaker; η_b = 0.78 H at breaking (both).

## Facts

| Fact     | Value                                                                                                                                                                                                     | Source       |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Size     | 310.7 m (1,019.4 ft) overall, 294.1 m (965 ft) between perpendiculars, 36.0 m beam, 11.8 m draught; 77,400 long tons (78,642 t) displacement; 80,774 GRT (81,237 from 1947); three funnels                | [WP-QM]      |
| Life     | Maiden voyage from Southampton 27 May 1936; Blue Riband August 1936 (30.14 kn west, 30.63 east), lost to the Normandie 1937, won back 1938 (30.99 / 31.69 kn), held to 1952                               | [WP-QM]      |
| War      | Troopship from 1940, "Light Sea Gray" paint; the "Grey Ghost"; record 16,683 aboard (15,740 troops, 943 crew), 25–30 July 1943                                                                            | [WHN] [OLM]  |
| The wave | December 1942, 10,389 US soldiers and 950 crew (11,339 aboard), in a gale 700 mi (608 nmi) from Scotland: a 92 ft (28 m) wave broadside; "listed briefly about 52 degrees before slowly righting herself" | [WP-RW]      |
| After    | She left Gourock on 23 December 1942 for her "Long Voyage" to Sydney                                                                                                                                      | [OLM]        |
| Gallico  | Paul Gallico was in her dining saloon in 1937 when she rolled hard; it gave him the idea for _The Poseidon Adventure_ (1969); the 1972 film was partly shot aboard her                                    | [SM]         |
| Rolling  | "Even before the war it had a tendency to roll in heavy seas"; stabiliser fins fitted 1957–58                                                                                                             | [WHN] [STAB] |
| Today    | Left Southampton for the last time 31 October 1967; permanently moored at Long Beach, California: a hotel, museum and convention space                                                                    | [WP-QM]      |

**Changed from the brief while checking:**

- **Troops:** about **10,400** soldiers (11,339 people aboard) on the
  wave's crossing, not 16,000 [WP-RW]. 16,000-odd was her October 1942
  crossing (the Curacoa) and the 16,683 record was July 1943.
- **Gallico:** he did not hear the 1942 story; he felt her roll in 1937
  [SM]. The game says her great rolls gave him the idea.
- **The 52°:** "reported" (a retold account, cited by Wikipedia to a
  troopship history site and to Carter's _No Greater Sacrifice, No
  Greater Love_), not a log reading. The "three more degrees and she
  would have capsized" claim does not survive physics: her intact hull's
  righting lever is still rising at 70° (R5).
- **Gourock:** no source names where the wave's crossing ended; she was
  at Gourock to leave on 23 December [OLM], and her crossings ran New
  York–Gourock [WHN]. The game says she reached Scotland (Gourock, on the
  Clyde), a ruling.

## Rulings

R1. **Her data** (`lib/shipwreck/ships/mary.ts`): dimensions as above;
hull lines her sister's (`elizabeth.ts`, copied, never shared) with her
own overall length (a less raked stem: 8.6 m overhang, the Queen
Elizabeth's 12.2 m); decks and subdivision rulings (four boiler rooms,
two engine rooms and the turbo-generator room [WP-QM]); her hull floats
at 11.5 m at 78,642 t.

R2. **Her load on the wave's crossing.** Without her soldiers: 77,392 t,
KG 13.0 m (GM about 1.6 m upright: ours, 1930s express liners 0.8–3 m; a
5 ft figure is quoted for her without a source). Her soldiers: 11,339
people (soldiers and crew are counted together as the source counts
them; the crew's weight is small beside the ship's) at 110 kg each with
kit (ours, 90–130 kg), 1,250 t, their centre 24 m over the keel (ours:
the decks from C to the boat deck, where the troops were berthed): the
real crossing 78,642 t, KG 13.18 m. `troops` in her spec
(`SimOptions.troops: false` takes them off for the tests; not a What if,
R8).

R3. **The wave** (`wave.group`): 28 m crest to trough [WP-RW], one big
crest, period 13 s (ours, 12–15 s: a steep winter North Atlantic wave
that breaks), from her starboard beam (ours: the side is not recorded;
she heels to port). Her storm around it: a winter gale, Hs 8 m (ours,
6–10 m: a 28 m wave is a rogue at over twice Hs), 12 s, 45 kn wind.
The wind heels her too (`heel.wind`, as the Concordia's: about
7,200 m² of her side, lever 16.8 m, C_d 1.0): about 2° to port.

R4. **The blow (physics with stated inputs; `wave.blow`, new).** A
breaking crest's slam on her side [GODA] [WO], on the relative normal
speed squared (standard slamming physics): F = ½ ρ C_s v² · A while
v > 0, v = c |sin β| − her struck band's own speed away from the crest
(her roll rate × the band's lever about G; the sim has no sway),
c = gT/2π her wave's speed, β off her bow (as the wind's). A is her own
side within the breaking band (`blowStruck`: her hull to the deck edge
and her superstructure boxes, from η_b (1 − λ) to η_b over the still
sea), along L = 150 m of her (ours, 75–200 m: the breaking front of a
rogue crest, half her length; never more than her LBP); η_b = 0.78 H the
breaking crest's height, λ = 0.46 the curling share of it that strikes,
C_s = 2π [WO]. A moment about her centre of gravity (the struck area's
centroid height over the still sea less G's: a free body), triangular in
time (Goda's: full at the strike, gone after τ = λ η_b / c, the time the
curl takes to sweep its own height). Over each step the blow alone gives
1/v growing by K ∫e (K = ½ ρ C_s A ℓ² / I), exact in closed form from
her roll rate at the step's start with the triangle integrated exactly
(`blowStep`), so her band never outruns the crest: a light ship is
bounded, not spun. No rule sets or limits
her roll: her stability (her hull's real righting lever), inertia and
damping take it from there. The rogue group is out of her ride (as the
Poseidon's); her swell's ride fades out at the wave and back in once the
group has passed. Report the peak against the reported 52°, and the
sensitivity (each input at its range's ends).

R5. **Her superstructure stays tight** (no openings): with it, her
righting lever rises to 70° and beyond. Physics says she cannot capsize
from 52° with her hull tight (Limits). A bigger-wave What if waits for
her doors and windows to be modelled.

R6. **Her story's clock and end.** A December afternoon (ours: 2:30 PM
ship's time, grey daylight under the gale, dusk by the end); the wave
reaches her a minute in; `rideOut` (the Poseidon's rule) ends the run
"She made it!" once she is within 5° after 4 minutes. The end card adds
that she reached Scotland two days later, and an epilogue card: the
Queen Mary today, a hotel in Long Beach.

R7. **Paints.** Wartime grey, 1942 (her story's, the default): grey
hull, upperworks and funnels ("Light Sea Gray" [WHN]) over a dark red
bottom. Cunard, 1936: black hull, white upperworks, red boot-topping,
Cunard red funnels with black tops and two thin black bands (her
photographs; as the Queen Elizabeth's Cunard). The liners' fun paints
(skip `fun-cunard`).

R8. **What if** (physics): the wave's size and side, as the Poseidon's:
the real wave, a smaller one (14 m), one from ahead (no blow: she pitches
over it). No "No soldiers aboard": without them she heels 0.4° less (the
blow's half second is too short for her stability to matter; her
inertia sets the peak), not a choice worth a button. `troops` stays in
her data.

R9. **The scene.** A North Atlantic winter gale: grey sky, big seas,
spray and wind streaks, daylight to dusk; the giant wave drawn (its
group in the shared sea); no people drawn (the convention).

R10. **Words.** Plain and exciting; "about 10,000 soldiers"; the
Poseidon link in a fact card and the parent line; no blame.

R11. **Line-up.** The two Queens side by side, named. The label size
floor is reworked so adding a ship never needs it lowered again.

R12. **Dive.** No wreck (the Triumph's pattern): she dives only in
another ship's story; her site says she never sank and lies at Long
Beach today; look-only finds on her model.
