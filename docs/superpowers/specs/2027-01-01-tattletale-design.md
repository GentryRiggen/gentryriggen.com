# Tattletale: the house tells on you

Design, 2027-01-01. Route `/tattletale`, slug `tattletale`.

## Why

Gentry's kid "wants to hide in a house, maybe many houses". Gentry asked for a
hide and seek game that is fun, clever and unique, picked this idea ("Go w 1"),
and then added: **"My kids will want to play together."** The players are 6 and 8.

What they have loved elsewhere: outsmarting something sneaky, never the same spot
twice, and making a plan, then watching it play out with an instant retry. What
has failed: looks that are childish or cheap, chunky boxed controls, too much on
the screen, locked content, games that run out in a day.

## The idea in one breath

A house is cut open like a dollhouse. Gran, a retired detective, covers her eyes
and counts. You hide. She never cheats: she reads what the house tells her (an
open door, muddy prints, a lit lamp, shoes under a curtain, a dog wagging at a
cupboard). So you can be careful, or you can **make the house lie for you**.
Afterwards you see the round again through her eyes: what told on you, and how
you fooled her.

Everything else serves that. If a feature neither leaves a clue, hides one nor
fakes one, it doesn't belong.

## Approaches considered

- **Side-on cutaway 3D, positions are (floor, x)** (chosen). The whole house is
  in view, both children can read it at once, clues are plain to see, and paths
  are simple. It gives up walking about in rooms in depth.
- First person, hiding in the cupboard and peeping out. Scarier and closer, but
  two children can't share it, and you can't see your clues working.
- Top-down rooms. Simple, but looks like a map and not like a house.

The cutaway keeps the best of first person: while you hide, an optional small
peep through the crack (a later release, not now).

## Playing together (all on one iPad)

Three ways to play, all in the first version:

1. **Just me.** One hider, Gran seeks.
2. **Together.** Two hiders at the same time, one iPad, on the same team against
   Gran. The left half of the screen belongs to one child, the right half to the
   other: never reach across. If one is caught, they sit on the bottom stair, and
   the other can free them by running to the clock.
3. **Against each other.** One hides while the other looks away; pass the iPad;
   the other seeks as Gran, with the same clues and **five looks**. Then swap.
   Rooms are dark until she has walked in, so she finds clues by going there.

Two iPads is not in this version. Keep it possible: the engine is deterministic
(a seed plus a list of inputs), which the replay needs anyway.

## Controls

No buttons during play. The world fills the screen.

- **Push anywhere on your half** and a faint stick appears under your thumb. A
  small push is tiptoe, a big push is run. Up and down take stairs. Just me: the
  whole screen is your half.
- **Just me can also tap a place to go there** (and tap a hiding spot to go and
  hide in it). Two quick taps: run.
- **A short tap does the thing beside you**: hide, climb out, shut the door, take
  shoes off, wind the toy. A small picture of it floats over the thing, in the
  world, in that child's colour. With two things near, the nearer one wins.
- **When hidden, press and hold: hand over your mouth.** See "The giggle".
- Keyboard and a game controller where cheap (arrows or WASD and space).

Tiptoe or run is the main choice, every second: **running is fast, loud, and
leaves doors swinging. Tiptoeing is slow, silent, and shuts them behind you.**

## The house's rules (clues)

Each is a plain rule of the world, true for everybody and in every house, so the
children can combine them. Nothing is scripted per spot.

| Thing                      | It tells on you                                                | You make it lie                                      |
| -------------------------- | -------------------------------------------------------------- | ---------------------------------------------------- |
| Doors                      | run through one and it stays open                              | open a door, tiptoe back out                         |
| Muddy floor or spilt flour | prints, until your feet are dry                                | lay a trail, take your shoes off, tiptoe away        |
| Shoes                      | on: prints and noise. Off: silent, but there they lie          | leave them poking out under the curtain              |
| Lamps                      | on where you were                                              | light a room you aren't in                           |
| Beds, blankets             | a lump where you are                                           | stuff it with pillows                                |
| Biscuit the dog            | follows whoever last petted or fed him, and wags at their spot | give him his ball somewhere else                     |
| The wind-up robot          | none of its own                                                | wind it, put it down, and it clatters off 15 s later |
| Loose stair, squeaky toy   | noise she hears                                                | step on it on purpose, then go the other way         |

