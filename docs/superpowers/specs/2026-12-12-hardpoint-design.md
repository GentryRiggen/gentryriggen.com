# Hardpoint — design

A lane-based card battler with walking war machines (mechs). You build
your own 15-card deck and climb a ranked ladder against computer
commanders, one battle at a time (0.13.0). Lives at `/hardpoint` (it shipped first as
"Broadside" with warships; Gentry dropped ships on 2026-12-13 — save a
Battleship-style game for his kids later — and picked mechs because
"upgrade your components" is literally what mechs do; `/broadside`
redirects). Built on the game kit, installable to the home screen like
the other games.

**Direction change (0.12.0).** From 0.4.0 to 0.11.0 Hardpoint was a
roguelike: runs up a ladder and then a map, with rewards, upgrade tracks,
modules, elites, depots, caches and events. It grew more systems than
decisions, so 0.12.0 cut all of it. The game is now the battle plus your
own deck, and (0.13.0) a ranked ladder to climb with it.

## Why

Gentry wants a strategy game **he** plays all the time: the lanes-and-creatures
feel of The Elder Scrolls: Legends (his favourite iOS card game), with
Battleship's hidden pieces and chess-like pieces that each move and hit
differently. Short sessions with real decisions. Simple, flat card-style art,
not the 3D fidelity of Ship Builder. Mech-themed (the first cut was ships).
should be generic enough that the theme can widen later.

## Goals

- A battle is about 2–4 minutes, and you can start one in two taps.
- Every turn has a real decision: what to deploy, where, what to attack,
  whether to spend power scouting.
- Deck building is the long game: small rules, few cards, every card with
  a job, so a deck says something about how you play.
- Ship often: playable from the first release, improved in many small pieces.

## Non-goals (for now)

- PvP against people (ranked comes first against computer opponents; the
  battle model stays deterministic and serialisable so PvP can come).
- Hundreds of cards, packs, crafting, shops of random cards. Every card is
  open to every player (Siege after a few ranked wins, since 0.13.0).
- 3D, physics, sound design beyond a few cues.
- Ties to Ship Builder's parts.

## Anti-goals

