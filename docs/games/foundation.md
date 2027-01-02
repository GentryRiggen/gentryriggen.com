# Game foundation

What every game on this site must get right, learned the hard way by Ship
Builder, Plane Builder, Planet Smasher and two retired games, Ever Onward and
Flamelings (`learnings.md`). The code is
in `lib/game-kit/`, `components/game-kit/` and `components/game-audio/`. **New
games start from the game kit** (see `.claude/skills/new-game`), and every game
change is reviewed against this list (`.claude/skills/game-release-review`).

Our players are children on iPads and phones, often on older iPads, often as a
home-screen app. When in doubt, test on that.

Commit references are `git show <sha>`.

## iOS home-screen app

- [ ] **Page metadata from `gameMetadata()`** (`lib/game-kit/metadata.ts`): its
      own manifest (only this route links it), `appleWebApp` capable, the legacy
      `apple-mobile-web-app-capable` tag (older iOS only reads that), a versioned
      apple icon, `viewportFit: "cover"`, no zoom.
- [ ] **Status bar: `"black"` (opaque) unless nothing is pinned to the top.**
      `"black-translucent"` runs the page under the bar and iOS blurs the top of
      it, which smeared Ever Onward's pinned HUD (59beb3fc, 9d18bc5f).
- [ ] **A fixed `theme-color` for the game**, in `lib/theme/themeScript.ts`
      (`fixedThemeColor` and the inline script). iOS tints the top of the app with
      the root layout's light/dark colour otherwise: a pale haze over a dark game
      (0034ee4c).
- [ ] **Versioned icon names** (`apple-touch-icon-v1.png`; bump `iconVersion`
      with the file). iOS and Safari keep an icon by URL (59b9b2f0). A page cannot
      override a layout-level `<link rel="apple-touch-icon">`, so none lives there.
- [ ] **Manifest** `public/<slug>.webmanifest` with `scope`/`start_url`
      `/<slug>`, standalone, 192, 512 and a maskable 512 icon, rendered by a
      script (`scripts/<slug>-icons.mjs`).
- [ ] No service worker unless the game needs offline play. Without one, updates
      come from version polling (below).
- [ ] **A game that plays offline uses the kit's worker, never a hand-written
      one.** Add the game to `GENERATED_GAME_WORKERS`
      (`lib/game-kit/serviceWorker/generate.ts`: slug, title, non-hashed asset
      folders and files such as `/<slug>-icons/` and `/<slug>.webmanifest`), run
      `npx tsx scripts/generate-game-sw.ts` to write `public/<slug>-sw.js` from
      `lib/game-kit/serviceWorker/template.sw.txt` (edit the template, never the
      output; a drift test fails if they differ), call `useGameServiceWorker(slug)`
      in the root and pass `serviceWorker: true` to `useGameUpdate` so "update
      ready" still works. Policy: navigations network-first with a 3 s timeout then
      cache; `/_next/static/` cache-first; only ok, same-origin, non-redirected
      responses cached; `version.json` never cached; old caches pruned;
      `CACHE_URLS` and `SKIP_WAITING` messages. The hook registers in production
      only and skips the e2e build unless the page has `?offline`.
- [ ] Offline e2e like `e2e/shipwreck-offline.spec.ts`: load online, go offline,
      reload, play, and check the save persists. Network-only features show a
      calm offline state and recover on retry.
- [ ] `firebase.json` also needs `no-cache` for `/<slug>-sw.js`.

## Safe areas (notch, home bar)

- [ ] Every `fixed inset-0` overlay and every bar pinned to the top or bottom
      pads with `SAFE_INSETS` / `SAFE_TOP` / `SAFE_BOTTOM` / `SAFE_SIDES`
      (`lib/game-kit/safeArea.ts`). The page runs edge to edge, so otherwise the
      buttons sit under the clock (the Ever Onward intro films did).
- [ ] Add the game's folder to `GAME_DIRS` in
      `lib/game-kit/__tests__/safeAreaGuard.test.ts`: the test fails on any
      unpadded overlay. Mark a layer that holds nothing touchable with a
      `safe-area-ok: why` comment.
- [ ] Check landscape too: the notch moves to the side.