Kinds are data with one handler each, so a new clue is a new row.

## Gran's head

- She knows only what she has **seen or heard**. Keep a `GranView` built from her
  room and her ears, and have her choose from that alone. Test: two worlds that
  differ only in what she hasn't seen give the same move.
- Each spot has a suspicion. A clue she sees raises the spots it points at, by
  its strength and by **her trust in that kind of clue**. She goes to the best
  suspicion for its distance, and looks.
- **Being fooled lowers her trust in that kind.** So the same trick works less
  and less, and a new one is fresh. Trust creeps back. She also remembers spots
  you have used. Both last from round to round.
- **You can read her thinking.** A thought bubble shows the clue and the place it
  sends her to (a footprint, then the piano). She stops, leans, taps her chin,
  then goes: danger always shows before it lands. Her lines are theatrical:
  delighted by a clue, outraged by a lie.
- Between rounds her **notebook** shows what she has learned, in pictures: "Look
  behind the piano", "Never trust a footprint".

Gran is funny and quick, never scary. No jump scares, no dark pursuit music.

## Nights

Six nights in Gran's house, each with one new trick of Gran's and one new thing in
the house, which is open from then on in every night:

1. She follows only the loudest clues. Doors, shoes, mud.
2. She notices lamps. You get lamps and beds to stuff.
3. She starts remembering your spots (the notebook appears).
4. Biscuit is awake.
5. She bluffs: walks out of a room, then looks back in. You get the robot.
6. She does all of it, quicker.

Losing a night costs nothing: **Again** is one tap, and she keeps what she has
learned. Any night reached can be replayed. Against each other has everything on
from the start.

## A round

1. **Count** (about 25 s; slower counting on night 1). Gran stands at the tall
   clock in the hall, hands over her eyes, counting out loud. The clock is the
   home base.
2. **Hunt** (about 75 s). She looks, you hold still, or move when she is away.
   It ends when the kettle whistles for cocoa: "All right, all right, come out!"
3. **The giggle.** When she is close, a giggle builds in whoever is hidden (shown
   on the child, cheeks and shaking shoulders, with the sound building). Press and
   hold to keep it in, but a breath lasts about 5 s, so let go while her back is
   turned. If it gets out, she hears it. **Two in one spot giggle twice as fast.**
4. **The brave way.** Any time in the hunt, run home and touch the clock: "Home
   free!" Hiding until the kettle is the safe way, and still a win.
5. **Spotted isn't caught.** She gasps (most of a second), then chases, a little
   quicker than you run. Reach the clock first and you're home free.
6. **The house tells.** At once, a rewind of about 10 s through her eyes, in three
   or four beats: each clue she saw glows and points, true ones and lies. Tap to
   go on, Skip at the top. Then Again, Next night, or Swap.

Three marks a night, in pictures: **Never found**, **Fooled her** (she searched a
place because of your false clue), **Home free**. Kept for good, never lost.

## Gran's house

Three floors and an attic, about nine rooms, **two ways up and down** so a hider
can always loop round behind her, and one secret way with a fair clue (a draught
moving the curtain by the bookcase). One indoor slide from the landing to the
living room: quick, and loud.

Hall (the clock, the front door mat, the coat rack), kitchen, pantry, living room,
landing, Gran's bedroom, bathroom, the children's room, attic.

About sixteen spots: behind curtains (feet show unless you have them drawn),
under the bed, under the tablecloth, behind the sofa, among the coats, in the
wardrobe, in the dry bath behind its curtain, under the washing, behind the
piano, under the stairs, under a dust sheet pretending to be a statue, in the row
of big teddies, behind the plant, under the blanket in Gran's armchair (Biscuit
may sit on you), behind the flour sacks, in the cardboard box. Each differs in
how near it is to home, how much giggle it gives, and which clues give it away.

