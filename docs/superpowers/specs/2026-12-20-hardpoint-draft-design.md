# Hardpoint: the Scrapyard (draft mode), 2026-12-20

Replayable play outside ranked for weeks offline, in the spirit of the Arena in The Elder Scrolls: Legends. One loop, few screens, no new currency.

## The loop

1. **Start a run** (free, any number of times): pick one of your unlocked factions.
2. **Draft**: 20 picks. Each pick offers three different cards from that faction's pool plus Neutral, special (Arsenal) and combo cards included whether you own them or not. You take one. At most 2 copies of a card.
3. **Fight** until 7 wins or 3 losses. Each opponent is a commander of the faction the run deals next, as sharp as your wins say.
4. **Run over**: one result screen with the wins, the deck and the Scrap paid. Then back to the Scrapyard.

## Decisions

- **Name**: the Scrapyard (wrecks from every front end up there; you build from what's in it). Mode id in code: `draft`. Unlock id: `scrapyard`.
- **Unlock**: with Scrap (training over and a best-ever rank of Private), so a season never closes it. One calm UnlockCard.
- **Offers** (`lib/hardpoint/draft/offers.ts`, pure, seeded by the run's seed and the pick number, so a reload shows the same three): candidates are `poolOf(faction)` less cards already at 2 copies. Special cards weigh a quarter of the others. Every offer holds at least one mech until the deck has 10 mechs, and only mechs once the picks left are no more than the mechs still needed; every offer holds a card costing 2 or less until the deck has 6 of those (a cheap mech when the offer must be mechs, if one is left). The pools are read, never listed by id, so cards added later join by themselves. Every drafted deck is legal by construction: 20 cards, at most 2 copies, all in its faction's pool (ownership aside, which a run waives).
- **Opponents** (`lib/hardpoint/draft/run.ts`): the rank they play at rises with your wins: Recruit, Private, Corporal, Sergeant, Captain, Major, then General for the seventh win (draft.sim.test.ts: a drafted deck does about as well as the faction's starter in the same seats). Their sharpness, hull and deck come from the ranked tables (`SHARPNESS`, `parAt`, `fitDeck`), the commander from `RANKED_FOES` (lieutenants below Captain, leaders from Captain up), the faction from a seeded sequence that never repeats one twice in a row. Nothing random at fight time: a reload brings the same opponent.
- **What a draft battle is**: a `Match` with mode `"draft"`. Like Practice it never touches ranks, stars, stats, commander records, rivals, trophies or the battle-in-progress of any other mode (there is only one battle at a time anyway). Overdrive is on (it is part of each faction). No "Try that turn again": a run has stakes. No service records and no contracts (they count ranked battles and duels, and say so). Field reports record it since 0.96.0 (mode `draft`, counted apart from built decks: the telemetry spec).
- **Reward**: 1 Scrap per win, plus 5 for a full run (7 wins), paid once when the run ends (at most 12 a run, next to ranked's 3 a win). A loss and a given-up battle pay nothing. Retiring a run (during the draft or between battles) ends it at once and pays for the wins so far. Retiring and starting again deals everything anew; it costs the run's wins, so it is no reroll worth having. Best run (most wins) and runs finished are kept.
- **Save** (schema 26): `draft: { run, best, runs, last }`. `run` is the run in progress (seed, faction, picks, wins, losses); `last` the run just ended until its result has been seen. An older save reads an empty one; nothing else moves. The end of a draft battle is one pure step (`finishDraftMatch`): the battle goes, the run counts it, and if that ends the run the Scrap is paid and `last` is set, all in one write. If the app dies before that write, the battle is still in the save, won or lost, and finishes when you come back; if it dies after, the result screen is still waiting.
- **Cloud saves**: the field rides in the save; `parseSaveSalvaging` reads it, and a minor bump keeps an older build from writing over it.

## Screens

- **Scrapyard** (`components/hardpoint/draft/`): with no run, one line on how it works, your best run, the faction tiles and Start a run. During the draft, three cards big enough to read on an iPhone SE (Salvage's layout), the pick number, mechs/orders and the cost curve, and See deck. Between battles, wins and losses as marks, your deck, the next opponent (portrait, faction, sharpness) and Fight, with Retire run under it.
- The matchup, battle, pause menu and result reuse the existing ones, labelled "Scrapyard". Give up counts as a loss in the run.
- **Run over**: wins, the deck, the Scrap paid and your total, Done.

## Not in it

No new art (painted card art and the faction grounds). No Scrapyard leaderboards, no entry cost, no rerolls.
