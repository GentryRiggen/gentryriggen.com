# A place to play hide and seek in

A place is its rules here (`Place`, types.ts: pure, seeded, plain JSON) and its look and sound in
`components/tattletale/inside/places/` (`PlaceLook`, types.ts there, fetched only when somebody plays there).
Nothing else in the game names one: everything asks `placeOf(room or place id)`. Gran's living room is the pattern.

## To add one

1. `places/<id>/index.ts` here: the `Place`. `room.id` and `room.model` are the place's id. Kinds are any names you
   like (two places may share one and mean different things); each needs `size`, `habit`, `bodies` (boxes, metres) and a
   `name` to be read out. Then one line in `places/index.ts`.
2. `places/<id>/index.ts` in components: the `PlaceLook`, and one line in that `places/index.ts` with its picture.
   The seeker's body is a `SeekerBody`. Sounds are synth recipes of your own, or ids of `audio/noises.ts`; what is
   said is cues of `lib/tattletale/voice` (yours in a file of their own there, spread into script.ts, recorded).
3. `npx jest lib/tattletale/inside/__tests__/place.test.ts -w 1` holds every place to the basics.
   It is then on the title, at `/tattletale/inside?place=<id>&side=hide|seek`, and with a friend.

## What makes it its own

- `seeker.sense`: what catches their eye (`usual` is Gran's, `clearly` how well a thing is seen). Moving is
  `thing.isStirring`; out of line is `fit.line`. `seeker.think` wraps the whole `think` if they also act differently
  (never poke, sniff first). It gets `Seen` and nothing else: nobody cheats. `seeker.asYou`: your eyes and legs as them.
- `fit`: takes the usual `Fit` and gives back yours; `weigh(parts, weights)` adds it up. `why: "line"` and `"gap"` have their words.
- `begin(s, level)`, `turn`, `caught`, `tell`: a rule of its own. Keep what it needs in `State.extra`. `turn` runs in every step,
  in every phase, after all have moved; true ends the round. A hider's `Input.walk` is along x and z, held until it
  changes, and does nothing unless your `turn` moves them (`settle` in ../place.ts; set `isStirring`). `caught` true:
  found, and still in it. On somebody else's iPad a step is guessed ahead with no `extra`: cope with that.
- On the screen: `extras` is what you draw in the room for it, `Over` the buttons (`play.send({ walk })`).
- A place that `tell`s says what a good one looks like: `isExtra`. Without it, no friend's iPad will take it.
- **`tell` goes to the seeker too.** Whatever it gives must never say which thing is somebody: every name written out
  in one fixed order, numbers rounded as `plainOf` in session.ts does, nothing that is there only for somebody.

## The screens

`<Round play onAgain onOther onLeave ending>` is a round for either side, and `HideRound` and `SeekRound` get the
same. With `onOther` the end has two buttons and no more: "Hide again" (`onAgain`) and "I'll seek" (`onOther`), or
"Seek again" and "My turn to hide". Without it, "Again!" alone. `ending` is said over them (who looks next, together).
A round stays in one place: another place is another `<Round>` (give it a `key`).
