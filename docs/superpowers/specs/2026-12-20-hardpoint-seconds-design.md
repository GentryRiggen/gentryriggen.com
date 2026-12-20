# Hardpoint: the seconds (0.86.0)

Gentry, 12/20: "The enemies feel really repetitive as I rank up. Feels like
there are only 3 that I play over and over. Shouldn't the factions have
other bosses?" He picked more faces now (option A) over different decks
for the same faces.

## Why it repeats today

Ranked deals each opponent's faction from a shuffle bag of four, and
`opponentFor(faction, rank)` gives one commander per faction per band: the
lieutenant below Captain (Brix, Okoro, Rook, Harrow), the leader from
Captain up (Rattle, Wren, Vane, Pell). One of the four is your mirror, so
it feels like three. Varga and Kessra are painted, voiced and written but
Practice only.

## What changes

- **Six new commanders** (below), each with everything the others have: a
  reference sheet of them and of their Walker, five portrait moods, an
  arena, a stage, three falls, a duel pose; a full set of voiced lines
  (`voices/<id>.ts`), rival lines, a poker face, a trophy, a Walker name,
  a voice and direction; a legal deck of their faction in their own style.
- **Varga and Kessra join ranked**, from Captain up.
- **Every faction has two commanders in each band**, so a band has eight
  opponents, not four:

  | Faction   | Below Captain              | Captain and up       |
  | --------- | -------------------------- | -------------------- |
  | Rattlers  | Brix, Corporal Ratchet     | Rattle, Ma Gristle   |
  | Quiet     | Okoro, Teller              | Wren, Keeper Hollis  |
  | Brass     | Rook, Sergeant-Major Odell | Vane, Warlord Kessra |
  | Overwatch | Harrow, Lieutenant Imre    | Pell, General Varga  |

- **Who comes** (`opponentFor(faction, rank, vs)`): of the faction's two in
  your band, the one you have fought least (from the save's `vs`, so no
  save change); a tie goes to the newer face. Nothing random, nothing
  stored.
- The new commanders are not leaders (`isLeader: false`): they don't
  recruit, don't bob by your Walker, carry no peer lines. The Captain-up
  seconds look a move ahead like the leaders (`isSharp`), and in ranked
  `SHARPNESS` by rank still decides how well anyone plays.
- Their ids join the Firestore rules' lists (battle records, the duel
  deck's trophy) in the same change.
- 0.86.0, a minor: it adds saved ids (`vs` records, trophies).

Non-goals: no new system, no change to stars, ranks or Scrap; no romance or
companion; no faces (helmets on).

## The six

Each has a life off the battlefield that keeps coming up, like Brix's
crusher Mabel or Rook's clerk Perkins. Tone rules of the world bible hold:
adult, dry, no baby words, never a hint at the player's move.

### Corporal Ratchet (Rattlers, below Captain): `ratchet`