## Touch and iOS quirks

- [ ] **`<GameShell>`** (`components/game-kit/GameShell.tsx`) as the root: `100dvh`
      (no Safari-toolbar gap), `overscroll-none`, `touch-manipulation` (no double-tap
      zoom, no 300 ms delay), `select-none`, `[-webkit-touch-callout:none]` (the
      long-press callout and selection cancelled a hold, 6bba51d1), no tap highlight.
- [ ] **Pinch zoom is blocked in script**, not only in the viewport: iOS ignores
      `user-scalable=no`. GameShell does it (`useBlockPinchZoom`); pass `allowZoom`
      for a viewer that needs it.
- [ ] Targets at least 64 px for a young child (44 px minimum anywhere). Icon-first.
- [ ] No horizontal page scroll at 744 px (iPad mini portrait), 1133 px (landscape)
      and 390 px (phone). Test all three.
- [ ] Never rely on hover. Never rely on a drag that an iOS edge gesture steals.

## Audio

- [ ] **Use `useResilientAudio()` / `createResilientAudioContext()`**
      (`components/game-audio/`). It carries what Ever Onward learned (15d23605,
      d7542e7e): unlock on `touchend`/`click` (iOS counts only those); set the audio
      session **before** creating the context (`"ambient"` by default, so a
      podcast or music keeps playing; `"playback"` plays on silent but pauses
      others); suspend on hidden, resume on visible and `pageshow`; detect a dead
      context (`"interrupted"` state, or "running" with a frozen clock after the
      app switcher) and rebuild it on the next gesture. iOS is often just slow
      to hand the sound back, so "broken" is never final: it heals by itself once
      the clock moves. The session follows the shared "Play on silent" setting
      (`playOnSilent`, off by default). A game with its own default passes
      `session` as a function, read at every build (Hardpoint: `hardpointOnSilent`,
      on by default, in `components/hardpoint/audio/onSilent.ts`), applies it on
      mount and calls `applyAudioSession()` on unmount, so the next game never
      inherits its session. A page with a sound button that means "heard, even on
      silent" starts off on an iPhone and passes `isWanted`, so nothing touches
      the player's music until they turn it on (the console: `consoleSound.ts`).
- [ ] **Never an `<audio>` element for effects or speech.** It takes over Now
      Playing and pauses the player's podcast (4c8ac886). Web Audio only.
- [ ] Synthesize with `components/game-audio/primitives.ts` (`tone`, `noise`), keep
      every voice short and well below 0.2 gain, rate-limit repeats.
- [ ] A big on/off toggle (`createChannelSettings`); nothing sounds before the
      first tap; reduced motion softens the mix (`softnessGain`).
- [ ] Voices play through `audio.engine()`, never a cached engine: a rebuild
      replaces it.

## Updates and offline

- [ ] **`useGameUpdate(slug, { saveNow, version })`** plus `<UpdatePill>`, the
      one update mechanism of every game: polls `/<slug>/version.json` every
      60 s **while visible** (an idle iPad fires no visibility events, 846091b7)
      and shows the card only when the deployed `version` differs from the
      page's own `<GAME>_VERSION`. Every deploy changes the site-wide build id,
      so it is never compared: a release of one game must not prompt the
      others. A new service worker alone never shows the card either (the tap
      only lets a waiting one take over). It recovers from a stale chunk after
      any deploy, and reloads only when the player taps.
      `lib/game-kit/__tests__/gameUpdates.test.ts` checks every game in `GAMES`
      wires its own constant. `<UpdatePill>` is the shared update
      card (a dark glass card with a headline, a "progress is saved" line,
      Later and a big Update now): a game sets only its position, its
      `accentClassName` colours and, if it likes, its `title`.
- [ ] `app/<slug>/version.json/route.ts` is two lines with `versionRoute()`
      (`export const dynamic = "force-static"` must stay literal in the file).
- [ ] **`firebase.json` headers**: `no-cache` for `/<slug>`, `.html`,
      `/<slug>/versions`(+`.html`), `/<slug>.webmanifest`, `/<slug>/version.json`
      and `/<slug>-icons/**`. Order matters: the generic year-long image rule comes
      first and the specific rules after it, or `**/*.png` wins (59b9b2f0).
