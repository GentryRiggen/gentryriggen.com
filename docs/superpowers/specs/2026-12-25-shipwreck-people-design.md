# Shipwreck: people aboard (design)

Date: 2026-12-25. Target release: Shipwreck 1.77.0 (minor; the next free
minor at merge time if another lands first).

## Why

Until now Shipwreck has kept people off its ships ("This game shows only the
ship" on every parent line). Gentry's sons (six and eight) love the idea of
people on the ships, and a sinking is more interesting with people in it.
Gentry asked for it to be "really cool and fun, not super violent, not
terrible, interesting, and they look good": _tasteful tragedy_. The real loss
of life stays in words (the parent line); what the screen shows is people
getting away.

Precedents already in the game: the $1 Yacht's five people
(`lib/shipwreck/leaky/people.ts`, `components/shipwreck/scene/DollarPeople.tsx`,
the faceless toy figure in `scene/figureMesh.ts`, one instanced draw), and the
Titanic film's people on deck and in the boats
(`components/shipwreck/next/boatsAndPeople.ts`: "when her lights fail the decks
are dark, and nobody is shown there again: this is about the ship, not about
anyone being hurt").

## The idea in one line

**Her lifeboats fill with people and row them to safety.** Small faceless
figures in lifejackets gather at each boat station, step in as it swings out,
and are rowed away, rowers pulling; on the few ships where everyone lived, her
people are shown more (on deck, on the ice, at the rail).

## Hard rules (taste)

1. Nobody is ever shown hurt, falling, in the water (the $1 Yacht's jumps stay
   as they are), trapped, burning, or going under with her.
2. People stand on her deck only while it is near level (under about 8° of
   list or trim at their spot) and well above the water, and only near a boat
   that will take them. A boat's group exists from shortly before it is
   lowered until it steps in; once the last boat has gone, nobody is on her
   decks. Fewer figures are shown than really sailed, so nothing on screen
   counts the dead.
3. Faceless toy figures, small, as the $1 Yacht's: no blood, no faces, no
   named real person. At night they are dark shapes lit by the boats' lanterns
   (people look cheap close up and evenly lit: keep them small, and fine as
   silhouettes).
4. No on-screen death counts or "lost" numbers. Positive moments only (a boat
   reaching the water full, the last boat away).
5. Everything is a pure function of the shown time and her track, like
   `dollarPeoplePlan`, so a scrub, a replay, slow motion and the film show the
   same night.

## Which ships

- **People in the boats and at the boat stations:** every story ship whose
  run lowers lifeboats (the `boat-lowered` events and the boats moved in
  `scene/Effects.tsx`): Titanic, Britannic, Lusitania, Carpathia, Empress of
  Ireland, Andrea Doria, Concordia (her boats motor in to Giglio Porto), the
  cruise giants (Icon, Legend, Wonder) and any other ship whose boats leave
  her. Also in What-ifs and ram runs, wherever her boats are lowered.
- **Everyone-safe ships, shown more** (do these after the boats work, as many
  as time allows; list any left as follow-ups):
  - Endurance: her crew on the ice beside the boats on their sledges and the
    camp (all 28 came home).
  - Felicity Ace: her 22 crew in her lifeboat, away from her (nobody hurt).
  - Carnival Triumph: people in Tent City on her top decks (nobody hurt).
  - Olympic: passengers at the rail as the Hawke strikes (nobody hurt).
- **Never people:** USS Arizona, USS Lexington, Edmund Fitzgerald (all 29
  lost, no boats), Vasa, Normandie, Queen Elizabeth/Seawise, Queen Mary, the
  Poseidon, bath time. The $1 Yacht keeps her own five as they are.

## What the player sees

- A boat swung out at its davits with its group beside it; they step in
  (a short hop, staggered), sit, lifejackets on (white or orange by era:
  white cork belts for the 1910s liners, orange from the 1950s on).
- Lowered, it reaches the water full; rowers' arms pull as it rows to the
  ring (the Concordia's and modern boats motor: no rowing, a helmsman).
- Riding a lifeboat (`walk.phase === "boat"`): the rider sits among them; keep
  a seat clear where the rider's eyes are, and nobody in the rider's view
  closer than about 1 m.
- Walking her deck: the groups at boat stations are there too (good, not
  required).
- The film (`playback.movie`): the same people, for free, because it is the
  same scene.

## Settings and words

- A **People** switch in Shipwreck's settings, on by default, so a parent can
  turn them off (a save setting with a default for old saves: a migration in
  `lib/shipwreck/save.ts`, never a reset).
- Parent lines (`components/shipwreck/parentLine.ts`): for ships that now show
  people, replace "This game shows only the ship." with plain, honest words,
  e.g. "This game shows people getting away in her lifeboats, never anyone
  hurt." Ships that never show people keep their line.
- Changelog entry in plain words a six-year-old's parent would follow.
- No new analytics events (that needs schema, rules and dashboard together);
  a follow-up if wanted.

## Constraints

- Performance: one extra draw call for all of a ship's people (instanced,
  as `DollarPeople`), a seated low-poly figure, and a triangle budget that
  keeps iPad mini and older iPads smooth with the Titanic's 20 boats or a cruise
  giant's full set (aim under ~30k extra triangles at the high tier; fewer or
  none far away / at the low tier). Hidden while diving and in the line-up.
- Game kit rules (`docs/games/foundation.md`), Safari 15 compat lint, reduced
  motion (people where the story puts them, arms still).
- Kids' privacy: nothing typed, no analytics.

## Approaches considered

1. **People layer keyed to the boats (chosen).** One generic layer reads the
   boats' places (the same `BoatControls` the effects move) and the
   `boat-lowered` times, seats figures in each boat and stands a group by
   each station before its lowering. Works on every ship that lowers boats
   with no per-ship work, and its taste rules are simple to keep.
2. Crowds walking her whole deck, using the walk deck maps (`SHIP_WALKS`).
   More alive, but people on a tilting, sinking deck is exactly what the
   rules forbid, and every ship needs tuning. Kept only for the everyone-safe
   ships.
3. 2D sprites/billboards. Cheap, but they look flat beside the ships' 3D
   models and turn badly with the camera.

## Left to the builder

The figure's seated pose and lifejacket, how many per boat (a full-looking
boat, within the budget), group sizes and stagger, the exact list/height
limits, how the everyone-safe ships' extras are placed, the HUD (none is
required), tests (pure plan tests like `dollarPeople.test.ts`: nobody on a
deck over the list limit, nobody on deck after the last boat, every group
boards before its boat lowers, the excluded ships get no people).