A wiry woman of twenty-two, a street racer from the coast road who strips
Walkers for speed. Talks fast, keeps lap times for everything, calls the
fight a race. Her little brother Pip runs her pit; she sends half her
winnings to a mother she never visits. **Needs:** to be first at
something. **Wound:** she was racing the night the convoy went, and didn't
stop. Walker: **Burnout** (lean, exhaust pipes, racing stripes worn off).
Voice: young American woman, quick, cocky, breathless. Deck: the
Rattlers' rev-up rush (combo cards that rev up and rampage). Poker face:
leaks a lot (taps her keys). Trophy: **Exhaust pipes** ("Still warm. They
always are.").

### Teller (Quiet, below Captain): `teller`

A tall, ruggedly handsome man in his late forties, the voice of a pirate radio show the whole
plain listened to through the war; now he jams every band and plays
records over the silence. Calls the fight "the show", his opponent "the
caller". Keeps waiting for a caller named Marguerite who stopped ringing
in the second winter. **Needs:** someone listening. **Believes:** dead
air is the only true cruelty. Walker: **Dead Air** (headphone head, a
forest of aerials). Voice: deep warm American radio baritone, slow,
late-night. Deck: traps (Rigged, Tripwire) and fakes. Poker face: hums
(leaks some). Trophy: **Aerials** ("One of them still picks up his show.").

### Sergeant-Major Odell (Brass, below Captain): `odell`

A tall, powerfully built silver fox in his fifties, the drill instructor who trained
half the Legion's pilots, Rook among them. Shouts in short orders, grades
everything, calls his opponent "recruit". Writes a letter to every pilot
he trained who didn't come back; the stack is taller than he is.
**Needs:** to have taught them well enough. Walker: **Parade Rest** (squat,
polished, a howitzer on its back). Voice: gravelly British sergeant-major,
clipped, loud but controlled. Deck: Brass big guns (artillery, the Mortar,
heavy hitters behind a wall). Poker face: barely leaks (stands at ease).
Trophy: **Howitzer** ("Polished, even after you.").

### Lieutenant Imre (Overwatch, below Captain): `imre`

A tall, athletic man in his early twenties, the best drone pilot Overwatch has, raised in a
weather station. Names every drone (Sixty-One is his favourite), talks to
them more than to people, and his mother still thinks he reads the
weather for a living. **Needs:** for the swarm to come home. **Quietly
suspects** the drones see more than he is shown. Walker: **Hive** (a
honeycomb of drone bays). Voice: young Central European man, soft,
distracted, polite. Deck: Overwatch drones (Drone Bay, spotters, many
small bodies). Poker face: leaks (glances at his controller). Trophy:
**Drone bays** ("Something small still nests in one.").

### Ma Gristle (Rattlers, Captain and up): `gristle`

A striking, strong woman in her late forties who has run the coast
quarries' blasting crew for thirty years; the Rattlers' best demolitions
boss, and Rattle eats at her table on Sundays. Knits between blasts, calls everyone
"pet", counts down out loud. Her crew are her sons, the Gristle boys, all six. **Needs:** to leave nothing standing that could fall on the
children. **Believes:** anything built can be unbuilt, and should be
before it hurts someone. Walker: **Short Fuse** (squat, rock-breaker arm,
racks of charges). Voice: Scottish woman, warm, low and husky, unhurried.
Deck: heavy hitters, nothing light (Ripsaw, Chain Gun, Lancer, Brawler); no special cards, which only the leaders carry. Poker face:
leaks little (keeps knitting). Trophy: **Charge racks** ("Empty now. She
counted them twice.").

### Keeper Hollis (Quiet, Captain and up): `hollis`

A tall, elegant woman in her early forties who keeps the Quiet's archive: every
voice they overheard in nineteen winters, on punched tape. She has your
Walker's old pilot on file, every word, and never says what was said.
Speaks softly, files everything, calls a hit "noted". Was a librarian
before the war; still stamps dates. **Needs:** nothing lost. **Believes:**
a voice kept is a person kept. Walker: **Lost Property** (a walking tower
of drawers, punched tape trailing). Voice: quiet British woman, precise,
soft, a little amused. Deck: ghosts (Shade, Stalker, Decoy, Turncoat, Knife);
no special cards, which only the leaders carry. Poker face: almost nothing (she reads you
instead). Trophy: **Archive drawers** ("One is labelled with your
Walker's old name.").

## Looks

Gentry, seeing Ratchet's portrait: "Yes continue with traditionally hot
walker pilots." Every new commander is drawn traditionally attractive:
athletic, fit and striking, helmets on, faces never shown. Their ages and
lines were moved to fit (Odell and Gristle thirty years in the trade, not
forty; Gristle's boys are her sons).

## The how (decided)

- Pictures: `scripts/hardpoint-paint/cast.mjs` entries (people, Walkers,
  duel stances), painted by paint.mjs into `public/hardpoint/art/6` (new
  file names, so no `ART_VERSION` bump).
- Voices: `lib/hardpoint/voice/cast.ts` and `direction.ts`, recorded by
  `npm run voices:hardpoint`.
- Decks: `COMMANDER_DECKS` in presets.ts, legal for their faction.
- Difficulty in Practice: the new lieutenants sit between their
  faction-mates in `noise` and `walkerHull`; the seconds play like Varga
  and Kessra (sharp, 16 hull).
