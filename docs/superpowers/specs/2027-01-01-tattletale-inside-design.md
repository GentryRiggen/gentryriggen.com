# Tattletale, from the inside

Design, 2027-01-01. A new way to play `/tattletale`. The dollhouse nights stay as
they are, and live, until this is better than they are.

## What Gentry asked for

> I really like the fidelity of prop hunt, like being able to really place
> yourself well, zoom in, see if you blend in really good, micro adjustments ...
> the game should reward visually that kind of stuff ... when it's time to hide,
> you take like a screenshot and like evaluate independently somehow.

> We also need peer-to-peer, like the boys need to play against each other ...
> the hider can see everything, see everybody, but only the seeker can see what
> they see.

> The graphics though, I wanted to look sick. Why can't we make it look sick? I
> see awesome 3JS demos all the time.

> Everything should look really good ... these things should be easier.

Players: two boys, 6 and 8, on iPads (an iPad mini 6 is the slow one), and their
dad. Everything else below is Claude's proposal.

## The idea

**Go inside.** The dollhouse is filmed side-on and everybody stands on a line
(a floor and an x), so a place is only ever "about here". Move the camera into the
same room and it is a real place with depth, light and hiding to be done in it
(`~/dev/code/personal/tattletale-shots/inside/01` and `02`: today's art, camera
moved).

- **You hide in three dimensions.** Walk in, be a teapot, and fit yourself: slide
  along the shelf, turn, tip, go right up close. Centimetres matter.
- **Gran's photo.** When hiding ends, _click_: a photograph is taken from where a
  seeker would stand, and the game looks at the real pixels to see how well you
  disappear. The photo is yours to keep.
- **The seeker sees only through their own eyes.** First person, in the rooms.
- **The hider sees everything**: free camera, the house cut open, and the seeker
  coming.
- **Gran and a brother are the same kind of player**: something that gets what it
  can see and answers with where it walks and what it pokes. So playing alone and
  playing together are one game.

## Approaches considered

1. **Keep the side-on view, add closer zoom and a depth slider.** Cheap. But the
   seeker has no point of view, so there is no photo and no fair two-player game.
2. **Inside, as a new mode beside the nights** (chosen). Its own small engine with
   real positions; reuses the 24 things, Gran, the voices, the music.
3. **Rebuild the whole game inside at once.** Same end, but the boys love the live
   one, and nothing would ship for a long time.

## First milestone: one evening in two rooms

Living room and hall, joined by a doorway. One hider, one seeker (Gran, or the
other iPad). It is good when: placing yourself is fun on its own, the photo makes
you laugh or want to try again, and the picture looks like something you'd show a
friend. Only then more rooms.

### A round

1. **Hide, 45 s** (no clock in the first round). Pick from a dealt hand of ten
   things, walk, and fit yourself. **Peek** shows the seeker's view of you from
   the doorway: this is how you check your own work.
2. **Click.** The photo, 3 seconds, full screen, then the mark.
3. **Seek, 90 s.** The seeker walks the rooms in first person and **pokes** what
   looks wrong. Wrong pokes are limited (five) and have a funny answer. The hider
   watches everything, can swivel a little or stay still, and may make one noise on
   purpose.