- [ ] If the game has a service worker, it never caches `version.json`.

## Compatibility (older iPads)

- [ ] Target **Safari 15.0**. ESLint bans `Object.hasOwn`, `structuredClone`,
      `.at()`, `.findLast()`, `.findLastIndex()`, `.toSorted()`, `.toReversed()`,
      `.toSpliced()`, `Object.groupBy`, `Promise.withResolvers`,
      `requestIdleCallback` and friends in shipped code. Use `hasOwn`, `at`,
      `findLast`, `sorted` from `lib/game-kit/compat.ts`, or a plain loop.
- [ ] `matchMedia().addEventListener` is missing before Safari 14: use
      `usePrefersReducedMotion`, which falls back to `addListener`.
- [ ] `crypto.randomUUID` needs a fallback (Safari 15.4 on insecure contexts, none
      before): see `lib/ship-builder/model/ids.ts`.
- [ ] Do not trust a feature check you have not run on an old iPad or an old
      WebKit: say so in the PR if you could not.

## Saves and multiple tabs

- [ ] **A versioned save key** (`<slug>:v1`), validated on load, never throwing.
- [ ] **Salvage, do not wipe**: an unknown id from a newer build is dropped or
      defaulted, only an unreadable entry is skipped, and the original is backed
      up first (timestamped slots, keep three). If a read or a backup fails, never
      overwrite the main key (`lib/hardpoint/save.ts`).
- [ ] **One writing tab**: a localStorage heartbeat lock, re-read before every
      write, adopt other tabs' saves on the `storage` event, "open in another
      tab" screen with "Play here" (`lib/hardpoint/tabLock.ts`). Without it two
      tabs overwrite each other. Copy that pattern for any save that matters.
- [ ] Persist on `visibilitychange` hidden **and** `pagehide`
      (`useVisibilityPause({ onPersist })`): iOS may not run a later handler.
- [ ] Simple settings: `createStoredSetting` (cross-tab, throws-safe).

## Play rules

