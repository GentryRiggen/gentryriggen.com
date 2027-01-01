# Floodgate: the edit

The first draft (`2026-12-31-floodgate-design.md`) has a superb river in it. On
2026-12-31 Gentry called it a rough draft and asked for a professional edit of
everything: look, play, controls, experience, writing. This page wins wherever
it disagrees with the first design. Calls not marked otherwise are the editor's.

## What was wrong with the draft

1. **Nothing pushes back.** Two swipes woke all of Dry Creek in fifty seconds.
   One swipe cuts anything, rock too; five tools, and only Dig is ever needed.
2. **The best thing in it is never seen.** Close up the river is beautiful. The
   game shows it from across the room, small, in a black void.
3. **FLOOD is only "more river".** It is the name of the game and it arrives
   without a wave, a wait or a moment.
4. **Hold it! is watching.** One swipe empties the bucket, then 20 seconds of
   looking on. There is nothing to decide between floods.
5. **The screens shout.** Fat blue plates with double rims, everywhere, the same
   weight for everything. A player of 8 hates what looks made for small children.
6. **The rewards are a badge and a sentence.** A place that wakes should change
   the valley where you can see it.
7. Rough spots: saw-toothed foam, mist like a ball of cotton wool, speckled
   ground from afar, a hard teal-to-brown seam, a ring and a weave on the sea,
   a sign that covers the title's own view.

## The edit

### 1. The tank (the signature)

Shut the gate and the river **backs up behind it**. The lever has a glass gauge
that fills in about 25 seconds and creaks as it gets full. Pull FLOOD and all of
it comes at once: a real wave front down the valley, then it settles to an
ordinary flood. The longer you wait, the bigger the wave. RIVER lets the tank
down quietly. An empty tank still floods as before, so nobody ever waits to
play. One control, one choice with a cost: now, or bigger.

### 2. The ground pushes back

- Earth digs in one swipe, as now. **Rock doesn't**: a swipe only scratches it.
  Boom breaks rock. Sand digs deep and runs back in. So the way the river goes
  is a choice: round the rock, through it with Boom, or over it with a dam.
- Every valley has **five** thirsty places. The first wakes as soon as the river
  runs; then one that wants digging, one that needs the water **raised** by a
  dam, one behind rock, and one that needs a full tank or a surprise. A first
  player takes 5 to 10 minutes, not one.
- **Undo** takes back the last swipe (up to six).

### 3. Dares (new, in every valley)

Six small puzzles a valley, 24 in all, made only of what is already in the game:
"Get the duck to the sea." "Fill the pond. Keep the barn dry." "Break the dam
with one pull." They are scored **like golf, in swipes**: any number of swipes
does it, and fewer earns more: one, two or three **drops**. Two swipes over is
still a win. Every one starts in a second, starts again in a tap, and nothing is
locked: all six are open. A few may be spoiled (the barn got wet): then it says
what happened, and Again is one tap.

### 4. Hold it! gets a decision

After every flood held the town sends help: **pick one of three** (more earth,
masons, sandbags, clay, pumps, a big spade). No clock between floods: Let it
come! when you are ready. While it runs you may mend with what is left. Floods
come as a wave, and are shorter and fiercer.

### 5. The picture

- **Closer.** The block fills the screen; its corners may run under the buttons.
- **A room, not a void.** The model stands on a dark wooden table in a softly lit
  room in that valley's own sky colours, with a brass plaque on its plinth. Before
  the river comes the air is dusty and flat; each place that wakes clears it, until
  the last one brings golden light. You can see how far you are without a counter.
- **Life comes back.** Where it greens, animals walk out to drink, ducks land on
  ponds, smoke rises from chimneys, windows light. They always get out of a flood's
  way in time: uphill, or afloat and unbothered. Nothing is ever hurt.
- **Water** as good from afar as from close: no saw-teeth, seams, rings or balls.

### 6. The controls, from nothing (Gentry, 2026-12-31: "I HATE the design of the controls and ux")

Everything in `ui/` that is drawn over play is thrown away: the blue enamel boxes,
double rims, screws, medallions, the panel round the lever, the red button, the cards
in the corners. Not restyled. The new idea: **the valley is the screen, and the
controls are three slim things at its edges.** The hands hold an iPad by its sides, so
that is where they are; the bottom and top belong to the valley.

- **Left edge, the tools**: one slim upright strip of smoked glass, no boxes in it:
  five line icons (dig, earth, stone, boom, toy), 48 to 56 px each. The one in the hand
  is a solid cream disc with a dark icon; nothing else marks it. Its name shows beside
  it for a second when it is taken, then goes. Undo stands apart below, only there when
  there is something to undo. The toy icon is the toy it drops; pressed again, the toys
  slide out sideways as a second strip.
- **Right edge, the gate**: one tall slim glass tube with a brass handle on it, and no
  panel. The water you see in the tube **is** the tank backing up. Handle up: shut, and
  it fills. Pull down to the middle: river. All the way: FLOOD, and the tube empties with
  it. Three soft stops with weight to them; a tap on a stop works as well. The word for
  where it is stands beside the handle, small; FLOOD may be loud while it runs.
- **In the valley, the places**: no row of badges. A thirsty place wears a small pin in
  the world, a ring that fills as the water does its work, and drops away when it wakes.
  Out of the picture, it waits small at the edge. Tap one: the camera goes there and it
  is said what the place wants.
- **Top, one line**: the valley's name with "2 of 5" in small quiet type; tapped, it
  opens the one sheet with everything else (places, buried things, put it back, change
  valley). One menu button, the site's own. Nothing else is up there.