- Luck decides games. Hidden information is fine; random damage is not.
- Clicking through dead turns (no forced "end turn" when nothing is possible
  should feel slow; the AI's turn should be quick and readable).
- Fiddly on iPhone: every tap target large, the whole board fits portrait.

## Approaches considered

1. **Runs, like Slay the Spire (0.4.0–0.11.0, retired).** Fun to build,
   but every new system (upgrade tracks, modules, elites, the map, events)
   added screens more than decisions, and a run's deck was mostly decided
   by its rewards, not by the player.
2. **Your own deck, then ranked (picked in 0.12.0).** The battle is the
   game; deck building is the strategy between battles. Small, legible
   rules (15 cards, 2 copies, 2 doctrines) leave room for many decks.
3. Campaign ladder with permanent upgrades: satisfying once, little replay.

## The battle (after the 3-hat review)

- **Board:** two sides, three lanes, a front and a back row per lane (3x2 per
  side).
- **Command Walker off the grid:** 20 hull, shown as a bar. Win by sinking theirs.
  A mech whose own lane has **no enemy mechs** (front or back) may bombard the
  enemy Command Walker instead of attacking a mech. Own lane for every unit,
  Artillery included. The Command Walker has a 1-damage gun it may fire at
  any revealed enemy mech each turn, so no turn is dead. Every Walker has 20 hull,
  yours and every commander's (0.12.0).
- **Turn:** power starts at 2, +1 per turn to 6, refills each turn. Draw 3 to
  start, 1 per turn. The side going second starts with 4, skips its first
  turn's draw and gets +1 power on its first turn (AI vs AI stays near even). Deploy cards, then each ready mech attacks once. Mechs
  can't attack the turn they are deployed.
- **Guard:** a front mech shields the back slot of its lane from lane-bound
  attackers.
- **Return fire:** a defender shoots back only if its own pattern could hit
  the attacker (Legends-style trades; reach matters twice).
- **Cloaked:** a deployed mech is face-down to the enemy, but its **power
  cost is shown**, so you can reason about it. It flips (revealed for good)
  when it attacks or is hit. Damage is fixed, no dice.
- **Targeting table** (matches `UNITS` in `lib/hardpoint/battle/cards.ts`):

  | Mech       | Cost | Atk/Hull | Hits                                                             | Also                                                             |
  | ---------- | ---- | -------- | ---------------------------------------------------------------- | ---------------------------------------------------------------- |
  | Scout      | 1    | 2/2      | front of its lane, or the back if the front is empty             | deployed, pings its lane: any Stalker there is revealed          |
  | Holo Decoy | 1    | 0/1      | never fires                                                      | any hit pops it; in front it still guards                        |
  | Spotter    | 2    | 2/3      | front of its lane, or the back if the front is empty             | deployed, reveals every enemy mech in its lane, Stalkers too     |
  | Stalker    | 2    | 3/2      | either slot of its lane, past a guard                            | truly hidden (see below); firing doesn't reveal it               |
  | Brawler    | 3    | 3/4      | front of its lane, or the back if the front is empty             |                                                                  |
  | Lancer     | 3    | 4/2      | either slot of its lane, past a guard                            |                                                                  |
  | Drone Bay  | 4    | 2/4      | any **revealed** enemy mech, any lane, either row, past a guard  | back row only; never takes return fire; can't bombard the Walker |
  | Artillery  | 6    | 4/6      | the front of any lane, or its back if that lane's front is empty |                                                                  |

  The Drone Bay was 1/3 in the first cut; the bot sims had it the weakest
  card by far, so it hits for 2. In 0.7.0, with the AI valuing what reveals
  win, a deck with Spotters and a Drone Bay still lost about 30% to the
  starter deck, so the Spotter hits for 2 (was 1) and the Drone Bay has 4
  hull (was 3): that deck now wins about 45%. Artillery cost 5 until
  0.13.0: a deck with two beat every other deck in the sims.

- **Stalkers (0.6.0):** to the opponent a Stalker's slot looks empty (no
  cost), in their view and on their board, and it stays that way after it
  fires. It is revealed for good by a Scout deployed in its lane, a Spotter,
  return fire or any hit; the Walker gun can't aim at it (it only hits
  revealed mechs). Each side deploys only to its own grid, so nobody can
  deploy "into" a Stalker; the same question comes up for attacks instead.
  A hidden Stalker still guards and still blocks bombards: an attack the
  opponent aims past it (or a bombard through its lane) is refused with
  "Something is in the way!", the Stalker is revealed, and the shot is
  spent (0.10.0: the mech stays put and has attacked this turn; a free bump
  was a free scan). Return fire is decided as the defender sees the
  attacker's board (0.10.0): the shooter shows, any other unseen Stalker is
  an empty slot, so an unseen guard never changes whether a shot is
  answered (and never gives itself away). An unseen Stalker that fires is
  labelled UNSEEN, never named. Card uids come from their own shuffled pool,
  so they say nothing about draw order. Legal moves are worked out from
  public information only, so the AI can try such a shot too; it never
  peeks (the no-peek test also moves hidden Stalkers around).
- **Cloaked and costs:** a Stalker is never face-down (it is unseen or
  revealed), so a face-down 2 is a Spotter or a Strider and a face-down 4
  a Drone Bay. A face-down 2 that steps is a Strider: the card back slides,
  so since 0.13.1 a step reveals it (the leak became the rule).
- **Legs and the Strider (0.7.0, a card since 0.12.0):** Legs was an
  upgrade track in runs; now it is built into one card, the **Strider**
  (Assault, cost 2, 2/3, hits like a Scout). Once a turn a Strider may step
  to an adjacent **empty** slot of its own: left or right in its row, or
  front/back in its lane (never diagonal). It costs no power, can come
  before or after its attack, and not on the turn it is deployed.
  Stepping reveals the Strider (0.13.1; deploy scans still happen only on
  deploy). In the
  battle: tap it, the slots it can step to show a steady dashed MOVE
  outline (apart from the attack targets), tap one; it stays picked up to
  fire. Cards show a LEGS badge.
