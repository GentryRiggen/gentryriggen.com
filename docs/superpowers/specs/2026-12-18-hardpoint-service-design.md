# Hardpoint 0.80 "Service": contracts, card service records, the debrief

Gentry, 18 Dec 2026: "I want to feel invested in my deck. I want to feel
invested in my progress. I want to feel like it was worth it. I want to
enjoy the rewards of winning." Don't overcomplicate it.

## What is missing today

Scrap (3 a ranked win, 1 a loss), 8 special cards (720 Scrap), 20 Colours
(about 1,200 Scrap), ranks, seasons, trophies and Walker stages all exist.
What doesn't:

- **A reason to play today.** Nothing changes from one day to the next.
- **Your cards are not yours.** A Lancer that has carried you for 200
  battles looks the same as a fresh one.
- **The payoff moment.** A win shows stars and a Scrap count, and that's it.

## Goals

1. **Contracts**, daily and weekly. Faction leaders post them, and they pay
   Scrap.
2. **Service records.** Every card counts its plays and kills, and earns
   chevrons.
3. **The debrief.** The result screens show what a battle paid: Scrap,
   contract ticks and chevrons gained.

## Non-goals and anti-goals

- **No power.** Contracts pay Scrap and chevrons are looks. Nothing changes
  a card's numbers.
- **No new currency, no claim buttons, no timers that nag, no pulsing.** A
  finished contract pays at once, and the debrief says so.
- **No live PvP.** There is no server to keep hidden cards hidden. Duels
  already bring real players' decks.
- **Nothing typed or personal goes anywhere new.** The new fields live only
  in the save, which syncs whole to the player's own `hpSaves/{uid}`.
- **Adult tone** (see the Hardpoint audience memory): plain, terse copy,
  with no exclamation marks or cartoon praise.

## Approaches considered

- **A. Contracts, service records and a debrief (chosen).** All of it is
  derived from what battles already produce. There is no new art, no new
  currency and no balance risk.
- **B. A season pass track** of free levels with cosmetic rewards. It needs
  a stream of new cosmetics (painted art per item), which costs time and
  money, and it overlaps the Colours shop.
- **C. Live PvP with 30-second turns.** It needs an authoritative server
  for hidden information, plus matchmaking with enough players online.
  Neither exists.

## Contracts (`lib/hardpoint/contracts/`, pure, tested)

- **Daily slots: up to 3.** For each UTC day that passes (by
  `hardpointNow()`) one new daily is added, while fewer than 3 are held. On
  first sight, once unlocked, the player gets 3 at once.
- **Weekly: one at a time.** A new one comes each UTC week (weeks start
  Monday 00:00 UTC), replacing an unfinished one.
- **Swap:** one daily may be swapped once per UTC day for a different one.
  Two held contracts never share a template.
- **Generation:** deterministic from a seed of (day or week index, slot,
  swap count), so tests are stable. Only templates the save can do are
  picked: factions it has unlocked, and duels only if duels are open to it.
- **What counts:** a ranked or duel battle that finished and was **not**
  given up. Practice, training, puzzles and given-up battles count for
  nothing.
- **Payment:** when progress reaches the target, the contract's Scrap is
  added to `save.scrap` at once and the contract is removed. A daily slot
  frees up and refills on the next day.
- **Posted by:** a faction contract is posted by that faction's leader
  (`leaderOf`). Any other contract is posted by the leader of the faction
  you fought for in the battle that created the slot, falling back to
  `career.first`. It's flavour only: the name and emblem on the row.

### Templates (data, `catalog.ts`)

| id       | Daily wording                             | Daily target · Scrap | Weekly target · Scrap |
| -------- | ----------------------------------------- | -------------------- | --------------------- |
| `win`    | Win {n} battles                           | 2 · 20               | 10 · 80               |
| `winAs`  | Win {n} battles as {faction}              | 2 · 25               | 5 · 80                |
| `winVs`  | Beat {faction} {n} times                  | 1 · 15               | n/a                   |
| `fight`  | Finish {n} battles                        | 3 · 15               | n/a                   |
| `kills`  | Destroy {n} enemy mechs                   | 10 · 20              | 50 · 80               |
| `walker` | Deal {n} damage to enemy Walkers          | 30 · 20              | 150 · 80              |
| `orders` | Play {n} orders                           | 8 · 15               | n/a                   |
| `mechs`  | Put down {n} mechs                        | 15 · 15              | n/a                   |
| `clean`  | Win with your Walker at half hull or more | 1 · 20               | 3 · 80                |
| `chain`  | Make a chain of 3 or more                 | 1 · 20               | n/a                   |
| `duel`   | Win a duel                                | 1 · 20               | n/a                   |

