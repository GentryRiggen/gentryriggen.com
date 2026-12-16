# Shipwreck: the $1 Yacht, the boat that sank as soon as it got wet (design)

## Why

Gentry's son asked for "the MrBeast video where one of the ships sank": the
$1 boat at the start of "$1 vs $1,000,000,000 Yacht!" (June 2023). Nobody was
hurt, so this is the game's silliest story: a tiny, worn-out yacht bought for
one dollar goes in a lake, fills with water, and everyone jumps off.

Goals: a full ship like every other (spec, model, paints, her own story, What
ifs, crossovers both ways, line-up, ram, dive, stickers, movie). A child who
has seen the video recognises her at once: white boat, long dark side windows,
quarry cliffs, the crane, stern going down first, people jumping.

Non-goals: walking her decks; the video's other boats.

Anti-goals: a likeness of MrBeast or anyone in the video (figures are the
game's tiny faceless ones); his logo, catchphrases or any hint he made or
endorsed this; quotes put in anyone's mouth; stating our guesses as facts;
claims that the sinking was staged or why she leaked (no source says). He is
named only as a plain fact in the help/fact card, the parent line and the
changelog ("from a MrBeast video"). Her title is "The $1 Yacht".

## Sources

- [FT] summary and auto-captions of the video: https://fasttube.cc/en/v/48h57PspBec
  (sold for $1; storage cost $18,000; sinking "right when we put it in the
  water"; the crew jumps off)
- [TIME] https://time.com/6287028/mrbeast-youtube-views-record/ ("$1 (which
  sinks within the first few minutes of the video)")
- [SCB] https://supercarblondie.com/mrbeasts-sunken-yacht/ (Circle H Scuba's
  dive: her name Winter Haven; GoPro mounts still on her; popular with divers)
- [MAP] Fantasy Lake's 2025 scuba map, https://www.gofantasylake.com/diver-resources
  (buoy 9 "Beast Yacht" 35 ft; nearby: VW Jetta 33, bus 26, rock crusher 33,
  sailboat 37, airplanes 18 and 37, helicopter 25, glass-bottom boat 65)
- [HIST] https://www.gofantasylake.com/lake-history (a quarry; a spring
  flooded it in 1950; the rock crusher was left behind)
- [TDS] https://trianglediveshop.com/fantasy-lake-adventure-park/ (Rolesville,
  NC; most of it 40 ft or shallower)
- [PH] reference pictures, `/Users/griggen/dev/code/personal/shipwreck-shots/dollar-yacht/ref-00..05`
  (reference only: never ship them or trace them into textures)

## What is known, and what is ours

Known [PH]: white fibreglass motor yacht; one long row of big dark windows low
in each side (just over the water); flat deck over them; a raised saloon
forward with a flybridge on it (wheel, seat, a wet bar with an oval sink);
thin metal rails; an open after deck with a notched platform at the stern;
"WINTER HAVEN" in dark serif capitals across her stern; a lifebuoy on her
side. Launched beside a low rock ledge with a yellow mobile crane on it. She
went down stern first, leaning a little to starboard, beside buoy 9, people
standing on her high side. A small white motorboat stood by.

Ours (say so in the data file): length 17 m, beam 4.6 m, draught 0.85 m, about
22 t (scaled from the people and boat beside her in ref-00, and usual for
such a boat); where the water got in (leaks low at her stern); how long she
took (no source; the video is edited); the day and hour (video out 10 June
2023; ours: a spring morning, 2023, 10:00 AM); the lake's plan beyond ref-00/04.

## Rulings

R1. **Id `winterhaven`**, WreckId, last in SHIP_IDS. Name "The $1 Yacht", sub
"Winter Haven, 2023". Year 2023 is her sinking; her build year is unknown.

R2. **New cause `"leaky"`**: nothing hit her; she was worn out and leaked.
Wired everywhere `cause` is switched. Title group: a new group "Leaky" with a
drip icon (none of the others is true of her).

R3. **She sinks by physics.** Three or four spaces, leaky bulkheads between
them, openings low at her stern, then her side windows and after deck as they
go under. Fresh water (998). Calibrate to: stern first, 5–15° to starboard,
under in about 3–4 shown minutes with everyone off well before. Resting
nearly upright at 10.7 m. No rule tips or sinks her. Check the time step is
stable for a 22 t body; if the engine needs a finer step, make it hers alone.

R4. **The launch.** In the pre-roll the crane lowers her the last few metres
on two slings (a look only: an offset that ends at 0 at the first event), the
slings go slack, and the leak starts as she floats.

R5. **The people.** About five tiny figures aboard, faceless. They go to her
high end as she tips and jump one by one (cannonballs, splash), swim to the
little white motorboat and wave. All five are always safe: shown, said and
counted ("5 of 5 safe"). A look over the sim, driven by her pose; in every
What if and crossover they behave sensibly (nobody jumps from a boat that
stays up).

R6. **The joke.** A HUD counter, "Money lost", from $0.00 to a grand total of
$1.00 in step with the water aboard, with a big finish. Cha-ching at the
start. Glug sounds. Captions in plain words for a 6-year-old, e.g. "One
dollar! What a deal." / "The floor is wet. That is not a good sign." / "Glug."
End card: "Total damage: $1.00. Everybody is fine, just very wet."

R7. **What ifs.** (a) "Plug the leaks" (she floats, motors off across the
lake: the best dollar ever spent); (b) choose where she leaks (front, middle,
back), the existing spots editor. Report honestly what each does.

R8. **The scene.** A flooded quarry on a bright day (ref-00, ref-01): clear
blue-green calm water, pale granite ledges and low cliffs, a green tree line
all round, the yellow crane, a small shed, a few tiny people on the ledge,
white numbered buoys with a big 9 beside her, the little motorboat. No ocean
horizon, swell, or seagulls' sea sounds. Cameras sized for a 17 m boat: she
fills the frame as other ships do.

R9. **Crossovers.** Another ship in this story leaks in the quarry: the lake
grows (and deepens) to fit the guest, a look and a stated rule. Every guest
sinks there (1.67.1, asked for): she leaks in every room (sim README). The yacht in
other stories: existing rules, whatever happens to a 17 m boat. Ram: existing
rules, but her hull is thin fibreglass, not steel, so it opens at a far
smaller blow (`ramHull`, ours; changed after Task 1, when even the Titanic
only dented her); must be stable. Being hit by the Titanic is allowed to be
funny.

R10. **Model.** Three tiers from [PH]; scale to high ≤ 60k triangles and ≤ 12
draws. Paints: real "White, with scuffs" (default); fun ≥ 5, with "The
billion-dollar gold" first.

R11. **Dive.** 10.7 m, green freshwater, sunlit, daylight at the bottom; she
is whole, a little algae. At least five finds, each seen in [PH]/[SCB]: her
name, the steering wheel, the little sink, a camera mount, the long windows.
Around her (looks, from [MAP]): a bus, a VW car and a helicopter on the
bottom, and buoy 9's line. Our positions. Fish only if sourced.

R12. **Line-up.** Named and findable beside the giants (the smallest ever).

R13. **Privacy and analytics.** Enum value `winterhaven` only, with the rules,
the rules tests and the dashboard.

R14. Release 1.67.0 (or the next free minor).