- **Orders (0.9.0):** one-shot tactic cards with no body, for deck
  variety. Played from the hand for power at a legal target, an order
  resolves at once and goes to its side's discard pile, face-up to both
  sides (the battle flashes it for a moment). Every order needs a legal target, worked out from public information only.

  | Order        | Cost | Does                                                                   | Legal target                                    |
  | ------------ | ---- | ---------------------------------------------------------------------- | ----------------------------------------------- |
  | Scan         | 0    | reveals every enemy mech in a lane, Stalkers too; draw 1               | a lane not already all face-up                  |
  | Overcharge   | 1    | +2 attack on that mech's next shot this turn (fades at end of turn)    | one of your ready mechs not already overcharged |
  | EMP          | 1    | jammed: no firing, stepping or return fire until its owner's turn ends | a revealed enemy mech that can fire, not jammed |
  | Field Repair | 2    | up to 4 hull on a mech, or 3 on your Walker (never past max)           | a damaged mech of yours, or your damaged Walker |
  | Barrage      | 3    | 2 damage to every enemy mech in a lane, hidden ones too (hits reveal)  | a lane with an enemy mech in sight              |

  Scan cost 1 and EMP 2 until 0.13.0: Shadow was the weakest doctrine
  (Ghost Ops won about 33% against Kessra).

  Rulings: a jammed mech does **not** return fire (so an EMP also buys a
  free hit this turn); the jam lasts through its owner's next turn and
  ends as that turn ends, with a steady JAMMED badge. Only a revealed mech
  can be jammed, so a face-down card never is. Barrage was 1 damage in
  the first cut: the sims had it worth far less than the Brawler it
  replaced (35%); at 2 it is about level (49%). An empty-looking lane is a
  legal Scan (a Stalker may be there) but not a Barrage. An order's
  target shows to the other side, except an unseen Stalker (nothing
  shows); the AI never needs it (an Overcharge fades before it moves).
  Cards: dark faces with an ORDER tag and flat icons. Tap one and its
  targets get a steady highlight with a preview; a lane order lights
  both slots of each legal lane. Save schema 3 (orders in decks, hands,
  offers and discard piles; `jammed` and `boost` on mechs); a schema 2
  save reads them as none.

- **AI:** greedy, one action at a time, scored on public info only (it never
  peeks at hidden cards; the no-peek test swaps face-down cards and moves
  unseen Stalkers, with Legs on both sides); seeded RNG for shuffles and
  tie-breaks. A step is scored by how much better the board stands after
  it (lanes held, back mechs guarded, mechs out of reach of a killing
  shot, open lanes to bombard) plus what it does for that mech's shot this
  turn, so it steps into a clear lane and then bombards, or fires first and
  steps after. Information has worth: a hit on a face-down card is worth
  more the dearer it is (more again with a Drone Bay to use it), Spotters
  go where face-down cards are, Scouts ping lanes that look empty (where a
  Stalker would be), and a Drone Bay is worth what it has revealed to
  shoot at. Orders are scored on what they do, less 0.55 a point of power
  (so deploys usually come first): Scan for what it names plus the draw,
  EMP for the shots it stops plus the free hits it opens, Field Repair for
  the hull (more when it saves the mech), Overcharge for how much better
  that mech's best shot gets, Barrage for each hit and what it shows.

## Decks (0.12.0)

- **Rules** (`DECK_RULES` in `lib/hardpoint/battle/cards.ts`, checked by
  `lib/hardpoint/deck/rules.ts`): exactly 15 cards, at most 2 copies of a
  card, cards from at most 2 doctrines. Neutral cards are free. The
  validator returns plain problems ("Needs 15 cards (has 13)", "Max 2
  Lancers", "Only 2 doctrines: remove Siege or Shadow", naming the
  doctrines with the fewest cards).
- **Doctrines:**

  | Doctrine | Cards                                  | Plays like                       |
  | -------- | -------------------------------------- | -------------------------------- |
  | Assault  | Scout, Lancer, Strider, Overcharge     | fast, cheap, hits hard early     |
  | Shadow   | Stalker, Holo Decoy, Scan, EMP         | hidden threats, fakes and jams   |
  | Siege    | Artillery, Drone Bay, Spotter, Barrage | sees and hits from the back      |
  | Neutral  | Brawler, Field Repair                  | muscle and repairs, for any deck |

  One doctrine plus Neutral is 6 cards, so 12 at most: every legal deck
  has two doctrines (a big one and a splash is fine). Since 0.13.0 a deck
  may only use doctrines unlocked on the ranked ladder (below).

