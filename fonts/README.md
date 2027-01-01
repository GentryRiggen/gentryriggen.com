# Fonts

The site's web fonts, shipped with it and loaded through `next/font/local`, so
neither a build nor the dev server fetches anything from Google Fonts (CI's
smoke test failed whenever that fetch did).

Each file is the Google Fonts latin subset (`unicode-range` U+0000-00FF and the
usual latin extras), as `fonts.googleapis.com/css2` serves it to a current
Chrome:

| File                                              | Family                                    | Weights            | Used by            |
| ------------------------------------------------- | ----------------------------------------- | ------------------ | ------------------ |
| `inter-latin.woff2`                               | Inter                                     | 100–900 (variable) | `app/layout.tsx`   |
| `londrina-solid-900-latin.woff2`                  | Londrina Solid                            | 900                | Bug Safari         |
| `patrick-hand-latin.woff2`                        | Patrick Hand                              | 400                | Bug Safari         |
| `saira-latin.woff2`                               | Saira                                     | 300–600 (variable) | Hardpoint body     |
| `saira-extra-condensed-{600,700,800}-latin.woff2` | Saira Extra Condensed                     | 600, 700, 800      | Hardpoint display  |
| `lexend-latin.woff2`                              | Lexend (made to be easy to read)          | 400–800 (variable) | Dunno display      |
| `andika-{400,700}-latin.woff2`                    | Andika (made for people learning to read) | 400, 700           | Dunno reading      |
| `shrikhand-latin.woff2`                           | Shrikhand                                 | 400                | Tide's Out display |
| `rubik-latin.woff2`                               | Rubik                                     | 400–900 (variable) | Tide's Out text    |
| `league-gothic-latin.woff2`                       | League Gothic                             | 400                | Floodgate display  |
| `cabin-condensed-{600,700}-latin.woff2`           | Cabin Condensed                           | 600, 700           | Floodgate text     |
| `fraunces-{600,900}-latin.woff2`                  | Fraunces (soft and wonky at 900)          | 600, 900           | Tattletale         |

All are under the SIL Open Font License 1.1 (https://openfontlicense.org).
To add a weight or a family, download its latin woff2 the same way and point a
`localFont` call at it.
