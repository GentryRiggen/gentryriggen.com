# Hardpoint: factions, progression and seasons (design)

Date: 2026-12-13. Status: approved direction ("just start and start delivering asap"). Supersedes the doctrine and single-ladder parts of `2026-12-12-hardpoint-design.md` as each release lands.

## Decided by Gentry

- Factions like AoE2 civs: strengths, holes, one trait, unique cards; leaders with personalities (arrogant, humble, ...) that bob and talk like the commanders.
- Pick one faction at the start; its starter deck is locked; a training run of enemies teaches each mechanic by beating you (no hints, no nudges).
- Progression per faction. Rank is skill and hard (about a season to the top). A grind currency every battle buys a faction tree (tier allowances, unique cards, looks). New factions unlock in an order based on your first pick.
- Seasons with a soft reset; prestige.
- Deck rank informs matchmaking (PvP some day).

## Calls made by Claude (correct any)

- Adopted the concept below from a fresh designer pass: faction = deck pool, no mixing; grind edge capped at par + 2 Clearance; the reset is the prestige; next faction = your nemesis.
- Tiers are tier 2 and 3 allowances (tier 1 is filler); deck stays 15 cards.
- Existing commanders become lieutenants of the four factions.

---

## 1. Pitch

- Pick a mech faction and live with it: one leader, one card pool, one rule only your side gets.
- Every battle earns Scrap for that faction's tree; only winning earns rank. Grind buys options; rank proves skill.
- Each season you take one faction to Warlord, the reset knocks you back a little, and a prestige mark stays for good.

**Where I steer away from your framing**

1. **"Earn a new deck" and "unlock a faction" are one system.** A faction is the deck pool. The deck editor is the first thing you buy in its tree, not a separate unlock.
2. **Factions replace doctrines and don't mix.** AoE2 civs work because a Briton is never half Mongol. A small Neutral core gives flexibility.
3. **Grind gives a capped edge, and none at the top.** If grind buys raw power, rank becomes a grind check, and you want ranks hard to earn. Your edge is capped at +2 Clearance over the opponent, and at Warlord everyone carries the same.
4. **Tiers are heavy slots, not "more tier 1 guys."** Tier 1 is filler, so more of it isn't a reward. The reward is the right to carry tier 2 and 3 cards. The deck stays 15: a bigger deck makes you weaker.
5. **The season reset is the prestige.** No separate prestige button, and purchases are never taken away.
6. **No hints, but always a visible cause.** The loss card gets an opt-in "What hit you" log: facts, never advice.

## 2. Factions

Same board, same 20-hull Walker, same Neutral core (Brawler, Field Repair, **Flare** (1: reveal one enemy slot), **Militia** (1, 1/3)). The asymmetry is only **card pool plus one trait**.

|                     | **Brass Legion**                                                                                                                                    | **Red Rattlers**                                                                                | **The Quiet**                                                                                           | **Overwatch**                                                                                                            |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Identity            | Walls and big guns                                                                                                                                  | Fast, cheap, loud                                                                               | Unseen, fakes, jams                                                                                     | Sees all, strikes from afar                                                                                              |
| Strong at           | Hull, guard, return fire, Artillery reach                                                                                                           | Early damage, legs, bombarding                                                                  | Stalkers, Decoys, EMP                                                                                   | Reveals, drones past guards with no return fire                                                                          |
| Holes               | No 1-cost mechs, no movement, blind (Flare only)                                                                                                    | Nothing above 3 hull, no reach outside its lane, no heals of its own                            | Max 3 hull, no area damage, no heavy mech until it is unlocked                                          | Drones need revealed targets, thin front row, can't bombard well                                                         |
| Base cards          | Bulwark (2, 1/5), Mortar (2, back row, hits any front), Barrage, Artillery                                                                          | Scout, Strider, Lancer, Overcharge                                                              | Stalker, Holo Decoy, EMP, Shade (3, 3/3)                                                                | Spotter, Drone Bay, Scan, Picket (1, 1/2)                                                                                |
| **Trait**           | **Dug In:** front-row mechs take 1 less from each hit (minimum 1)                                                                                   | **Hot Start:** the first mech you deploy each turn that costs 2 or less may attack at once      | **Fade:** at the end of your turn, any of your mechs not hit that turn goes face-down again             | **Watchtower:** your Walker's gun hits for 2                                                                             |
| Unique cards (tree) | **Cathedral** (6, 2/10: guards the back slots of its own lane and the lanes beside it); **Hold the Line** (1: your front mechs ignore the next hit) | **Wrecker** (4, 4/3, legs, bombards for +2); **All-In** (5: every ready mech gets +2 this turn) | **Wraith** (4, 4/3, unseen, may bombard while unseen); **Blackout** (5: jam every enemy mech in a lane) | **Hunter-Killer** (3, 3/2, hits any revealed mech, no return fire); **Orbital Lance** (6: 6 damage to one revealed mech) |
| Leader              | **Marshal Vane**, arrogant old-money aristocrat                                                                                                     | **Boss Rattle**, gleeful show-off                                                               | **Wren**, humble and apologetic, eerily calm                                                            | **Director Pell**, paranoid surveillance chief                                                                           |
| Line                | "Ah, a challenger. How quaint. Do try not to scratch the paint."                                                                                    | "Oh, you brought a PLAN? Cute. I brought eleven mechs."                                         | "Oh, sorry. I didn't mean to startle you. I've been here the whole time."                               | "I've watched four thousand of your turns. You'll open left."                                                            |
| Defeat              | "This is a clerical error. I shall be writing to someone."                                                                                          | "Okay, that was SICK. Rematch. Right now. RIGHT NOW."                                           | "Well played. Truly. I'll just sit quietly for a minute, if that's alright."                            | "Where did that come from?! Rewind the feed. REWIND THE FEED."                                                           |