- **Slots:** three deck slots, each a name (16 characters, never leaves
  the device), its cards and its win/loss record. The presets are
  **Vanguard** (Assault + a Shadow splash, the starter, 0.13.0),
  **Blitz** (Assault + a Siege splash: a Spotter, an Artillery, two
  Barrages), **Ghost Ops** (the stealthy one: seven Shadow cards, Lancers
  and Striders to finish) and **Long Guns** (Artillery, a Drone Bay and
  two Barrages behind Assault and Neutral mechs; one Spotter, no Scouts
  or Shadow, so hidden mechs get at it); new players get Vanguard, Ghost
  Ops and Blitz (which waits for Siege). Editable like any deck. Slots
  hold copies, so re-curating a preset (0.13.3) leaves decks already in
  a save as they are.
- **Builder:** Title → Decks → a slot. Doctrine tabs over the card pool
  (big cards, tap to add, an "n/2" count on each), your deck as a list
  (tap to take one out), a 15-card counter, the doctrines in use, a tiny
  cost curve and the problems in plain words. Save waits until the deck
  is legal; nothing pulses to say what to add.
- **Practice** (the 0.12.0 picker): Title → Practice → pick a legal
  deck → pick one of six commanders (portrait, tagline, their deck's
  doctrines, your record against them) → entrance → battle → defeat
  scene or gloat → back to the picker with Play again. No rank effect. A
  battle in progress waits on the title (Continue, or Give up, which
  counts as a loss).
- **Commanders** each play a legal 15-card deck of two doctrines and
  the same 20-hull Walker; they differ only by deck (`lib/hardpoint/
commander/commanders.ts`). Easiest first: Sergeant Brix (Assault and
  Shadow scraps), Captain Okoro (Shadow tricks), Major Rook (Assault front
  row, Siege behind), Colonel Harrow (Siege and Shadow), General Varga
  (Siege guns and drones), Warlord Kessra (Assault and Siege, no fillers).
