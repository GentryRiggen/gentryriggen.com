# Hardpoint battle telemetry (0.81.0)

Gentry: "Are we able to save all games played with what cards etc.? Then we
can evaluate and improve gameplay over time."

Yes: every finished battle is saved as one small anonymous record that holds
enough to play the whole battle again. Balance work can then use real games
instead of only bot sims.

## What is stored

One doc per finished battle in `hpBattles/{id}` (`lib/hardpoint/telemetry/record.ts`):

| Field                                           | What                                                                                                                                    |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `v`                                             | Record format, 1                                                                                                                        |
| `build`                                         | `HARDPOINT_VERSION`, `x.y.z`                                                                                                            |
| `day`                                           | The UTC day it was received (the rules require the server's day): the day it ended, or later if it waited offline (0.95.0)              |
| `createdAt`                                     | That day's UTC midnight, nothing finer                                                                                                  |
| `expireAt`                                      | `createdAt` + 365 days: the TTL field                                                                                                   |
| `mode`                                          | `ranked`, `duel`, `practice`, `training` or `draft` (the Scrapyard, 0.96.0)                                                             |
| `rank`                                          | The rank (0–9) the opponent played at: your ladder's in ranked, the deck owner's in a duel, that fight's in the Scrapyard; -1 otherwise |
| `you`, `foe`                                    | Factions; `foe` may be `none` only in training (some lessons' foes have no trait)                                                       |
| `commander`                                     | The commander id, or `duel` / `house` for a duel                                                                                        |
| `youDeck`, `foeDeck`                            | Both decks as dealt in (card ids, at most 40)                                                                                           |
| `youHull`, `foeHull`                            | Starting Walker hulls                                                                                                                   |
| `seed`                                          | The battle's seed                                                                                                                       |
| `steady`, `ordered`, `evenStart`, `noOverdrive` | The other `newBattle` options                                                                                                           |
| `winner`                                        | `you` or `foe` (a battle given up is the foe's)                                                                                         |
| `givenUp`                                       | Given up before it ended                                                                                                                |
| `rounds`, `youLeft`, `foeLeft`                  | Where it ended                                                                                                                          |
| `actions`                                       | Every move of both sides, as one string (below)                                                                                         |
| `ok`                                            | The device says it played the record again to the same end (a claim: the admin checks for itself)                                       |
| `owner`                                         | Played in a browser that signed in to /admin (Gentry's own games; a claim too)                                                          |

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
slot + to slot; `O` + card uid + target (slot, `w`, lane `a`–`c`, `*` all);
`V` + lane or `-`. The whole grammar is one regular expression,
`ACTIONS_PATTERN`, which the rules apply to the field, so nothing but moves
can ride in it.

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
`endMatch`, `finishIfDuel`, `finishDrill` and `finishDraft`, before the save moves on. It
reads the match, then in a `setTimeout` builds the record, replays it to set
`ok`, and sends it through the gameEvents REST path with an App Check header.
The game never waits for it. A page load records a battle once.

### Battles finished offline (0.95.0, `queue.ts`)

A record is first put in a queue under its own key,
`localStorage["hardpoint:records:v1"]`, then sent, then taken off. The key
is not in the save, never goes to a cloud save, and needs no migration.

- **Room:** at most 100 records and 200,000 characters, oldest dropped
  first. If the save, its backups or the duels key don't fit in storage, the
  whole queue is dropped and the write tried again (`room.ts`). With no
  room for the record itself, it is sent once and not kept.
- **Ids:** the document id is made once and kept, so a second send (an answer
  that was lost, two tabs at once) finds the id taken, `ALREADY_EXISTS`,
  which counts as sent. A record can never be stored twice that way. Two
  tabs writing the key at the same instant can lose one change: a record is
  sent again under its id, or one battle goes unrecorded.
- **Answers:** no answer in 15 seconds, or no network, is "unknown": kept
  and tried at the next chance. 429, 408 and 5xx wait 10 minutes. A
  refusal is tried again after 15 minutes, 2 hours and a day, then dropped
  (a deploy puts the game up before the rules; a send at midnight has
  yesterday's day). A pass stops at the first unknown or busy answer.
- **When** (`useWaitingRecords.ts`): up to 5 a pass, one at a time, 8
  seconds after the game opens, the signal or the player comes back or a
  battle ends, then every 20 seconds while they all go through. Nothing
  waiting is sent during a battle or from a tab locked by another. A battle's
  own record goes as it ends.
- **The day:** `day`, `createdAt` and `expireAt` are set when it is sent,
  because the rules take only the server's day; so `day` means received.
  `build` and `owner` stay as they were when it was played. When it was
  really played is not stored.
- **Clearing:** Start over keeps the queue (the battles were played, and
  would have been sent already with a signal; nothing in them is the
  player's). Deleting the account drops it: nothing should leave the device
  after that.
- Dev, e2e, localhost and bots queue nothing and send nothing.

Training is recorded (its fights are `newBattle` with an ordered deck, even
start and no Overdrive, all in the record). Puzzles are not: they are not a
`Match` and nothing about them is balance data.

The Scrapyard is recorded since 0.96.0. `rank` is the one that fight's
opponent played at (`draftFoe`). A drafted deck is neither the starter nor
your own, and what three offered cards allow would skew every card's win
rate, so drafted battles are never added to the others: they have their own
cells (`mode`) and deck kind (`drafted`), and "all modes" in /admin and the
script means every mode but the Scrapyard (`matchesCell`), with a line saying
how many were left out. `hpStats` docs from before read as they were
(`ROLLUP_VERSION` is unchanged). The deploy puts the game up before the
rules, so a record sent in between is refused; the queue tries it again 15
minutes later.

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
checked: exactly the 27 keys, types (whole numbers must be ints: a double
such as `5.0` sent over REST is refused), ranges, the enums as lists, decks
as lists of at most 40 known card ids, `actions` at most 12,000 characters
and in the grammar (a full 12,000-character string of every token kind is
accepted, so the expression fits the rules' limits), `day` the server's,
`createdAt` its midnight and `expireAt` a year after. Fields that every real
battle keeps in step are checked against each other (`parseRecord` checks
the same): a battle given up is the foe's; `mode` is `duel` exactly when
`commander` is `duel` or `house`; `foe` is `none` only in training; a `draft`
record has a rank. `build`
is three parts of up to three digits, so `999.999.999` is accepted: silly
but bounded. Read, list and delete for the admin only (a token from the
players' tenant is never the admin's); no update. The lists and caps mirror
the game (`telemetry/__tests__/rulesSync.test.ts`); the emulator tests
(`firestore-tests/hpBattles.test.ts`) feed a real recorded battle, the real
REST sender and the attacks through them.

Rules can't rate-limit: as with gameEvents, App Check (once enforced) is the
spam control. The admin never trusts what a record claims: it counts only
records it plays again to the end they claim, by the replay's own result
(below), and the script's `--check` lists those that don't.

## Retention

`expireAt` is a TTL field (`firestore.indexes.json`), so Firestore deletes a
record about a year after its day. The rules pin it to exactly a year, so no
client can keep one longer. `actions`, `youDeck` and `foeDeck` are kept out of
indexes; the admin queries by `day` only (its automatic single-field index).

## Reading it

- **/admin → Hardpoint**: the chosen range read one UTC day at a time (a
  query per day by `day`, at most 300 each, in parallel; 90 days at the cap
  is 27,000 reads), so a day flooded with forged records can't crowd out the
  others, and the tab names the days that hit the cap. Every doc goes
  through `parseRecord`; what doesn't parse is counted and left out. The
  records are then played again once per load (`verifyBattles`), at most
  6,000 characters of moves each and 200,000 in all (about 360 ordinary
  battles, around a second on the main thread), and the tab says when the
  budget ran out. Games and your win rate by pairing, commander, rank, mode
  and build, give-ups, rounds and each card's decks, deck win rate, plays
  and kills count **only verified records, by the replay's outcome**;
  failed and unverified ones are shown as counts, and `ok` is shown as the
  device's claim. Filtered by build and by mine or others' (a filter
  replays nothing). Download JSON. Stored values render as text only.
- **`npm run battles:hardpoint -- <battles.json>`**: the same summaries,
  verifying every record with no budget (`--build`, `--mine`, `--others`,
  `--json`), `--check` to replay every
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

## Accepted risks

- **Unlimited writes until App Check is enforced.** Rules can't rate-limit,
  so until Firestore enforces App Check anyone can create as many records as
  they like. The worst-case doc is about 14 KB (12,000 characters of moves,
  two 40-card decks of the longest ids, the rest small), so a flood costs
  storage and writes, not privacy; the admin reads per day with a cap and
  counts only what replays, and the TTL clears it in a year.
- **A covert channel in the moves.** The seed, the order of a deck and the
  choice among legal moves can carry a few bits a record. Only the admin
  reads records, so this is a question of integrity (forged data), not of
  privacy. Replaying checks the end of a battle and that the decks and
  factions produce it; it can't check the labels the engine never reads
  (`commander`, `rank`, `mode`, `build`), so those are claims: a forger who
  runs the engine offline can file a real battle under any of them.
- **A deck as a quasi-identifier.** One player's own deck, repeated across
  their battles, can link those battles together. It never links them to a
  person: no uid, account, name or time finer than the day is stored. A
  duel's foe deck is someone's shared deck, so an admin who reads both
  `hpBattles` and `hpDecks` could join the two to a callsign; nothing does.
- **A give-up before any move isn't recorded.** The match has no log until
  the first move, so there is nothing to replay.
- **A possible double send.** A record is sent before the save commits; if
  the commit fails and the battle ends again after a reload, it can be sent
  twice (only within a page load is it sent once).
- **A device clock off by a day drops the record.** `day` comes from the
  device and the rules require the server's UTC day, so such a write is
  refused, and dropped after its four tries unless the clock is put right.
- **The waiting records can be read on the device** (0.95.0) by anyone who
  can open its storage, as the save can: the same anonymous fields, plus
  when to try again.
- **The admin tab can be starved.** It reads at most 300 records a day in
  document-id order (ids are the writer's choice), and replays within a
  budget charged before each try, so a flood on one day can hide that day's
  real battles, and about 34 long forged records can use up the budget.
  The tab says when either happens. Fixed in 0.83.0 by the nightly roll-up
  (below): it reads up to 20,000 records a day and replays all of them, and
  the tab opens on its totals; Raw battles keeps the old limits.

## Nightly roll-up (0.83.0)

- **What:** `.github/workflows/hardpoint-rollup.yml` (03:17 UTC, or by hand
  from main with `days`) runs `scripts/hardpoint-rollup.mjs`. For each UTC
  day it reads the `hpBattles` docs of that `day` over Firestore REST, from a
  random id round to it again (at most `MAX_RECORDS_PER_DAY` = 20,000),
  parses each with `parseRecord`, keeps each battle once (`dedupeRecords`:
  the same seed, decks, options and moves, whatever the labels), replays them
  for at most four minutes (`verifyBattles`, records past `MAX_REPLAY_CHARS`
  are `tooLong`, the rest past the deadline `budget`), and writes
  `hpStats/{day}`: `v`, `day`, `cells` (JSON), `records`, `skipped`,
  `duplicates`, `capped`, `trimmed`, `ranAt`, `by`. By default it redoes today and the
  two days before. A day that fails is reported and the others still run.
- **The grain:** a cell is one build, owner flag, mode and faction you flew.
  Its `Totals` hold only counts: records (games, verified, failed, budget,
  tooLong, claimedOk, owner); a `BattleRow` per opponent faction, commander,
  rank and deck kind (starter, own or drafted) with games, wins, give-ups, rounds,
  hull left each side, the winner's hull left, and each side's Overdrive
  woke, used and your wins after; battles by length; your cards (in the
  deck, opening hand, held at any point, played, the round first played,
  plays, kills, each with your wins) and theirs (in the deck, played, your
  wins). Any rate those dimensions split is a sum, so /admin filters by
  build, mode, faction and whose without new counts; a card's own effect is
  its win rate held against never seen (17lands' GIH v GNS).
- **Not measurable:** the going-second bonus. Only training turns it off
  (`evenStart`) and you always move first, so no data varies it alone.
- **Login:** Workload Identity provider `gentryriggen-com-rollup` (pool
  `github`) accepts only repo 27284395, `refs/heads/main`, events `schedule`
  and `workflow_dispatch`, and `job_workflow_ref` of this exact file; it maps
  only `attribute.workflow = 'hardpoint-rollup'`, which is all the service
  account `analytics-rollup@` trusts, so neither this login nor the deploy's
  can use the other's account. The auth step mints a one-hour access token
  (no key, no credentials file).
- **Rules:** `hpStats` is readable by the admin only; no client writes it.

### Its accepted risks

- **The service account can read all of Firestore.** Firestore IAM can't
  scope to collections, so `roles/datastore.user` bypasses the rules (player
  saves included). Only this workflow on main can use it, so anyone who can
  push to main could; its steps install from the lockfile with no install
  scripts before the token exists, and the script only reads `hpBattles` and
  writes `hpStats`.
- **Labels are still claims, and distinct forged battles still count.**
  Copies of one battle count once, but someone who plays many real battles
  offline with the engine and sends each once is counted like anyone else.
- **Build labels are claims.** Builds are ranked by verified battles (one
  with none is never kept apart), so labels on records that don't replay
  can't push a real build into `other`; past 12 (or fewer, to fit the
  900,000-character doc) the rest are added up there.
- **Identical battles count once.** Two genuinely separate battles with the
  same seed, decks, options and every move are vanishingly rare (a 32-bit
  seed), so dedupe treats them as one.
- **A flood past 20,000 records, or past four minutes of replays,** turns
  that day into a sample. The read starts at a random id, so a flood can't
  choose which records are left out, but it does dilute them: with a
  million forged records (about $2 of writes until App Check is enforced),
  a day's 20,000 read hold about 2% of its real battles. The doc says
  `capped` and the tab calls such days samples.
- **Forged labels can force folding.** Rank, commander and mode aren't
  checked by a replay, so enough replayable battles spread over many labels
  could make a day's cells too big; the roll-up then keeps one build apart
  and folds each cell's rarest battle rows into one `other` row
  (`foldRows`), and if even that doesn't fit, leaves that day's card tables
  out (`trimmed`, which the tab says). That last step always fits: lengths
  stop at 40 rounds (`LONGEST`), so every table in a cell is bounded, and a
  test builds the worst possible day.
- **Today is partial** until the next run; Raw battles shows it live.
