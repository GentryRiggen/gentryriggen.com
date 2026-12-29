# Shipwreck: everything has one home

Date: 2026-12-29. Approved by Gentry from the mockup
(`shipwreck-shots/ux-rethink/20-mockup-three-screens.png`): "love it, write it
up and start the first release". Replaces the layout in
`2026-12-14-shipwreck-start-screen-design.md`; its accessibility rules and
ship groups still hold.

## Why

Players are two boys (6 and 8) on an iPad mini. Good, organised design is
what should set this game apart from others like it. Every feature since 1.64
put its own button wherever there was room. At 1.99 an upright iPad's start
screen has 25 controls besides the ship pictures, and "what happens to her?"
is spread over six of them. A run shows 21 controls, five of them ways to look
at something.

## Goals

- Every feature kept, each with one obvious home, grouped by what a child is
  trying to do.
- The start screen reads as one sentence: pick a ship, pick what happens to
  her, Play.
- A place for the next feature that isn't "wherever there's room".

Not goals: new features, a new look, changes to the simulation or the save.
It would be a failure if a favourite got hard to find, or playing got slower.

## Approaches

- **Tidy the one screen:** quick, but fills up again.
- **Step by step (ship, then disaster, then go):** clear but slow every time;
  1.63 had two steps and 1.64 went back to one screen.
- **Three tabs and one sentence (picked).** Costs one more tap for the kraken
  and for X-ray.

## Release 1: the start screen

Three tabs, always in the same place: along the bottom on an upright screen,
in the top bar on one on its side.

**Ships**: the live ship with her name and arrows. Over her: Everybody jumps
and Paint her. The grown-ups' text and Show people are behind an "i" beside
her name. Under her, "What happens to her?":

| Card                                    | A tap                                       |
| --------------------------------------- | ------------------------------------------- |
| Her real story (star), or her usual one | chooses it                                  |
| Kraken (ships it knows)                 | chooses it                                  |
| Ship crash                              | opens the page of ships to bump into her    |
| What if?                                | opens the editor                            |
| More…                                   | opens every disaster, a full page in groups |

So: a card with nothing more to ask is chosen, and Play plays it; one that
needs an answer opens the page that asks. The chosen card is lit and ticked.
Play always says "Play"; Movie is beside it (not for the kraken, a fight).
Another ship's disaster shows on the More card. The mockup's "Make holes" is
"What if?": it is the wave, the wind or the fire for many ships, and the
editor and end card already say What if?.

Then "Pick a ship": Last time, See all, and the ships in their groups. The
jump-to-group buttons live on the See all page.

**Games**: a picture each. Unplug!, Bath time, Challenges, Titanic the film,
Beach hunt, Line up. Coming back lands on Games.

**My things**: the sticker book and photos (always there, also with none yet).

## Release 2: the run and the end card

- Right side: Walk, Look, Change (paint, time of day), Photo. Look holds the
  cameras, rooms, X-ray, the water panel, places and the boat ride.
- Sound, music, help and the grown-ups' choice move into the menu.
- A ship's own moves (cannons, flag, kraken, float, dive, wave) share one
  fixed spot over the timeline.
- The end card: one big suggestion, two smaller, the rest behind More.

## The rule for new features

A new way to sink joins "What happens to her?" or its More page. A new game is
a tile in Games. Something collected goes in My things. A new way to look goes
in Look. Nothing gets its own button on the ship.

## Left to the builder

Sizes per screen, as long as every target is 48 px or more, nothing scrolls
sideways and every bar pads by the safe area.
