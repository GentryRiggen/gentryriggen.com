# Hardpoint: 16 combo cards (proposal)

Status: shipped. Gentry said "go with what you think" (2026-12-15): the Red
Rattlers in 0.38.0, the other three together in 0.39.0 (they share their
machinery). The numbers that shipped are in `lib/hardpoint/battle/cards.ts`.
Changed on the way: Rerun costs 1 and puts your last order back in your hand
(a free second Orbital Lance was too much); the Sleeper gains 2 a turn; the
Grudge Engine has 5 hull; Fire Control and the Rail Gun are 2/4.

**Why:** the best part of Hardpoint is playing a hand in the right order, and
setting up the next round. Each faction has only 4 cards of its own besides its
two Arsenal cards, so decks and turns repeat. Four more each give every faction
two real decks.

**+** sets something up, **★** pays it off. Numbers are a first guess until the
matrix has run. Every rule has to fit one short line on a card.

## Brass: Gun Line or Fortress

| Card              | Cost     | Rule                                                                           |
| ----------------- | -------- | ------------------------------------------------------------------------------ |
| Ranging Shot (+)  | 1, order | Mark an enemy mech you can see: your next hit on it does +3, this turn or next |
| Breacher (★)      | 3, 2/4   | Hits a damaged mech 2 harder                                                   |
| Loader (+)        | 2, 0/3   | Back row. The mech in front of it hits 2 harder                                |
| Grudge Engine (★) | 4, 1/6   | +1 attack, for good, each time it is hit                                       |

## Red Rattlers: Swarm or One Big Hitter

| Card          | Cost     | Rule                                                    |
| ------------- | -------- | ------------------------------------------------------- |
| Getaway (+)   | 1, order | Take one of your mechs back to your hand, repaired      |
| Chain Gun (★) | 3, 1/3   | +1 attack for every shot you've already fired this turn |
| Scavenger (★) | 2, 2/2   | Free if you've destroyed a mech this turn               |
| Ripsaw (★)    | 4, 3/3   | Fires again each time it destroys a mech                |

## The Quiet: Ambush or Jammers

| Card         | Cost     | Rule                                                                             |
| ------------ | -------- | -------------------------------------------------------------------------------- |
| Sleeper (★)  | 2, 1/3   | +1 attack each turn it stays face-down, up to +4. Firing resets it               |
| Rigged (+)   | 1, order | Secretly rig one of your mechs: whatever destroys it takes 4                     |
| Knife (★)    | 2, 2/2   | Hits a jammed mech 3 harder                                                      |
| Turncoat (★) | 2, order | A jammed enemy mech fires at the mech sharing its lane, or their Walker if alone |

## Overwatch: Trap and Punish or The Big Strike

| Card             | Cost     | Rule                                                                                          |
| ---------------- | -------- | --------------------------------------------------------------------------------------------- |
| Tripwire (+)     | 1, order | Secretly wire a lane: the next enemy to fire from it takes 3 first; destroyed, it never fires |
| Fire Control (+) | 3, 1/4   | After your Walker's gun hits a mech, your mechs hit that one 2 harder this turn               |
| Rail Gun (★)     | 4, 1/3   | +1 attack for every enemy mech that's face-up                                                 |
| Rerun (★)        | 3, order | Play your last order again, free                                                              |

## Open

- Which to veto, and which faction to build first (one faction a release).
- Riskiest: Rerun (two Orbital Lances in a row) and Chain Gun with Redline.
- Getting them: all open with the deck builder, no new currency. Starter decks
  stay; higher-ranked commanders start using them.
- Secret cards (Rigged, Tripwire) need a public "something is set" in
  `publicView`, so the AI and the player both know one exists and neither knows
  where.