`winVs` counts wins where the opponent's side faction matches. `chain` reads
`log.chain.count >= 3`.

## Service records (`lib/hardpoint/service/`, pure, tested)

- **The tally.** `BattleLog` gains a `tally` of the player's own cards
  during the battle, kept by `logMove`, which already sees `before`, the
  action and its events:
  - **plays:** a card deployed or an order played.
  - **kills:** enemy mechs destroyed during the player's own action, credited
    to the acting card (the attacker or the order). On the enemy's action, return fire, a Tripwire or a Rigged blast credits that card. The Walker's gun and an Overdrive credit no card, only the totals.
  - **walker damage:** damage to the enemy Walker during the player's action.
  - Only `before.active === "player"` counts.
  - `logBefore` may leave the tally alone, because retries never happen in
    ranked or duels.
- **Lifetime totals.** `save.service: Partial<Record<CardId, { p: number;
k: number }>>` adds a battle's tally when a ranked or duel battle finishes
  (win, loss or given up: what happened, happened). Ids the build doesn't
  know are dropped on load.
- **Points and tiers.** Points are `p + k`. The tiers are 10, 30, 75 and
  150, named **Blooded**, **Seasoned**, **Veteran** and **Decorated**: one,
  two and three chevrons, then a filled star. `serviceTier(points)` and
  `nextTier` are pure.
- **The battle's facts** for contracts come from the tally plus the final
  state: win, mode, both factions, kills, Walker damage, orders, mechs, your
  hull at the end against its maximum, and the best chain.

## The debrief

`finishMatch` and `finishDuel` return `rewards`:

```ts
{
  contracts: {
    id: string;
    title: string;
    progress: number;
    target: number;
    before: number;
    done: boolean;
    scrap: number;
  }
  [];
  chevrons: {
    card: CardId;
    tier: number;
  }
  [];
  contractScrap: number;
}
```

`chevrons` lists only the cards whose tier rose. Contract Scrap is added on
top of the battle's own Scrap. The ranked path screen and the duel result
show it: completed contracts first with their Scrap counting up, then
progress ticks, then promoted cards (name, new tier name, chevrons). A
battle that changed nothing shows nothing.

## Screens

- **Title:** a Contracts entry near Upgrades, showing how many are held. It
  opens a Contracts screen (`components/hardpoint/contracts/`).
- **The Contracts screen** (with `TopExit`):
  - the weekly first, with the days left;
  - then each daily as a row: the poster's emblem and name, the wording, a
    progress bar, the Scrap, and Swap while today's swap is unused;
  - "Next contract in Xh" when a slot is empty.
- **Unlock:** a new `UnlockId` `"contracts"`, opening with `"scrap"` (ranked
  and best rank Private or above), with one calm unlock card.
- **Chevrons on cards:** a small mark in a corner of `CardFrame` for your
  own cards: hand, deck builder and card detail. Never the enemy's, because
  that reveals nothing but would be noise. Card detail adds "Played 112 ·
  Destroyed 47 · Veteran". Static, never a glow (No nudges).

## Save

- **Schema 25.** It adds `contracts` (`{ daily, weekly, lastDay, lastWeek,
swapDay, done }`) and `service`. An older save reads them empty, with no
  notice, because nothing is lost.
- **Catch-up.** Contracts catch up lazily, on load and on the heartbeat,
  like `seasons/catchUp.ts`, and only once unlocked.
- **Version.** Minor bump to 0.80.0, because new saved ids mean the cloud
  `build` has to go up.

## Left to the builder

Exact copy within the tone rules, the layout within the Reset look tokens
(`components/hardpoint/styles.ts`, `menu/look.ts`), and test hooks for e2e
(`window.__hardpoint`).
