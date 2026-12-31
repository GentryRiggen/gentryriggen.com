# Tide's Out 2.0: how to build its models

Tide's Out is a beach buggy game on the drained sea bed (three.js, geometry
only, no textures, no downloaded or generated art). 2.0 makes it an open world
with 20 cars and a deep garage. The design is
`docs/superpowers/specs/2026-12-30-tides-out-open-world-design.md`.

The players are six and eight. The eight year old hates anything babyish: funny
is good, cute-for-toddlers is not. Think of a really good die-cast toy or a film
prop: confident shapes, thick rounded edges, real details where the eye rests
(grilles, hinges, stitching, rivets), a strong outline from behind, because the
camera sits behind and above.

## Working

- You are in your own git worktree, which may start from the wrong commit. First:
  `git switch -c <your branch> feat/tides-out-open-world`. If `node_modules` is
  missing: `cp -cR ~/.t3/worktrees/gentryriggen.com/buggy/node_modules .`
- This Mac kills some binaries (exit 137): use `npx --no-install <tool>` or
  `node`, never `npm run`; `/usr/bin/python3`; commit with
  `LEFTHOOK=0 git commit` after running prettier, eslint and `tsc --noEmit`
  yourself. Don't work around the Mac's protection in any other way.
- Never play sound, never open WebKit. Never push, never open a PR. Commit on
  your branch; I merge it.
- Touch only the files your task names (and new files beside them).
- Do the work yourself, in the foreground: no helpers, no background jobs.

## Contracts

- `lib/tides-out/cars.ts`: the ids. `components/tides-out/engine/cars/spec.ts`:
  a car and the PAINT colours. `engine/parts/spec.ts`, `engine/toys/spec.ts`.
- Build with `Sculpt` and friends in `components/tides-out/engine/models/kit.ts`
  (read it first) and `Painter` (`components/shipwreck/bath/paint.ts`), and look
  at `engine/models/{drivers,items,rivals,toppers}.ts` and `engine/buggy.ts` for
  the level of finish wanted.
- One merged geometry for `body` and at most one for `glow`, with only
  `position`, `normal`, `color`. No side effects at import. No Math.random:
  use `dice(seed)`.
- PAINT colours must reach the geometry exactly: no tint, no worn edges, no
  shading on a painted part (shape does the work). Everything else keeps its own
  colour, and may be shaded.
- Safari 15.0: no `.at()`, `Object.hasOwn`, `structuredClone`, `findLast`.

## Looking

`node scripts/tides-out-model-shots.mjs /abs/out.png car:bus` (kinds: `car`,
`wheel`, `back`, `nose`, `who`, `toy`, `fun`; `car` alone draws all of them;
`--size 700`, `--views 1`, `--cols 3`, `--eye x,y,z --look x,y,z`). It prints
triangles and the bounding box. Read the picture with the Read tool, be hard on
it, fix it, look again. At least three rounds for each model: from behind and
above first, that's what the player sees. No parts floating, sunk into each
other, inside out, or flickering (z-fighting).

## Done

Every model finished and looked at; `npx --no-install tsc --noEmit`, eslint and
prettier clean on your files;
`npx --no-install jest tides-out/engine/models -w 2` passes; committed. Finish
with: branch, commit, a table of id and triangles, the path of a contact sheet
of all of it, and anything you were not happy with.
