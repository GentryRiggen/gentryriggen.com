# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev              # Start dev server (localhost:3000)
npm run build            # Production build (static export)
npm run lint             # ESLint
npm run format           # Prettier (write)
npm run format:check     # Prettier (check)
npm run type-check       # TypeScript --noEmit
npm test                 # Jest unit tests, fast lane (skips the game-balance sims)
npm run test:sims        # Only the game-balance simulations (jest.sims.js), minutes
npm run test:everything  # Both
npx jest path/to/file    # One file, whichever lane it is in
npm run test:watch       # Jest watch mode
npm run test:e2e         # Playwright E2E tests (auto-starts dev server)
npm run test:e2e:ui      # Playwright UI mode
npm run test:all         # Unit + E2E tests
npm run validate         # Full CI check (lint + format + types + tests + build)
```

## Architecture

**Stack:** Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4

**Static export site** (`output: "export"` in next.config.ts). No API routes, no SSR, no middleware, no `next/headers`. All data must be available at build time. Images use `unoptimized: true`.

**Deployment:** Firebase Hosting (static files). CI/CD via GitHub Actions.

### Structure

- `app/` — Single-page app. Root layout handles fonts, metadata, ThemeProvider, and a hydration-prevention inline script for theme.
- `components/` — All components. The current design lives in `components/designs/design1/`.
- `components/designs/design1/` — Interactive terminal UI: `Terminal.tsx` orchestrates a boot sequence of typing animations, then hands off to `InteractivePrompt.tsx` for command input. Commands are resolved via `commandResponses.tsx` (centralized command→response map supporting JSX, `shouldClear`, `shouldConfetti` flags).
- `components/ThemeProvider.tsx` — React Context for dark/light mode. Class-based dark mode (`.dark` on `<html>`). Persists to localStorage.
- `e2e/` — Playwright tests.

### Analytics

- `components/analytics/AnalyticsTracker.tsx` (in the root layout) records one pageview per route change by POSTing to the Firestore REST API (`lib/analytics/send.ts`). Public pages ship no Firebase SDK. Tracking is skipped on localhost, in dev builds, for bots, and in browsers that have signed in to `/admin`.
- `firestore.rules` is the security boundary: anyone may create a schema-valid `pageviews` doc, only the admin (Firebase UID `ADMIN_UID` in `lib/analytics/admin.ts`, email/password sign-in) may read. Test rules with `npm run test:rules` (Firestore emulator, needs Java 21+). CI deploys them after hosting.
- Gameplay analytics (Ship Builder, Plane Builder and Flamelings): games call `trackGame(name, props)` (`lib/analytics/trackGame.ts`), the one helper, which POSTs anonymous events to the `gameEvents` collection. The schema (event names, enum/number-only props, sample rates) lives in `lib/analytics/gameEvents.ts`; `firestore.rules` mirrors it, and `firestore-tests/gameEvents.test.ts` feeds every event and enum value through the rules. Players are children: never add user ids, session ids, free text or device data to an event. Sampled, capped at 50 per page load, skipped in dev/e2e/bots/admin. Every string prop is a closed enum (template ids too: `TEMPLATE_IDS`, checked against the registry and the rules by `lib/analytics/__tests__/gameRulesSync.test.ts`); doc ids must be UUIDv4; `createdAt` is only the UTC day's midnight (no finer time) and `day` must be the server's UTC day; the dashboard queries by `day` (last 30 days by default). Adding an event or enum value means editing the schema, the rules and the dashboard together.
  - App Check rollout (rules cannot rate-limit): (1) the web app is registered with reCAPTCHA Enterprise and Firestore is on Monitor (done); (2) ship `lib/firebase/appCheck.ts`, which lazily loads the reCAPTCHA script only when a write is about to happen (never in dev/e2e, localhost, for bots or the owner) and sends `X-Firebase-AppCheck` on every Firestore REST call, failing open to no header; (3) watch the App Check verified-request ratio in the Firebase console for a few days; (4) switch Firestore to Enforce (leaderboard reads and writes also load reCAPTCHA for any real browser, owner and bots included, so they pass Enforce; analytics skips excluded browsers entirely); (5) consider Auth later (the identitytoolkit anonymous-auth calls in `lib/leaderboard/auth.ts` carry no token yet). /admin initialises App Check in the SDK path (`lib/firebase/client.ts`, production only). CI deploys `firestore.indexes.json` after the rules (its own step; the service account needs Cloud Datastore Index Admin), which exempts the `gameEvents` fields `props`, `site` and `name` from indexing.
- Leaderboard seasons: the current season number lives in `seasons/{game}` (admin-only writes, +1 each time; missing doc = season 1). Entries are in `planeSeasons/{n}/entries` and `shipSeasons/{n}/entries`; season 1 is the legacy `leaderboard` / `shipLeaderboard` collections, frozen for players. Season creates are capped by time since the season began. `boardSettings/plane.hidden` hides the Plane board from players (missing doc = hidden). `/admin` has Start new season (per game, checks the season shown) and per-entry New name / Delete / Delete and ban (ban removes the uid from every season of both games and recent daily boards).
- `/admin` (`components/admin/`) is client-rendered email/password sign-in plus a dashboard (a Games tab shows gameplay events). The Firebase SDK (`lib/firebase/client.ts`) loads only there. Everything shown from stored docs (paths, referrers) is attacker-controlled: render as text only.
- `lib/firebase/config.ts` holds the public Firebase web config. While `apiKey` is empty the tracker and admin do nothing.

### Key Patterns

- **Server components by default.** Only add `"use client"` when the component uses hooks, event handlers, or browser APIs.
- **`export default function` for components** (not arrow functions).
- **`interface` for props** (not `type`).
- **Path alias:** `@/` maps to project root (e.g., `@/components/...`).
- **Tailwind only** for styling — no inline styles, no CSS modules. Every element must support both light and dark mode.
- **Mobile-first responsive:** base → `sm:` → `md:` → `lg:`.
- **Custom animations** defined as `@keyframes` in `app/globals.css`.

### Testing

- **CI is deliberately small.** This is a hobby site: shipping something broken is fine, we fix forward, and a deploy should take minutes. A pull request runs lint, types, the fast unit tests, the production build and `e2e/smoke.spec.ts` (every page loads in Chromium without throwing). `main` only builds and deploys. `.github/workflows/rules.yml` runs the Firestore rules tests only when a PR touches the rules or what they mirror. Prettier runs as `--write` in the pre-commit hook, so CI doesn't check formatting. Don't add jobs, browsers, shards or slow tests to CI; put deeper checks in specs or sims that run locally.
- **Two Jest lanes.** Tests that play whole runs with bots (Ever Onward scorecards, dials, maps, the plane balance sweep) are listed in `jest.sims.js`; they are about 97% of unit-test time. `npm test` and CI skip them; a new simulation test goes in `jest.sims.js`. `.github/workflows/sims.yml` runs only by hand. Run `npm run test:sims` (or the files themselves) whenever you change Ever Onward's engine, universes or balance, or Plane Builder balance.
- **Unit tests:** Jest + React Testing Library. Tests live alongside code in `__tests__/` directories. Components needing ThemeProvider use a `renderWithTheme()` helper. Next Image is mocked in tests.
- **E2E tests:** Playwright in `e2e/`. CI runs only `e2e/smoke.spec.ts`, which loads every `app/**/page.tsx` route. The other specs (each app's core loop, saves surviving a reload, security checks) run locally: run the spec for what you changed with `npx playwright test e2e/<spec> --project=chromium` when a change touches what only a browser proves (pointer/touch wiring, layout, saves, the service worker, 3D scenes). Chromium runs every test; WebKit, the iPad and the iPhone projects run only tests tagged `{ tag: "@smoke" }`. `E2E_FULL=1` runs everything on every project.
- **Performance budget:** `e2e/perf.spec.ts` renders fixed Ship Builder and Plane Builder scenes and (local only, not in CI) fails if draw calls or triangles (shadow passes included, read from `window.__shipBuilderRenderInfo` / `__planeBuilderRenderInfo`) go more than 5% over `e2e/perf-budget.json`. Frame times are only reported; the table and `perf-results.json` show them.
- **Changing the budget:** after an intended change, run `PERF_UPDATE=1 npx playwright test e2e/perf.spec.ts --project=chromium` and commit the rewritten `e2e/perf-budget.json`; lower it when an optimisation lands.

### Formatting

Prettier: double quotes, semicolons, trailing commas (es5), 80 char width, 2-space indent.

### Game foundation

Every game is built on the game kit: `lib/game-kit/` (`gameMetadata`, `SAFE_INSETS`, `hasOwn`/`at` compat helpers, `createTestHooks`, `versionRoute`), `components/game-kit/` (`GameShell`, `useGameUpdate`, `useVisibilityPause`, `usePrefersReducedMotion`) and `components/game-audio/` (`useResilientAudio`). **New games must use the game kit**; start with the `new-game` skill (`.claude/skills/new-game`). `docs/games/foundation.md` is the checklist of iOS home-screen, safe-area, touch, audio, update, compat, save and multi-tab rules, with the reasons; run the `game-release-review` skill (`.claude/skills/game-release-review`) before shipping any game change. ESLint bans APIs newer than Safari 15.0 (older iPads) in shipped code: use `lib/game-kit/compat.ts`. `lib/game-kit/__tests__/safeAreaGuard.test.ts` checks pinned overlays and bars pad by the safe area for every game listed in `GAME_DIRS`.

### Ship Builder releases

Every Ship Builder change that ships to users (anything in `components/ship-builder`, `lib/ship-builder`, `app/ship-builder`, `public/ship-builder/models` or `public/ship-builder-sw.js`) is a release:

1. Bump `SHIP_BUILDER_VERSION` in `lib/ship-builder/version.ts` (semver: patch for fixes, minor for features, major for big new modes).
2. Add a matching entry at the top of `CHANGELOG` in `lib/ship-builder/changelog.ts`, written from the commits since the last release (`git log <last version commit>..HEAD -- lib/ship-builder components/ship-builder app/ship-builder public/ship-builder/models`), in plain words a young builder or their parent would follow.

The Versions page (`/ship-builder/versions`, linked from the version label) renders the changelog. `lib/ship-builder/__tests__/changelog.test.ts` fails if the version and the top entry disagree.

### Plane Builder releases

Every Plane Builder change that ships to users (anything in `components/plane-builder`, `lib/plane-builder` or `app/plane-builder`) is a release:

1. Bump `PLANE_BUILDER_VERSION` in `lib/plane-builder/version.ts` (semver: patch for fixes, minor for features, major for big new modes).
2. Add a matching entry at the top of `CHANGELOG` in `lib/plane-builder/changelog.ts`, written from the commits since the last release (`git log <last version commit>..HEAD -- lib/plane-builder components/plane-builder app/plane-builder`), in plain words a young pilot or their parent would follow.

The Versions page (`/plane-builder/versions`) renders the changelog. `lib/plane-builder/__tests__/changelog.test.ts` fails if the version and the top entry disagree. 1.0.0 is the first release: until it ships, keep editing the 1.0.0 entry instead of bumping.

### Planet Smasher releases

Every Planet Smasher change that ships to users (anything in `components/planet-smasher`, `lib/planet-smasher`, `app/planet-smasher`, `public/planet-smasher`, `public/planet-smasher-icons` or `public/planet-smasher-sw.js`) is a release:

1. Bump `PLANET_SMASHER_VERSION` in `lib/planet-smasher/version.ts` (semver: patch for fixes, minor for features, major for big new modes).
2. Add a matching entry at the top of `CHANGELOG` in `lib/planet-smasher/changelog.ts`, written from the commits since the last release (`git log <last version commit>..HEAD -- lib/planet-smasher components/planet-smasher app/planet-smasher public/planet-smasher public/planet-smasher-sw.js`), in plain words a young player or their parent would follow.

The Versions page (`/planet-smasher/versions`, linked from the "What's new" label in the game) renders the changelog. `lib/planet-smasher/__tests__/changelog.test.ts` fails if the version and the top entry disagree. 1.0.0 is the first release: until it ships, keep editing the 1.0.0 entry instead of bumping.

### Shipwreck releases

Every Shipwreck change that ships to users (anything in `components/shipwreck`, `lib/shipwreck`, `app/shipwreck`, `public/shipwreck-icons` or `public/shipwreck-sw.js`) is a release:

1. Bump `SHIPWRECK_VERSION` in `lib/shipwreck/version.ts` (semver: patch for fixes, minor for features, major for big new modes).
2. Add a matching entry at the top of `CHANGELOG` in `lib/shipwreck/changelog.ts`, written from the commits since the last release (`git log <last version commit>..HEAD -- lib/shipwreck components/shipwreck app/shipwreck public/shipwreck-icons public/shipwreck-sw.js`), in plain words a young player or their parent would follow.

The Versions page (`/shipwreck/versions`, linked from the "What's new" label on the title screen) renders the changelog. `lib/shipwreck/__tests__/changelog.test.ts` fails if the version and the top entry disagree. 1.0.0 is the first release: until it ships, keep editing the 1.0.0 entry instead of bumping. The save lives in `localStorage["shipwreck:v1"]` (settings, a few flags and the dive's finds; v2 since 1.33; no tab lock): a change to its shape needs a migration in `lib/shipwreck/save.ts` (or a new key), never a silent reset. `lib/shipwreck/analytics.ts` is the only caller of `trackGame`. e2e reads the game through `window.__shipwreck` (dev and `NEXT_PUBLIC_E2E=1` builds only). `scripts/shipwreck-icons.mjs` regenerates the home-screen icons; `public/shipwreck-sw.js` is generated (never edit it by hand). Interiors (1.15, the Titanic; 1.18, the Concordia; 1.20, the Britannic; 1.24, the Edmund Fitzgerald; 1.27, the Poseidon; 1.31, the Olympic, the Titanic's rooms by reference; built on the liner templates `lib/shipwreck/interior/liner.ts` and checked for every ship by `validateInterior`; recipe and the Ollama draft script `scripts/shipwreck-draft-rooms.mjs` in the interior README) live in `lib/shipwreck/interior/` (pure room data) and `components/shipwreck/interior/` (drawn only while walking on a ship that has them); `lib/shipwreck/walk/registry.ts` (`SHIP_WALKS`) lists each ship's deck map and interior, and her behaviour comes from the data's flags (`seep`, `closeAtHeelDeg`, `emergencyFlicker`, `lifts`, `deckRoom`), never ship ids. The line-up (1.30, `lib/shipwreck/lineup/`, `components/shipwreck/lineup/`, opened from the title's "Line up") draws every ship in `SHIP_IDS` at true scale from her data (low-tier models, orthographic camera, `frameloop="demand"`), so a new ship joins it with no change there; the landmarks' sizes and sources live in `lib/shipwreck/lineup/landmarks.ts`, and `e2e/shipwreck-lineup.spec.ts` holds the draw-call budget. The dive (1.33, "Dive to her" on the end card when a run leaves her on the bottom: `canDive` in `lib/shipwreck/dive/lie.ts`) lives in `lib/shipwreck/dive/` (pure data and rules: each story's site, water and sourced life in `sites.ts`, each ship's sourced finds in `finds.ts`, so a new ship only adds data), `components/shipwreck/scene/DiveRunner.tsx` and `scene/dive/`, and `components/shipwreck/ui/Dive*`; finds are saved per ship in save v2 (`found`, merged across tabs by `persistSave`), and `e2e/shipwreck-dive.spec.ts` covers it.

### Hardpoint releases

Every Hardpoint change that ships to users (anything in `components/hardpoint`, `lib/hardpoint`, `app/hardpoint`, `public/hardpoint*` or `scripts/hardpoint-icons.mjs`) is a release: bump `HARDPOINT_VERSION` in `lib/hardpoint/version.ts` and add a matching entry at the top of `CHANGELOG` in `lib/hardpoint/changelog.ts` (`lib/hardpoint/__tests__/changelog.test.ts` enforces it). Hardpoint is Gentry's own strategy game (a lane card battler with mechs: build your own deck, climb a ranked ladder against computer commanders); the design is `docs/superpowers/specs/2026-12-12-hardpoint-design.md`, and factions, progression and seasons (from 0.14) `docs/superpowers/specs/2026-12-13-hardpoint-factions-design.md` (its section 8 is the release order). It ships in small pieces straight to production (0.x). It is listed on the home page (`components/designs/design1/games.ts`, `portfolio/games.ts` with `public/home/games/hardpoint.jpg`) and the sitemap. Runs, the map, rewards, upgrades and modules were retired in 0.12: don't bring them back piecemeal. Factions (0.14, replacing doctrines): Brass Legion, Red Rattlers, The Quiet, Overwatch; each card's `faction` is one of them or `neutral`, and a faction's pool (`poolOf`, `isInPool`) is its own cards plus Neutral. Each faction has one trait, defined in `lib/hardpoint/battle/factions.ts` (`FACTIONS`, `TRAIT_RULES`, `hasTrait`, `hitDamage` for Dug In, `isHotStart`, `gunDamage` for Watchtower; Fade lives in the engine's turn end with a `fade` event) and public on `SideState/SideView.faction` (null: an old battle, no trait); the AI reads it, and face-down guesses narrow by it (`unitsCosting(cost, faction)`, `cloakedLine`). Faction UI colours live only in `components/hardpoint/faction/factionStyle.ts` (badge, emblem, trait badge and panel beside it). Decks (0.12, 0.14): exactly 15 cards, at most 2 copies, one faction plus Neutral (`DeckSlot.faction`), `DECK_RULES` in `lib/hardpoint/battle/cards.ts`, checked by `deckProblems(cards, faction)` in `lib/hardpoint/deck/rules.ts` (plain-words problems); one preset per faction in `lib/hardpoint/deck/presets.ts` (`STARTER_BY_FACTION`); the builder and slots in `components/hardpoint/deck/`, Practice (the battle picker, no rank effect) in `components/hardpoint/menu/BattleSetup.tsx`; a battle is a `Match` (`lib/hardpoint/match.ts`: commander, deck slot, `mode` ranked or practice, both decks, the battle). Ranked (0.13; a ladder per faction since 0.15): `lib/hardpoint/ranked/ranks.ts` (pure, tested rule by rule: 10 ranks, 3 stars Recruit to Corporal, 4 Sergeant to Captain, 5 above; floors Sergeant/Captain/General; a streak bonus below Captain; Warlord victories; `SHARPNESS` per rank: the opponent's `noise` and visible Walker hull, sloppy low, sharp high; `opponentFor(faction, rank)`: the faction's lieutenant (`LIEUTENANTS`) below Captain, its leader from Captain up). Your career (`lib/hardpoint/ranked/career.ts`, pure, tested): the first faction you pick on first launch (`components/hardpoint/faction/FactionPick.tsx`), the unlocked factions, `workshop` (factions whose decks may be edited: reached Corporal; until 0.17's Workshop you play the faction's locked starter, `components/hardpoint/deck/StarterDeck.tsx`), a ladder each, a shuffle `bag` of the next ranked opponents' factions (mirrors included), queued `recruits` and starter records. Reaching Sergeant, Captain or General for the first time with any faction unlocks the next one: first your nemesis (the faction whose commanders beat you most, your counter breaking a tie), then the even pairing, then the faction you beat; its leader recruits you (`FactionRecruit.tsx`, lines in `lib/hardpoint/commander/leaderPitch.ts`). Decks you may bring are `deckChoices` (`lib/hardpoint/deck/choices.ts`: each unlocked faction's starter, then your slots of workshop factions), named by a `DeckRef` (a slot index or a faction id for its starter). `finishMatch` in `lib/hardpoint/ranked/finish.ts`, screens and badges in `components/hardpoint/ranked/` (the rank screen shows the next opponent first, then the deck to bring). Varga and Kessra are Practice-only since 0.15. Keep ranked simple: no new systems on top of it without Gentry asking. The save `localStorage["hardpoint:v1"]` (`lib/hardpoint/save.ts`, schema 9: settings, stats, three deck slots with their faction, the selected deck (`DeckRef`), records per commander and per deck, `legacyBestRow`, `career` (factions and their ladders), the battle in progress (a ranked one with its `ladder` and `noise`); a schema 8 or older save gets its most-used deck's faction first with its old rank and every faction it has a deck of unlocked and editable (`careerFromLegacy`), with one "ladders" title notice; a schema 6 save is placed on the ladder from its history; a schema 7 or older deck joins its majority faction (`joinFaction`: off-faction cards swapped for that faction's starter cards) with one "factions" title notice, and a battle in progress plays on without traits; a shape change needs a migration, never a silent reset; schema 5 and older end their run with one "retired" title notice; a damaged save keeps its deck slots, stats and rank where it can and shows a notice that says when the decks were reset), one tab plays at a time (`lib/hardpoint/tabLock.ts`, re-read before every write), e2e hooks on `window.__hardpoint`. Commanders (`lib/hardpoint/commander/`): the six ladder commanders are faction lieutenants, each playing a legal deck of their faction (Kessra carries two Artillery), ordered easiest (Brix) to hardest (Kessra) by `noise` (how much they misjudge, `commanderMove` in `lib/hardpoint/match.ts`) and a `walkerHull` below 20 for the first ones, always shown (entrance, Practice, rank screen, their hull bar), never a hidden edge. The four leaders (`LEADERS`: Vane, Rattle, Wren, Pell; `leaderOf(faction)`) are Practice-only opponents with their own lines, and your faction's leader bobs by your Walker (no lines from them in battle). Tune presets and commanders with the faction matrix `lib/hardpoint/deck/__tests__/matrix.test.ts` (sims lane: every pairing 38–62%, each faction's average 42–58%, commanders in order; the aim is counters at 55–60% and even pairings at 45–55%, not reached yet) and the battle sims `lib/hardpoint/battle/__tests__/sim.test.ts` (sims lane). Portraits in `components/hardpoint/commander/Portrait.tsx`, lines in `lib/hardpoint/commander/commanderLines.ts` (4 to 12 words and at most 60 characters, so the bubble under the top bar holds two lines at 375px; 3+ per trigger, never a hint at the player's move: `chatter.test.ts` checks), picked and rate-limited by `lib/hardpoint/commander/chatter.ts` (UI only, hashed from the battle seed); `settings.isChatterOn` turns the lines off. `scripts/hardpoint-icons.mjs` regenerates the icons (and the tab icon `icon-v1.svg`). Orders (0.9): one-shot cards in `ORDERS` (`lib/hardpoint/battle/cards.ts`); a deck card's `unit` is a `CardId` (mech or order), a board mech's is always a `UnitId`. Legs are built into the Strider (`UNITS[id].legs`); a step reveals it (0.13.1: the slide would give it away anyway). No nudges: never pulse or glow to tell the player what to do.

### Flamelings releases

Every Flamelings change that ships to users (anything in `components/flamelings`, `lib/flamelings`, `app/flamelings` or `public/flamelings*`) is a release:

1. Bump `FLAMELINGS_VERSION` in `lib/flamelings/version.ts` (semver: patch for fixes, minor for features, major for big new modes).
2. Add a matching entry at the top of `CHANGELOG` in `lib/flamelings/changelog.ts`, written from the commits since the last release (`git log <last version commit>..HEAD -- lib/flamelings components/flamelings app/flamelings public/flamelings.webmanifest public/flamelings-icons public/flamelings-sw.js`), in plain words a young player or their parent would follow.

The Versions page (`/flamelings/versions`, linked from the "What's new" label on the shelf) renders the changelog. `lib/flamelings/__tests__/changelog.test.ts` fails if the version and the top entry disagree. The save lives in `localStorage["flamelings:v1"]`: a change to its shape needs a migration in `lib/flamelings/save.ts` (or a new key), never a silent reset. The pet's name and anything typed must never reach analytics (`lib/flamelings/analytics.ts` is the only caller of `trackGame`). Time is `lib/flamelings/clock.ts`; e2e moves it through `window.__flamelings` (dev and `NEXT_PUBLIC_E2E=1` builds only). Each pet owns its sparks (`pet.sparks`, earn amounts in `SPARKS` in `lib/flamelings/actions.ts`, prices in `lib/flamelings/shop.ts`); shop items are `hat`/`face`/`neck`/`decor` keys that join the device collection but are never handed out by levels or gifts. Adding a shop item means its catalog id, price, art (`Accessories.tsx` or `DecorArt.tsx`) and label. `scripts/flamelings-icons.mjs` regenerates the home-screen icons. `public/flamelings-sw.js` is generated (see the service worker rules in `docs/games/foundation.md`): never edit it by hand. The share picture (`lib/flamelings/shareCard.ts`, `shareImage.ts`) is made on the device and only `fl_share {via}` is counted.

Flamelings friends (1.4): a pet's friend code and card live in `flPets/{code}` with a `visits` inbox (rules in `firestore.rules`, cases in `firestore-tests/flamelings.test.ts`). The card holds only catalog enums, level, stage, form and `nameId`, an index into `ONLINE_NAMES` (`lib/flamelings/online/names.ts`); a typed pet name never leaves the device. Cards can be read one at a time but never listed; there is no chat, search or browsing. The client is `lib/flamelings/online/` (REST like the leaderboard, its own anonymous account under `flamelings:auth`, App Check header sent). Changing the catalog (a colour, hat, stage, form) or `ONLINE_NAMES` needs `firestore.rules` updated in the same change (`lib/flamelings/online/__tests__/rulesSync.test.ts` fails otherwise); only ever append names. Follow-ups: admin tools to delete a card or ban a uid, and a cap on cards per uid if spam appears.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