## People in the water (2026-12-25, 1.78.0)

Gentry, after 1.77.0: "My kids want people to fall into the water. I guess we
can turn it off in settings if we need to." This replaces hard rules 1 and 2
where they said nobody falls, nobody is in the water and nobody is on a
leaning deck. The other rules stand, and two are added.

**What changed.** As she tips over or goes under, some of her people are still
on deck. They slide down it, run, hop, tumble, dive or cannonball off, splash
in, bob up in lifejackets, swim to a small boat or a raft and climb in. If she
rolls right over and stays up, they slide down her hull.

**Rules for it.**

1. Everyone shown in the water is in a boat or on a raft before the run ends.
   The planner works the whole rescue out first; somebody it can't get safely
   out is never shown at all.
2. A fall is kept only if its whole way down is clear of her sides, decks and
   propellers, and the swim is clear of her, the ship that struck her and the
   land. Nobody jumps from over 34 m.
3. Toy-like and bouncy, never frightening: nobody hurt, burning, sinking,
   lifeless or left behind, no screams, no counts, and no gag text on the real
   disasters.
4. Pure functions of the shown time and her track, as before.
5. A ship that stays upright and afloat has nobody falling off.

**Which ships.** Every ship that had people in 1.77.0 and goes down or heels
over 22°, in her own story, What-ifs, ship crashes and any-ship-in-any-wreck
runs; the Empress of Ireland, Storstad, Stockholm, American Heritage and
Atlantic Asphalt, whose runs lower no boats; and the made-up Poseidon, now off
`NO_PEOPLE`. Still never anybody: Arizona, Lexington, Edmund Fitzgerald, Vasa,
Normandie, Queen Elizabeth and Queen Mary, as the ship or as the story. The $1
Yacht, bath time and the Endurance's own story are as they were. The Felicity
Ace's crew had really left days before she sank, and her grown-ups' line says
the sliders are made up.

