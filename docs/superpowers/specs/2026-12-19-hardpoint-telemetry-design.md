# Hardpoint battle telemetry (0.81.0)

Gentry: "Are we able to save all games played with what cards etc.? Then we
can evaluate and improve gameplay over time."

Yes: every finished battle is saved as one small anonymous record that holds
enough to play the whole battle again. Balance work can then use real games
instead of only bot sims.

## What is stored

One doc per finished battle in `hpBattles/{id}` (`lib/hardpoint/telemetry/record.ts`):

| Field                                           | What                                                                                                     |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `v`                                             | Record format, 1                                                                                         |
| `build`                                         | `HARDPOINT_VERSION`, `x.y.z`                                                                             |
| `day`                                           | The UTC day it ended (the rules require the server's day)                                                |
| `createdAt`                                     | That day's UTC midnight, nothing finer                                                                   |
| `expireAt`                                      | `createdAt` + 365 days: the TTL field                                                                    |
| `mode`                                          | `ranked`, `duel`, `practice` or `training`                                                               |
| `rank`                                          | The rank (0–9) the opponent played at: your ladder's in ranked, the deck owner's in a duel; -1 otherwise |
| `you`, `foe`                                    | Factions; `foe` may be `none` (some training fights have no trait)                                       |
| `commander`                                     | The commander id, or `duel` / `house` for a duel                                                         |
| `youDeck`, `foeDeck`                            | Both decks as dealt in (card ids, at most 40)                                                            |
| `youHull`, `foeHull`                            | Starting Walker hulls                                                                                    |
| `seed`                                          | The battle's seed                                                                                        |
| `steady`, `ordered`, `evenStart`, `noOverdrive` | The other `newBattle` options                                                                            |
| `winner`                                        | `you` or `foe` (a battle given up is the foe's)                                                          |
| `givenUp`                                       | Given up before it ended                                                                                 |
| `rounds`, `youLeft`, `foeLeft`                  | Where it ended                                                                                           |
| `actions`                                       | Every move of both sides, as one string (below)                                                          |
| `ok`                                            | The device played the record again and reached the same end                                              |
| `owner`                                         | Played in a browser that signed in to /admin (Gentry's own games)                                        |

A battle is fully determined by its seed, its options and its moves (the
engine is pure), so `replay.ts` rebuilds every state from a record. Plays,
kills and anything else are derived by replaying; nothing derived is stored
beyond the end facts used for quick counts.

A record is about 1 KB (a 17-round battle is ~190 moves, ~550 characters of
`actions`; two 20-card decks are ~400). The cap is 12,000 characters of
moves, about 4,000 moves.

### The moves (`codec.ts`)

One token per move, no separators: `E` end turn; `D` + card uid (two base-36
digits) + slot; `A` + from slot + target (slot or `w`); `G` + slot; `M` + from

- to; `O` + card uid + target (slot, `w`, lane `a`–`c`, `*` all); `V` + lane
  or `-`. The whole grammar is one regular expression, `ACTIONS_PATTERN`, which
  the rules apply to the field, so nothing but moves can ride in it.

## Capture

The battle log (`BattleLog`, already kept with the battle in progress in the
save) gained `acts`: `logMove` appends each move Battle.tsx plays, both sides.
It is an optional field, so **no save schema bump**: an older build ignores
it, and a battle begun before 0.81.0 has none and is never recorded (a
battle with a gap can't be replayed). Try that turn again cuts `acts` back to
the start of the turn it returns to (`logBefore` → `actsBefore`: your turn in
round r starts after 2(r−1) ends), so the record is the battle that was
fought in the end. A battle whose moves pass the cap stops being kept.

When a battle ends (won, lost or given up), `reportBattle` runs from
`endMatch`, `finishIfDuel` and `finishDrill`, before the save moves on. It
reads the match, then in a `setTimeout` builds the record, replays it to set
`ok`, and sends it through the gameEvents REST path with an App Check header.
Fire-and-forget: it never throws, never waits, and an offline battle is
simply not recorded. A page load sends a battle once.

Training is recorded (its fights are `newBattle` with an ordered deck, even
start and no Overdrive, all in the record). Puzzles are not: they are not a
`Match` and nothing about them is balance data.

## Privacy

Players are children (Hardpoint itself is Gentry's game, but the rules hold
for everyone). A record has no uid, account id, email, deck or Walker name,
callsign, device detail or time finer than the day; the doc id is a random
UUIDv4. Every string is a closed enum, a card id, the build pattern or the
moves' grammar. Dev, e2e, localhost and bots send nothing. Unlike pageviews
and gameEvents, the owner's battles **are** sent, tagged `owner: true`,
because Gentry's own games are the most useful; the new App Check action
`hp_battle` loads reCAPTCHA for the owner so the writes pass once Firestore
enforces App Check.

## Rules (`firestore.rules`, `hpBattles`)

Create-only for anyone, with an id that is a UUIDv4 and the whole schema
checked: exactly the 27 keys, types, ranges, the enums as lists, decks as
lists of at most 40 known card ids, `actions` at most 12,000 characters and in
the grammar, `day` the server's, `createdAt` its midnight and `expireAt` a
year after. Read, list and delete for the admin only (a token from the
players' tenant is never the admin's); no update. The lists and caps mirror
the game (`telemetry/__tests__/rulesSync.test.ts`); the emulator tests
(`firestore-tests/hpBattles.test.ts`) feed a real recorded battle, the real
REST sender and the attacks through them.

Rules can't rate-limit: as with gameEvents, App Check (once enforced) is the
spam control, and the admin can filter by `ok` (a forged record rarely replays
to the end it claims; the script's `--check` lists those).

## Retention

`expireAt` is a TTL field (`firestore.indexes.json`), so Firestore deletes a
record about a year after its day. The rules pin it to exactly a year, so no
client can keep one longer. `actions`, `youDeck` and `foeDeck` are kept out of
indexes; the admin queries by `day` only (its automatic single-field index).

## Reading it

- **/admin → Hardpoint**: the chosen range's battles by `day` (up to 3,000),
  filtered by build and by mine or others': games and your win rate by
  pairing, commander, rank, mode and build; each card's decks, deck win rate,
  plays and kills (from replaying `ok` records, at most 6,000 characters of moves each and a million in all, since anyone can write a record and replays run on the page's main thread); Download JSON. Every doc goes
  through `parseRecord`; what doesn't parse is counted and left out, and
  stored values render as text only.
- **`npm run battles:hardpoint -- <battles.json>`**: the same summaries
  (`--build`, `--mine`, `--others`, `--json`), `--check` to replay every
  record against the end it claims, `--replay n` to print one battle move by
  move.

You always move first, so your win rate is the first mover's.

## Keeping it working

- A new card or commander: add it to `hpCards()` or the commander list in the
  rules (the sync test fails until you do).
- A new `newBattle` option a real battle uses: add it to the record (new
  `RECORD_VERSION`, rules and parse), or replays break.
- An engine change makes older records replay differently: compare records by
  `build`, and replay old ones with the build they came from if needed.
