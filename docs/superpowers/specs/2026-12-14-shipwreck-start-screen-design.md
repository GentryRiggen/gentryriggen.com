# Shipwreck: the start screen, redesigned (1.63)

Date: 2026-12-14. Players: Gentry's sons (6 and 8) on an iPad mini 6, often
in the home-screen app, sometimes on phones. The 6-year-old reads a little.
The goal: amazingly accessible for them, and for anyone.

## 1. Audit (1.62.0)

Screenshots `shipwreck-shots/start-screen/01–04`.

The title was one screen: the circling 3D ship, a top band (Line up, the
name, What's new, the grown-ups' line, Challenges, Stickers, My photos) and a
bottom dock (a sideways strip of 25 ship chips, then The real night, What
if?, the wreck button, the paint brush and Watch the movie).

What is wrong:

1. **25 ships in one sideways strip.** An upright iPad shows 7 of them, a
   phone 3½. The other 18–21 are off screen with no sign they exist (the
   scrollbar is hidden). Ships 26–40 make it worse with no layout change.
2. **Pictures too small to read.** Each chip's picture is 16–20 px tall, so
   the name carries it. "Empress of Ireland" is the widest chip; a
   non-reader can't tell the Olympic from the Titanic.
3. **Everything at once.** About 14 controls on one screen, of three
   different kinds: game modes (Challenges, Stickers, Photos, Line up),
   choosing a ship, and that ship's options (wreck, What if, paints,
   movie). Nothing groups them.
4. **Buried modes.** Ship crash, the boys' favourite ask, lives inside the
   wreck tray, behind the round wreck button. Line up is a small underlined
   link in the corner, as is What's new.
5. **Text-heavy top.** The grown-ups' line takes two lines over the ship on
   every screen, before anything a child can use.
6. **Unclear hierarchy.** Challenges and Stickers, the brightest things on
   screen, sit above the ship; Play sits below the ship strip.

What already works and stays: the circling, lit 3D ship (the payoff of
choosing one), the big Play pill, the round wreck and paint buttons and
their trays, and the 44 px+ targets.

## 2. Information architecture

Two steps on the title, one level deep:

```
Ships (home)                         Ship (her step)
├─ Last time: her picture  ───────►  ├─ ← Ships (back, focus returns)
├─ Ship crash · Challenges ·         ├─ her name, the grown-ups' line
│  Stickers · My photos · Line up    ├─ (the 3D ship, circling)
├─ jump chips: Ice · Crash · Storm · ├─ Play (The real night)
│  Fire · War · Sailing today        └─ What if? · wreck · paints · movie
└─ ship cards in those groups ─────►
```

- **Ships** is where the game opens. Every ship is a big picture card (her
  own `ShipPicture`, her short name), grouped by what happens in her story.
  The game modes are big icon-and-word tiles above the ships.
- **Her step** is the old title without the ship strip and the mode
  buttons: her 3D model circling, her name, the grown-ups' line, a big Play,
  and her options (What if?, the wreck button with its tray, the paint
  brush, the movie). These are the round buttons and trays that already
  work.
- Back from a run, the What if? editor or the end card goes to **her step**,
  so "again" is one tap. Back from Challenges, Stickers, Line up and the
  photo album goes to **Ships**.

### Groups (generated from the ship data)

A ship's group comes from the cause of her default story
(`getShip(defaultWreckOf(id)).cause`), except ships in `SAILING_TODAY`. The
mapping is a `Record<cause, group>`, so a new cause fails to compile until
it is placed. Order: Ice, Crash, Storm, Fire, War, Sailing today (the
Titanic first).

| Group         | Icon      | Causes                         | Ships today                                                                |
| ------------- | --------- | ------------------------------ | -------------------------------------------------------------------------- |
| Ice           | iceberg   | iceberg, crushed               | Titanic, Endurance                                                         |
| Crash         | collision | collision, rocks               | Olympic, Empress, Storstad, Concordia, Heritage, Asphalt, Doria, Stockholm |
| Storm         | storm     | storm, wave, gust              | Fitzgerald, Poseidon, Mary, Vasa                                           |
| Fire          | fire      | fire, adrift                   | Triumph, Normandie, Elizabeth                                              |
| War           | torpedo   | torpedo, mine, bomb, airstrike | Lusitania, Carpathia, Britannic, Arizona, Lexington                        |
| Sailing today | afloat    | (in `SAILING_TODAY`)           | Icon, Legend, Wonder                                                       |

Groups are **headed sections, not filters**: every ship stays on the page,
so nothing is ever hidden behind a chip a child forgot they tapped. The
chips at the top jump to a section.

