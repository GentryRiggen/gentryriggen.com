# Flamelings 2.2.0 — Comet Home (relight and bring back)

## Why

Gentry's 6-year-old lost a flameling and is sad. Today an ember is relit only
by feeding it 3 times (a hint line, no fun), and a pet that stays an ember 5
days goes to the Memory Grove for good with no way back. We want a cool,
can't-lose mini game that relights an ember **and** brings a Grove pet back.

## Goals

- A dramatic, joyful ~45 s mini game, "Comet Home", that always succeeds.
- Ember pets: a big "Relight!" button starts it; success relights the pet
  exactly like the 3rd relight feed does today. Feeding 3 times still works.
- Memory Grove pets: a "Bring back" button on each grave card starts it;
  success restores the pet to the shelf.

## Non-goals / anti-goals

- No timer, no fail state, no lives, no score shown as pass/fail. A sad
  6-year-old must always win.
- No reading needed to play (icons, motion, voice-free).
- No new analytics events or enum values (reuse `fl_state {to: "relit"}` and
  `fl_care {action: "relight"}` via the existing event pipeline).
- No change to how pets become embers or go out.

## The game (approved shape)

1. **The rise.** The ember (or the Grove candle's flame) lets out one tiny
   spark of life that floats up out of the fire into a big night sky. The
   child drags a finger anywhere; the spark eases toward the finger. The sky
   scrolls down as it climbs (parallax stars, distant hills dropping away).
   - **Stars** to collect: each makes the spark grow and brighten and
     lengthens its glowing trail (twinkle sound, little burst).
   - **Friendly puffy clouds** bounce it upward (boing).
   - **Rain clouds** only shrink it a bit (fizz + steam puff). Never out.
   - **Fireflies** sometimes join and swirl behind it.
   - Other flamelings on the shelf (if any) peek from the treeline at the
     start cheering ("Come back!" as an icon/emote bubble).
2. **The moon.** At the top a sleepy moon wakes, smiles and boops the spark:
   it turns into a blazing **comet** (big flare, sound sting).
3. **The dive.** The comet streaks down; the child steers it toward the
   campfire. Generous magnet: it always lands. **KABOOM**: firework burst,
   screen shake, logs blaze, the flameling pops out happy, confetti. More
   stars collected = bigger fireworks (only upside, never a "bad" ending).

Duration about 45 s (climb ~30 s, moon ~4 s, dive ~6 s, celebration).
Reduced motion: no screen shake, fewer particles, gentler scroll.

## Rules for the pet

- **Relight (ember):** same result as `feed()`'s relight branch (state alive,
  glow 40, fuel 50, joy 60, ash 0, sparks `SPARKS.relight`, 20 xp, events
  `state relit` + `care relight`). Factor that branch into a shared
  `relight(pet, now)` used by both. Only allowed while awake? No: the game
  can be played any time; the relit pet then follows normal sleep rules.
- **Bring back (Grove):** rebuild a Pet from the `Memorial` (id, name, look,
  worn, level, form, bornAt kept; xp 0 into that level; sparks 0, decor [],
  unlocked = starting unlocks + device collection; fresh online side, no
  friend code), alive with the same stats as a relight, and remove it from
  `memorial`. Blocked when the shelf already has `MAX_PETS` (button shows the
  shelf is full). Emits `state relit`.

## Approaches considered

- Tap-the-sparks into the ember (first proposal): simple, but Gentry asked
  for something much cooler.
- Rhythm/drum game: needs timing skill a sad 6-year-old may not have.
- **Comet Home flight (picked):** a story arc with a huge payoff, drag-only
  control, can't-lose.

## Build notes

- Drawn in SVG/DOM with a `requestAnimationFrame` loop like the other mini
  games, pause on hidden (`useVisibilityPause`), `SAFE_INSETS` on the
  full-screen layer, Safari 15 compat (lint enforces), Tailwind only, keyframes
  in `app/globals.css` (before the final Make Everyone Smile block, which must
  stay last).
- Sounds through the existing Flamelings sound system.
- Release: `FLAMELINGS_VERSION` 2.2.0 + changelog entry.
- Tests: unit tests for `relight` and `bringBack`, a component test that the
  game always finishes and calls `onDone`, an e2e step in
  `e2e/flamelings.spec.ts` (relight through the game, bring back from the
  Grove) via `window.__flamelings` test hooks (add a hook to finish/speed the
  game).
