# Shipwreck: the steamboat Arabia (1.102.0)

Picked by Gentry from a concept picture: a cornfield and a red barn, and deep
in the earth under them a paddle steamer with a tree through her bow. Three
parts: her evening on the river, the river moving away, and the big dig.

## What is known, and what is ours

The ship file (`lib/shipwreck/ships/arabia.ts`) lists every number with its
source. In short: a side-wheeler of 171 by 29 feet, built in 1853 at West
Brownsville, Pennsylvania, with two 28-foot wheels and about 200 tons of cargo
for 16 frontier towns. On 5 September 1856, late in the afternoon, at Quindaro
Bend near Parkville, Missouri, a sunken tree went through her hull. She was
down in about two minutes, the water stopping below her upper deck. Everybody
aboard (130 or 150, the sources differ) got ashore. The next morning only her
chimneys and pilothouse showed, and in days they had gone.

The river filled in over her and moved half a mile away. In July 1987 David
Hawley found her with a magnetometer under a Kansas cornfield, 45 feet down.
His family and friends dug from November 1988 to February 1989, with a
100-ton crane and 20 pumps running day and night. The first thing out was a
rubber shoe. One digger really ate a pickle.

One mule was the only life lost: one plain sentence for the grown-ups, never
shown and never joked about.

**Differ between sources:** 130 or 150 aboard; the tree a walnut or a
sycamore (we say "a tree"); found in 1987 or 1988; the pumps' gallons.
**Estimated (ours):** hull form, weight, stability, cabin layout, deck
heights, the minute (5:15 PM), the river's depth (4.7 m), the hole, the lean,
where the trunk went in, how fast the river moved in which year, where the
treasures lay in her holds, and the shapes and colours of single things.
The museum in Kansas City closed at the end of November 2026, so nothing
tells a child to go there.

## Her evening

One new cause, `snag` (`lib/shipwreck/ships/snag.ts`): a whole tree, its roots
in the bed. She runs onto it at 5 mph; the trunk goes in through her planks and
up through her foredeck, drawn big: trunk, splinters, cargo washing about. She
settles on the bed with her decks out of the water. Three What ifs really
leave her afloat: slow ahead, round the snag, walls across her hold.

## The river moves

`lib/shipwreck/dig/years.ts`: from 1856 to 1987, seen through a cut in the
earth. Since 1.103 it starts with how she got stuck (one of the boys' own asks):
the hidden tree, her bow cut open as it goes through her, the river filling her
hold, the bottom. Then the sourced part of the mud (the next morning only her
chimneys and pilothouse showed, and the river took those in days), and then the
years, whose pace is ours: the screen says "We guessed!". A slider drags time
either way; once it has been touched the end waits for the button. It plays by
itself the first time after the page loads, can be skipped at any moment, and is
on a button ("Watch what happened") after that. Reduced motion shows it as still
pictures.

## The big dig

Its own screen (`components/shipwreck/dig/`), reached from the Games tab ("The
big dig") and from the end card and the rail, where other ships have the dive
("Dig her up!"). Nothing can be lost and nothing runs out.

1. **The field.** Walk a metal detector through the corn: beeps quicken, the
   ring goes from blue to red. She is somewhere else on every visit.
2. **The hole.** Drag the crane's bucket. Her wheel and deck go THUNK, the
   river's water comes in, three pumps to switch on.
3. **Her holds.** Two of three each visit: scoop the mud, knock a barrel and a
   crate open, wash what you find. Eight of twelve finds a visit, the ones not
   found yet first, never where they lay last time.

The twelve finds are her dive's (`dive/finds.ts`), saved in the same list, so
they are stickers and count like any other ship's. In another ship's story she
is dived to as they are.

## Decisions

- Dug up, she has no cabins or chimneys: the river had taken them. The game
  shows what was really found.
- Anyone who finds her digs with a hat on and no face, as in the rest.
- No kraken: a river boat on a real sad evening is not its place yet.
- No analytics of its own, as the beach has none.

## Sources

- https://www.1856.com/arabia-story
- https://www.1856.com/about-the-museum
- https://en.wikipedia.org/wiki/Arabia_(steamboat)
- https://en.wikipedia.org/wiki/Arabia_Steamboat_Museum
- https://www.americanheritage.com/treasure-ship
