# Shipwreck: the Queen Anne's Revenge (1.88.0)

Blackbeard's ship, picked by Gentry's sons from a concept picture: fire the
cannons, crunch into the sandbar, dive for treasure.

## What is known, and what is ours

The ship file (`lib/shipwreck/ships/revenge.ts`) lists every number with its
source. In short: _La Concorde_, a slave ship of Nantes, was taken by
Blackbeard near Martinique in November 1717 and ran aground on the bar at
Topsail (now Beaufort) Inlet, North Carolina, in June 1718. Everybody got off;
he left with the treasure in the sloop Adventure. The wreck was found on 21
November 1996 in about 7 m of water; 30 cannons have been counted.

Estimated (ours): her exact size inside Moore's range, her hull form, weight
and stability, how her guns stood, the hour, wind, speed and tide, the bar's
shape, which way she leaned, that a mast fell, her colours and her flag. Her
flag was never drawn: ours is a plain skull on black, and Help says so.

## The wreck

One new cause, `sandbar` (`lib/shipwreck/ships/sandbar.ts`): the bar is a real
rise of the sea floor. She comes in at 6 knots, ploughs 7 m up the sand, her
seams open with the energy she must lose, her foremast falls, the current
swings her off at five minutes and she settles in the shallows, leaning to
port, masts showing. Three What ifs really leave her afloat: high tide, coming
in slowly, steering clear.

## The cannons

`lib/shipwreck/cannons/` (pure: which gun fires when, the balls, the barrels)
and `components/shipwreck/scene/revenge/`. A toy, never a goal. Blanks only
whenever anybody is about; the only targets are barrels. Under three flashes a
second; reduced motion has no flash, recoil or shake.

## The dive

Six real finds (`cannon`, `book`, `anchor`, `bell`, `gold`, `plate`) and one
pretend chest (`TREASURE_ID`): badged "Just pretend!", never counted, never
saved, no sticker. Archaeologists found grains of gold, not a chest.

She had been a slave ship. The grown-ups' line says so in one plain sentence.

## Sources

- https://qaronline.org/spring-2011-expedition-summary/open
- https://qaronline.org/bronze-bell-recovered-upon-discovery-shipwreck-31cr314-queen-annes-revenge-site/open
- https://qaronline.org/biological-data-files-shipwreck-beaufort-inlet-north-carolina/open
- https://www.qaronline.org/
- https://en.wikipedia.org/wiki/Queen_Anne%27s_Revenge
- https://www.scubadiving.com/travel/south/queen-annes-revenge

Not on the web, or read through the pages above: D. Moore, Tributaries 11
(2001); J. Ducoin's 2001 report on La Concorde; D. Herriot's deposition in
The Tryals of Major Stede Bonnet (1719); NC highway marker C-86; NOAA station
8656483 for the tide.