4. **The reveal.** Found or not, the house shows both sides: the photo with you
   outlined, and how near the seeker came without seeing you ("Gran looked right at
   you 4 times").
5. Swap, or Again. One tap.

### The blend mark (Gran's photo)

Measured from what is drawn, never from rules alone, and never a word that says a
child did badly.

- Two or three cameras where a seeker really passes (the doorway, the middle of the
  room), at eye height. From each, draw small (about 256 px) buffers off screen:
  the picture with you, and a mask of you.
- **Seen**: how much of you shows at all (behind the sofa is less).
- **Stands out**: difference in colour and lightness between you and the ring of
  picture round you (Lab, not RGB), plus how hard your edge is. Both relative to
  the real things in the room: you are compared with how much _they_ stand out, so
  a teapot among teapots on a shelf beats a teapot alone in the middle of the rug.
- **Belongs**: standing on something, not floating or sunk in, turned as such a
  thing stands, with its own kind near. This is the micro adjustment, and it is
  worth most of the last third.
- The answer is one of five named marks (from "Hello there" to "Where did you
  go?"), with one picture hint of what stood out most (a glowing edge, the colour
  round it), and it is a **head start in the game**, not only a badge: the better
  the photo, the vaguer Gran's first guess; against a brother, the hider earns one
  more noise.
- The best photos go in an album on the device. They hold the room and the thing,
  never a face or a name.

### Two players

- iPad to iPad over WebRTC data channels, through the site's Firestore only to find
  each other. Built for up to four; two and three are what gets tested.
- Joining: one says **Play together** and gets **four pictures in a row** (from
  the 24 things); the other taps the same four. No typing, no names, no chat, no
  list of games, nobody can be found who wasn't told the pictures. You are a hat
  colour.
- The device that made the game runs the round; the others send what they do and
  draw what they are sent. If it is lost, say so plainly and go back to one tap
  from a new one.
- The seeker's screen never hints where a hider is: a hider is a thing among
  things, and nothing (sound, a light, a loading hitch) tells on it. What the
  seeker's device must know to draw is allowed; what it _shows_ is the rule.
- Meeting records live ten minutes, hold no personal data, and can't be listed.

## The look

The bar: put a frame beside the best three.js demos and not be embarrassed. What
those have that ours doesn't: **light that was worked out properly** (bounced light
baked ahead of time), **real materials** (scanned wood, cloth, brass, with
roughness and normal maps), **real models** (soft edges, wear, asymmetry), and a
**lens** (shallow focus, bloom, grain, a graded picture). None of it costs much at
run time; most of it is made before.

Two takes on the same living room, same camera positions, and Gentry picks:

- **A. The real room.** A real old house at night. CC0 scanned models and
  materials (Poly Haven, ambientCG), light baked in Blender (it is installed and
  signed: `/Applications/Blender.app/Contents/MacOS/Blender -b -P script.py`).
- **B. The film.** What an animation studio would make: shapes with character,
  rich stylised materials, theatrical light and colour, baked the same way.

Both: night, warm lamps against blue moonlight, and lovely to look at while
standing still. Never frightening, never babyish. Both must run at 60 frames a
second on an iPad mini 6 (aim under 150 draw calls and 350k triangles in view, 60
MB of textures in memory once compressed, 15 MB to download for a room), and look
right in Safari 15 (WebGL 2; no WebGPU-only work).

## Parts, and who owns what

Everybody works on a branch from `feat/tattletale-inside`. Nobody edits another's
folder.

| Part                                          | Folder                                                                                  | Owner                                       |
| --------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------- |
| State, rules, Gran's brain, placing, the mark | `lib/tattletale/inside/`                                                                | inside                                      |
| Playing it: controls, cameras, photo, screens | `components/tattletale/inside/`                                                         | inside                                      |
| The room's look                               | `components/tattletale/rooms/`, `scripts/tattletale-rooms/`, `public/tattletale/rooms/` | look A, look B (one each: `real/`, `film/`) |
| Finding each other, and the wire              | `lib/tattletale/net/`, `components/tattletale/net/`, `firestore.rules`                  | together                                    |

**Units**: metres, y up, a floor at y = 0. The living room is 6 x 5 m, x from 0
to 6, z from 0 (the far wall) to 5; the hall is x from -3 to 0, same z. The
doorway is in the wall x = 0, z from 2 to 3.1, 2.1 m high. Ceiling 2.7 m. An adult
seeker's eyes are at 1.45 m, a child's at 1.1 m.

**The contract between the rules and the wire.** The state is plain JSON.

```ts
interface Session<State, Input> {
  step(
    state: State,
    inputs: Readonly<Record<PlayerId, Input>>,
    dt: number
  ): void;
}
type PlayerId = 0 | 1 | 2 | 3;
```

`inside` exports `State`, `Input`, `newState(...)`, `step(...)` and
`seenBy(state, player)` (what a device may be told to draw). `together` is generic
over them and is built and tested against a toy session, so neither waits for the
other. A room is data: `{ id, bounds, solids: Box[], shelves: Surface[], things,
lights, model }`, where `model` is what the look draws and the rest is what the
rules use.

## Safety, unchanged and never relaxed

No fridge, freezer, oven, washing machine, dryer, lidded chest or trunk, laundry
chute, dumbwaiter, window, roof, balcony, plastic bag or rolled rug as a thing to
be or a place to hide. No jump scares, no dark pursuit. No names, chat, photos of
people, or free text between devices, ever.

## Would make it a failure

Fiddly controls. A mark that feels random or mean. Connecting takes more than
twenty seconds. It stutters on the mini. It looks like stock assets thrown in a
box. The boys go back to the old one.