**Counters** form a soft cycle, and each counter fits in one sentence:

- **Brass beats Rattlers:** Dug In halves a Scout's hit, and big hull shoots back.
- **Rattlers beat the Quiet:** Scouts ping Stalkers, lane attacks don't care what's face-down, and Quiet mechs are fragile.
- **The Quiet beat Overwatch:** drones only hit what they can see, and Fade un-reveals.
- **Overwatch beats Brass:** Brass hides nothing, and drones fly over walls.
- **Even pairings:** Brass against the Quiet, and Rattlers against Overwatch.

Target 55–60% for a counter, never 70%. A ladder loss you couldn't prevent feels bad: the 0.13 notes already show Ghost Ops at 35% against Siege.

**Readable on a phone:**

- Each Walker wears its trait badge. Tap it for the one-line rule and that faction's whole card list (12 at most).
- Card backs and frames carry the faction's colour. You learn four rules, not forty.

## 3. The first 10 minutes

1. **The pick:** the four leaders bob in a row; tap one to hear their pitch. The others come later.
2. **Your starter deck:** 15 fixed cards at Clearance 1, locked. Every starter carries one Flare.
3. **The Proving Grounds:** six drills, about 90 seconds each against an 8-hull Walker. Scripted enemy decks mean the naive line always loses and the lesson always wins:
   1. **Teeth:** a Brawler up front; hit it with something small and return fire kills it. _What you hit, hits back._
   2. **Open Door:** leave a lane empty and they bombard through it every turn. _Cover lanes, punish theirs._
   3. **The Wall:** Artillery behind a guard. _Guards, and what ignores them._
   4. **Ghosts:** Stalkers chip you from "empty" lanes. _Flare, pings, "Something is in the way!"_
   5. **The Bluff:** three face-down cards, one a 1-cost Decoy. _Read face-down costs._
   6. **Graduation:** a full battle against your nemesis's lieutenant. Win and you're a Recruit with your first Scrap.

Your leader comments between drills (Vane: "Even you can't lose this one. Prove me right."). A loss offers **Again** and the opt-in "What hit you": the three biggest damage events, as facts.

## 4. Progression per faction

### Rank: skill only, one ladder per faction

- **Ranks:** today's 10. Recruit to Corporal take **3 stars**, Sergeant to Captain **4**, Major to General **5**. Win +1, loss -1. Floors at Sergeant, Captain and General; streak bonus only below Captain; Warlord counts victories.
- **Harder in two ways:** the AI gets sharper (sloppy at Recruit, look-ahead at Warlord) and carries a higher Clearance.
- **Pace:** at 52–55% up top, about 350–450 battles to Warlord: a season at 8–10 a day.

### Scrap and the faction tree

- **Earning:** a win is 3 Scrap, a loss 1 and a promotion a bonus equal to the new rank's number. Scrap belongs to the faction that earned it.
- **The tree** has three branches, about 950 Scrap in all, roughly one season:

| Branch                         | What you buy                                                              | Cost              |
| ------------------------------ | ------------------------------------------------------------------------- | ----------------- |
| **Workshop**                   | Deck editor and three deck slots (the first purchase)                     | 3                 |
| **Clearance** (your deck rank) | C2 to C10, each allowing more tier 2 and tier 3 cards                     | 10, 20 … 90 (450) |
| **Arsenal**                    | The two unique cards                                                      | 60 and 120        |
| **Colours**                    | Paints, card frames, the leader's outfit, victory blasts, a new taunt set | about 300         |

**Tiers by cost:** tier 1 costs 0–2, tier 2 costs 3–4 and tier 3 costs 5–6. The deck is always 15 cards with at most 2 copies of each.

_As built (0.19):_ tiers are set per card. Barrage (4) is tier 1 and Artillery (5) tier 2, because by the bands Brass has only five tier 1 cards and no 15-card Brass deck would be legal at C1–C3. Nothing is tier 3 until the Arsenal. With today's pool each faction has four tier 2 copies, so C2 is the last Clearance that changes a deck until new cards land.

_As built (0.22):_ the Arsenal is `ARSENAL` in `cards.ts`: Brass Hold the Line (T1) and Cathedral (T3), Rattlers Wrecker (T2) and All-In (T3), the Quiet Wraith (T2) and Blackout (T3), Overwatch Hunter-Killer (T2) and Orbital Lance (T3). Card A costs 60 Scrap and needs Sergeant, card B 120 and Captain (best-ever rank, Workshop first). Owned cards live in the tree's `owned` list, so the save schema did not change. Leaders, and so ranked commanders from Captain up, carry two of card A and one of card B within par.

