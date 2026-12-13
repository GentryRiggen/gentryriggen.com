# Shipwreck: the Vasa, the ship that sank in her own harbour (design)

## Why

Gentry's sons (6 and 8) love the game; realism of the core game is
sacred. The Swedish warship Vasa capsized on her maiden voyage in
Stockholm harbour on Sunday 10 August 1628, after about 1,300 m, in front
of the crowds who came to see her off. She was too tall and too light
below: a breeze's gusts on her sails heeled her until the sea poured in
through her open lower gunports. She lay 333 years in the cold Baltic,
was raised whole in 1961, and is now the most-visited museum in
Scandinavia.

She is the game's first sailing ship (wooden hull, three masts, square
sails, a carved and painted stern, two gun decks, 64 guns) and its first
ship sunk by the wind alone.

Goals: the Vasa as a full ship (spec, model in three tiers, real paints
and fun ones, her own story, What if, crossovers both ways, Line them up,
ram mode, dive); the heel from honest physics only (gusts on her sails
against her own small stability, then the sea through her open gunports);
a story of a few minutes on a sunny Stockholm afternoon.

Non-goals (follow-ups): walking her gun decks; her raising in 1961 played
out; the salvage of her guns in the 1660s played out; her 30-men
stability test as a playable mini-game.

Anti-goals: a scripted heel (no roll rule, no `peakDeg`); a number tuned
to history without saying so; anything scary about the people (the words
say most got away; about 30 died, said once and gently); people drawn on
her decks (the convention); changing any other ship's data or look.

## Sources

- [WP] Wikipedia, "Vasa (ship)": https://en.wikipedia.org/wiki/Vasa_(ship)
  (rev. 1391083484, 12 Dec 2026).
- [VM-ACC] Vasa Museum, "The accident":
  https://www.vasamuseet.se/en/explore/history-of-the-ship-vasa/the-accident
- [VM-FAQ] Vasa Museum, "Short facts about Vasa":
  https://www.vasamuseet.se/en/explore/short-facts-about-vasa
- [CMU] Carnegie Mellon course case study, "The Vasa Capsizes" (from
  Borgenstam and Sandström, _Why Vasa Capsized_, 1995, and the inquest
  testimony): https://www.andrew.cmu.edu/course/67-325/vasa.html
- [WGBH] WGBH (2016), Fred Hocker on why she heeled:
  https://www.wgbh.org/news/2016-10-11/new-clues-emerge-in-centuries-old-swedish-shipwreck
- [YACHT] Yacht.de, "Vasa: the biggest misconstruction of modern times":
  https://www.yacht.de/en/yachts/classics/vasa-the-biggest-misconstruction-of-modern-times/
