# Hardpoint: a simple start (0.24.0)

## Why

Hardpoint grew from 0.12 to 0.23 one system at a time: a faction pick,
Proving Grounds, ranked stars and seasons, Practice, decks, Scrap trees,
recruits. Each was fine on its own, but a new player meets all of them on the
first screen. Gentry wants the first experience to be one thing: **Play**.
The depth stays, and it comes back one piece at a time as you earn it.

## Goals

- A brand-new player sees one big **Play** button and nothing else to decide.
- Everything else unlocks as you go, one thing at a time, from progress you
  have already made (so an existing save shows what it has earned).
- An easy **Start over** that puts the save back to a brand-new player.
- When a release changes the early game, an existing player is offered a
  fresh start once. They are never reset without saying yes.

## Non-goals and anti-goals

- No new systems, rules, cards or balance changes. This release only hides,
  orders and reveals what is already there.
- No nudges (standing rule): nothing pulses, glows or points. A new unlock
  is announced once with a calm card, and that is all.
- Never lose a save silently. Start over is behind a confirm.

## The unlock ladder

What you see is derived from the save. The only new state is which unlock
cards you have already seen.

| When                                             | What appears                                                                                                                                                                                                                                                                                                         |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fresh                                            | The title shows **Play** and a small gear. Play takes you into the next Proving Grounds drill (no drill screen, no Skip). You play Brass Legion with its locked starter deck.                                                                                                                                        |
| Graduated (or skipped training in an old save)   | Rank: the Play button shows your rank and stars, and ranked results show stars won and lost. While you have neither Decks nor a second faction, Play starts your next ranked battle straight away with your ready deck (entrance first); once either opens, Play opens the rank screen, which holds the deck choice. |
| Private                                          | Scrap and your faction's tree (Workshop, Clearance, Colours). Ranked results show the Scrap count-up.                                                                                                                                                                                                                |
| Corporal                                         | **Decks** (view and edit, the Workshop) and **Practice**.                                                                                                                                                                                                                                                            |
| Second faction recruits you (Sergeant, as today) | Switching factions: the deck choice on the rank screen.                                                                                                                                                                                                                                                              |
| Sergeant                                         | Seasons: the season line, the end-of-season scene, the Hall and prestige. Before Sergeant a season still turns over quietly in the save.                                                                                                                                                                             |

"Your rank" for these gates is the highest rank any of your ladders has
reached (this season or earlier), so a season's soft reset never takes an
unlock away.

The gear holds How to play, What's new, the three switches (quick enemy
turns, chatter, sound) and **Start over**. How to play still opens by itself
over your first battle.

## Start over

The gear's last item. A confirm ("Start over? Your ranks, decks, Scrap and
stats are wiped. This can't be undone.") then writes an empty save, as a
first launch would, and returns to the title. A battle in progress is
dropped. It respects the tab lock like any other write.

## Offering a fresh start after an early-game change

- `EARLY_GAME_REV` in `lib/hardpoint/version.ts` is a number bumped by any
  release that changes the opening (first launch, drills, the first ranks,
  the unlock ladder). 0.24.0 sets it to 1.
- The save records the rev it was started under (`startedRev`; a save from
  before 0.24 counts as 0) and the last rev it said no to (`declinedRev`).
- When `startedRev < EARLY_GAME_REV`, `declinedRev < EARLY_GAME_REV` and the
  save has played at least one battle, the title shows one card: "The start
  of Hardpoint changed in 0.24. Start over to play it from the beginning?"
  with **Start over** (same confirm) and **Keep my progress**.
- Keep sets `declinedRev`; the card does not come back until the next bump.
- The changelog entry for a bumping release says the early game changed.

## Save

Schema 14: `startedRev`, `declinedRev` and `unlocksSeen` (unlock ids whose
card has shown). The migration from 13 sets `startedRev: 0`,
`declinedRev: 0`, and marks every unlock the save has already earned as
seen, so a returning player gets the fresh-start offer and no pile of unlock
cards.

## Approaches considered

- **Unlock as you go (picked by Gentry).** Hide everything at first and
  reveal each piece from progress. It keeps the depth, and the start is
  simple.
- **Cut it for now.** Play is the whole game until he says otherwise. This
  is simpler to build, but rank, Scrap and factions become unreachable.
- **Gate by stored flags instead of deriving from progress (rejected).**
  It needs a migration for every unlock and can drift from the real state.
  Deriving from rank and graduation needs only the "seen" list.

## Calls left to the builder

- The look of the gear sheet and the unlock card (match the existing
  ConfirmDialog and faction panels).
- Whether the brand-new title keeps the record line (keep it once there is
  one).
- e2e hooks: extend `window.__hardpoint` to set the rank and unlocks for the
  local spec.
