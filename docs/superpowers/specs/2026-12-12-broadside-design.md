# Broadside — design

A lane-based card battler with warships, played against computer captains in
short roguelike runs. Lives at `/broadside`, built on the game kit, installable
to the home screen like the other games.

## Why

Gentry wants a strategy game **he** plays all the time: the lanes-and-creatures
feel of The Elder Scrolls: Legends (his favourite iOS card game), with
Battleship's hidden fleet and chess-like pieces that each move and hit
differently. Short sessions with real decisions. Simple, flat card-style art,
not the 3D fidelity of Ship Builder. Start ship-themed; the frame (icon, name)
should be generic enough that the theme can widen later.

## Goals

- A run is about 15–20 minutes; a single battle about 2–4 minutes.
- Every turn has a real decision: what to deploy, where, what to attack,
  whether to spend fuel scouting.
- Replays stay fresh: enemy fleets, hidden positions and upgrade picks vary.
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
   a boss admiral. After each win, pick which ship climbs its fixed upgrade
   track. Lose and start over. Best for "play it all the time".
2. Campaign ladder with permanent upgrades: satisfying once, little replay.
3. Endless ranked duels: simplest, stales fastest.

## The battle (after the 3-hat review)

- **Board:** two sides, three lanes, a front and a back row per lane (3x2 per
  side).
- **Flagship off the grid:** 20 hull, shown as a bar. Win by sinking theirs.
  A ship whose lane has **no enemy front ship** may bombard the enemy flagship
  instead of attacking a ship. The flagship has a 1-damage gun it may fire at
  any revealed enemy ship each turn, so no turn is dead. Flagship hull carries
  across the run (gives Repair a point).
- **Turn:** fuel starts at 2, +1 per turn to 6, refills each turn. Draw 3 to
  start, 1 per turn. Deploy cards, then each ready ship attacks once. Ships
  can't attack the turn they are deployed.
- **Guard:** a front ship shields the back slot of its lane from lane-bound
  attackers.
- **Return fire:** a defender shoots back only if its own pattern could hit
  the attacker (Legends-style trades; reach matters twice).
- **Hidden fleet:** a deployed ship is face-down to the enemy, but its **fuel
  cost is shown**, so you can reason about it. It flips (revealed for good)
  when it attacks or is hit. Damage is fixed, no dice.
- **Targeting table:**

  | Ship                | Cost | Atk/Hull | Hits                                                         |
  | ------------------- | ---- | -------- | ------------------------------------------------------------ |
  | Destroyer           | 1    | 2/2      | front slot in its lane                                       |
  | Cruiser             | 3    | 3/4      | front in its lane, or back if no guard                       |
  | Battleship          | 5    | 4/7      | the front slot of any lane                                   |
  | Submarine (later)   | 2    | 3/2      | slot looks empty; Destroyers depth-charge subs in their lane |
  | Carrier (later)     | 4    | 1/2      | back row only; any revealed ship                             |
  | Frigate (later)     | 2    | 1/3      | reveals its lane on deploy                                   |
  | Decoy order (later) | 1    | –        | a fake `?`                                                   |

- **Engine upgrade:** move one slot per turn (the chess movement).
- **AI:** greedy, one action at a time, scored on public info only (it never
  peeks at hidden cards); seeded RNG for shuffles and tie-breaks.

## The run

- 6 battles, ending with a boss admiral.
- After each win pick 1 of 3: upgrade a ship along its fixed track (Guns
  I→II→III, Armor I→II, Engine), add a card, or repair the flagship.
- Lose: run over, summary, start again. Mid-run save (iOS kills backgrounded
  tabs).

## Look

Flat, bold, card-table art: dark navy sea, brass frames, parchment cards with
simple ship silhouettes in profile, chunky numbers for attack/hull. Big
readable lanes. Hits flash and shake, sinking ships slide under. Works in
portrait on an iPhone and on an iPad.

## Shipping plan (small pieces, straight to production)

1. Scaffold: route, icon, title screen, versions page, home-screen files,
   theme colour, caching. Unlisted on the home page until playable.
2. A playable battle: pure seeded serialisable model; Destroyer, Cruiser,
   Battleship; face-down with cost shown; guard, return fire, open-lane
   bombard; greedy AI; bot-vs-bot sim in `jest.sims.js`; win/lose + play
   again; hit flash, sink and reveal flip. Tap to act (no drag), legal
   targets glow with a damage preview, pattern glyph on each card.
3. Sub, Carrier, Frigate, orders (Sonar, Torpedo, Repair, Decoy).
4. The run: 6 battles, flagship hull carried, rewards, mid-run save; list on
   the home page.
5. Upgrade tracks incl. Engine movement.
6. Captain personalities, boss, sound, analytics.

## Left to the builder

Tuning the numbers above from the sim, AI scoring, animations.
