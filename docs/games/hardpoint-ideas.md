# Hardpoint: what's next

Written 2026-12-15, after 0.42.0 and nothing half built. Ideas, not
promises: pick one, ship it, play it, then pick again.

The look is Blacklight (bright neon on black, never grey), the start stays
simple, and nothing nudges the player. See the specs in
`docs/superpowers/specs/2026-12-14-hardpoint-*-design.md`.

## Design, in the order I'd do it

1. **Tidy the Upgrades page.** It is the weakest screen left: long, wordy,
   with an oversized picture that gets cropped. Show your Walker or a mech
   wearing what you are about to buy, one line of text per upgrade, and the
   next thing you can afford first.
2. ~~Trophy parts in the Hangar.~~ Done in 0.43.
3. **A bigger next opponent on the result screen.** Their face and one line,
   so you want the next fight before you leave this one.

## Smaller ideas

- ~~Ejecting (0.37): other ways to go down.~~ Done in 0.53: fourteen
  (`components/hardpoint/cinema/falls/scenes.ts`). A new one is a function
  there and its id in `battle/falls.ts`; `window.__hardpoint.setFall(id)`
  plays it next.
- ~~The same for everything else that always played alike.~~ Done in
  0.55 to 0.57, all in `components/hardpoint/cinema/`: arrivals
  (`arrivals/scenes.ts`), wrecked mechs (`battle/impact/wrecks.ts`),
  rebuilds and trophies (`story/`), commanders' faces (`face/films.ts`) and
  promotions (`ranked/promotions.ts`). Each has a test hook (`setEntries`,
  `setWreck`, `showRebuilt`, `showTrophy`, `setGoodbye`). `cinema/deal.ts`
  deals them out so none repeats until all are seen.
- **Soundtrack (0.36):** a short sting in the winner's key when a Walker
  falls, and a theme of their own for the Warlord. Let Gentry hear any music
  change before it ships.
- **Best chain in rivals:** `Rival.bestChain` is saved, but nothing sets it
  and no line uses it.
- **Puzzles:** "survive their turn, then win" ones, which would give the
  Quiet's tricks more to do; an undo; more on the end of each arm.
- **Combo cards:** all 16 are in (0.38, 0.39). Only the leaders carry them;
  the lieutenants don't yet, and no puzzle uses one.
- **The recruit's rank screen** has a tall empty gap on a phone.

## Check on a real iPhone and iPad

Everything so far was checked in desktop Chromium only.

- Does the fire on a burning Walker, the effects canvas or the ejection
  stutter on an older iPad? Fewer particles is the first thing to try:
  `MAX_EMBERS` in `WalkerFire.tsx`, the `burst` counts and `MAX_DPR` for the
  ejection (`fallScene.ts`, `WalkerFall.tsx`).
- Does the music play, loop cleanly and stop when the app is put away? It
  used 6 to 11% of the audio budget on a Mac; not measured on a phone.
- Do the ejection's two new sounds (the rockets and the chute) sound right?
- Does the sideways phone layout clear the notch?
- Does sound play with the ring switch on silent (Settings, Play on silent)?

## Balance to watch

- The sharp commanders (General and up, Varga, Kessra) may be brutal. If so,
  raise the General's `noise` in `SHARPNESS` first.
- Rattlers against Overwatch was about 41 to 44%, under the 45 to 55% aimed
  for, when last simulated (0.22.4).
- Going first won only about 45% when last simulated (0.22).

## Cleaning up

- `e2e/hardpoint.spec.ts` is stale since 0.24 (it runs locally only, not in
  CI): it still expects the old title, the faction pick and the drills screen.
- `FactionPick.tsx` and `ProvingGrounds.tsx` are only reached by test hooks.
- The Hardpoint paragraph in `CLAUDE.md` still describes the faction pick on
  first launch and an old save schema.