- **Tuning** (`lib/hardpoint/deck/__tests__/matrix.test.ts`, sims lane):
  every preset and commander deck plays every other, AI vs AI from both
  seats, 200 games a pairing. Presets must win 40–60% against each other;
  a Shadow-heavy deck ("Shade": every Shadow card twice, Assault to
  finish) must average 40%+ against them and never fall under 30%;
  presets' average win rate must fall from Brix to Kessra, with Kessra
  30–40%. At 0.12.0:

  | Preset (row) | Blitz | Ghost Ops | Long Guns | Brix | Okoro | Rook | Harrow | Varga | Kessra |
  | ------------ | ----- | --------- | --------- | ---- | ----- | ---- | ------ | ----- | ------ |
  | Blitz        | –     | 50%       | 54%       | 90%  | 82%   | 56%  | 59%    | 50%   | 43%    |
  | Ghost Ops    | 47%   | –         | 51%       | 87%  | 76%   | 57%  | 56%    | 45%   | 33%    |
  | Long Guns    | 45%   | 46%       | –         | 93%  | 83%   | 64%  | 52%    | 38%   | 28%    |

  At 0.13.0 (Scan 0, EMP 1, Artillery 6; Vanguard and Shade added):

  | Row       | Vanguard | Blitz | Ghost Ops | Long Guns | Shade | Brix | Okoro | Rook | Harrow | Varga | Kessra |
  | --------- | -------- | ----- | --------- | --------- | ----- | ---- | ----- | ---- | ------ | ----- | ------ |
  | Vanguard  | –        | 57%   | 43%       | 47%       | 53%   | 86%  | 73%   | 60%  | 49%    | 40%   | 42%    |
  | Blitz     | 47%      | –     | 42%       | 47%       | 56%   | 88%  | 72%   | 57%  | 55%    | 52%   | 42%    |
  | Ghost Ops | 59%      | 60%   | –         | 54%       | 59%   | 85%  | 75%   | 58%  | 50%    | 49%   | 45%    |
  | Long Guns | 55%      | 47%   | 50%       | –         | 68%   | 93%  | 80%   | 68%  | 46%    | 37%   | 30%    |
  | Shade     | 47%      | 44%   | 42%       | 33%       | –     |      |       |      |        |       |        |

  Presets' average: Brix 88%, Okoro 75%, Rook 61%, Harrow 50%, Varga
  44%, Kessra 39%. Shade was 31–46% against the presets before (36%
  against Blitz and Ghost Ops); Long Guns still beats it (Spotters and
  drones counter hidden mechs, by design). A Blitz with two Artillery
  went from 52–69% against the presets (50% against Kessra) to 38–60%
  (41%). Artillery was the swing card: the presets carry at most one,
  Rook and Harrow none.

  At 0.13.3 the presets were re-curated (no card changed): Shade won only
  30–33% against Long Guns, which also ran Decoys, EMPs and Scans, so
  every Shadow buff helped it too, and Blitz sat at 42% against Vanguard
  and Ghost Ops. Long Guns swapped its eight Shadow cards and a Spotter
  for Lancers, Striders, Overcharges, a Field Repair and a second
  Barrage; Ghost Ops swapped its Scouts and an Overcharge for a Decoy, a
  second Scan and a Field Repair; Blitz swapped a Spotter for a second
  Barrage.
  600 games a pairing:

  | Row       | Vanguard | Blitz | Ghost Ops | Long Guns | Shade | Brix | Okoro | Rook | Harrow | Varga | Kessra |
  | --------- | -------- | ----- | --------- | --------- | ----- | ---- | ----- | ---- | ------ | ----- | ------ |
  | Vanguard  | –        | 52%   | 53%       | 55%       | 57%   | 85%  | 74%   | 61%  | 46%    | 40%   | 44%    |
  | Blitz     | 50%      | –     | 51%       | 48%       | 59%   | 84%  | 75%   | 63%  | 52%    | 45%   | 38%    |
  | Ghost Ops | 51%      | 52%   | –         | 52%       | 51%   | 88%  | 66%   | 56%  | 36%    | 35%   | 37%    |
  | Long Guns | 48%      | 50%   | 50%       | –         | 56%   | 88%  | 69%   | 69%  | 49%    | 49%   | 40%    |
  | Shade     | 43%      | 41%   | 49%       | 44%       | –     |      |       |      |        |       |        |

  Presets' average: Brix 86%, Okoro 71%, Rook 62%, Harrow 46%, Varga
  42%, Kessra 40%. Ghost Ops pays for its stealth against the Siege
  commanders that see hidden mechs (35–37% against Harrow, Varga and
  Kessra), and Long Guns no longer walls Shadow decks. Dropping only the
  Shadow cards from Long Guns made it stronger, not weaker (Shade fell to
  22–27%): Spotters and Scouts, not Scans, are what find hidden mechs.

- **Save schema 6** (`localStorage["hardpoint:v1"]`, `lib/hardpoint/
save.ts`): settings, stats (wins, losses, and the old run counts), the
  three deck slots, the selected slot, win/loss per commander and per
  slot, the old best run (`legacyBestRow`) and the battle in progress
  (`match`: commander, slot, both decks, the battle). Schema 7 is below.
  A schema 5 or older save keeps its settings and stats, gets the
  presets, ends any run (a battle in one too), is backed up, and the
  title says once: "Runs are retired: build your own deck now. Your
  stats are kept."

## Ranked (0.13.0)

Gentry's call: "Ranked ladder instead of runs", kept simple (runs and
modules were confusing). Rules and data in `lib/hardpoint/ranked/
ranks.ts` (pure, `ranks.test.ts` covers every rule).

