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
