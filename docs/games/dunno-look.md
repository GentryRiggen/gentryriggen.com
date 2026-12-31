# Dunno: the look

Plain, modern and calm, since 3.0. The mascot and the drawn-in-ink look were taken out
because they were childish: don't bring back a face, a creature, scenery, wobbly lines or
handwriting. What a child needs is big words, big things to press and one thing to do.

- Near-white paper, white cards with a hairline and a soft shadow, and one bright color,
  the child's own. The kit is `components/quiz/ink/`: a card is `Panel`, a button comes
  from `Buttons`, what sits along the bottom is on `Floor`, a picture is `Drawing`.
- Dunno is a mark: a disc in the child's color (`Dunno.tsx`) with a question mark that
  turns into dots, bars or what was just learned. It has no face, and nothing depends on
  understanding it.
- Words are in Lexend (`dunnoDisplay`), and anything a child has to read for the question
  is in Andika (`dunnoReading`), both made to be easy to read.
- Each child picks a color. `data-ink` on whatever is theirs sets every color through the
  `[data-ink]` rules in `app/globals.css`, day and night. Use the `dunno-*` colors
  (`paper`, `page`, `shade`, `ink` for words, `soft`, `body`, `on`), never a hex.
- Two never change with it: `ear` (pink) is the child's own words, and `sun` (amber) is
  now or "I don't know".
- Right, not yet and listening must read without color: whole line, dashed line, shape.
- A question that takes a few steps has a row of bars (`ink/Drops.tsx`): filled for each
  one done, amber now, pale to come. Filled never empties. The end says "Nearly there",
  never "Last": a miss brings another. The steps are counted in `lib/quiz/round/machine.ts`.
- A word to pick is never cut or broken in two: `Choices.tsx` sizes the cards by how wide
  the widest word is, down to a 320 px phone.
- A new color goes in all of the day and night rules and in `lib/quiz/inks.ts`.
  `components/quiz/__tests__/inks.test.ts` holds its words at 4.5:1.
- `components/quiz/RootSize.tsx` scales the rem to the screen, so sizes are in rem. Look at
  a change on an iPad both ways, a phone both ways, and an iPad with Safari's bars
  (1133x640), light and dark.
- The home-screen icons are the same question mark (`scripts/dunno-icons.mjs`): white on
  blue for the children, blue on white for the grown-ups.

## The boat

A child's progress is a boat with a room for each of the 14 skills
(`components/quiz/boat/`; its rules are in `lib/quiz/boat/rooms.ts`).

- It is worked out from the rounds there are, every time, and nothing about it is saved.
  A deleted round leaves its results and times in `kids/{id}/past`, so its color stays.
- Dashed: never asked. Drawn: getting there. Colored in: right on two different days. A
  pink bubble: they told Dunno where it went wrong. A flag: harder ones too. None of it ever
  comes off, and a day nobody knows is left out, never guessed.
- A new skill needs its room, drawing and place on a deck (`boat/rooms.ts`), and a tip for
  home (`AT_HOME` in `lib/quiz/client/parentBoat.ts`).
- The child's reply has no level in it, nothing of another child's, and no answer to a
  question that may still be asked again. The grown-up's boat is the same one, with the
  levels put on its doors by their own page.
- A room is never "next", and "Work on this" is never offered, where there is no question
  at the child's grade (`isEmpty`).
- What they did on the ledges is read from the iPad itself, so it is only there.

## Levels that move

A level moves when a grown-up approves a round, and only then: the rules are pure, in
`lib/quiz/levels/rules.ts`, with their numbers at the top.

- Change a number, then run `lib/quiz/levels/__tests__/`: `simulate.test.ts` plays made-up
  children for 200 rounds and fails if one gets stuck, goes up and down, or has a subject
  go silent. A skill only moves into a grade that has 3 questions for it.
- To the child, up is one happy line and down is never shown or said. A room far ahead has a
  nap ("zz"), and Dunno's mark is faded on its card: never a lock, a punishment or a level.
- Waking a room, or asking for one from it, is the child's choice (`WISHES` in
  `components/quiz/boat/words.ts`). A grown-up wakes one on Children.
- To the grown-up, Today says up and down in the same words, with the days it was counted
  on and an Undo. What a grown-up set always wins, and starts the counting again.
  An Undo names its move: if the level changed since, nothing is undone, and Today says so.
- A room only naps once they have had a question of its grade, and is then only asked what
  is due to come back. "Next up" and "Ask me one next time" only promise what is new to
  them or due (`hasFresh` in `lib/quiz/round/plan.ts`).
