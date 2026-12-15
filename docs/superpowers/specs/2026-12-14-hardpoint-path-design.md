# Hardpoint: the path between battles (0.25.0)

## Why

0.24 made the start simple: Play puts you into fixed fights with no choices.
Gentry likes that. But after each match you drop back to the title "like
I've done nothing". He wants an animated mini map that shows he's moving
in a direction.

## What it is

After every drill or ranked battle you land on the **path**, not the title.

```
 ●───●───●───◉───○───[Upgrades]───○───★
 done        you  next   (dimmed)       rank up
```

- A horizontal strip of nodes. Done nodes are lit, the current one holds your
  marker (your faction's emblem), nodes ahead are dim. On a phone it scrolls
  so the marker sits near the centre; on an iPad more of it shows.
- **The marker moves.** On a win it slides from the node it was on to the
  new one (about 600 ms, ease-out) and the node lights. On a loss it stays
  and gives one small shake. If a ranked loss costs a star, it slides back
  one node. With reduced motion it just appears in place.
- **The next foe** shows on the node right after the marker: their portrait
  and name.
- **Landmarks (Gentry: show them dimmed).** The unlocks sit on the path as
  signposts at the rank that opens them: Upgrades (Private), Decks and
  Practice (Corporal), Seasons and "A new faction" (Sergeant). Ahead of you
  each is dimmed and shows only its name. Once passed it's lit. If you pass
  one this match, the unlock card shows over the path after the marker
  arrives, instead of on the title.
- **Buttons.** A big amber **Next battle** under the path does exactly what
  the title's Play does. A small **Back** goes to the title.

## The stretches

- **Training:** six nodes, the five drills and Graduation (a star-shaped
  node), each with its drill's name. Graduation leads into the ranked
  stretch.
- **Ranked:** one node per star of your active faction's ladder. A rank-up
  node with the rank's badge sits between ranks. The landmarks go at their
  ranks. Show a window: a few done nodes behind, about eight ahead.
- **Practice battles** don't move the path. They keep today's behaviour.

## Ranked results

The path absorbs the ranked result card (`RankResult`). Its headline
("Star earned", "Promoted!", "Held the line"…), its line and the Scrap
count-up (only once Scrap is unlocked) show above the path. Then the
marker moves. You see one screen after a ranked battle, not two.

## Non-goals and anti-goals

- No new rules, rewards or balance.
- No nudges. Nothing pulses for attention; the only motion is the marker's
  one move.
- The title stays as it is (Play still works from there).

## Release

`HARDPOINT_VERSION` 0.25.0, with a changelog entry. `EARLY_GAME_REV` goes to
3: what you see after each early match changed, so existing saves are
offered a fresh start once.

## Approaches considered

- **A path screen after every match (picked).**
- **A path strip on the title instead.** It's cheaper, but you'd still land
  on the title after every match, and that bounce is what felt like no
  progress.
- **A full scrolling world map.** It's more spectacle than one strip needs,
  and it would bring back the screen clutter 0.24 removed.

## Left to the builder

The exact node shapes and art, the window size, and how the strip lays out
on `hp-wide` and `hp-tall`.