| Clearance  | 1   | 2   | 3   | 4   | 5   | 6   | 7   | 8   | 9   | 10  |
| ---------- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Max tier 2 | 3   | 4   | 5   | 5   | 6   | 7   | 7   | 8   | 9   | 9   |
| Max tier 3 | 0   | 0   | 0   | 1   | 1   | 1   | 2   | 2   | 2   | 3   |

### How rank gates the tree

- **Par:** each rank has a par Clearance, C1 at Recruit to C10 at Warlord. Your opponent carries par.
- **The one rule:** you can buy and field up to **par + 2** (buying uses your best-ever rank, fielding your current one). Grind is a visible edge, "You C6 · Them C4", that disappears at Warlord.
- **Arsenal gates:** unique card A needs Sergeant, B needs Captain.

### Unlocking the next faction

- **Order:** your nemesis recruits you first, then the even pairing, then the faction you beat. Rattlers → Brass → Overwatch → Quiet. It teaches the matchup you lose most, and it's the best scene (Vane: "Clearly you've noticed we're better. Sensible.").
- **When:** reaching Sergeant, Captain or General with _any_ faction unlocks the next.

## 5. Seasons and prestige

- **Length:** 6 weeks on the device clock.
- **Soft reset:** each faction drops **3 ranks** (Warlord to Major), 0 stars, floors re-earned.
- **Prestige:** end a season at Warlord and that faction gains a mark (I, II, III…): on your Walker, a prestige-only Colours row, and leaders greet you as a peer (the arrogant ones grudgingly). Never power.
- **Kept:** every purchase, Scrap, marks, records, and a **Hall of Service** of each faction's peak rank per season. Scrap past a finished tree buys prestige Colours, so the grind never goes dead.

## 6. Matchmaking now, PvP later

- **The rank screen shows the next opponent first:** faction (a shuffle bag of all four, mirror included), commander (lieutenant below Captain, leader from Captain up), Clearance and sharpness. Then you pick one of your three deck slots to counter them. That's where deck-building skill shows.
- **Deck rank = the Clearance you field.** PvP matches deck rank exactly and skill rank within one. The battle is already deterministic and serialisable.

## 7. Battle changes

1. Doctrines go. A deck is faction cards plus Neutral; tier caps replace the doctrine checks in `deck/rules.ts`.
2. Four trait rules, each one engine flag. Fade needs a new no-peek test pass.
3. About 14 new cards (6 Neutral and base, 8 unique).
4. AI sharpness levels. If greedy play can't make Warlord hard, the top commander gets an **honest, visible handicap** (+2 Walker hull, on screen), never a hidden cheat.
5. Existing commanders become lieutenants: Okoro (Quiet), Varga (Overwatch), Rook (Brass), Brix (Rattlers).

## 8. Delivery order

1. **0.14 Factions.** Four factions, traits, pools, leaders and lines, in Practice and the existing ladder. 0.13 saves get all four; each deck slot moves to its majority faction. The identity win.
2. **0.15 The pick and a ladder per faction.** Faction pick, per-faction ladders (3/4/5 stars), nemesis unlock order, AI sharpness by rank.
3. **0.18 Proving Grounds** (planned as 0.16; shipped after 0.17). The six drills, the locked starter decks, and "What hit you."
4. **0.17 Scrap and the Workshop.** Earning Scrap, the tree screen, the Workshop and the Colours branch.
5. **0.19 Clearance.** Tier caps, par by rank, the par + 2 rule and deck rank on the rank screen.
6. **0.21 Seasons** (shipped as 0.21.0). The season clock (6 weeks from 14 December 2026 UTC, on the device), the soft reset (3 ranks, no stars), prestige marks, the season-end scene, the Hall of Service and prestige Colours (a trim at mark I, a paint at mark II).
7. **0.22 Arsenal** (planned as 0.20.x one faction at a time; shipped as 0.22.0, all eight at once, after Seasons). Two unique cards per faction, bought in the tree (Sergeant for the first, Captain for the second), four of them tier 3. It also fixed Clearance 1 balance with card numbers: the Bulwark never fires (0/6), Mortar 3 attack, Picket 2 attack.

## 9. Risks

- **Balance:** extend the matrix sim to every faction pair at every Clearance: counters 55–60%, even pairings 45–55%. Hard counters on a ladder read as unfair; showing the opponent before the deck pick helps.
- **AI ceiling:** greedy play may not make Warlord hard. Plan look-ahead before 0.20; the visible handicap is the fallback.
- **Content:** 4 leaders, about 14 cards, 6 drills. One rule per card.
- **Grind pacing:** run a pacing sim (fun-loop scorecard) before 0.17, or the tree ends in a week or drags for a year.
- **Four ladders** could feel like 4x the grind: say plainly one season is for one faction.
- **Save migration:** 0.14 changes card pools; needs a fixture and a never-reset migration.
