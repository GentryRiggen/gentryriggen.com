# Tattletale: the house tells on you

Design, 2027-01-01. **Since 0.5.0 the section "Prop hunt" at the end wins
wherever it differs.** Route `/tattletale`, slug `tattletale`.

## Why

One of the players asked for a game about hiding in a house. Gentry asked for a
hide and seek game that is fun, clever and unique, and picked this idea ("Go w
1"). Then: "I like prop hunt", and on two children playing at once, "we can do
that later". The players are 6 and 8.

What they have loved elsewhere: outsmarting something sneaky, never the same spot
twice, and making a plan, then watching it play out with an instant retry. What
has failed: looks that are childish or cheap, chunky boxed controls, too much on
the screen, locked content, games that run out in a day.

Joining prop hunt to the first idea is Claude's reading of "I like prop hunt".

## The idea in one breath

A house is cut open like a dollhouse. Gran, a retired detective, covers her eyes
and counts. You **turn into something in the house**, a lamp, a chair, a teapot,
and hold still. She never cheats: she knows her own house ("Two lamps? I own one
lamp") and reads what it tells her (an open door, muddy prints to an umbrella
stand). So be careful, or **make the house lie for you**: carry the real chair to
the pantry and be the chair. Afterwards you see the round again through her eyes:
what told on you, and how you fooled her.

Everything else serves that. If a feature neither leaves a clue, hides one nor
fakes one, it doesn't belong.

## Approaches considered

- **Side-on cutaway 3D, positions are (floor, x)** (chosen). You see the house,
  your clues and Gran coming, all at once, and paths are simple. It gives up
  walking about in rooms in depth.
- First person, as the lamp, looking out. Closer and scarier, but you can't see
  your plan working.
- Top-down rooms. Simple, but looks like a map and not like a house.

## One player, for now

One child hides, Gran seeks. Playing together (two hiders, or one hides and the
other seeks as Gran) is wanted later: don't build it, but keep the engine
deterministic (a seed plus a list of inputs), which the replay needs anyway.

## Controls

Rewritten in 0.2.0 after Gentry played it ("I don't understand pushing things
like when I push versus when I'm trying to go around things... I need to be able
to pan around the house. I need to be able to switch into modes").

**A tap tells them what to do, a drag always looks round, and anything else you
can do is a small control you can see, beside what it is about.** Nothing changes
its meaning with distance or timing.

- **Look round.** A drag moves the picture, in every state, and never moves you;
  two fingers (or a wheel) go in and out. The picture stays where it was put:
  "Find me" brings it back, and so does being chased.
- **Two ways, Look and Hide**, a slim switch at the edge. In Look a tap only says
  what a thing is. In Hide a tap acts.
- **Plan first.** A round opens in Look with no clock running. **Ready!** turns
  Gran to the clock and she counts. In the engine nothing is stepped until then,
  so the replay knows nothing of it.
- **Stairs.** A tap on any floor finds its own way there, with a dotted line to
  show it; a tap on the stairs goes to their other end. An arrow marks each foot
  and head. (In 0.1.0 only 58% of finger taps on the main stairs hit them: you
  stood in front of them, and so did a strip of floor. Now 95 to 100% do.)
- **Nothing is pushed and nothing blocks you.** You **carry**: a hand floats over
  what you are going to or stand beside, a tap on it picks the thing up, and the
  next tap says where it goes. Slower, a bit noisy, lamps come unplugged, and a
  fright makes you drop it.
- **Hidden**: two arrows at your feet to shuffle, "Hop out", and **Shh** by the
  thumb to hold. Other taps do nothing, but a lit clock is always a run for home.
- **Gran** is shown at the edge when she is out of the picture, the room she is
  reading has a line along its ceiling, and what she is about to touch is lit.
- **Nothing that could be something is ever lit or marked** ("The highlighting of
  what can be hidden kind of just makes the game too simple"). Look says what a
  thing is called, never how many Gran owns: counting is the player's job.
- Keyboard and a game controller too.

**Running is fast, loud, and leaves doors swinging. Tiptoeing is slow, silent,
and shuts them behind you.**

## Becoming a thing

- Nearly everything loose in the house can be copied: about 24 kinds (chair,
  standard lamp, teapot, umbrella stand, plant, big teddy, stool, bin, clock,
  stack of books, rubber duck, cushion, vase, boot, pumpkin, cello...).
- You are a good copy, with one small tell in keeping with the look: two eyes that
  open when her back is turned and shut when she looks. The player can always find
  themselves; Gran can't see it.
- **You can shuffle as the thing.** A chair hopping along a landing is the joke
  the game is built on. It is grandmother's footsteps: if she sees it move, she's
  on to you.
- Small things are easy to overlook but giggle sooner. Big ones are steady but
  slow, and she bumps into them.
- **Gran uses her things.** She sits on the chair, waters the plant, hangs her hat
  on the stand, dusts the vase, pours from the teapot. If it's you, the giggle
  races. Each use is a short animation with a comic beat; surviving one is the
  best moment in the game.
- A few plain hiding places as well (behind the curtains, under the bed, behind
  the sofa, in the coats, under the stairs, behind the bath curtain). They need no
  thought and Gran checks them out of habit, so they are where a small child
  starts and what a clever one grows out of.

## The house's rules (clues)

Plain rules of the world, true in every house, so they combine. Nothing is
scripted per thing.

| It tells on you                                                 | You make it lie                                          |
| --------------------------------------------------------------- | -------------------------------------------------------- |
| **One too many**: she owns two chairs here, and there are three | put the real one in another room and take its place      |
| **Wrong room**: a rubber duck in the hall                       | move something else somewhere silly for her to fuss over |
| **It moved**: not where it stood when she last looked           | nudge a real thing, and be the one that didn't move      |
| **Doors**: run through one and it stays open                    | open a door, tiptoe back out                             |
| **Mud and flour**: prints until your feet are dry               | lay a trail to an innocent vase                          |
| **Lamps**: every real lamp is lit, and you aren't               | switch a real one off, so there are two dark ones        |
| **Biscuit the dog** wags at you, whatever you are               | give him his ball beside something else                  |
| **Noise**: running, the loose stair, the squeaky toy            | squeak it, then go the other way                         |

Kinds are data with one handler each, so a new clue is a new row.

## Gran's head

- She knows **her house as it was before the round** and what she has since seen
  or heard, and nothing more. Keep a `GranView` built from that and have her choose
  from it alone. Test: two worlds that differ only in what she hasn't seen give
  the same move.
- Each thing and hiding place has a suspicion. Clues raise it by their strength
  and by **her trust in that kind of clue**. She goes to the best for its
  distance, and pokes it with her umbrella.
- **Being fooled lowers her trust in that kind**, so the same trick works less and
  less and a new one is fresh. Trust creeps back. She also remembers what you have
  been and where. Both last from round to round.
- **You can read her thinking.** A bubble shows the clue and where it sends her
  (two lamps, then the left one). She stops, leans, taps her chin, then goes:
  danger always shows before it lands. Delighted by a clue, outraged by a lie.
- Between rounds her **notebook** shows what she has learned, in pictures: "Count
  the chairs", "Never trust a footprint".

Gran is funny and quick, never scary. No jump scares. The music for a chase
is a caper, never a threat.

## Nights

Six nights in Gran's house, each with one new trick of Gran's. Every thing in the
house can be copied from the first night.

1. She looks in the usual hiding places, and at things in the wrong room.
2. She counts. ("Two lamps?")
3. She notices things that moved, and remembers what you've been (the notebook
   appears).
4. Biscuit is awake.
5. She bluffs: walks out of a room, then looks back in.
6. All of it, quicker.

Losing a night costs nothing: **Again** is one tap, and she keeps what she has
learned. Any night reached can be replayed. The mud, the clutter and where things
stand change a little every round, so a plan is never quite the same.

## A round

1. **Count** (about 30 s, longer on night 1). Gran stands at the tall clock in the
   hall, hands over her eyes, counting out loud. The clock is home.
2. **Hunt** (about 75 s). She looks. Hold still, or move while she is away. It
   ends when the kettle whistles for cocoa: "All right, all right, come out!"
3. **The giggle** builds while she is close (shown in the thing itself, shaking,
   with the sound building). Press and hold to keep it in; a breath lasts about
   5 s, so let go while her back is turned. If it gets out, she hears it.
4. **The brave way.** Run home during the hunt and touch the clock: "Home free!"
   Staying hidden until the kettle is the safe way, and still a win.
5. **Found isn't caught.** You pop back into yourself, she gasps (most of a
   second), then chases, a little quicker than you run. Reach the clock first and
   you're home free.
6. **The house tells.** At once, a rewind of about 10 s through her eyes, in three
   or four beats: each clue she saw glows and points, true ones and lies. Tap to
   go on, Skip at the top. Then Again or Next night.

Three marks a night, in pictures: **Never found**, **Fooled her** (she poked
something because of your false clue, or used you and never knew), **Home free**.
Kept for good, never lost.

## Gran's house

Three floors and an attic, about nine rooms (hall, kitchen, pantry, living room,
landing, Gran's bedroom, bathroom, the children's room, attic), **two ways up and
down** so a hider can always loop round behind her, one indoor slide from the
landing to the living room (quick, and loud), and one secret way with a fair clue
(a draught moving the curtain by the bookcase).

**Never a thing to become, a hiding place, a route or a joke: fridge, freezer,
oven, washing machine, dryer, toy chest or trunk with a lid, laundry chute,
dumbwaiter, window, roof, balcony, plastic bag, rolled in a rug.** Children copy
this game in their own house.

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

- Every copyable thing has a strong, clear shape, readable at iPad mini size. A
  clue is never only a colour.
- The child is a felt puppet in a bobble hat, neither a boy nor a girl. Turning
  into a thing is a quick, satisfying fold (about 300 ms). Never use the real
  children's names.
- Type: one characterful face for the name and numbers, one plain one. Words are
  few and read aloud.
- Screens: title (the lit house, live, and Play), nights, the play screen, the
  end. Menu from the game kit, top right.
- iPad shows most of the house; on a phone the camera follows you, with Gran shown
  at the edge when she is out of view.

## Sound

Mostly the house: clock, kettle, floorboards, Gran's slippers by floor (panned, so
you can hear where she is), muffled when you are a thing. Gran's voice is recorded
ahead of time, sweet but stern when she needs to be (since 0.6.0 "Gran A", which
Gentry chose out of four; whose voice that is: `scripts/quiz/tattletale/README.md`);
captions small, never over a character.

