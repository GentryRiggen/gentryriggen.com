# Hardpoint — design

A lane-based card battler with walking war machines (mechs), played against
computer commanders in short roguelike runs. Lives at `/hardpoint` (it
shipped first as "Broadside" with warships; Gentry dropped ships on
2026-12-13 — save a Battleship-style game for his kids later — and picked
mechs because "upgrade your components" is literally what mechs do;
`/broadside` redirects). Built on the game kit, installable to the home
screen like the other games.

## Why

Gentry wants a strategy game **he** plays all the time: the lanes-and-creatures
feel of The Elder Scrolls: Legends (his favourite iOS card game), with
Battleship's hidden pieces and chess-like pieces that each move and hit
differently. Short sessions with real decisions. Simple, flat card-style art,
not the 3D fidelity of Ship Builder. Mech-themed (the first cut was ships).
should be generic enough that the theme can widen later.

## Goals

- A run is about 15–20 minutes; a single battle about 2–4 minutes.
- Every turn has a real decision: what to deploy, where, what to attack,
  whether to spend power scouting.
- Replays stay fresh: enemy squads, hidden positions and upgrade picks vary.
- Ship often: playable from the first release, improved in many small pieces.

## Non-goals (for now)

- PvP (later; the battle model stays deterministic and serialisable so it can
  come).
- Deck-building with hundreds of cards, packs, shops of random cards.
- 3D, physics, sound design beyond a few cues.
- Ties to Ship Builder's parts.

## Anti-goals

- Luck decides games. Hidden information is fine; random damage is not.
- Clicking through dead turns (no forced "end turn" when nothing is possible
  should feel slow; the AI's turn should be quick and readable).
- Fiddly on iPhone: every tap target large, the whole board fits portrait.

## Approaches considered

1. **Runs, like Slay the Spire (picked).** A chain of ~8 captains ending with
   a boss admiral. After each win, pick which mech climbs its fixed upgrade
   track. Lose and start over. Best for "play it all the time".
2. Campaign ladder with permanent upgrades: satisfying once, little replay.
3. Endless ranked duels: simplest, stales fastest.

## The battle (after the 3-hat review)

- **Board:** two sides, three lanes, a front and a back row per lane (3x2 per
  side).
- **Command Walker off the grid:** 20 hull, shown as a bar. Win by sinking theirs.
  A mech whose own lane has **no enemy mechs** (front or back) may bombard the
  enemy Command Walker instead of attacking a mech. Own lane for every unit,
  Artillery included. The Command Walker has a 1-damage gun it may fire at
  any revealed enemy mech each turn, so no turn is dead. Command Walker hull carries
  across the run (gives Repair a point).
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
  | Artillery  | 5    | 4/6      | the front of any lane, or its back if that lane's front is empty |                                                                  |

  The Drone Bay was 1/3 in the first cut; the bot sims had it the weakest
  card by far, so it hits for 2. In 0.7.0, with the AI valuing what reveals
  win, a deck with Spotters and a Drone Bay still lost about 30% to the
  starter deck, so the Spotter hits for 2 (was 1) and the Drone Bay has 4
  hull (was 3): that deck now wins about 45%.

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
  revealed), so a face-down 2 is a Spotter and a face-down 4 a Drone Bay.
- **Legs upgrade (0.7.0):** a one-step upgrade track. Once a turn a mech
  with Legs may step to an adjacent **empty** slot of its own: left or
  right in its row, or front/back in its lane (never diagonal). It costs no
  power, can come before or after the mech's attack, and not on the turn
  it is deployed. Stepping reveals nothing: a face-down card stays
  face-down (the opponent sees the card back slide), an unseen Stalker
  stays unseen (nothing shows). Deploy scans (Scout ping, Spotter) happen
  only on deploy, never on a step. A mech only steps where it could be
  deployed, so a Drone Bay with Legs slides along the back row. A Decoy
  takes no upgrades, Legs included. Face-down cards show a LEGS badge like
  their other upgrade badges. In the battle: tap the mech, the slots it
  can step to show a steady dashed MOVE outline (apart from the attack
  targets), tap one; the mech stays picked up to fire.
- **Orders (0.9.0):** one-shot tactic cards with no body, for deck
  variety. Played from the hand for power at a legal target, an order
  resolves at once and goes to its side's discard pile, face-up to both
  sides (the battle flashes it for a moment). Orders can't be upgraded:
  upgrade offers never pick one and `upgradeTracks` gives none. Every
  order needs a legal target, worked out from public information only.

  | Order        | Cost | Does                                                                   | Legal target                                    |
  | ------------ | ---- | ---------------------------------------------------------------------- | ----------------------------------------------- |
  | Scan         | 1    | reveals every enemy mech in a lane, Stalkers too; draw 1               | a lane not already all face-up                  |
  | Overcharge   | 1    | +2 attack on that mech's next shot this turn (fades at end of turn)    | one of your ready mechs not already overcharged |
  | EMP          | 2    | jammed: no firing, stepping or return fire until its owner's turn ends | a revealed enemy mech that can fire, not jammed |
  | Field Repair | 2    | up to 4 hull on a mech, or 3 on your Walker (never past max)           | a damaged mech of yours, or your damaged Walker |
  | Barrage      | 3    | 2 damage to every enemy mech in a lane, hidden ones too (hits reveal)  | a lane with an enemy mech in sight              |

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