- **Words**: like a film's subtitles, low in the middle, no box, no cross. **News** (a
  place wakes, a find): one slim line under the valley's name, three seconds, gone; the
  valley itself is the news.
- **Hold it!** uses the same three things. The earth left is the fill of the earth
  tool's own disc and a slim measure beside it. **The gate handle starts the flood**: no
  other button. Flood number where the "2 of 5" was. The three helps come up as three
  tall glass cards in the middle, picture first, two or three words.
- **A dare**: its sentence where the valley's name was; swipes as small ticks with par
  marked. Won: the drops fall into the tube, and one bar low in the middle: Again, Next.
  Never a card over the valley you just worked in.
- **Small phones have their own layout** (short side under about 430 px; Gentry: "be wary of
  their size and cumbersomeness on small iPhone screens"). At rest one disc, the tool in the
  hand, bottom left: thumb down, slide, let go picks another. A short gate bottom right, its
  words only while it moves. Small pins. Under 8% of an iPhone SE is covered. Portrait uses
  the same two thumb corners. One thumb digs while the other works the gate.

The look: smoked glass (dark, clear, a hairline of light on top), cream lines, brass only
for the handle and what is chosen. One weight of line in all icons, drawn as one set.
The narrow display letters stay, smaller. No gloss, bevels, outlines round outlines, drop
shadows as decoration, or capitals for whole sentences. Think of a good camera app or a
film's titles, not of a toy's box. Everything answers at once under the finger (pressed
state within a frame), moves with a short spring, and gets out of the way while a swipe
is going on (strips fade to a third when the finger comes near).

**The title is the valley picker**: the letters FLOODGATE free over the valley, no plate,
half full of water that moves; the valley at full size behind; swipe or arrows change it
for real. Low in the middle its name, and Play, Dares (drops so far), Hold it! (best) as
one line with Play the only loud one. Finds and settings are in the menu.

### 7. The words

Dry, brief, a wink at the grown-up, never cute, no exclamation marks in rows. A
line heard often has many versions. Spoken lines 3 to 9 words.

### 8. The hand

Two fingers do what they do on a map: drag moves, pinch zooms where the fingers
are, twist turns; tilt follows the zoom (low when close). One finger is always the
tool. The ring is a fine line that says what will happen: red and tight on rock it
can't cut. A swipe that did nothing says why.

**1.1, precision** (Gentry, 2026-12-31: "better precision in a great gameplay way", for
stone, earth and blasts too). No size slider: the closer you look, the finer your hand.
Zoomed out, a broad swipe; pinched in, a thread of a ditch, a thin wall, a boom for one
rock. Fine work is as deep but holds less water, and a flood can still tear it open, so
close and far are both worth it. The ring shows between the fingers as they pinch.

**1.1, the depths** ("a topology mode where we can visually see the depths"): the valley
as a model of stacked paper, plum for deep to cream for high, with contour lines and
the water by its depth. It sweeps out from the middle, and every tool works in it.

## The loose ends (after the edit, before it ships)

From the draft's handover: offline play never tried; reduced motion never looked at; the
camera goes to a find; the mouse ring that stays; the beach's river mouth; sound nobody
has judged; pictures, cover, icons and home-page card retaken; the shipping date in
`docs/games/next-games.md`; this page and CLAUDE.md told the truth.

## Rules of the house

- Children play this. Nothing typed, nothing that can be lost for good, no
  countdown, no locked tools, no nudging glows. Nothing babyish.
- Safari 15.0, iPad mini 6: a sim step stays under 4 ms here, and 60 fps with the
  processor slowed four times. New drawing is paid for by drawing less elsewhere.
- All the edges of `docs/games/foundation.md` (safe areas, 44 px touch targets,
  reduced motion, audio on the first touch).

## Who owns what

One worktree, `~/.t3/worktrees/gentryriggen.com/floodgate`. **Only the editor (lead)
runs git commands that write.** Shared files (`types.ts`, `session.ts`, `Engine.ts`,
`Floodgate.tsx`) have an owner; others may make small additions there: read again
right before, change only your lines, never reformat, never undo what you find.

| Part           | Files                                                                                                                                                 |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rules          | `lib/floodgate/{session,hold,boons,stroke,undo,tank,dare,goals,toys}.ts`, `sim/**`                                                                    |
| Valleys A      | `lib/floodgate/valleys/{creek,canyon}.ts`, `lib/floodgate/dares/{creek,canyon}.ts`                                                                    |
| Valleys B      | `lib/floodgate/valleys/{volcano,beach}.ts`, `lib/floodgate/dares/{volcano,beach}.ts`                                                                  |
| Water look     | `engine/{water,fx,glsl,noise}.ts`                                                                                                                     |
| Land look      | `engine/{studio,ground,grass,land,post,things,life}.ts`, `engine/models/**`                                                                           |
| Hand           | `engine/{Engine,hands,camera,ring}.ts`                                                                                                                |
| Controls       | `ui/` drawn over play (HUD, gate, tools, pins, news, words, dare and hold HUD), `Floodgate.tsx`, `use*.ts`                                            |
| Title and rest | `ui/` title, sheets, dares list, menu look, fonts; `progress.ts`, `save.ts`, `cloudSave.ts`, `analytics.ts` with its schema, rules and dashboard; e2e |
| Words, sound   | `lib/floodgate/voice/**`, `components/floodgate/audio/**`                                                                                             |

The calls between them are in `lib/floodgate/types.ts` ("the edit") and in the
stubs beside it.
