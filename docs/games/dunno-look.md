# Dunno: the look

The look is ink that dries. The why is in
[the product design](../superpowers/specs/2026-12-29-dunno-product-design.md).

- Everything is drawn in one brown-black line by the kit in `components/quiz/ink/`
  (`Drawn`, `Drawing`, `Line`, `Scenery`, `Buttons`). A new box, button or bubble comes
  from there, never a plain border or shadow.
- Each child picks an ink. `data-ink` on whatever is theirs sets every color through the
  `[data-ink]` rules in `app/globals.css`, day and night. Use the `dunno-*` colors
  (`paper`, `shade`, `ink`, `soft`, `line`, `body`, `on`, `page`), never a hex.
- Three never change with the ink: `ear` (pink) is the child's own words, `sun` (yellow)
  is now or "I don't know", and Dunno's own work is on yellow paper (`dunno-his`).
- Right, not yet and listening must read without color: whole line, dotted line, shape.
- A new ink goes in all of the day and night rules and in `lib/quiz/inks.ts`.
  `components/quiz/__tests__/inks.test.ts` holds its words at 4.5:1.
- `components/quiz/RootSize.tsx` scales the rem to the screen, so sizes are in rem. Look at
  a change on an iPad both ways, a phone both ways, and an iPad with Safari's bars
  (1133x640).

## The boat

A child's progress is a boat with a room for each of the 14 skills
(`components/quiz/boat/`; its rules are in `lib/quiz/boat/rooms.ts`).

- It is worked out from the rounds there are, every time, and nothing about it is saved.
  A deleted round leaves its results and times in `kids/{id}/past`, so its ink stays.
- Dotted: never asked. Drawn: still drying. Colored in: right on two different days. A pink
  bubble: they told Dunno where he went wrong. A flag: harder ones too. None of it ever
  comes off, and a day nobody knows is left out, never guessed.
- A new skill needs its room, drawing and place on a deck (`boat/rooms.ts`), and a tip for
  home (`AT_HOME` in `lib/quiz/client/parentBoat.ts`).
- The child's reply has no level in it, nothing of another child's, and no answer to a
  question that may still be asked again. The grown-up's boat is the same one, with the
  levels put on its doors by their own page.
- A room is never "next", and "Work on this" is never offered, where there is no question
  at the child's grade (`isEmpty`).
- What they did on the ledges is read from the iPad itself, so it is only there.