**Never a spot, a route or a joke: fridge, freezer, oven, washing machine, dryer,
toy chest or trunk with a lid, laundry chute, dumbwaiter, window, roof, balcony,
plastic bag, rolled in a rug.** Children copy this game in their own house.

More houses come later as data plus one rule each (a house of cats, a haunted
house on your side, a giant's house). Don't build or advertise them yet, but
don't put Gran's house into the engine's code either.

## The look

A **stop-motion film set at night**. Real miniature materials: felt, painted wood,
brass, printed wallpaper, knitted wool. Warm lamps inside, deep blue night
outside with a little snow, soft shadows, shallow focus at the edges. Characters
are felt puppets with simple, expressive faces, animated on twos (12 poses a
second) while the camera stays smooth. It should look like a frame of a film a
grown-up would watch, never a toddler app, and like no other game here.

- Props and lamps are big and clear enough to read a clue at iPad mini size. A
  clue is never only a colour.
- The two children are told apart by shape as well as colour (a bobble hat, a
  hood). Neither is a boy or a girl. Never use the real children's names.
- Type: one characterful face for the name and numbers, one plain one. Words are
  few and read aloud.
- Screens: title (the lit house, live, with the three ways to play), nights, the
  play screen, the end. Menu from the game kit, top right.
- On a phone the camera follows you, with Gran shown at the edge when she is out
  of view. Together on a phone is allowed in landscape.

## Sound

Mostly the house: clock, kettle, floorboards, Gran's slippers by floor (panned, so
you can hear where she is), muffled when you hide. Music is sly and small, and
quiet while she's near; the contrast is the tension. Gran's voice is recorded
through the repo's Kokoro setup (`scripts/quiz/voice`), warm and theatrical;
captions small, never over a character.

## Build

- `lib/tattletale/`: the engine. Pure, deterministic, fixed step, seeded, no
  React or three.js. House data, clue kinds, Gran's view and choice, rounds,
  replay from inputs, versioned save.
- `components/tattletale/`: three.js scene, screens, sound. On the game kit
  (`docs/games/foundation.md`). Look at Floodgate and Tide's Out for current
  patterns; share nothing of their look.
- Budget: 60 frames a second on an iPad mini 6. Merge still geometry, instance
  repeats, few shadow lights, drop extras on slow devices.

**First milestone is a grey-box round that is fun**, with Gran's thinking, doors,
prints, shoes, and both Just me and Together, played by hand. Don't make art
before nearly being caught is exciting and fooling her is funny. Change the rules
here if playing says so, and write down what changed.

Bots, as a guard and not as proof of fun (sims lane if slow). Aim for, on night 4:

- careless (runs to a random spot): hidden at most 25% of the time
- tidy (tiptoes, leaves nothing): 45 to 65%
- trickster (one fresh false trail): at least 75%
- the same trick five rounds running: falls below 50%

That ordering is the design: **better ideas must score better.**

## First release (0.1.0)

Live but **unlisted** (like Wingworks 0.1.0), so the boys can try it at
`/tattletale` before it goes on the home page and /games. In: Gran's house, six
nights, the three ways to play, the replay, sound and voice, the saved marks,
home-screen icon, `/versions`, updates, e2e for the core loop. Left for 1.0:
/games and the home page, cloud saves, analytics (these touch `firestore.rules`),
offline play.

## Play rules, one line each

1. Goal: don't be found before the kettle. 2. Danger: slippers, bubble, lean.
2. Again is one tap. 4. The replay says what told on you. 5. Hide, or run home.
3. Loud count, quiet hide, loud chase, cosy cocoa. 7. Every clue works with every
   spot. 8. The secret way, its clue a moving curtain.

## Would make it a failure

It feels random why she found you. She seems to cheat. One spot always works. The
six-year-old is always the one caught. It looks like a toy app. It is scary.