- **Ranks:** Recruit, Private, Corporal, Sergeant, Lieutenant, Captain,
  Major, Colonel, General, Warlord, 3 stars each. A win is +1 star; win
  on 3 stars and you are promoted (0 stars on the new rank). A loss is
  -1 star; lose on 0 stars and you drop a rank (arriving with 2 stars,
  so one win doesn't bounce you straight back up). **Floors:** Recruit,
  Sergeant, Captain and General; once reached you never drop below one.
  **Streak:** the third win in a row and every win after it while the
  streak lasts earns +1 bonus star, below Colonel only. The bonus fills
  stars up to 3 but never promotes on its own (0.13.1): promotion always
  takes a win at 3 stars. It does land on the new rank when the win itself
  promoted. **Warlord** is the top: each win adds a Warlord
  victory; stars still count there (cap 3) and a loss on 0 drops you to
  General.
- **Opponents by rank:** Brix (Recruit, Private), Okoro (Corporal), Rook
  (Sergeant), Harrow (Lieutenant, Captain), Varga (Major, Colonel),
  Kessra (General, Warlord). One deck per commander; the matrix keeps
  them ordered.
- **Doctrine unlocks:** a deck needs two doctrines to reach 15 cards,
  so a new player starts with **Assault and Shadow** (Shadow "unlocks"
  at Recruit rather than Corporal) and **Siege unlocks at Sergeant**, the
  first floor, so it can never lock again. The deck rules take the
  unlocked doctrines: a locked one is a plain problem ("Siege unlocks at
  Sergeant") and its cards can't be added; this holds for practice too,
  so unlocks mean something. The builder shows locked cards greyed with
  "Unlocks at Sergeant"; a deck slot with one says "Locked · Sergeant".
- **Players from before ranked** (a schema 6 save with any battle
  played, or any runs or an old best run) get every doctrine and start
  on: Captain if they won a whole run; Lieutenant if a run reached
  Kessra or they beat her in a 0.12.0 battle; Private with any win at
  all; else Recruit.
- **Flow:** Title (main button Ranked, with your badge and stars) → the
  rank screen (badge, stars, streak, floor, Warlord victories; the next
  opponent's portrait, tagline and doctrines; the deck picker; "All
  ranks" opens the whole ladder) → Fight → entrance → battle → defeat
  scene or gloat → "See your rank" → the result card (the star won pops
  in, a star lost falls away, once; a promotion lands the new badge in
  a burst of rays, a demotion is plain grey; any doctrine unlocked is
  named) → Continue, back to the rank screen. Giving up a ranked battle
  shows the card too. Practice is the secondary button.
- **Badges** (`components/hardpoint/ranked/RankBadge.tsx`): flat SVG
  shield plates; 1–3 chevrons for Recruit to Corporal and a rocker for
  Sergeant (steel), 1–2 bars for Lieutenant and Captain (sky), 1–3
  stars for Major to General (amber), a horned crown for the Warlord
  (red and gold).
- **Save schema 7:** `ranked` (rank, stars, streak, warlordWins,
  bestRank, record, doctrines) and `match.mode` ("ranked" or
  "practice"). A schema 6 save is placed on the ladder as above and its
  battle in progress plays on as practice (fixture
  `save-0.12.0-battle.json`). A damaged ladder is rebuilt from the
  history; text that won't parse still gives up its rank and stars.
  `finishMatch` (`lib/hardpoint/ranked/finish.ts`) puts a result on the
  totals, the records and, for ranked, the ladder.

Later, maybe: seasons, people's published decks as opponents, PvP.

## Look

Flat, bold, card-table art: gunmetal hangar, hazard-amber frames, steel cards with
simple mech silhouettes in profile, chunky numbers for attack/hull. Big
readable lanes. Hits flash and shake, destroyed mechs collapse in sparks. Works in
portrait on an iPhone and on an iPad.

## Shipping plan (small pieces, straight to production)

1. Scaffold: route, icon, title screen, versions page, home-screen files,
   theme colour, caching.
2. A playable battle: pure seeded serialisable model, greedy AI, bot sims.
3. Stalker, Drone Bay, Spotter (0.6.0); orders (0.9.0).
4. Runs, upgrades, commanders, modules, elites and the map (0.4.0–0.11.0;
   retired in 0.12.0).
5. Your own deck: doctrines, the Strider, deck slots and builder, presets,
   commanders with legal decks, single battles (0.12.0).
6. Ranked: the ladder, badges, doctrine unlocks, and a balance pass
   for Shadow and Artillery (0.13.0).

## Left to the builder

Tuning the numbers above from the sim, AI scoring, animations.
