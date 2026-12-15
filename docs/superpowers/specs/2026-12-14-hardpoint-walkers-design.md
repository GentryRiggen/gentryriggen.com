# Hardpoint: Walkers you can see, know and dress up

Status: approved with the new look (`2026-12-14-hardpoint-blacklight-design.md`),
which replaces this document's art: one pilot a side boards by grapple line, not a
crew, and release numbers move up by one.

## Why

Gentry likes the word "Walker" but can't see one. The Walker is the hull you
win or lose by, yet it is only a name on a bar. He asked for story, for the
Walkers to be shown off, and for customizing them (looks only).

## Goals

- You see your Walker and theirs: on the title, before a battle, in it.
- It is yours for good: one machine, one name, across every faction.
- It grows with you: a wreck in training, a horned Warlord at the top.
- Winning gets you something to wear.

## Non-goals and anti-goals

- **Never power.** No part changes a battle. Modules stay retired.
- No new currency, prices or shop.
- No pages of story and no slides. At most three short lines at a time.
- The start stays one Play button. No nudges, pulsing or "tap here".

## Approaches

Whose Walker (Gentry picked 1 on 2026-12-14):

1. **One Walker, yours for good.** More attachment, one story, one set of art.
2. One per faction. More variety, but less yours, and you start over each time.

How it is drawn (Claude's call):

1. **Layered SVG parts in code.** Parts mix freely, take paint from the
   existing CSS variables, stay sharp at any size and add little to the page.
2. Painted pictures. Richer, but every combination needs its own picture.
3. 3D. Out of keeping with the flat cards, and heavy on older iPads.

## Story

The old war ended with the Walkers dead where they stopped. Ground worth
holding is a **hardpoint**, and only a working Walker can hold one. You found
yours face down in a field.

Told in four places only:

- **First Play:** one screen with the wreck, the three sentences above and one
  button. Its eye lights as you tap. Never shown again.
- **Face-off:** each enemy Walker has a name and its commander one line about it.
- **Rebuild moments:** one leader line when your Walker reaches a new stage.
- **Trophies:** one line when you take a part.

## The machine

Slots: head, shoulders, back, arms, paint. A front and a rear view (the rear
reuses each part's shell without its face). Concept art and its source:
`~/dev/code/personal/hardpoint-shots/walkers/`.

**Stages**, from the best rank you have ever reached (a season never undoes one):

| Stage    | From                    | What changes                                  |
| -------- | ----------------------- | --------------------------------------------- |
| Wreck    | Training                | Rust, one arm, cracked eye, leaning           |
| Standing | Recruit (training over) | Both arms, upright, still rust                |
| Armoured | Corporal                | Wears your faction's armour; the Hangar opens |
| Armed    | Captain                 | Barrel and missile pod                        |
| Warlord  | Warlord                 | Horned head and shoulders, black and gold     |

**Faction armour** is what it wears by default from Corporal: head, shoulders,
back and paint of the faction you are playing, plus any paint you already
bought in that faction's tree. A part you pick in the Hangar overrides the
default and stays on whichever faction you play.

**Enemies:** each of the ten commanders has a distinct, named Walker. The ones
with less hull look it.

## Boarding

Gentry asked (2026-12-14) for "our guys hopping into the walker".

- **Who:** you, a helmeted pilot whose face we never show, and two crew. Small
  figures, which also shows how big a Walker is. They wear your faction's colour.
- **What happens:** they run in, the chest hatch drops open, the crew climb the
  leg and the pilot jumps in last. The hatch slams, the eye lights and the
  Walker straightens up.
- **When:** on the face-off before every battle, where Gentry asked for it. It
  opens on both Walkers dark and slumped; both crews run in from their own side
  and board at once; each Walker powers up and its name slams in. About 3
  seconds. The Fight button works from the first frame and a tap anywhere skips
  to the end. The same animation wakes the wreck on the first Play and plays at
  each new stage. Mock-up: `boarding.html` beside the concept art.
- **When a Walker blows up:** its crew eject on parachutes first. Nobody dies.
- Reduced motion shows the crew already aboard and the eye lit.

## Trophies

The first win over a commander, ranked or Practice, gives you the signature
part from their Walker: the part you saw on it in the face-off. Ten commanders,
ten parts, and a small badge for each on your Walker's chest. Drills don't
count. They come from the win records already in the save (`vs`), so existing
players have theirs at once. Reaching Captain and Warlord unlocks those stages'
parts to wear as you like.

## The Hangar

Opens at Corporal, from a button on the title, and is dimmed on the path before
then like the other unlocks. Your Walker stands large; below it are the five
slots and their parts. Parts you don't have are dimmed and say how to get them
("Beat Rook"). Tap a part and it goes on at once.

Tap the name to change it (16 characters, "Old Thunder" until you do). The name
stays on the device and never goes to analytics.

## Where you see it

- **Title:** your Walker, live, in place of the fixed picture.
- **Face-off:** replaces today's commander entrance. Their Walker above, yours
  below. It keeps the commander's face, line, faction trait, hull and the
  one-tap skip. Drills keep their title card wording.
- **Battle:** theirs stands behind its rows facing you, yours behind your rows
  from the rear, dim enough that cards always read first. They take no taps.
  Cracks at two thirds hull, smoke and fire at one third, and the loser blows
  up. Reduced motion keeps the pictures and drops the movement.
- **After a battle:** a new stage or trophy shows over the path screen, one
  card at a time, using the existing unlock card.

## Releases

1. **0.26.0 Meet your Walker:** the art, stages, story, title, face-off,
   boarding and rebuild moments. The opening changes, so `EARLY_GAME_REV` goes to 4.
2. **0.27.0 Walkers on the field:** both in battle, damage, destruction and
   crews ejecting.
3. **0.28.0 The Hangar:** trophies, parts, paint, naming. Save schema 15 (name,
   picked parts, trophy cards seen), with a migration.

## Checks

Light, as usual: unit tests for stages, trophies, picks and the migration;
types and lint; screenshots of each screen on phone and iPad, looking first at
whether cards still read over the Walkers.

## Left to the builder

Part shapes beyond the concept art, the Walker names and lines, exact dimming.
