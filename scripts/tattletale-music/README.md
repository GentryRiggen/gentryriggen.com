# Tattletale's music

The tune ("Tattletale") and everything the band plays were written for the game
as plain data in `components/tattletale/audio/music/`. It is played live from
short recordings of real instruments, packed by `kit.mjs` into
`public/tattletale-music/band-1.m4a`.

## Where the recordings come from

All five sets are public domain (CC0 1.0, no credit needed; here it is anyway):

| Set                                                                                  | Used for                                                                    |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), Versilian Studios | muted trumpet, clarinet, plucked and trembling strings, and some percussion |
| [Versilian Community Sample Library](https://github.com/sgossner/VCSL)               | vibraphone, xylophone, glockenspiel, and some percussion                    |
| [Sneaky Bass](https://github.com/sfzinstruments/karoryfer.sneakybass), Karoryfer     | plucked bass                                                                |
| [Swirly Drums](https://github.com/sfzinstruments/karoryfer.swirly-drums), Karoryfer  | brushes and drums                                                           |
| [Body percussion](https://github.com/sfzinstruments/body_percussion)                 | snaps and claps                                                             |

Only add recordings that are just as clearly CC0, and list them here.

## Changing it

- `node scripts/tattletale-music/kit.mjs [cache folder]` downloads the
  originals, trims and tunes them, and writes the pack and `kit.json`. Raise
  its `VERSION` when the sounds change: the pack is cached for a year.
- `node scripts/tattletale-music/listen.mjs <folder>` plays the title, a whole
  round and a chase through the game's own band into .m4a files.
- The rules the music must keep are in `components/tattletale/audio/__tests__/`.
