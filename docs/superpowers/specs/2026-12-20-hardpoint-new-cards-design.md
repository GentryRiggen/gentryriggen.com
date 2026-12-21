# Hardpoint: the field kit (0.92.0)

Each faction's pool was about ten cards plus four Neutral, so a 20-card deck
with two copies was close to fixed. The field kit adds fourteen cards: three
per faction and two Neutral. Each asks a new question of the deck or the turn;
none is a bigger number for the same cost.

## Where they sit

- Open to every deck of their faction in the builder, like the combo cards:
  marked `combo` in `cards.ts` (no starter carries one, a face-down guess
  weighs them at `COMBO_GUESS`), and listed in `FIELD_KIT` so `fitDeck` never
  uses one as filler. Starters, presets, commander and leader decks, the
  training lessons and the puzzles are unchanged.
- Tiers in `CARD_TIERS` (mechs costing 3 or more are tier 2, the rest tier 1),
  mirrored in `firestore.rules` (`hpPool`, the tier 2 list, `hpCards`).
- No new battle event: each card's effect plays through events the board
  already animates (hit, reveal, repair, vanish, walkerHit), so beats, looks
  and sounds already exist. No new per-mech or per-side state: nothing to add
  to `view.ts`, `guessState` or the save.

## The cards

| Card        | Faction   | Kind  | Cost | Stats | Rule                                                                                           |
| ----------- | --------- | ----- | ---- | ----- | ---------------------------------------------------------------------------------------------- |
| Bastion     | Brass     | mech  | 4    | 2/5   | Hits back 2 harder.                                                                            |
| Entrench    | Brass     | order | 1    |       | A mech of yours shows itself and gets +2 hull, for good.                                       |
| Counterfire | Brass     | order | 2    |       | Hits a revealed enemy mech for its own attack.                                                 |
| Berserker   | Rattlers  | mech  | 3    | 2/4   | +2 attack while your Walker is at half hull or less.                                           |
| Hotrod      | Rattlers  | mech  | 3    | 3/2   | Can fire the turn it lands.                                                                    |
| Nitro       | Rattlers  | order | 0    |       | +2 power this turn; your Walker takes 3.                                                       |
| Ambusher    | Quiet     | mech  | 3    | 2/3   | Its shot hits 2 harder while it is face-down.                                                  |
| Cutthroat   | Quiet     | mech  | 3    | 3/3   | Unseen. Hits a damaged mech 2 harder.                                                          |
| Smoke       | Quiet     | order | 2    |       | A face-up mech of yours goes unseen till your next turn, or till it fires.                     |
| Marksman    | Overwatch | mech  | 3    | 2/3   | Hits a revealed mech 2 harder.                                                                 |
| Relay       | Overwatch | mech  | 2    | 0/3   | Never fires; lands face-up. While one stands, your Walker's gun hits 1 harder.                 |
| Reload      | Overwatch | order | 1    |       | Your Walker's gun may fire again this turn.                                                    |
| Field Medic | Neutral   | mech  | 2    | 1/3   | Back row, lands face-up. As your turn starts, mends 2 hull on the face-up mech in front of it. |
| Resupply    | Neutral   | order | 3    |       | Draw 2 cards.                                                                                  |

What each adds:

- **Bastion** makes Brass's front a place you pay to shoot at; it pairs with
  Dug In and Entrench. **Entrench** trades the secret of a face-down card for
  hull that lasts. **Counterfire** is the answer Brass holds for the one big
  gun (a Drone Bay, a Rail Gun, a Grudge Engine grown fat).
- **Berserker** and **Nitro** make your own Walker's hull a resource: Nitro
  buys tempo with hull, and dropping to half hull also arms Redline. **Hotrod**
  is Hot Start for a mech that costs too much for it, at the price of 2 hull.
- **Ambusher** rewards keeping a mech face-down (Fade hides it again each turn
  it isn't hit). **Cutthroat** finishes what is hurt from a slot that looks
  empty. **Smoke** saves one mech from the shot everyone can see coming.
- **Marksman** pays Overwatch for seeing; **Relay** and **Reload** build a deck
  around the Walker's gun (with Fire Control's light).
- **Field Medic** is a positional choice for any deck: who stands in front of
  it. **Resupply** trades a turn's power for cards.

## Hidden information

- Entrench reveals the mech it digs in (a hull change on a face-down card
  would say what it is).
- The Field Medic lands face-up and mends only a face-up mech: a mend (or the
  lack of one) from a face-down card would say what it is, and a hidden
  card's new hull would say what that one is.
- The Relay lands face-up (a mast that tall can't hide), so a stronger gun
  never names a face-down card.
- Smoke aims only at a face-up mech, so `vanish` is sent only for one they
  could see.
- Ambusher's and Marksman's bonuses are on their own shot, which reveals them.
  Bastion answers only once a hit has turned it face-up.

## Rules in code

Mech flags on `UnitDef` (`retort`, `redlineAtk`, `charges`, `ambushAtk`,
`seenAtk`, `boostsGun`, `mends`), numbers in `KIT_RULES`, all read through
`combo.ts` (`attackBonus`, `shotDamage`, `answerNow`, `gunNow`) so the engine,
the AI, the previews and the card faces agree. Orders resolve in `playOrder`.

## Balance

`lib/hardpoint/deck/__tests__/fieldKit.sim.test.ts` (sims lane) swaps each
new card into its faction's starter as a pair (an order in place of the
Flares) and plays it against every starter; it fails a deck above 63%. The
first cut's numbers moved: Nitro cost 2 hull (63%, now 3), the Relay was a
1/4 that fired (61%, now a 0/3 mast), Smoke cost 1 (65%, now 2), Entrench
cost 2 and Counterfire 3 (35% and 42%, now 1 and 2), the Cutthroat was a
2/2 (28%, now 3/3), Resupply cost 2 (67% in the Quiet's starter, now 3:
40–59%).

A commander's face-down guess leaves the field kit out (`KIT_GUESS` is 0 in
`lib/hardpoint/battle/ai.ts`, unless a card could be nothing else): no
starter, commander or lesson carries one. Any weight moved how the AI read
every face-down card of that cost: at 0.2 the lessons' bot broke two bounds
(the Bluff as Brass 78.5% where 75% is the ceiling, the Wall as the Quiet
14.3 rounds where 13 is), and even at 0.05 the faction matrix moved (the
Quiet's starter from 50% to 56% against the Rattlers', 59% to 63% against
Overwatch's). The guide and the player's own preview still name every card
a face-down one could be.

Run the faction matrix, the combo sim and the battle sims, plus a check that a
deck built round each new card plays near 45–60% against the presets.