## The run

- A map of 6 rows ending with a boss (Warlord Kessra); until 0.11.0 a
  ladder of 6 battles. See "The map" below.
- After each win pick 1 of 3: upgrade a mech along its fixed track (Guns
  I→II, Plating I→II, Legs), add a card, or repair the Command Walker.
  About half the recruit offers put an order in the last place (0.9.0).
- The starter deck has one Scan in place of a Decoy (0.9.0). Captain
  Okoro brings Scan and EMP, General Varga a Barrage, Warlord Kessra
  Overcharge, Field Repair and EMP.
- Colonel Harrow (battle 4), General Varga and the boss each bring one
  card with Legs.
- Lose: run over, summary, start again. Mid-run save (iOS kills backgrounded
  tabs).
- **Elite fights (0.10.0):** on the 0.10.0 ladder, battles 2 and 4 (Captain Okoro, Colonel Harrow)
  are elite: tougher decks (a few upgraded cards) and bigger Walkers (15 and
  17), a red skull tab on the ladder and on the entrance card, and their own
  entrance lines. Beating one gives a module pick (1 of 3) after the normal
  reward. The boss can't drop one (the run ends).
- **Modules (0.10.0):** run-long passive bonuses, like relics. Each run
  opens on a pick of 1 of 2 random modules; each elite win offers 1 of 3
  the run doesn't have (seeded by the run). Modules are data
  (`lib/hardpoint/run/modules.ts`): a name, plain words and the **perks**
  they switch on (`lib/hardpoint/battle/perks.ts`). The engine and the AI
  read only the summed perks, never a module id, and the same hooks serve
  both sides. Perks are public (in `publicView`): both sides see what the
  other has fitted. Every commander after Brix has one innate module:
  Okoro Signal Jammer, Rook Reinforced Frame, Harrow Intel Feed, Varga
  Targeting Uplink, Kessra Scrap Shield.

  | Module           | Does                                                                     |
  | ---------------- | ------------------------------------------------------------------------ |
  | Reinforced Frame | +2 hull on every mech costing 4 or more you deploy                       |
  | Targeting Uplink | your mechs' shots at the enemy Walker hit +2                             |
  | Quick Deploy     | +1 power on your first turn                                              |
  | Salvage Rig      | +1 power each time you destroy an enemy mech on your turn                |
  | Spare Parts      | +5 Walker hull after each battle you win                                 |
  | Signal Jammer    | enemy Scans, Spotters and Intel Feeds show nothing of yours (pings do)   |
  | Hot Barrels      | your first shot each turn hits +1 (a bump doesn't use it)                |
  | Deep Hand        | hold 7 cards, and start each battle with 1 more                          |
  | Ghost Protocol   | your mechs stay cloaked when they fire (a hit still shows them)          |
  | Servo Legs       | every mech you deploy has Legs (not a Decoy)                             |
  | Scrap Shield     | the first hit on your Walker each battle does nothing (fatigue included) |
  | Intel Feed       | one enemy lane (seeded) is watched: a mech that enters it is revealed    |

  Rulings and tuning: the first cut followed Gentry's examples closer, and
  the run sim had two of them far ahead of the rest (a lone module from the
  start, runs won: Reinforced Frame at +1 hull on every mech 67%, a 2-damage
  Walker gun 72%, against 19% with none; a 2-damage gun kills a Scout or a
  Decoy every turn for free). So the Frame is +2 on mechs costing 4 or
  more, and the Uplink adds to bombards instead. Ghost Protocol ("once
  each, back row") and Overclocked Legs ("Legs mechs step twice") did
  nothing measurable, so Ghost covers every mech's every shot and Servo
  Legs gives every mech Legs. Now a lone starting module wins 13–33% of
  runs. Salvage Rig pays on each kill on your own turn (power is no use on
  theirs). An Intel Feed lane is picked from its own seeded stream, like
  card uids, so the deck shuffle stays put. The modules UI: a row of
  icons on the ladder and beside the battle's info line (tap one to read
  it there), a SHIELD tab on a shielded Walker, and a steady eye on the
  slots of a watched lane. Kessra's deck traded her Decoy for a second
  Guns Lancer (the run sim: the AI player beat her 77% of the time with
  modules, 59% then; whole runs won 21%). A second pass: Okoro won 72% made
  battle 2 a wall that ended about 30% of runs, and Rook at 98% was a free
  win. Okoro's Brawlers lost their gun upgrade (about 83% won), Rook traded a
  Decoy for a third Brawler and went to a 16-hull Walker (about 92%), and
  Kessra traded a Scout for a Plated Brawler, holding whole runs at 22% with
  82% reaching battle 3. The run sim now plays 1,000 runs: at 200, the same
  tuning read anywhere from 18% to 22%.
  Save schema 4: an older run has no modules; a battle in progress from
  one gets its commander's perks, and a Scrap Shield counts as spent if
  that Walker is already damaged.

- **The map (0.11.0):** replaces the ladder (`lib/hardpoint/run/map.ts`,
  pure and seeded). Six rows climb to the boss. Rows 1–5 have 2–3 nodes,
  each linked to 1–2 nodes in the next row, and links never cross (a
  staircase). Row 1 is all battles; rows 2–5 draw battle 40, elite 16,
  depot 14, cache 13, event 17, and the draw is rejected (up to 400 tries,
  then a hand-made fallback map) unless every path meets 3–4 fights before
  the boss, at most two elites, at least one path meets an elite, and at
  least one path meets no elite before row 4. Each row keeps its commander
  (Brix, Okoro, Rook, Harrow, Varga; Kessra is always the boss), so the
  escalation is unchanged; an elite node is that row's elite form. `stage`
  now counts rows cleared and `path` holds the node taken in each row. No
  path is marked as recommended: the reachable stops wear a steady outline,
  the road taken is solid, the rest are dimmed, and a tap shows a preview
  before the player commits.

  | Elite          | Walker | Deck                               |
  | -------------- | ------ | ---------------------------------- |
  | Captain Okoro  | 15     | the 0.10.0 elite                   |
  | Major Rook     | 18     | two Plated Brawlers, a Guns Lancer |
  | Colonel Harrow | 17     | the 0.10.0 elite                   |
  | General Varga  | 16     | two Drone Bays                     |

  An elite win gives the usual reward, then a module pick of 3.

  - **Depot:** one job: repair the Walker +8, upgrade any card one step
    (card, then track), or remove a card (never below 8).
  - **Cache:** pick 1 of 2: always a recruit (1 of 2 cards), plus either
    a first-step upgrade or +5 hull when damaged (seeded). No second
    steps.
  - **Events:** eight, each with two choices and its cost written on the
    button. A choice that costs hull needs more hull than the cost. If
    neither choice is open, the only button is "Move on".

  | Event              | Choice 1                                              | Choice 2                      |
  | ------------------ | ----------------------------------------------------- | ----------------------------- |
  | Wreck in the dunes | +1 Plating on a mech                                  | tow it: a random mech, 3 hull |
  | The deserter       | pick 1 of 2 modules, 4 hull                           | send him away                 |
  | Scrap drone swarm  | a short fight (Brix's swarm, Walker 7), then a reward | the long way round, 2 hull    |
  | Burning ammo dump  | +1 Guns on a mech, 2 hull                             | +3 hull                       |
  | Field crew         | +5 hull                                               | max hull +2 (and +2 hull)     |
  | Supply train       | a random order, 2 hull                                | let it pass                   |
  | Scrap trader       | weakest mech leaves, +2 hull                          | no deal                       |
  | Distress call      | a Spotter joins, 2 hull                               | keep radio silence            |

  Tuning: plain Varga plays artillery with a 12-hull Walker; Kessra has a
  28-hull Walker and three plain Brawlers. Run sim (1,000 runs, greedy AI
  player picking paths, depots and events): 24% won, 93% reach row 3,
  3.8 fights a run; random paths 23% won, 94% reach row 3 (0.10.0 ladder:
  22% won, 82% reached battle 3).
  Save schema 5: a schema 4 run (a ladder) becomes a one-node-a-row map
  (Brix, elite Okoro, Rook, elite Harrow, Varga, Kessra) with its path
  filled in, so a run or battle in progress carries on where it was. A map
  that fails the rules falls back to that ladder; an event whose choice
  can't be read moves on.

## Look

Flat, bold, card-table art: gunmetal hangar, hazard-amber frames, steel cards with
simple mech silhouettes in profile, chunky numbers for attack/hull. Big
readable lanes. Hits flash and shake, destroyed mechs collapse in sparks. Works in
portrait on an iPhone and on an iPad.

## Shipping plan (small pieces, straight to production)

1. Scaffold: route, icon, title screen, versions page, home-screen files,
   theme colour, caching. Unlisted on the home page until playable.
2. A playable battle: pure seeded serialisable model; Scout, Brawler,
   Artillery; face-down with cost shown; guard, return fire, open-lane
   bombard; greedy AI; bot-vs-bot sim in `jest.sims.js`; win/lose + play
   again; hit flash, sink and reveal flip. Tap to act (no drag), legal
   targets glow with a damage preview, pattern glyph on each card.
3. Stalker, Drone Bay, Spotter (0.6.0); orders (0.9.0: Scan, EMP, Field
   Repair, Overcharge, Barrage).
4. The run: 6 battles, Command Walker hull carried, rewards, mid-run save; list on
   the home page.
5. Upgrade tracks: Guns and Plating (0.4.0), Legs and an AI that values
   information (0.7.0).
6. Captain personalities, boss, sound, analytics.
7. Modules and elite fights (0.10.0).
8. The map: a branching run with depots, caches and events (0.11.0).

## Left to the builder

Tuning the numbers above from the sim, AI scoring, animations.