### Ship crash from Ships

The Ship crash tile turns ram mode on for the ship chosen last (as the
wreck tray's Ship crash card does), opens her step and opens the wreck tray
at the row of ships to bump into her. The wreck tray keeps its Ship crash
card.

### Last time

When the save has a chosen ship (`save.ship`), the first tile is her
picture, "Last time". One tap opens her step. No new storage: the save
already keeps the last chosen ship.

## 3. Layout per breakpoint

Ships is one vertical scroll over the dimmed scene; the header (the name,
What's new) and the jump chips stay pinned.

| Size                               | Mode tiles                       | Ship cards              |
| ---------------------------------- | -------------------------------- | ----------------------- |
| Phone portrait 390×844             | 3 per row, icon over word        | 2 columns               |
| Phone landscape 844×390 (`short:`) | one row, icon beside word, 48 px | 4 columns               |
| iPad portrait 744×1133             | one row of up to 6               | 3 columns               |
| iPad landscape 1133×744            | one row                          | 4 columns (5 from `xl`) |

Cards are at least 88 px tall (the picture 40–48 px tall over the name).
The grid is centred and capped at 72 rem wide. Split view at a third of the
iPad (320 px) is the phone layout. Every pinned bar pads by the safe area
(`SAFE_TOP`, `SAFE_SIDES`, `SAFE_BOTTOM`).

Her step keeps the old layout, minus the strip: the top band (← Ships, her
name, the grown-ups' line) and the bottom dock (Play, What if?, wreck,
paints, movie).

## 4. Interactions

- Tap a ship card: she is chosen (the 3D ship changes to her), her step
  opens, focus goes to her name.
- ← Ships: back to Ships, focus on her card, scrolled into view.
- A jump chip: scrolls that section to the top under the pinned bar
  (`scrollIntoView({ block: "start" })`; the site scrolls smoothly, and
  instantly when the device asks for reduced motion).
- No carousels, no swipes to find ships, no auto-scrolling, no timers.
- No pulses or nudges. "New!" on the Ship crash tile is a still badge until
  a ship crash has been played (as before).

## 5. Accessibility rules

- Targets: ship cards ≥ 88 px tall, mode tiles ≥ 80 px (48 px on a short
  screen), chips and the back button ≥ 48 px. Everything ≥ 44 pt.
- Text plus icon on every control: each tile has its icon and its word;
  each card has her picture and her name; each section heading has its icon
  and word. Nothing depends on colour alone (the last-time card says "Last
  time"; a made-up ship has the film icon; a ship sailing today says so).
- Contrast: dark text on the bright tiles (amber-300, pink-400, orange-300),
  white or slate-100 on slate-900/950 panels. All AA.
- Semantics: Ships is a `nav` of tiles, the chips a `nav` labelled "Jump to
  a group", each group a `section` with an `h2`; ship cards are buttons with
  a full spoken label ("Ship: Titanic, 1912, 269 metres long"); every
  tile's spoken label starts with its visible word (Voice Control). Each
  step has one `h1` ("Shipwreck" on Ships, her name on her step; only one
  step shows at a time), and her name takes focus when her step opens.
- Focus order follows the screen. Focus returns to her card on the way back
  and to the tile that opened Challenges, Stickers, Line up or the album.
- Keyboard: every control is a native button or link; Tab and Enter reach
  everything.
- Reduced motion: no new motion (jumps are instant with reduced motion;
  `active:scale-95` stays, as everywhere in the game).
- Zoom and larger text: sizes in rem, cards grow with their text, names may
  wrap, the page scrolls vertically, never sideways.
- Safari 15: no APIs newer than 15.0 (`scrollIntoView` without smooth, no
  `:has`, no container queries).

## 6. Alternatives rejected

- **Filters instead of sections.** Fewer cards at once, but a filtered list
  hides ships, and a child who can't read the active chip loses them.
  Sections keep all of them in reach, chunked into groups of 2–8.
- **A carousel of big cards.** Pretty, but it shows one or three ships at a
  time and hides the rest; discoverability is what is broken today.
- **Keep one screen, make the strip a grid.** 25+ cards over the 3D ship
  cover the thing the child just chose. Two steps let each be calm.
- **Opening on her step (the last ship) with Ships one tap away.** It saves
  a tap for "again", but "Last time" gets that back, and opening on the
  ships says at once what the game is.
- **Groups by era or size.** Children don't think in decades. "What
  happens to her" is the game's own question and has a picture already
  (the wreck icons).
- **A favourites row.** It needs new storage and a way to mark one (a
  second gesture on a card). "Last time" covers the common case with none.

## 7. Analytics

None new.