- [VM-EXC] Vasa Museum, "The excavation" (the sailors' chests):
  https://www.vasamuseet.se/en/explore/history-of-the-ship-vasa/the-excavation
- [VM-HR] Vasa Museum, "The Vasa Museum in an hour" (the lion figurehead):
  https://www.vasamuseet.se/en/visit/always-at-the-vasa-museum/the-vasa-museum-in-a-hour
- Reference photos: `shipwreck-shots/vasa/ref-00..04.png` (Wikimedia
  Commons; captions there).

## Facts

| Fact      | Value                                                                                                                                                                                  | Source                |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| Size      | 69 m sparred length (estimated), 47.5 m between perpendiculars, beam 11.7 m, draught 4.8 m, 1,210 t displacement, 52.5 m keel to mainmast truck (estimated)                            | [WP]                  |
| Rig       | ten sails, 1,275 m²; four set that day: the foresail, fore topsail, main topsail and mizzen                                                                                            | [WP], [CMU], [VM-ACC] |
| Guns      | 64: 48 24-pounders, 8 3-pounders, 2 1-pounders, 6 _stormstycken_ (howitzers); two full gun decks                                                                                       | [WP], [CMU]           |
| Carvings  | over 500 sculptures and more than 200 carved ornaments; painted in bright colours, red and gold                                                                                        | [CMU], [VM-ACC]       |
| Built     | for King Gustavus Adolphus; ordered 1625, built 1626–28 in Stockholm                                                                                                                   | [WP]                  |
| The test  | "Thirty men ran back and forth across the upper deck … the admiral stopped the test after they had made only three trips, as he feared the ship would capsize"                         | [WP], [CMU]           |
| The day   | Sunday 10 August 1628, in the afternoon ("after vespers" [CMU]); warped along the shore by her anchors, then four sails set; "a salute was fired"; gunports open                       | [CMU], [VM-ACC]       |
| The gusts | "A gust of wind filled the sails, and Vasa began to tilt, but she righted herself again. Then another gust came, stronger this time"; she heeled to port                               | [VM-ACC], [WGBH]      |
| The end   | after about 1,300 m; sailed "barely half an hour" [VM-ACC] / "about 20 minutes" [VM-FAQ]; sank in 32 m, 120 m from shore; around 30 of those aboard died                               | [WP], [VM-ACC]        |
| Raised    | found again in the late 1950s (Anders Franzén, 1956); raised from 24 April 1961, "largely intact" after 333 years; museum since 1990 (Wasavarvet until 1988); over 45 million visitors | [WP], [CMU]           |
| Why whole | no shipworm in the Baltic's brackish water                                                                                                                                             | [WP]                  |

**Changed from the brief while checking:**

- **Time she sailed:** not 4 PM: the museum's FAQ quotes a letter of the
  time, "set to sail between 15:00 and 16:00" (https://faq.vasamuseet.se/category/45?lang=en).
  The game's 3:30 PM is the window's middle (R6, changed in Task 4).
- **Aboard:** sources differ: the brief's 100–150; [CMU] 125 crew, wives
  and children and "at least fifty" dead; the museum's FAQ "between
  150-200 people onboard" and "around thirty" dead. The game says about
  30 died (the museum's) and does not give a number aboard.
- **Ballast:** no tonnage is published in what we read (the brief's "too
  little ballast" stands as the cause; Hansson testified there was as
  much "as there was room for" [CMU]). Ours: 120 t (R2).

## Rulings

R1. **Her data** (`lib/shipwreck/ships/vasa.ts`): LBP 47.5 m, beam 11.7 m
(her widest, at her lower gun deck), draught 4.8 m, 1,210 t [WP]. The
hull (ours, from the museum photographs and her model): a narrow, deep
V-ish bottom ("narrow at the bottom and lacked enough belly" [CMU]),
strong tumblehome above the lower gun deck (about 9.6 m across at her
upper deck), the beakhead and bowsprit forward (69 m sparred length: the
bowsprit is not hull), a high square stern. Block coefficient about
0.45 (from 1,210 t at 4.8 m). Decks over the keel at her side amidships
(ours, from her section drawings: ranges ±0.3 m): orlop 3.6 m, lower gun
deck 5.5 m, upper gun deck 7.7 m, upper deck 9.9 m (the hull's top,
`sheerZ`, rising aft); quarterdeck and poop boxes aft to about 19 m at the
taffrail; the forecastle forward. Water density 1,004 kg/m³ (ours,
1,002–1,006: Stockholm's brackish water).

R2. **Her mass and stability.** 1,210 t [WP]. Ours, as a written estimate
in her file's header: hull and timber about 800 t, guns about 75 t, rig
and spars about 90 t, ballast stone 120 t, stores, powder and people the
rest. KG from that estimate, set so her upright GM is about 0.3 m (ours,
0.2–0.45 m: the 30-men test, "rocking violently", and Hocker's "too
heavy" topsides [WGBH]); report the 30 men's static heel (2.4 t at 4 m
off her centre line). Her timber's volume (ours, at 0.95 t/m³ green oak)
and her stone's are taken out of her spaces' permeability (the
Endurance's pattern), so a flooded Vasa is buoyant only by her wood and
sinks only if her weight beats it (physics; she did sink).

R3. **The wind (new physics: `heel.wind.gusts` and `heel.wind.heelPower`).**
A steady breeze plus gusts, each gust a smooth rise, hold and fall of the
wind's speed (`[t, kn]` profile, linear, or rise/hold/fall: the builder
chooses and documents), moment ½ ρ C_d A V(t)² cos β|cos β| h as today,
times cos^n of her heel (`heelPower` n; ours n = 2: a heeled sail shows
less area to the wind and its lever drops, as the US Navy's wind-heel
lever; missing: no factor, so every earlier ship is unchanged). From the
south-south-west [CMU], on her starboard side (she heeled to port [WGBH]).
Her windage (ours, ranges in her file): the four sails set, about 600 m²
(500–700; 1,275 m² for all ten [WP]), centre about 20 m over the water;
her hull and castles about 380 m², centre about 4 m; combined area and
lever; C_d 1.2 (1.0–1.4). The breeze about 4 m/s (8 kn, a light breeze;
3–5 m/s); the first gust about 6 m/s and the second about 8 m/s (ours,
5–10 m/s: "a wind stronger than a breeze" [WP]), each lasting about 20 s.
Report the peak heel per gust, when the lower gunports dip and when she
goes under, against history, and each input at its range's ends.

R4. **Her gunports** (`portholes`, with a new optional `heightM` on a
row: a gunport is taller than a porthole's 0.4 m). Ours: 12 a side on
each gun deck, 0.6 m square, along about 34 m of her side amidships; the
lower ports' sills about 1.2 m over her waterline (1.0–1.4 m: "a little
more than a metre" in the secondary sources), the upper ports' about
3.4 m. All open that day [VM-ACC]. `portholesOpen: false` shuts them all.

R5. **Her spaces.** No watertight bulkheads (a wooden warship): her hold
and gun decks are open fore and aft. Water through a gunport lands on
the gun deck on her low side and runs down hatches and gratings into the
hold (the `tweenDeck` model, or whatever the engine supports best: the
builder picks and documents). No rule floods or sinks her.

R6. **Her story's clock and end.** 3:30 PM she sets sail (ours: "in the
afternoon", "after vespers"); a short run-in under sail (`preRollS`
about 60 s); the first gust at about 3:45 PM (ours: about 1,000 m at
about 1 m/s, 2 knots, her `headway`); the second about a minute later
(ours). Physics then. She lies upright on the floor at 32 m (`seaDepthM`;
her wreck sat upright [WP]), her masts' tops above the water (52.5 m
tall in 32 m: honest; the builder checks whether sources say her
topmasts showed above the water in 1628 and words it only if so). A run she survives ends `floated` at a `shelter` ("on her way to
Älvsnabben", the navy's anchorage she was bound for [WP]) about 10
minutes after the second gust.

R7. **New cause `"gust"`** (words, scene, What if): "the wind". Her What
if is `SimOptions`, no spots (the fire's pattern):

- **Gunports open / shut** (`portholesOpen`, already plumbed through save
  and playback);
- **More ballast** (new `SimOptions.ballast`, her `spec.ballast` extra:
  ours 150 t of stone low in her hold; physics: she sits deeper, so her
  ports come nearer the water, as the shipwrights feared [YACHT]);
- **No gusts** (new `SimOptions.gusts: false`: the breeze alone).
  Report honestly which survive; never tune to make a choice save her.

R8. **Paints.** Real: "Her colours, 1628" (default: dark oiled oak hull,
red-painted bulwark panels, beakhead and gunport lids' insides, carvings
painted and gilded in red, blue and gold, from the museum's 1:10 model
and the colour research); "In the museum today" (dark unpainted oak,
the carvings dark too). Fun: per the fun-paint pattern (a builder's
`sailFun` or similar; liveries test wants ≥5 fun).

R9. **The scene.** Stockholm harbour on a sunny August afternoon in 1628:
calm water with cat's-paws, light gusty wind (gusts darken the water as
they come), Stadsholmen's waterfront with the Tre Kronor castle and a few
church spires, gabled houses, Södermalm's bluffs with windmills, green
islands, a few small rowing and sailing boats. People only as tiny
waving figures on the quay (the cruise terminal's precedent); none on her.
A salute's puff of smoke at the start (sound: one gun). Her masts' tops
show above the water once she is down.

R10. **Words.** Plain and exciting; "the ship that sank before she left
the harbour"; fact cards: the 30-men test; four sails of ten; 64 guns;
500 sculptures; no shipworms; raised 1961; the museum. Gentle: "most of
the people aboard got away; about 30 did not".

R11. **Line-up.** She is the smallest and oldest; she is named and visible
next to the giants (the label rule extended so a very small ship is still
named; her masts make her taller than her length suggests).

R12. **Dive.** Her own dive: upright in about 32 m of dark, cold, green
Baltic water before 1961, whole, her rig as the sources say it was then
(the builder checks: much of it was taken off by salvors), with at
least four look-only finds from the museum's catalogue (a 24-pounder,
the lion figurehead, a sailor's chest, a gunport lid with its lion's
face; builder verifies each). Crossovers and ram mode follow the
existing rules; a sailing ship rams at her own speed (her
`serviceSpeedKn`, ours about 6 kn under sail); what doesn't fit is
listed in the PR.
