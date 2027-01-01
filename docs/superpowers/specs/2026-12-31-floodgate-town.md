# Floodgate: the town comes back (1.2)

Gentry, 2026-12-31: "I also should be able to see the milestones I'm hitting or
what this is providing or something. I love the idea of helping the town and
watching it thrive." And: think of everything, and quickly. So nobody was asked;
the calls below are the builder's. The river and the land stay as
`2026-12-31-floodgate-edit.md` has them. Half-way through: "The controls are still
fiddly", so those changed as well (the last part).

## What was missing

A place woke, a wheel turned, and "3 of 5" went up by one. Nothing said what it was
good for, and after the fifth there was no reason to dig.

## What it is

1. **Everything brings folk.** A place awake 8, a wish 6, something dug up 4, a flood
   held 2 (up to five), a drop in a dare 1. All told 116. Every mode feeds one town.
2. **You see what each did.** The mill runs: "Flour again. The bakery opens." It goes
   up with a hammer, and eight people walk in by the road and stay.
3. **Milestones.** Empty, hamlet (8), village (30), town (60), grand town (90), full
   house (116). A slim line under the valley's name fills to the next, and each has
   its moment: lamps, a school, a clock tower, a big wheel, a balloon.
4. **Wishes**, six a valley, one at a time, made with the tools there are: fill, ring,
   hill, a toy brought somewhere, a big flood with dry feet. One that doesn't suit can
   be swapped for the next. This is what there is to do once all five are awake.
5. **A flood does no lasting harm.** Folk float by in rubber rings, unbothered, and the
   town puts itself back up once it is dry. So FLOOD stays fun when you have a town.
6. **Folk can be tapped**: they wave, mumble, and say something (written only).

## Kept to

It only grows and is worked out from the save, so what was done before counts. No
clock, no prizes to come back for, no nudging. Slim lines, no boxes. The valley shows
the news first; words only name it.

## Left out

Wishes without end (made up by the game), earning anything that a tool needs, folk
with names, the town in the dares (they are fixed puzzles), and new analytics.

## The controls

| What was fiddly                                             | Now                                                                                                                            |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Moving the valley took two fingers, always                  | An open hand on top of the tools: one finger moves it. Press it again for the whole valley; tap the land twice to go in or out |
| On a phone the tools hid behind a disc: hold, slide, let go | All of them in one slim row (a column held sideways), one press each                                                           |
| Trying to move with a boom in hand set it off               | Off at once moves the land; wait a moment first and it takes aim; a tap drops it                                               |
| A pinch turned the valley as well                           | It turns only when the fingers really turn                                                                                     |
| The view slid away while digging near an edge               | Only at the very edge, and slower. On a phone it was nearly a fifth of the screen                                              |
| The gate had to be dragged                                  | Tap the handle to open or shut it, or press Shut, River or Flood                                                               |
| The toys wanted two presses                                 | They come out with the first                                                                                                   |

## Digging and building

Then: "The digging and building is fiddly." A finger is broad, hides what is under
it and shakes, so the swipe now does what was meant (`stroke.ts`, `join.ts`,
`endTool` in `session.ts`):

- **A ditch goes on.** A stroke that starts in an old ditch, or crosses one, keeps
  to its depth and a little more (`ON`), so short strokes make one ditch and no
  pit. Going along it for `AGAIN` units is meant: then it gets deeper. Walls the
  same, upwards.
- **Slow is as good as quick.** A swipe digs as if at `QUICK`, however slow. Only
  a finger held still (`STAYS`) digs on where it is.
- **Ends meet.** Within a fingertip (`JOINS`, less from close by) and the way it
  was heading, a ditch starts in the water and ends in water or a thirsty place,
  and a wall goes on into the bank at both ends. All one swipe, and one undo.
- **A calm line.** What is drawn follows the finger on a short string (`STRING` in
  Engine.ts) and arrives where it lifts.
- **A wall comes off again.** A spade that comes down on one takes it off, stones
  too, to the ground and no further. Never in a dare, and a ditch that only comes
  by leaves the stones standing.
