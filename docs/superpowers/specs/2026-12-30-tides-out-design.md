# Tide's Out

**Why:** Gentry's son loves Shipwreck's buggy: pull the ocean's plug, then drive
over the bottom of the sea. Make that a game of its own, with progression and
different challenges to pick, as a home-screen app that is right from day one.
Players: 6 and 8. The 8-year-old hates childish looks and loves things that
are hard to find and never in the same place twice.

**The game in one line:** pull the plug, the sea drains away, drive a beach
buggy over the bottom of it, pick a job, and be home before the sea is back.

## What you do

1. **Pull the plug.** The title is the full sea with a giant chain. Three
   heaves, the whirlpool, and there is the bottom of the sea.
2. **Drive.** The sea bed is open: ramps, puddles, landmarks, pearls, secrets.
   No clock, no losing. Job posts stand about in it, each with a number and a
   light; drive into one, or pick it from Jobs.
3. **Do a job**, for up to three stars. Again is one tap.
4. **Stars open seas, pearls buy parts.** Every part can be seen on the buggy
   and felt at once.

## Jobs (six a sea, from seven kinds)

| Kind     | What                                    | Three stars               | Brave way                                 |
| -------- | --------------------------------------- | ------------------------- | ----------------------------------------- |
| treasure | fill up and be home before the tide     | how much you brought home | the richest lies lowest, and floods first |
| race     | gates, against three rivals             | first, second, third      | short cuts over ramps                     |
| rescue   | carry stranded fish to the deep pool    | how many                  | a full tank slops when you jump           |
| hunt     | ping, listen, dig up five buried things | how fast                  | never in the same place twice             |
| air      | sixty seconds of jumps and flips        | points                    | link tricks; a bad landing drops the link |
| chase    | bump the thief three times              | how fast                  | it doubles back                           |
| wave     | the whole sea is behind you: get home   | home, and with how much   | gold lies on the slow side                |

The sea comes back up through the plug hole, so low ground goes first. Caught,
the buggy bobs up on a rubber ring and you keep half. Nothing is ever all lost.

## Seas

Coral Bay (open), Ship Graveyard (4 stars), Smoker Ridge (12), Frozen Sea (22),
Midnight Trench (34). Each has its own ground, light, landmarks, music key and
four secrets with a clue each. The wrecks are made up, and nobody was aboard.

## Garage

Engine, tyres, springs, turbo, magnet: four levels each, for pearls. Paint and
drivers are free. Toppers (on the roof) are found, one for each secret.

## Look

A 1970s surf and buggy-race poster: cream, sun orange, sea teal, triple
stripes, race-number roundels, Shrikhand and Rubik. The world is low sun on wet
sand, not a cartoon. Music is surf rock, synthesized live.

## Play rules

1 goal: the job card, one line at the top, an arrow over the buggy. 2 danger:
you see the water line and hear the horn. 3 again: one tap, no intro. 4 progress:
the end card shows this go, the best, and the next star. 5 brave: see the table.
6 rest: free driving after every job. 7 combine: ramps, geysers, kelp, ice,
puddles, turbo and the tide all touch every job. 8 secrets: twenty, with clues.

## Approaches

- Grow it inside Shipwreck: no icon of its own, and Shipwreck is already full.
- Share Shipwreck's scene: it is one 1,900-line loop tied to a run of the plug.
- **Chosen: its own game on the game kit**, taking Shipwreck's buggy feel
  (units, speeds, camera, stick) and its sea animals (`Zoo`).

One `<canvas>`, plain three.js, one engine class; React only for what is read
and tapped. The rules (`lib/tides-out/`) are pure, and bots play every job in
the tests to prove that three stars can be had.
