# Hardpoint: duels against other players' decks

16 December 2026. The step before live player against player: you fight a
deck another player really built, and the computer flies it. The plan was
approved by Gentry; this writes down what was decided on the way and why.

## What a player gets

- **Duels**, one new button on the title, there from the moment Decks are
  (Corporal, or the first Workshop): before that everyone has a starter, and
  a starter is not a real deck.
- One opponent at a time: callsign, rank, faction, Walker, how sharp they
  play. "Someone else" moves on to the next. No list, no search, no profiles,
  no chat.
- The matchup scene with their callsign and their Walker as they look it
  after, then a normal battle. The computer plays as sharply as **their** rank
  does on the ladder (`SHARPNESS`, hull included), their own deck untrimmed,
  their paint on their cards.
- A win pays 1 Scrap, three times a day. A ranked win always pays 3, so
  there is nothing to farm, even with the device clock turned forward.
- Ranked is untouched: no stars, no ladder, no commander records, rivals or
  trophies. A duel counts in your total wins and losses and on the deck you
  brought.
- The reason to come back: how your own shared deck did while you were away,
  as two numbers.
- **House decks** fill in when nobody is near your rank, when you are
  offline, or when the service is down. They are always called a house deck
  on the opponent's card and in the matchup.
- Their Walker wears their trophy in the opponent's card, the matchup and the
  battle: drawn on the player's own device from the shared trophy id, as your
  own is. Without WebGL the words "Wears Pell's antennas" say it.
- The game never puts words in a player's mouth. A commander has lines; a
  real child does not, so the matchup says plain facts about the deck.

## Sharing: off until you say yes

The first time Duels is opened it asks once, with two buttons of equal
weight: "Share my deck" or "Not now". You can duel either way.

Off by default, because the players are children and this is a public
database: nothing about a player should leave the device before somebody chose
it, even something as dull as a list of card names. The price is fewer real
decks at first, which the house decks cover. It is asked once and never
again; afterwards there is a switch on the Duels screen that says what state
it is in.

Not sharing means **nothing is written at all**, not even an anonymous
account: opponents are read without signing in. Sharing creates an anonymous
account of Hardpoint's own (`hardpoint:auth`), used for nothing else.

Switching off deletes the shared deck and the results waiting on it. "Start
over" does the same and then forgets the account. If the device is offline the
deletion is remembered and done the next time the game is open; the account
is never forgotten while a deck of it may still be up, or nobody could delete
that deck.

An account can still be lost (cleared storage, or Firebase deleting it), so a
deck also goes stale by itself. The device puts an unchanged deck up again
once a week. One whose `day` is more than 30 days old is never offered, and
the rules let any signed-in player delete it: whoever is sharing and comes
across one sweeps it away. A device that finds its own account gone says so
in Settings ("can't delete your old shared deck any more") and for how many
days others may still meet it, instead of claiming it is deleted. The deck's
id is kept on the device before anything is sent, so it always knows which
deck it must answer for.

## What is stored

`hpDecks/{deckId}`, one per account:

| field                     | what                                                         |
| ------------------------- | ------------------------------------------------------------ |
| `faction`                 | one of 4                                                     |
| `pairs`, `singles`        | card ids there are two of, and one of                        |
| `clearance`               | 1 to 10                                                      |
| `rank`                    | 0 to 9                                                       |
| `spot`                    | `rank * 1000000 + a random number`, what the query sorts by  |
| `stage`                   | how far the Walker is rebuilt, one of 4                      |
| `paint`, `trim`, `trophy` | catalog ids, or `none`                                       |
| `callsign`                | an index into a fixed list                                   |
| `day`, `edits`            | the UTC day it last changed and how often that day (1 to 40) |

`hpDecks/{deckId}/results/{resultId}`: `{ held: bool }`, one fight. Only the
deck's owner can read or delete it. The client counts them and deletes them.

`hpBans/{deckId}`: admin only.

Decisions inside that:

- **The id is `sha256("hardpoint:" + uid)`.** One deck per account without
  storing the uid anywhere readable; Flamelings and the leaderboards do show
  theirs. Ownership is "the id is the hash of my uid", so an owner can clean
  up even after the deck itself is gone, and nobody can plant a deck for
  somebody else.
- **`pairs` and `singles` instead of 20 cards.** Rules have no loops, so "at
  most 2 of each" can't be checked on a plain list. With two lists of distinct
  ids that don't overlap, `2 * pairs + singles == 20` checks the size and the
  copies exactly, and set intersections check the tier 2 and tier 3 caps of
  the Clearance. A deck the rules accept is a legal deck.
- **Clearance at most rank + 3**, and the Walker's stage at least what the
  rank has earned: what the game itself allows.
- **The result id is `sha256(uid:deckId:day)`**: one result per fighter per
  deck per day, without telling the owner who it was. Only somebody who
  shares a deck can leave one, so not sharing still means writing nothing.
- **No times, only a day.** Writes are capped with a counter for the day
  rather than a timestamp. Deleting the deck and sharing again starts the
  counter over, so it slows a runaway client, not a determined one; App Check
  is the answer to that one. (Firestore itself attaches an exact update time to
  every document anyone can read; no field choice can hide that. It is the
  same for Flamelings cards and the leaderboards.)

## Reading opponents

A list query limited to 10, no offset, open to anyone. One at a time by id
would need ids to be handed out somewhere, which is a list again, with more
moving parts. What a query gives away is what a single read does: cards and
paint with no person attached. Sorting on `spot` from a random point gives a
different handful each time from one rank below to one above, on the
automatic single-field index.

Everything read is treated as hostile (`parseSharedDeck`): known faction,
known cards, a legal deck at its Clearance, catalog looks of that faction, a
callsign in the list. Anything else is dropped, and the battle is built from
the parsed copy only.

## Where it lives on the device

`localStorage["hardpoint:duels:v1"]`, beside the save: the training rebuild is
bumping the save's schema now, and the two should not collide. A duel in
progress is an ordinary Practice `Match` in the save (noise, sharpness and
both decks already fit), and the duels key holds who it is against, tied to it
by the battle's seed. If that key is lost the battle simply plays on as
Practice against the faction's lieutenant.

## Later

- **Accounts**: linking an anonymous Firebase account to an email keeps its
  uid, so the deck's id stays the same. The rules then need `hpSignedIn` to
  accept that sign-in provider, one line.
- **Live battles**: `DuelFoe` is already "a pilot, not a commander" for the
  matchup and the board.
- /admin shows only the newest 50 decks, and has no unban.
