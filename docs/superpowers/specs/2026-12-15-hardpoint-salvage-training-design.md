# Hardpoint: training by salvage

Draft, 12/15/2026. Replaces the five scripted drills (0.16). Waits on the
full-hands test: every fight below is built on whichever draw rule wins.

> **0.52.0: even starts.** Gentry, playing it: "highly unfair. My opponent keeps
> filling his whole board with cards when I only have like 3 pts". The first
> setups gave the enemy standing mechs, an extra card and double your first
> turn's power. Now both sides start even and the fights were searched again.
> The bot targets below are replaced by the ones in `lessons.sim.test.ts`.

## Why

Gentry: the drills have "no lessons learned". "We need to keep getting beaten
by some strategy because we only have certain cards, but then we introduce a
new card and that helps curb the battlefield in your favour, so you learn
counters and what's good and what's bad and what hurts you."

Today a careless bot wins nearly every drill, then loses most ranked games.

## What it is

Four lessons, then Graduation. Each lesson is one enemy habit and three short
fights against the same commander:

1. **The problem.** Their habit against a deck without the answer. Hard, and
   winnable: win it and you skip to fight 3.
2. **Salvage, then the rematch.** Whatever the result, you pull three cards
   from the wreckage and bolt one onto your Walker. Then the same fight again
   with two copies of it. One card answers the habit, one half answers it, one
   doesn't. Lose, and you may pick again.
3. **The twist.** The same enemy changes plan, so playing the card the same
   way isn't enough.

| Lesson            | What beats you                               | Answer                                                     | Half answer            | The twist                                      |
| ----------------- | -------------------------------------------- | ---------------------------------------------------------- | ---------------------- | ---------------------------------------------- |
| Ghosts (Okoro)    | Stalkers firing from lanes that look empty   | Flare                                                      | Militia, to fill lanes | Decoys among the Stalkers: your Flares are few |
| The Wall (Rook)   | Artillery behind a Bulwark                   | Barrage, or the faction's own (Lancer, Stalker, Drone Bay) | Brawler                | Two walls, one answer in hand: which lane?     |
| The Rush (Brix)   | Cheap mechs in every lane by turn three      | A guard: Bulwark or Picket, or Militia                     | Field Repair           | Only one lane is real                          |
| The Bluff (Okoro) | Face-down cards you spend your best shots on | The Walker gun and cheap shots first                       | Flare                  | The 1 that isn't a Decoy                       |

Every faction needs its own answer from its own pool or Neutral, checked by a
test.

Graduation is a full battle where the enemy mixes two of the four habits.

## Other ways to teach, and where they go

- **One-turn crisis:** fight 3 of The Wall starts mid-battle, with one order
  of moves that wins (the puzzle engine already does this).
- **Switch sides:** before Graduation you play the Ghosts deck yourself.
- **Try that turn again:** on any lost training or practice battle, from the
  start of the turn that cost you the most hull. Never in ranked. The battle
  keeps its turn starts, so this works after a reload.
- **Swap two cards:** before a rematch with the same ranked commander. Later,
  with deck building.

## Your deck grows

You start with a small deck of plain cards. Each lesson adds the card you
picked, and after Graduation the rest of your starter arrives. A wrong pick
still joins you: no pick can spoil a save.

## Rules it keeps

- No tips, no glowing hints, no "you should have". Facts only, after a fight.
- Works for any first faction (`career.first`), after the faction pick.
- Veterans keep their progress. `EARLY_GAME_REV` goes up, so they are offered
  a fresh start, and Start over plays all of it again.
- The save stays plain data with no device-only state, so it can move to an
  account later.

## How we know it teaches

A sims-lane test per lesson and faction, with three bots:

- a careless bot (dearest card, nearest shot) loses fight 1 and fight 2 at
  least 60% of the time, even holding the answer;
- the normal bot wins fight 2 at least 65% with the answer, and at least 25
  points less with the wrong card;
- no bot wins by waiting for the enemy's deck to run out.

The real test is Gentry losing to something, and knowing why.

## Not in this

New cards, new currencies, a campaign map, voices (they come in the next step,
and the commanders here get the first lines).

## Open until the test is played

Cards a turn, deck size and Walker hull. If full hands is dropped, the lessons
stay and the scripts are written for one card a turn.