What makes these games good to play, for every game where it fits. A rule that
does not fit a game (danger in a quiz) is skipped, not forced. How each game does
today: `play-scorecard.md`. They are design judgement, drawn from our own
playtests and [20 mechanic cards by @gognaa](https://x.com/gognaa/status/2137959034422776174),
not proven numbers: tune by watching somebody play. What the retired games taught,
and how the cards held up: `learnings.md`.

- [ ] **1. The goal is clear.** At any moment a new player can tell what they are
      trying to do and what it leads to, without reading a paragraph.
- [ ] **2. Danger shows before it hits**, by sight or sound, with time to react.
      Each danger has its own sign.
- [ ] **3. Trying again is almost instant.** One tap from the end of a try to the
      next one, and no wait that can't be skipped.
- [ ] **4. After a miss, show real progress**: how far, the best so far, the goal.
      Never fake a near miss.
- [ ] **5. There is always a safe way, and the brave way pays more.** Both are
      visible before choosing, and the safe way still finishes.
- [ ] **6. Big moments are followed by quiet ones**, in pace, music and camera.
- [ ] **7. New things touch at least two things already there.** Rules that
      combine, not one-off scripts.
- [ ] **8. There are secrets, each with a fair clue.** Finding one takes looking,
      not luck.

**Never, in the children's games:**

- Losing everything on a miss.
- Chests or prizes that work like gambling. A surprise is fine when nothing is
  staked and it can be tracked down.
- Streaks, countdowns or rewards that are gone if you don't come back.
- Building parts locked behind earning. Rewards add extras. (Plane Builder is an
  upgrade game: buying upgrades is its loop.)

**Hardpoint** is for an adult and may be harsher. Rule 1 there means a clear
objective, never hints or nudges.

Other mechanics worth reaching for when they suit a game, never as rules:
combos, a bonus for perfect timing (a generous window for children), pick one of
three, pairs that multiply, counters, one resource with two uses, a short burst
of power, help for whoever is behind, racing your own ghost.

## Feel rules

How a hit, a tap or a crash feels, for any game with impacts (Planet Smasher,
Shipwreck's cannons and ramming, crashes in the plane games, Hardpoint's
battles). Not scored. They come from our own games and
[20 combat cards by @Jessica74087045](https://x.com/Jessica74087045/status/2138085409858994182);
what we left out, and why, is in `learnings.md`.

- [ ] **1. The effect is at the point of contact**, goes the way the blow went, and
      starts when it lands, never on a miss.
- [ ] **2. Size follows force.** Small hits get small effects. Shake, slow motion and
      full-screen effects are kept for the rare big ones.
- [ ] **3. Things move before and after.** A short wind-up, then a settle, but the
      player's own tap always answers at once.
- [ ] **4. Near enough counts.** Touch targets and hits are a little bigger than
      drawn, and a tap a moment early is kept, not dropped.
- [ ] **5. A big sound has layers**: the swing, the contact, a low thud. On a phone
      speaker the thud is hardly heard, so the contact must carry it.
- [ ] **6. It is safe to look at.** Shake, slow motion and flashes are off or gentler
      with reduced motion, and nothing big flashes more than three times a second
      ([WCAG 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html)),
      however fast somebody taps.

Write timings in milliseconds, not frames: newer iPads draw 120 a second.

## Look rules

What makes a 3D game look real: twelve techniques, the order to do them in, which
ones matter for water, rooms, outdoors and speed, and what each costs on the boys'
iPad. In `look.md`. In one line: surfaces, then light, then air and lens; when it
looks cheap, fix the light before adding detail.

## Design language: one menu, every game its own

Every game keeps its world; what is around the game is the same everywhere,
like a console's menu button. The code is `components/game-kit/menu/`.

- [ ] **`<GameMenu look>` at the top right of the title screen** (or
      `GameMenuButton` + `GameMenuPanel` when the game holds the open state):
      always the three lines, never a gear, and the last thing in its row.
      It replaces the game's own sound, account, What's new and home buttons
      there. Controls used during play stay in play.
- [ ] **Always the same order and words**: the way out of a game that is on
      (`lead`, only then), Sound (Sound, Music, Sound effects, Voices), Options, the account, the game's own rows (How to play), What's
      new, Start over (last, set apart, asks first), More games, and
      gentryriggen.com. Icons are the menu's lucide ones.
- [ ] **The game's look is `components/<slug>/menuLook.ts`** (`GameMenuLook`):
      its ground, type, corners, switches, and one drawing of its own
      (`ornament`). Two games must never look alike in a black-and-white
      screenshot: change the shapes and the letters, not only the colour. It is
      drawn on the page's body, so it names its own font variables.
- [ ] **What's new is `<GameVersions look changelog>`**, in the same look.
- [ ] **A clean picture** in `public/game-covers/` (`scripts/game-covers.mjs`:
      no buttons, no words); the menu's test fails without one.
- [ ] A dialog opened from the menu closes the menu first: the menu is drawn
      over everything in the game but the account sheet.

## Accounts and cloud saves

The site has one sign-in for every game (an emailed link, no password), and
each game's progress follows the player to any device. The code is
`lib/account/` and `components/account/`; "Accounts" in `CLAUDE.md` says how
it works and why.

- [ ] **Register the save**: `lib/<slug>/cloudSave.ts` exports a `CloudGame`
      (`lib/account/cloudGame.ts`): the localStorage keys that are the game
      (the save, and the game's own anonymous account if a leaderboard entry
      or a friend card belongs to the save; never a tab lock, a backup or a
      device setting like sound), `build: buildOf(VERSION)`, `normalize`
      through the game's own load and migrations (so loading is no change;
      leave out anything that marks itself and the anonymous account),
      `isUntouched`, `progressOf` (the game further on wins when two devices
      both played; the other is backed up on the device), `merge` only when
      two saves join losslessly, and `isNewer` for a newer schema. Add the
      slug to `ACCOUNT_GAMES` (`lib/account/games.ts`) and `cloudSlug()` in
      `firestore.rules`.
- [ ] **`applyAdopted(GAME)` before the game first reads its save**: the
      account's game replaces this device's by writing the keys and
      reloading, and the old page may save its own state as it goes. A game
      may take it in place instead (`useCloudSave`'s `reload`) only if what it
      holds in memory always yields to storage
      (`components/bug-safari/progressStore.ts`).
- [ ] **`useCloudSave(GAME, { isPlaying })`** in the root, `isPlaying` false
      while another tab holds the tab lock. It looks when the game opens and
      comes back, every 15 s while visible, and as it hides. Nothing about how
      the game saves changes.
- [ ] **`noteCloudStartedOver(slug)`** wherever the player starts over, or an
      empty game is taken for a lost one and the old one comes back.
- [ ] **`account` on the game's menu** ("Design language"), or
      `<AccountButton game>` elsewhere, never over play; **one
      `<CloudInvite game isDue>`** at the first real milestone ("Sign in to
      keep your … safe on any device"), shown once per device, never a nudge.
- [ ] A save over 900,000 characters stays on the device ("too big"): keep
      saves small.

## Performance and visibility

- [ ] Pause animation loops, timers and simulations while hidden, catch up when
      visible (`useVisibilityPause`). A hidden iPad tab must cost nothing.
- [ ] Honour reduced motion in CSS (`@media (prefers-reduced-motion)`) and in script
      (`usePrefersReducedMotion`).
- [ ] No WebGL unless the game is 3D; SVG + CSS animation is smooth on an iPad mini.
- [ ] Time lives behind an injectable clock so a long absence is testable.

## Analytics for children

- [ ] Only through `trackGame` with closed enums and small integers; no user or
      session ids, no free text, **never a typed name**. Schema in
      `lib/analytics/gameEvents.ts`, mirrored in `firestore.rules`, the rules
      tests and the admin dashboard, all in one change. See CLAUDE.md.
- [ ] A pageview `site` for the game in `lib/analytics/site.ts`, `types.ts` and
      the rules.

## Test hooks and e2e

- [ ] Expose test state only through `createTestHooks("__<slug>", {...})`
      (`lib/game-kit/testHooks.ts`): on in dev and `NEXT_PUBLIC_E2E=1`, off in the
      build that ships.
- [ ] `e2e/<slug>.spec.ts`: a core-loop test on chromium and one `@smoke` layout
      test (no sideways scroll) for webkit and the iPad project; add the spec to a
      group in `.github/workflows/ci.yml` and to the `ipad` project `testMatch`.
- [ ] Moving the clock in e2e through the hook, not `waitForTimeout`.

## Releases and changelog

- [ ] `lib/<slug>/version.ts`, `changelog.ts` (plain words for a child or parent), a
      changelog test, a `/versions` page linked from the game, and a "<Game>
      releases" section in CLAUDE.md. Bump on every shipped change, including
      compatibility fixes.
- [ ] Sitemap entry, an entry in `GAMES` (the home page and /games read it).
- [ ] On the games console (/games): `lib/games-console/catalog.ts` and
      `progress.ts`, a card with no counts in it, both covers
      (`upToDate.test.ts` checks). Releases show there by themselves.

## Follow-ups (not done: the games have not moved onto the kit yet)

- Migrate Ship Builder, Plane Builder and Planet Smasher to
  `gameMetadata()` (their `page.tsx` files repeat it), `GameShell`, and
  `useVisibilityPause`.
- Replace the copies of `useSoundUnlock` with `useResilientAudio`.
- Add Ship Builder, Plane Builder and Planet Smasher to `GAME_DIRS` in the
  safe-area guard and fix what it finds.
- Replace the per-game test-hook gates (`TEST_HOOKS_ENABLED`) with
  `createTestHooks`.
- Version the other games' icons (`iconVersion`).
- Move Ship Builder, Plane Builder and Planet Smasher onto the generated
  service worker (`GENERATED_GAME_WORKERS`) and `useGameServiceWorker`. Their
  hand-written workers differ (Plane Builder has the lie-fi timeout and pruning,
  Ship Builder lacks them and adds `voice/`, Planet Smasher lacks `SKIP_WAITING`
  and the version.json guard), so the generator does not reproduce them byte for
  byte; move each with its own behaviour test and the offline e2e, then delete
  `serviceWorkerDrift.test.ts`.
- Fold the per-path theme-colour checks in `lib/theme/themeScript.ts` into one
  game registry.
