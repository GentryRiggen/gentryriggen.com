# Hardpoint: Blacklight (the new look)

> **Status: superseded** (2026-12-18) by the Reset, `2026-12-18-hardpoint-reset-look-design.md` (0.66.0): landscapes, smoked glass and faction colour as light. The paint and art sections below still describe the Walker and card art until the sleek Walkers replace it.

Approved by Gentry on 2026-12-14 from renders ("Yep blacklight. Make it happen").
Renders: `~/dev/code/personal/hardpoint-shots/look/` (01 directions, 02 boarding
video, 03 cast, 04 title, battle and cards). Match them.

**0.46.0: matte, with paint.** Gentry found the gloss "a little too glossy" and
asked for chalky 90s blacklight, laser tag and splatter paint. The sections
below say how it looks now; renders in `hardpoint-shots/chalk/`.

## Why

The game reads as a cartoon. He wants it serious, sleek and modern, still
playful: 90s Batman. Colour is never muted: bright, neon, fluorescent, and used
sparingly.

## Approaches

1. **Blacklight (picked):** fluorescent light on black. Gloss and a wet floor
   until 0.46.0; since then matte bodies splashed with glowing paint.
2. Titanium: brushed metal, cold light. Its low shot of you on foot is kept for
   boss fights.
3. Split: two machines sharing one face.

## Rules

- **Black first.** Screens are black. Nothing is tinted, no gradients on
  panels, no stripes, no hazard tape, no drop-shadowed "3D" buttons.
- **One neon per faction**, used for edges, numbers, hull bars and the primary
  button, never for large fills (the primary button is the one exception).
- **No outlines** round art. Light draws the shape.
- White does the rest: names, headings, body text in soft white.
- Sharp corners: 4px on cards and panels, 2px on buttons. No pills.
- Sentence case. No all-caps labels except the HARDPOINT wordmark.
- Still no nudges: nothing pulses or glows to ask for a tap.

| Token     | Value     | Use                           |
| --------- | --------- | ----------------------------- |
| ground    | `#000000` | every screen                  |
| panel     | `#08090c` | sheets, cards, rows           |
| raised    | `#12151b` | pressed, selected, empty bars |
| line      | `#262b33` | 1px borders, dividers         |
| ink       | `#eef2f7` | text                          |
| muted     | `#98a2b0` | secondary text                |
| brass     | `#e4ff1a` | Brass Legion                  |
| rattlers  | `#ff2e9f` | Red Rattlers                  |
| quiet     | `#9b5cff` | The Quiet                     |
| overwatch | `#12e2ff` | Overwatch                     |
| neutral   | `#dfe6f2` | neutral cards                 |
| danger    | `#ff3b1f` | Kessra, damage, losing        |

`--hp-neon` is the colour of the faction you play now (Brass yellow before you
have one), set on the game's root. The primary button is a flat `--hp-neon`
fill with black text. In a battle each side uses its own faction's neon.

**Type:** Saira Extra Condensed (600, 700, 800) for names, numbers, headings and
buttons; Saira (400, 500, 600) for body text. Both from `next/font/google`.

## The paint (0.46.0)

- **Matte.** No gloss, no reflections, no wet floor. One lamp, violet shade, a
  dry brush of light along hard edges, like a painted miniature.
- **A rich body opposite the paint**, never plain grey or black: plum under
  Overwatch's cyan (Gentry's favourite: "like a pop tart", leave it alone),
  wine under Brass yellow, navy under Rattler pink, petrol under the Quiet's
  purple. `BODY` in `paint.js`.
- **The paint is thrown, not trimmed on**: a few big splats with drips and
  fine spray, most of the body bare. It is the only thing that glows, with a
  second deeper colour where it thins (`BLEED`).
- **Faces:** one splash across a cheek, never over the eyes or mouth.
- **People look like people**: real proportions, cloth that folds, hands, a
  jaw and a mouth you can see. Never tubes, ball joints or a bag for a head.
- **The board stays calm**: walls and floor almost black, the Walkers dimmed,
  so the cards are the brightest thing on it.
- Each side's colour comes with its own emblem and shape, never colour alone.
- Danger is a hot orange red, apart from Rattler pink.
- **A wreck** is its old paint flaking off deep red rust.
- Two more styles are built for later: `brush` strokes and `lights` only.
- **Trophies** are working machinery with depth from every side, never a flat
  sheet, and they move when they are live.

## Art

Modelled and painted in three.js by `scripts/hardpoint-art/`, shipped as WebP in
`public/hardpoint/art/<ART_VERSION>/`; a changed picture means a new folder number
(`components/hardpoint/art/art.ts`). The renderer is
`components/hardpoint/hangar/models/paint.js`: `paintModel` gives a built model
its painted material (baked to the model, so it stays put in any pose) and
`makePainter` draws it with its glow. The Hangar uses the same two live.

| File                                   | What                                          |
| -------------------------------------- | --------------------------------------------- |
| `unit-<unitId>.webp`                   | card art, 480 square, opaque, faces right     |
| `unit-<unitId>--<paintId>.webp`        | the same in a paint from the tree or prestige |
| `order-<orderId>.webp`                 | order art, 480 square, opaque                 |
| `face-<commanderId>-<expression>.webp` | portraits, 480x600, opaque                    |
| `title-<factionId>.webp`               | the title's Walker and pilot, 1170x2532       |
| `title-wide-<factionId>.webp`          | the same for a wide screen, 2048x1536         |
| `stage-...webp`, `pilot-...webp`       | the matchup screen                            |

## Screens

- **Cards:** 1px faction-neon border on black, art to the edges, cost top left in
  neon, name beside it in white, attack bottom left in white, hull bottom right
  in neon. Reach, tags, LEGS, CLOAKED, the waking clock and the Arsenal mark all
  stay, restyled small and quiet. Card backs: black with the faction emblem in
  neon line.
- **Battle:** black board, empty slots a faint 1px line, one thin white light
  between the sides. Hull is a name, a big number and a thin glowing bar. Power is
  a row of thin lit segments.
- **Title:** the Walker full-bleed, the wordmark, Play.
- **Everything else** (ranks, path, decks, tree, gear, results): same tokens.

## Releases

1. **0.26.0 Blacklight:** all of the above, and the matchup screen with both
   pilots boarding.
2. **0.27.0 Meet your Walker:** story, the wreck and its rebuilt stages.
3. **0.28.0 Walkers on the field**, then **0.29.0 the Hangar**
   (`2026-12-14-hardpoint-walkers-design.md`, redrawn in this look; one pilot a
   side, not a crew).
