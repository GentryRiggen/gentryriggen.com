# Tide's Out 4.0: building a world

Read first: `docs/superpowers/specs/2026-12-31-tides-out-worlds-design.md`, the
play and feel rules in `docs/games/foundation.md`, `lib/tides-out/lands/types.ts`
(the contract), `place.ts`, `play.ts`, then `moon.ts` + `moonLevels.ts` and
`components/tides-out/engine/lands/moon.ts` + `moonBits.ts` as the example to beat.
`lib/tides-out/wonk/` is what the car can turn into (`Level.wonk`).

The players are six and eight. The eight-year-old hates anything babyish. Funny
things are modelled seriously, like a really good die-cast toy: confident shapes,
thick rounded edges, a strong outline. It must look like a place you want to be in.

## Your world

Replace the stub `lib/tides-out/lands/<id>/index.ts` (rules, words, levels; more
files beside it) and `components/tides-out/engine/lands/<id>/index.ts` (the look).

- **The place** (`Land.world`): about 300 across, with its own shape, sky, light and
  landmark you can see from anywhere. Arches 1 to 6 follow a path that is nice to
  drive (lights are drawn on the ground between them, in order, so keep the straight
  line between two arches clear), a door to "middle", a plinth, two or three jumps
  or bouncy things, one or two toy sets, and **one secret** that rewards poking
  about. Room to drive: about a dozen things in view, not forty.
- **Six levels.** The ideas in your task are a start: change any you can beat. No two
  alike, and none like a Moon or Kitchen level. At least two have their own `cam`
  (side-on, top-down, from the stand). `cam` is asked every frame: ease nothing
  yourself, allow for `tall`, and keep straight-down eyes a little off centre.
- `quick` is the gold time: about 15% slower than a good clean run.
- A golden gnome in each, in another place every time, a little off the quick way.
- `bot` so that the test can win it from any seed.
- Words: one line in, one or two punchlines, dry and warm, British, short. No
  numbers, no digits, nothing typed in. Every sentence `step` says is in `says`.
  The narrator never explains the trick.
- Nobody is hurt: things bounce, sulk, wave, get dizzy.
- Use the sounds there are (`r.noise`, ids in `components/tides-out/sounds.ts`). If
  one is badly missing, make it in a new file `components/tides-out/audio/<id>.ts`.

Touch nothing else, apart from one line to register a sound. If the shared code
stops you, make the smallest change and say so at the end. Don't write the
changelog, the version, voice clips or pictures: I do those.

## Working

- You are in your own git worktree, on the wrong commit. First:
  `git switch -c <your branch> feat/tides-out-levels`, then, if `node_modules` is
  missing, `cp -cR ~/.t3/worktrees/gentryriggen.com/tides-levels/node_modules .`
- This Mac kills some binaries (exit 137, sometimes without a word): use `node`,
  `npx --no-install <tool>`, `/usr/bin/python3`; never `npm run` or `python3`.
- Keep the Mac light: Gentry is working on it. One test file at a time with `-w 1`,
  `npx --no-install tsc --noEmit` a few times in all, no full suites, no builds.
  Start `npx --no-install next dev -p <your port>` only to look, and stop it after.
  One headless Chrome (`channel: "chrome"`, `--mute-audio`, `--use-angle=metal`);
  never WebKit; never play a sound.
- Do the work yourself in the foreground: no helpers, never end your turn waiting.
- Commit on your branch with `LEFTHOOK=0 git commit` after prettier and eslint on
  your files. Don't push or open a PR: I merge it.

## Looking

`scripts/tides-out-pictures.mjs` shows how: open `/tides-out`, wait for
`main[data-ready="true"]`, then `window.__tidesOut.land("<id>", "<id>-3")` and
`window.__tidesOut.engine()` (`stop()`, `tick(1/60)`, `stick`, `isTurbo`, `honk()`,
`shot(eye, at, fov)`). Keep your own script outside the repo. Look at the place and
at every level as the player sees it (1180x820, and 390x844 once), at the start, the
surprise and the finish. Be hard on it, fix it, look again: three rounds at least.
Play each level through with the stick, in real frames: can you tell in two seconds
what to do? Is it funny? If not, change it.

Copy good shots to `~/dev/code/personal/tides-out-shots/4.0/<id>-NN-name.jpg` as you
go and add a line to `captions.txt` there.

Keep Gentry posted: after each milestone or good picture run
`/usr/bin/python3 ~/.agents/skills/keep-me-posted/scripts/posted.py note tides-worlds --who "<your world>" --phase "Build" --pct N --say "one plain sentence"`
with `--pic FILE` for a picture.

## Done

`npx --no-install jest lib/tides-out/__tests__/lands.test.ts components/tides-out/__tests__/lands.test.ts -w 1 -t "<land name>"`
passes, tsc and eslint clean, committed. Finish with: branch, commit, a line for each
level (the idea, the surprise, bot time, gold time), shared files touched, pictures,
draw calls and triangles of the place (`engine().info`; stay under about 250 and
700k), and what you are least happy with.
