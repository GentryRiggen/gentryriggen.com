# Hardpoint: what's next

Written 2026-12-15, with 0.37.0 live and nothing half built. Ideas, not
promises: pick one, ship it, play it, then pick again.

The look is Blacklight (bright neon on black, never grey), the start stays
simple, and nothing nudges the player. See the specs in
`docs/superpowers/specs/2026-12-14-hardpoint-*-design.md`.

## Design, in the order I'd do it

1. **Tidy the Upgrades page.** It is the weakest screen left: long, wordy,
   with an oversized picture that gets cropped. Show your Walker or a mech
   wearing what you are about to buy, one line of text per upgrade, and the
   next thing you can afford first.
2. **The Hangar.** Customize your Walker: parts, paint and its name. Looks
   only, never power, and it is one Walker for good. Opens at Corporal, dimmed
   on the path before then.
   - Five slots; tap a part and it goes on at once. Parts you don't have say
     how to get them ("Beat Rook"), so each commander is worth a trophy.
   - The name is 16 characters at most, stays on the device and never goes to
     analytics.
   - Needs a save migration and new pictures. The spec is the Trophies and
     Hangar parts of `2026-12-14-hardpoint-walkers-design.md`; its version
     numbers are out of date.
   - Decide first: pictures for every mix of parts add up fast. Either layer
     transparent part pictures over one Walker, or keep the choices few.
3. **A bigger next opponent on the result screen.** Their face and one line,
   so you want the next fight before you leave this one.

## Smaller ideas

- **Ejecting (0.37):** a different line from a commander you beat last time
  ("not the chute again"), or a Warlord who goes down in a bigger way.
- **Soundtrack (0.36):** a short sting in the winner's key when a Walker
  falls, and a theme of their own for the Warlord. Let Gentry hear any music
  change before it ships.
- **Best chain in rivals:** `Rival.bestChain` is saved, but nothing sets it
  and no line uses it.
- **Puzzles:** "survive their turn, then win" ones, which would give the
  Quiet's tricks more to do; an undo; more on the end of each arm.
- **Combo cards:** 16 are designed and waiting for Gentry to cross out the
  ones that don't appeal (`2026-12-14-hardpoint-combo-cards-design.md`).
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
