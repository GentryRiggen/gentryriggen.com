# The kraken

A sailors' tale of ours, in two runs (`run.ts`): `fight`, where the time
waits at `KRAKEN_TIMES.hold` until the player has beaten it off, and `lost`,
an ordinary sinking. Every ship meets it in the same sea (the Queen Anne's
Revenge's, with nothing of her sandbar), so nothing of a ship's own story, her
place, her clock or her iceberg comes along.

| File         | What                                                                |
| ------------ | ------------------------------------------------------------------- |
| `ships.ts`   | `KRAKEN_SHIPS`: one entry a ship, and `heldOf` (her hull, as felt)  |
| `arms.ts`    | The arms' curves, from an entry's grips. No ship in it              |
| `fight.ts`   | The rules: easy on purpose, the same for every ship                 |
| `aim.ts`     | A broadside at the arms                                             |
| `defence.ts` | Rockets and hoses: which arm, how often, how much each is worth     |
| `guns.ts`    | Gunports as guns                                                    |
| `run.ts`     | The two specs, the holes it tears, her boats, may she be dived to   |
| `words.ts`   | What is said. The truth (a legend; giant squid are real) is for all |

The scene is `components/shipwreck/scene/kraken/`: `Kraken.tsx` (arms, sea,
shadow, sway), `KrakenDefence.tsx` (cannons, rockets, hoses). The start
screen's "Meet the kraken" shows for every ship with an entry.

## Add the kraken to a ship

1. Give her an entry in `KRAKEN_SHIPS` (`ships.ts`). Nothing else needs her
   id.
   - `scale`: about her length over 85 for a liner, over 45 for a sailing
     ship. `seaDepthM`: about 45 times that, and more than her height.
     `rock`: about 1 over the scale.
   - `grips`: eight, four a side (`side` 1 and −1), spread along her. `wrap`
     goes tight round whatever is there and suits any ship. `over` is for an
     open deck with rails, `post` for a mast or a funnel (take its place and
     size from her data), `spar` for a bowsprit, and one `loose` arm stands
     over her. `out` is a little more than half her beam plus 7 × scale.
   - `solids`, only if her superstructure's boxes are not what the model
     shows (measure from the model); `rail` and `edge` only if she has exact
     ones.
   - `defence`: `cannons` with `guns` (see `vasaGuns`), or `rockets` or
     `hoses` with `from` (where they go up or play from, port side).
   - `camera` below 1 for a long low ship (0.56 for the liners).
   - `words`: hint, help, won, and one true thing about the real ship. If her
     wreck is a grave, keep it plain and set `noDive`. Leave out ships that
     are war graves (`NO_PEOPLE`).
2. Run `node node_modules/jest/bin/jest.js lib/shipwreck/kraken`. It plays
   both her runs and checks that no arm goes into her hull. Set `tearsM2`
   (the holes' area) and, if her upper works hold her up, `pull` until she
   goes down in 40 to 65 seconds.
3. Look at her, held and let go, from both sides, on an iPad both ways up:
   arms must lie on her, never float or cut through.