**The choice.** The on/off switch became Off, In the lifeboats, Lifeboats and
splashes (the default). A save that had people off keeps them off
(`settings.people: false`); `"boats"` is the new value; no new save version.
It is in the title's words for grown-ups and in Help during play, one control,
and takes effect at once.

## Everybody jumps (2026-12-26, 1.80.0)

Gentry: "My kids want to be able to have all the people jump off in the water,
regardless of lifeboats, just like Ship Builder." The careful version did not
interest them.

A fourth choice, **Everybody jumps**, and the default: a crowd jumps, swims
clear and bobs about in lifejackets for a good while, then small boats fetch
them all. Her lifeboats leave with only their rowers. Considered: more people
with 1.78's quick pick-up (little to see in the water), and nobody fetched, as
in Ship Builder (people left in the sea at the end). The rules for the water
stand, and the ships that never show people are the same.

1.81.0: Gentry then asked for jumpers off the ships that stay afloat too, so
with Everybody jumps the water rule 5 (a ship that stays up has nobody falling
off) no longer holds. The grown-ups' lines of the Olympic and the Triumph say
the jumping is made up.

## The Titanic's film (1.82)

"Watch her last night" (`components/shipwreck/next/`) is its own scene, so it had none of the jumpers. Now:

- `leapers.ts`: some 900 people (fewer on touch devices) planned once from her track: along the rail and off, or down the poop as it tilts. Where each one is follows from the night's time alone, so the film scrubs. Everybody is fetched by a boat before the film ends (`film.test.ts`).
- `film.ts`: new shots (the run aft, the big jump, holding on at the stern) and a new last one, first light, when the Carpathia comes and everybody climbs her nets (`carpathia.ts`, 1.85; in 1.82 the lifeboats rowed back, which "all end up on a lifeboat" was a complaint about). `quiet` is a shot's title with the crowd off.
- `score.ts` is the music as notes placed by the shots, our own tune; `scorePlayer.ts` plays it. Never use a real film's or song's melody.
- The film's people and music buttons save `settings.filmPeople` and `settings.filmMusic`; the grown-ups' Show people choice resets the first.

## A big ship comes for everybody (1.84.0)

Gentry: "Add the big crowd and music there too. Also my son wants whichever ships to come save the people eventually. Need a way to make the timeline work still"; all ships; and not everybody ending up in a lifeboat.

- **Who comes** (`lib/shipwreck/people/rescue.ts`): `rescuersFor(ship, story)`, a ship of the game that fits the story, never herself. `berthFor` finds her a clear place beside the crowd; if there is none, the small boats of 1.80 still come. `splash.ts` (`withRescue`) sends everybody to rope nets on her side and up to her rail. Only with Everybody jumps.
- **The timeline.** On a run that ends with a wreck the rescue is played after the run's last frame (tracks clamp there, so nothing is simulated). The store's `rescue` (`RescueTime`) moves the end of the story (`isAtRunEnd`), and has a fifth of the bar whatever the night's length (`barOf`, `timeOfBar`). The story's clock runs on for it (`rescueRealS`). For a ship that stays up it happens inside the run. The run's ending and stickers count at her own end, without waiting for the rescue; the end card waits.
- **The crowd** is 300 to 520 by quality (`SplashPeople.ts`), planned a few ms a frame.
- **Who shows nobody**: Arizona, Lexington, Edmund Fitzgerald and the $1 Yacht, as ship or story; and the stories of the Endurance (her crew are safe on the ice), the Normandie and the Queen Elizabeth (real fires). The Vasa and the Queen Mary now have jumpers, and the grown-ups' lines say it is made up.
- **Music**: `audio/playMusic.ts` picks a stretch of the film's score by what is on the stage, going round by the wall clock at any speed. It shares the film's saved switch (`settings.filmMusic`), a button in Help.