**Music** (0.3; Gentry, after playing 0.1: "there needs to be music", "the
intensity needs to pick up as she gets closer"). It overrules the first idea here,
which was music that went quiet as she came near. The tune is the playground taunt
in a minor key, for a small sly band of real instruments; it turns into the taunt
itself, in the major, when she is wrong and when you win. One number, `heatOf`
(`audio/music/heat.ts`), says how near the danger is, made only of what is on the
screen, never of what she is thinking. The layers come and go with it on the beat:
bass and snaps far off, brushes and strings next door, drums in your room,
everything on one creeping note when she leans over you. A poke is a beat of
silence; then a punchline, or a gasp and a chase. The band dips under her voice and
her slippers, and the tall clock ticks on the beat.

## Build

- `lib/tattletale/`: the engine. Pure, deterministic, fixed step, seeded, no
  React or three.js. House data, things, clue kinds, Gran's view and choice,
  rounds, replay from inputs, versioned save.
- `components/tattletale/`: three.js scene, screens, sound. On the game kit
  (`docs/games/foundation.md`). Look at Floodgate and Tide's Out for current
  patterns; share nothing of their look.
- Budget: 60 frames a second on an iPad mini 6. Merge still geometry, instance
  repeats, few shadow lights, drop extras on slow devices.

**First milestone is a grey-box round that is fun**: become a thing, shuffle,
count and wrong-room clues, doors, prints, Gran's bubble, one "Gran uses it" and
the giggle, played by hand. Don't make art before nearly being caught is exciting
and fooling her is funny. Change the rules here if playing says so, and write down
what changed.

Bots, as a guard and not as proof of fun (sims lane if slow). Aim for, on night 4:

- careless (runs, becomes anything anywhere): gets away at most 25% of the time
- tidy (tiptoes, a thing that suits the room): 45 to 65%
- trickster (swaps with the real one, or lays one fresh false clue): at least 75%
- the same trick five rounds running: falls below 50%

That ordering is the design: **better ideas must score better.**

## First release (0.1.0)

Live but unlisted for its first day, then on /games and the sitemap the same
day (Gentry asked), with the site's sign-in and cloud saves. In: Gran's house, six
nights, the replay, sound and voice, the saved marks, home-screen icon,
`/versions`, updates, e2e for the core loop. Still to come: page views and
gameplay counts (these touch `firestore.rules`), offline play.

## Play rules, one line each

1. Goal: don't be found before the kettle. 2. Danger: slippers, bubble, lean.
2. Again is one tap. 4. The replay says what told on you. 5. Hide, or run home.
3. Loud count, quiet hide, loud chase, cosy cocoa. 7. Every clue works with every
   thing. 8. The secret way, its clue a moving curtain.

## Would make it a failure

It feels random why she found you. She seems to cheat. One thing always works. A
six-year-old always gets caught. It looks like a toy app. It is scary.

## What playing changed (0.1.0)

Written while it was built; where it differs from the above, this is right.

- **Three storeys**, not three floors and an attic: nine rooms, with the
  children's room and the attic on top. No windows anywhere in the house.
- **A hunt is 46 to 60 s**, not 75. Waiting was the dull part.
- **Gran hardly speaks while she counts** (0.5.1; every number aloud was
  "obnoxious"). A warm opening, a remark or two at least 8 s apart, then the last
  five out loud, softly (`voice/counting.ts`). Her remarks never hint, and have
  no number in them: that sounds like skipping.
- **She never skips a number** (0.5.1). She used to rush once you were hidden and
  still, and one of the players didn't like it. Every number shows, one a second,
  from 30 on night 1 down to 20 on night 6. **Fast forward** counts four times as
  fast, still every number, and only ever because you touched it: nothing turns
  it on for you, it ends at five, and the next round starts without it.
- **Gran calls out** ("Come out, come out, wherever you are!") once to three times a hunt, and you can't help peeping
  back: she learns which room you are in, not what you are. So the far end of the
  attic isn't a free win. From night 3 she also hears running while she counts.
- **The clock is home only once it is lit.** It lights part-way through the hunt
  ("the chime"), or two seconds after she finds you, and only for somebody who
  has hidden. Before that, standing at the clock won every night.
- **Running leaves prints; tiptoeing wipes your feet.** Carrying a lamp unplugs it.
  Biscuit would rather have his ball than you.
- **Fooled, she doubts** what she sees for a while, so a lie pays at once as well
  as at the end. Any wrong poke at a clue does it.
- **All six nights are open from the start**; Play goes to the furthest reached.
  Nothing here is locked.
- **Her memory of where things stood gets sharper each night** (`sharp`), rather
  than perfect from night 3, which beat every tidy plan.
- She learns the secret way only if she sees you use it.
- The **notebook** is one line on the result ("Gran wrote: ...") and a whole page
  from the menu, not a stop between rounds.
- The **replay** is told by the house itself, in another voice, one sentence a
  moment, with the film run back in between.
- Her thoughts are on a paper cloud in the world, in pictures.

Bots, 300 rounds each, how often they get away (%), since carrying (0.2.0):

| Night | small child | careless | tidy | nudges it along | swaps, next room | false clue |
| ----- | ----------- | -------- | ---- | --------------- | ---------------- | ---------- |
| 1     | 100         | 84       | 100  | 95              | 100              | 100        |
| 2     | 100         | 74       | 99   | 87              | 100              | 95         |
| 3     | 76          | 60       | 93   | 85              | 98               | 92         |
| 4     | 29          | 33       | 51   | 71              | 91               | 59         |
| 5     | 36          | 38       | 39   | 71              | 90               | 51         |
| 6     | 27          | 21       | 25   | 72              | 90               | 42         |

The same chair six times running on night 4: 89, 59, 40, 39, 43, 49. Two bots that
try to win without hiding (standing at the clock, shuffling about it) never do; one
that camps in the same far spot gets 38 on night 4. Tidy and the trickster are where
they should be and the same trick wears out. **Not quite met:** careless gets away
33% of the time on night 4 (the aim was 25%). Look at it once real children have
played.

## Prop hunt (0.5.0)

Gentry, after playing: "This needs to be more like prop hunt. Where the user gets
a random limited number of items to turn into and it needs to be able to find a
hiding spot. The highlighting of what can be hidden kind of just makes the game
too simple", and "I think we need 10". The children: they love it, and they like
plain hiding still. Where this differs from the above, this is right.

**Ten things, and the place is the skill.** You no longer copy what is in the
house. Each round deals ten of the 24 kinds (four small, three middling, three
big; at most about four of last round's, `deal.ts`), in a slim strip by the
thumb. Tap one to be it where you stand, or drag it into the house: it goes
see-through under the finger, and you walk there and become it. Before Ready a
drag makes a plan; while she hunts it is the same thing in a hurry. The strip
tucks away while you are something.

**Nothing says a place is good.** No light, no mark, no sound, in any state. The
see-through thing only shows where it would stand: on the floor, on a table, or
behind something.

**What she judges by** (`eye.ts`), plain enough for a child to work out, and the
telling afterwards says which one it was:

- **Wrong room**: it doesn't live there. Rooms are generous, because "a vase
  doesn't live in the kitchen" is only a grown-up's opinion.
- **In the way**: in a doorway, or at the foot of the stairs.
- **On the floor**: small things live on tables.
- **All alone**: in the middle of a floor, by no wall, furniture or other thing.
- **One too many**, for the few kinds she has counted tonight. Those are shown in
  the corner, with how many she owns: counting is a rule, not a guess.
- **Again**: what you were last time, and where. She remembers every nook you were
  in for long, and comes back to look there first.

A place with none of those isn't safe, only good: she still has hunches. Beside one
of its own kind, tucked behind something, or where the real one stood is better.

**Just hiding is a whole way to play.** Eleven places to tuck yourself into, as
yourself: a tap on one, or "me", first in the strip, dragged there. It uses up
nothing. She checks a few out of habit (`habit`, by the night), and remembers the
ones you go back to. Nothing in the words or the chances says that you ought to be
a thing.

**Found isn't over.** That thing is no good for the rest of the night and is
crossed out. Run, and be another, hide, or reach the clock. Three chances on nights
1 to 3, two from night 4 (`finds`): with three, putting things down anywhere got
away too often. The kettle waits while she chases.

Bots, 150 rounds each (200 for the one that only hides), how often they get away (%):

| Night | anything anywhere | right room, no more | where it looks right | tucked in cleverly | takes the real one's place | only hides |
| ----- | ----------------- | ------------------- | -------------------- | ------------------ | -------------------------- | ---------- |
| 1     | 96                | 99                  | 99                   | 100                | 100                        | 100        |
| 2     | 84                | 99                  | 99                   | 99                 | 98                         | 96         |
| 3     | 64                | 75                  | 96                   | 94                 | 86                         | 88         |
| 4     | 43                | 24                  | 75                   | 86                 | 87                         | 77         |
| 5     | 31                | 23                  | 71                   | 81                 | 71                         | 70         |
| 6     | 22                | 17                  | 55                   | 64                 | 61                         | 55         |

Never found at all, night 4: anything anywhere 19, where it looks right 58, tucked
in 69. The same place five nights running falls from 75 to about 45. Never holding
the giggle in costs more than half (33 on night 4). **Not met:** anything anywhere
still gets away 43% of the time on night 4 (the aim was 20). With ten things and
24 kinds, luck alone often finds the right room, and a second chance does the rest.
Stricter rules caught the careful child too, which is worse.

## Keeping quiet, and just hiding (0.7.0)

**Keeping quiet** was holding one button, the dullest part of a round. Now, when
Gran comes near or uses you and the giggle rises, one of four small games comes by
the thumb (`lib/tattletale/quiet.ts`; never the same one twice running):

- **Breathe**: hold while the disc swells, let go while it sinks.
- **Balance**: slide to keep a wobbling cup level.
- **Titters**: touch each giggle before it pops.
- **The sneeze**: a finger under your nose just as it comes. Too soon and you run out.
  (Never a pinched nose: children copy it, and holding a sneeze in shut can hurt.)

A few seconds, one finger (or Space and the arrows). Kept up, the giggle goes down
with a "phew" and leaves you alone for a while. A slip is a titter: she stops,
stares, and may come and look, but it finds nobody by itself. Only one slip more
than the night forgives (`slips`) is a giggle out loud. The night, the size of the
thing and how she is using you make it quicker (`hush`, `hardnessOf` in
`kid.ts`). It says nothing of what she thinks. It sits in the right-hand corner,
or in the left one if you are hiding under it. The games use `kid.luck`, never
Gran's dice: how you play one changes nothing in what she would have done.

Bots have hands now (`fingers.ts`: quick, sure, small, none). A small child's
hand keeps about 70 to 94% of them on night 1, a sure one 82% or more anywhere.
Never keeping quiet loses about 70% of the rounds on night 5.

**Just hiding** is a round of its own beside Play on the title (`Round.sort`): no
things, and nothing she has counted. Fifteen places, four of them new: behind the
flour sacks, the armchair and the puppet theatre, and in a den made of a blanket.
None of them shuts. Marks, nights, her memory and the clock are as in any round.

With more places it showed that she only ever looked behind the one nearest to her,
so the coats and the screen were safe nearly every time. Now she picks among those in a room,
a near one sooner. `nights.sim.test.ts` checks that there is none she never looks
behind.

How often the bot that only hides gets away, nights 1 to 6, 200 rounds: 100, 97,
89, 78, 72, 57. The attic was the weak spot: whoever sat in the puppet theatre all of
night 6 was found 17 times in 100. So from night 4 a near place counts for less and
less (`near` in `nights.ts`; on night 6 the far corner is as likely), and a room with
three places or more gets another look (`isEnough` in `decide.ts`). On night 6 the
theatre, the screen, the tent and the attic table now find you 55 to 58 times in 100,
the first three nights are as they were, and so is how often a hider gets away
(100, 97, 90, 79, 73, 52).

**On a phone held upright** the whole house stands above the words: `play` in `eye.ts`
fits three storeys between the clock and four lines of writing over two rows of
pictures (`eye.test.ts`).

**Next**: small games for keeping quiet (holding one button is the dullest part of
a round), and a round with nothing but hiding places.

## The visual sweep (0.6.0)

Gentry: "Before moving on to a next house, I want a full visual sweep. Make
everything look better. The weather outside even could be cooler? Controls too."

- **Weather** (`engine/weather.ts`, `SKIES`): one row a night, wilder as they get
  harder: still, flurries, mist, wind, northern lights, a far storm. Snow falls
  outside only, and deepens with the round. It is looks alone: it never changes a
  rule, never looks like a clue, and a far flash is slow and dim. Reduced motion
  stills it.
- **Outside** is a garden (`models/outside.ts`), and the words and controls lie on
  its snow, so they cover no room.
- **The house** (`models/house.ts`, `stairs.ts`): a stair is a cut string, treads,
  spindles and one rail that ends in a post. Where the saw went is ply edge on, and
  brick. Every room has a light of its own, one thing to look at and a thing or two
  to find, none of which could be taken for somewhere to hide.
- **Pictures** (`craft/gallery.ts`, hung by `models/pictures.ts`): eighteen, each on
  a wall once. One big shape on one plain colour, or it can't be read from there.
- **The telling** has its own look: the lights go out, and a torch is on what gave
  you away and on her.
- **Controls** are one family (`ui/style.ts`): drawn lines and a word under them, a
  thread of light under what is on, nothing boxed. Words have one place
  (`ui/Words.tsx`).

## Lamplight (0.8.0)

Gentry, of the sweep: "Yes it looks good. Just use all the visual tricks we can
given it's not a high framerate game". Then: "Speed up. Optimize!"

- **Nothing in it knows about Gran's house**: it works from the rooms and lamps
  the set is given (`uRooms`, `uLampAt`), and from the picture itself.
- **How far back everything is goes along in the picture** (`uDeep`: the fourth
  channel of the big picture is the world's z). So whatever is see-through uses
  `OVER` or `SHINE` (`craft/stuff.ts`), which leave that channel alone.
- **The felt-out dark** (`engine/lamplight.ts`): from the picture just drawn, at
  half the size, what is in a fold and what each of a room's first two lamps and
  Gran's lantern can't reach. A few feelers a time, which add up while nothing
  moves; the next picture is lit by it.
- **Floors** look for what they reflect in the picture before. **Air** is worked
  out, not stepped through. **The lens** softens what is well before or behind the
  house, and only the very edges of the screen: every room can be read.
- **Faces and hands are never dark**, whatever is between them and the lamp. No
  light depends on where you are or on what is a good place.
- **It is a film**: with nothing moving, a picture is held for two of the screen's
  (`HOLD`). From the first touch until just after the last (`SETTLE`) every frame
  is drawn, with fewer dots and fewer feelers, in a corner of the same target.
- **Five levels** (`RUNGS` in `Game.ts`), only ever down, by `Pace`: rich at 2 dots
  a point, rich at 1.6, no felt-out light, no lens or bloom at 1.3, and that at 1.
  Never more than 3.4 million dots, for memory.

Measured in Chrome on a Mac that was busy with other work, 1133 x 744 at 2, next to
0.6.0 on the live site: title 16.7 ms a frame (95th percentile 16.8) for both;
looking round 16.9 (16.8), and 16.7 (16.7) for 0.6.0. What is drawn into takes
226 MB, 145, 138, 59 and 35 by level (0.6.0: 216). Not tried on a real iPad.

## Gran's boat (0.10.0)

The children asked for more houses. A house is two things: data that plays (`lib/tattletale/house/`: rooms, ways, hiding places, what she owns, its nights) and a `Dress` that is seen (`components/tattletale/models/dress.ts`). The engine knows no house by name, so a third is a new one of each, a row in `HOUSES`, and its words in `voice/aboard.ts` (`HOUSE_WORDS`).

**What is its own.** An old passenger boat, cut open. The bell is home. Two ways between the lower decks, one stair up to the wheelhouse, a slide down from the map room, and a way behind a loose panel. No way in or out of the boat, nothing open to the water, and none of its parts is something a child shouldn't climb into at home.

**Its one rule: the sea** (`swell.ts`). Every 13 seconds or so (less, later) a long roll comes. It creaks and leans for a second, then whatever stands loose on the floor slides, half a step at most, until it comes up against something. Up on a table (they have a rim), tucked behind something, or already against a wall, it stays. You slide too, if you are a thing. So:

- There is somewhere better to stand: against something, on the side it leans to.
- There is a moment to move: a shuffle the way the sea goes, while it goes, looks like the sea, and your running isn't heard.
- Gran has an honest doubt. She felt every roll, so she knows how far the sea can have taken a thing since she last looked (`driftSince`), and only what is beyond that was moved by somebody. She never knows more than that.

The sea has dice of its own: it is the same whatever anybody does, and hers are never touched by it.

**Six nights**, by a new trick each time:

| Night | New                                                                                                 | Roll            |
| ----- | --------------------------------------------------------------------------------------------------- | --------------- |
| 1     | The sea                                                                                             | 0.45 every 13 s |
| 2     | She has counted; wet and floury feet leave prints                                                   | 0.55            |
| 3     | Curtains, coats, the sail and the flags swing in a roll: as yourself, your feet show if she is near |                 |
| 4     | Biscuit, and two finds                                                                              |                 |
| 5     | She comes down the slide (the only night sound that says "wheee")                                   |                 |
| 6     | A rough sea, and all of it                                                                          |                 |

How often bots get away, of 60 rounds a night (found at least once in brackets):

| Bot                         | 1        | 2        | 3       | 4       | 5       | 6       |
| --------------------------- | -------- | -------- | ------- | ------- | ------- | ------- |
| Careless (anywhere)         | 98 (72)  | 87 (87)  | 72 (87) | 53 (87) | 37 (90) | 20 (85) |
| Sensible (a place it suits) | 100 (8)  | 98 (12)  | 98 (15) | 95 (18) | 78 (38) | 77 (35) |
| Hides as itself             | 100 (18) | 100 (42) | 78 (57) | 72 (68) | 57 (83) | 45 (85) |
| Just hiding                 | 100 (25) | 98 (37)  | 88 (63) | 68 (80) | 53 (82) | 45 (87) |
| Trickster (swaps)           | 100 (8)  | 100 (30) | 90 (37) | 77 (47) | 73 (40) | 57 (50) |

`boat.sim.test.ts` holds it there.

**On the title** the houses are a row of words with a thread of light under the one you are at; a third is another word. The nights, their lights and what Gran remembers of you are kept per house (the save is v2: `houses`, each a `Stay`). A v1 save becomes the stay at Gran's, whole.

**The picture** leans about a degree and a half on a long roll, with the sea staying level, and not at all for somebody who asked for less movement: then it is the creak, and things sliding, that say so.

## Fooled by degrees (0.13.0)

Gentry: "the AI is more fooled by even just minor adjustments of hiding with other
things and proximity. It just needs to be smart", and "being able to really place
yourself well, zoom in, see if you blend in really good, micro adjustments... the
game should reward visually that kind of stuff". Until now the judging was four yes
or no rules: a few centimeters changed nothing, and a row of your own kind was
hardly better than a bare wall. This replaces "What she judges by" above.

**One number, and it is smooth.** `judge` says how much a thing stands out where it
stands, from about 0.1 (it might always have been there) to about 1.5. It adds up:

- **What is beside it**, the most important: one of its own kind counts for all of
  it, what it is used with for three quarters (boots and umbrellas, teapot and
  vase), and after that whatever is as tall or of the same color.
- **How close**: best at a hand's breadth or less, nothing from 70 cm. Where the
  others stand a little apart, just as far apart is as good: a row is a row.
- **How much of it is behind something.**
- **The lamp, and the door**: less so right under a light, or first in her way.
- **What is plainly wrong**, as before, and now by degrees: the wrong room, in the
  way, on the floor, all alone; and half off the table, or standing in something.

**She acts on it in three ways**, and a child can tell them apart across the room:

1. It fits: she walks up, looks straight at you through her glass, says "Just what
   it looks like." and goes.
2. Nearly: she looks, turns to go, turns back and leans right in. Then she pokes at
   what looks the oddest within reach. That may be the thing beside you, and then
   she has to own up to it.
3. It doesn't: she comes straight over.

Where the lines are is two numbers a night (`twice`, `eye`), a little different each
time she looks round (12% either way), so nobody can learn them by heart.

**Fair.** She sees what anybody would see standing there, and weighs all of the
room's things by the same number, her own included. Nothing tells her which of them
is you (`fair.test.ts`). Her one dice throw, which of the odd ones to poke, leans
towards what stands out, so the telling can always say why.

**By hand.** A tap on an arrow is three centimeters. Hold it and you get going. You
come to rest right beside the next thing, and at the end of a table, unless you
push on. The camera comes in close while you do it, and that is all: nothing says
whether it is good.

**The reward** is hers to give, never the game's: she looks right at you and walks
on, your eyes pop open, and there is a second and a half to enjoy it. At the end a
photo of that moment with a ring round you, and a few words: what was good about
it, or what gave it away. Found where nothing was wrong is "Good spot, bad luck.",
so that a good idea is never blamed for the dice.

**The bots**, 200 rounds a night, before and after (%). Two of them are new, and pick
the same places off the same dice: one taps about there and lets it be, the other
shuffles this way and that and stays where it looks best.

How often they get away, Gran's house, night by night:

| Who                             | 1         | 2       | 3       | 4       | 5       | 6       |
| ------------------------------- | --------- | ------- | ------- | ------- | ------- | ------- |
| about there                     | 99 → 100  | 98 → 98 | 89 → 92 | 78 → 84 | 80 → 81 | 65 → 69 |
| placed with care                | 100 → 100 | 98 → 97 | 92 → 97 | 83 → 95 | 86 → 92 | 75 → 86 |
| where it looks right            | 100 → 100 | 97 → 98 | 90 → 97 | 83 → 88 | 83 → 87 | 73 → 77 |
| tucked in cleverly              | 100 → 100 | 97 → 98 | 97 → 97 | 94 → 92 | 91 → 91 | 84 → 83 |
| right room, middle of the floor | 99 → 100  | 98 → 94 | 66 → 75 | 25 → 34 | 25 → 31 | 14 → 17 |
| anything anywhere               | 97 → 97   | 86 → 82 | 62 → 66 | 42 → 39 | 39 → 39 | 25 → 26 |
| only hides                      | 100 → 100 | 99 → 99 | 93 → 87 | 77 → 80 | 69 → 76 | 53 → 52 |

And on the boat:

| Who                             | 1         | 2         | 3       | 4       | 5       | 6       |
| ------------------------------- | --------- | --------- | ------- | ------- | ------- | ------- |
| about there                     | 100 → 100 | 100 → 100 | 95 → 95 | 83 → 86 | 72 → 75 | 73 → 67 |
| placed with care                | 100 → 100 | 98 → 99   | 95 → 97 | 84 → 87 | 79 → 83 | 78 → 75 |
| where it looks right            | 100 → 100 | 99 → 100  | 94 → 94 | 89 → 87 | 78 → 76 | 78 → 73 |
| tucked in cleverly              | 100 → 100 | 100 → 100 | 99 → 97 | 91 → 90 | 83 → 79 | 79 → 74 |
| right room, middle of the floor | 100 → 99  | 99 → 96   | 81 → 82 | 55 → 57 | 46 → 48 | 45 → 46 |
| anything anywhere               | 99 → 98   | 95 → 93   | 72 → 80 | 56 → 48 | 40 → 38 | 38 → 36 |
| only hides                      | 100 → 100 | 99 → 100  | 87 → 89 | 77 → 73 | 64 → 58 | 54 → 55 |

How often they are found at all, Gran's house:

| Who              | 1     | 2       | 3       | 4       | 5       | 6       |
| ---------------- | ----- | ------- | ------- | ------- | ------- | ------- |
| about there      | 8 → 9 | 22 → 16 | 26 → 19 | 36 → 26 | 29 → 28 | 42 → 36 |
| placed with care | 4 → 4 | 14 → 6  | 18 → 7  | 26 → 9  | 20 → 12 | 33 → 18 |

The same on the boat, where the sea shuffles you about as well, so care is worth less:

| Who              | 1      | 2       | 3       | 4       | 5       | 6       |
| ---------------- | ------ | ------- | ------- | ------- | ------- | ------- |
| about there      | 13 → 9 | 26 → 15 | 28 → 23 | 36 → 33 | 41 → 36 | 37 → 41 |
| placed with care | 8 → 5  | 18 → 7  | 19 → 14 | 31 → 25 | 34 → 24 | 31 → 33 |

How often she is fooled at least once (looks right at you and goes, or pokes the
wrong one), Gran's house:

| Who                             | 1       | 2       | 3       | 4       | 5       | 6       |
| ------------------------------- | ------- | ------- | ------- | ------- | ------- | ------- |
| about there                     | 26 → 78 | 26 → 79 | 21 → 78 | 35 → 72 | 29 → 73 | 31 → 69 |
| placed with care                | 23 → 79 | 25 → 83 | 20 → 86 | 31 → 85 | 28 → 82 | 31 → 80 |
| where it looks right            | 26 → 82 | 27 → 85 | 23 → 87 | 35 → 80 | 27 → 79 | 30 → 75 |
| tucked in cleverly              | 12 → 63 | 14 → 68 | 14 → 71 | 28 → 75 | 24 → 73 | 23 → 79 |
| right room, middle of the floor | 31 → 53 | 33 → 49 | 11 → 24 | 11 → 13 | 9 → 11  | 8 → 10  |

So on the three hard nights care used to be worth 5 to 10 in a hundred and is now
worth 11 to 17, without taking any from the one who places roughly, and the small
children's nights are as kind as they were. The sims hold the gap. Nobody is ever
safe: placed with care, one in seven is caught on the last night. She is not fooled
at all by who only hides: that is another game, and it is as it was.

**What carries over to playing from the inside** (the 3D mode): the order of what
counts (what is beside you, then how close, then what covers you) and the smoothness
are right in any number of dimensions; "as far apart as the others" is what makes a
row feel clever, so measure it along the row. Let her look at a good place, always:
walking past without a look is no reward. And let what stands beside you take the
blame now and then: it is the biggest laugh in the game, and costs her nothing.
