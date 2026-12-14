# Hardpoint simple start (0.24.0) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new player sees one Play button. Everything else unlocks from progress. Add Start over, and a one-time fresh-start offer when the early game changes.

**Architecture:** A pure module `lib/hardpoint/unlocks.ts` derives the unlocks from the save. Save schema 14 adds three fields. `Hardpoint.tsx` and `TitleScreen.tsx` gate their screens and buttons on the unlocks. Three small new components handle the gear sheet, the unlock card and the fresh-start card.

**Tech Stack:** Next 16 / React 19 / TypeScript / Tailwind 4, Jest + RTL.

**Spec:** `docs/superpowers/specs/2026-12-14-hardpoint-simple-start-design.md`

## Global Constraints

- No rule, card or balance changes.
- No nudges: nothing pulses, glows or points. A calm card shown once is the only announcement.
- Never reset without a confirm. Start over copy: title "Start over?", body "Your ranks, decks, Scrap and stats are wiped. This can't be undone.", confirm "Start over", cancel "Keep playing".
- Fresh-start card copy: "The start of Hardpoint changed in 0.24. Start over to play it from the beginning?" with buttons **Start over** (opens the same confirm) and **Keep my progress**.
- Safari 15 compat lint, safe-area padding (`SAFE_*` from `components/hardpoint/styles.ts`), Tailwind only, both screen sizes (`hp-wide`, `hp-tall` variants).
- Release: `HARDPOINT_VERSION = "0.24.0"` plus a top changelog entry, in plain words, saying the start of the game changed.
- Ship-fast lane: verify with `npx tsc --noEmit`, `npx eslint components/hardpoint lib/hardpoint`, `npx jest lib/hardpoint components/hardpoint`. No e2e and no sims.

## Review Focus

1. A pre-0.24 save with a battle in progress: Continue battle still shows and works, whatever is gated.
2. A pre-0.24 veteran (ranks reached, decks built) is shown no pile of unlock cards after the migration, and is shown the fresh-start card once.
3. Start over with a battle in progress, or with another tab open: the tab lock still holds and the new save sticks (no old match comes back).
4. A season reset drops ladder ranks, but no unlock disappears (gates use `bestRank`, which a reset keeps).
5. Brand-new player: Play leads straight into drill 1 with no faction pick, and after a drill ends you come back to the title, not the Proving Grounds screen.

---

### Task 1: Unlock rules, early-game rev, save schema 14

**Files:**

- Create: `lib/hardpoint/unlocks.ts`, `lib/hardpoint/__tests__/unlocks.test.ts`
- Modify: `lib/hardpoint/version.ts` (add `EARLY_GAME_REV = 1`), `lib/hardpoint/save.ts` (schema 14), the save tests in `lib/hardpoint/__tests__/` that pin the schema or the `emptySave` shape

**Interfaces (produces):**

- `type UnlockId = "rank" | "scrap" | "decks" | "factions" | "seasons"`
- `UNLOCK_ORDER: readonly UnlockId[]` (the order above)
- `hasUnlock(save: SaveData, id: UnlockId): boolean`, where best = `bestRankOverall(save.career)`:
  - rank: `isTrainingOver(save.drills)`
  - scrap: rank and best ≥ `RANK` Private (1)
  - decks: rank and (best ≥ Corporal (2) or `career.workshop.length > 0`)
  - factions: `career.unlocked.length > 1`
  - seasons: rank and (best ≥ Sergeant (3) or `seasons.history.length > 0`)
- `earnedUnlocks(save): UnlockId[]`, in `UNLOCK_ORDER`
- `nextUnseenUnlock(save): UnlockId | null`: the first earned one not in `save.unlocksSeen`
- `UNLOCK_COPY: Record<UnlockId, { title: string; line: string }>`: one plain sentence each (e.g. decks: "Unlocked: Decks" / "Build and edit your own decks, and practise against any commander.")
- `shouldOfferFreshStart(save): boolean`: `startedRev < EARLY_GAME_REV && declinedRev < EARLY_GAME_REV && stats.wins + stats.losses + drills.cleared > 0`
- `SaveData` gains `startedRev: number`, `declinedRev: number`, `unlocksSeen: UnlockId[]`. `SAVE_SCHEMA = 14`. `emptySave()` sets `startedRev: EARLY_GAME_REV, declinedRev: 0, unlocksSeen: []`. Parsing a schema below 14 sets `startedRev: 0, declinedRev: 0, unlocksSeen: earnedUnlocks(parsed)`. Parsing 14 validates them: non-negative integers, and only known ids, deduped.
- Use `RANK.private` / `RANK.corporal` / `RANK.sergeant` if `RANK` has those keys; otherwise use the numbers with a comment.

- [ ] Step 1: Write the failing tests in `unlocks.test.ts`:
  - `emptySave()` has no unlocks and no offer.
  - Training skipped or graduated gives `rank` only.
  - `bestRank` 1 gives scrap; 2 gives decks; 3 gives seasons.
  - A season reset that drops `rank` below `bestRank` keeps them.
  - Two unlocked factions give `factions`.
  - `nextUnseenUnlock` skips the seen ones.
  - The offer shows for `startedRev 0` with a battle played, and not after `declinedRev = EARLY_GAME_REV`.
  - In the save tests, a schema 13 save migrates with every earned unlock marked seen and `startedRev 0`, a schema 14 round-trips, and junk ids are dropped.
- [ ] Step 2: Run `npx jest lib/hardpoint/__tests__/unlocks` and watch it FAIL.
- [ ] Step 3: Implement it. Watch `save.ts` imports: `unlocks.ts` imports the `SaveData` type only, so there's no runtime cycle.
- [ ] Step 4: Run `npx jest lib/hardpoint` and see it PASS.
- [ ] Step 5: Commit `feat(hardpoint): unlock rules and save schema 14`.

### Task 2: One Play button, gated screens, unlock cards, Start over, fresh-start offer

**Files:**

- Create: `components/hardpoint/menu/SettingsSheet.tsx` (gear sheet: How to play, What's new link, the three `Switch`es moved from the title, Start over last), `components/hardpoint/menu/UnlockCard.tsx`, `components/hardpoint/menu/FreshStartCard.tsx`
- Modify: `components/hardpoint/menu/TitleScreen.tsx`, `components/hardpoint/Hardpoint.tsx`, `components/hardpoint/ranked/RankScreen.tsx`, `components/hardpoint/ranked/RankResult.tsx`, `components/hardpoint/drills/Graduation.tsx`, `components/hardpoint/__tests__/Hardpoint.test.tsx`, `lib/hardpoint/version.ts`, `lib/hardpoint/changelog.ts`, the Hardpoint paragraph in `CLAUDE.md` (one sentence on unlocks and `EARLY_GAME_REV`)

**Interfaces (consumes):** everything Task 1 produces. `ConfirmDialog` (`menu/ConfirmDialog.tsx`) is used for the Start over confirm.

**Behaviour:**

- **Title.**
  - A battle in progress: Continue / Forfeit, unchanged.
  - Otherwise there is one amber **Play** button. Before `rank` it reads only "Play". After `rank` it shows the rank badge, the rank name and the stars, as the Ranked button does today, but labelled Play. The faction short name shows only with `factions`.
  - The season line shows only with `seasons`.
  - Ghost buttons appear only when unlocked: **Upgrades** (opens your active faction's tree; with `scrap`), then **Practice** and **Decks** (with `decks`).
  - A gear icon button (top corner, 44px, safe-area padded) opens `SettingsSheet`.
  - The "Build your deck. Climb the ranks." tagline becomes "Mech lane battles." until `decks`.
  - The record line stays.
- **Play.**
  - No `career.first` yet: commit `withFirstFaction(save, "brass", mulberry32(randomSeed()))`.
  - Training not over: start the next drill directly, with the same code the Proving Grounds screen's play button runs (extract a `startNextDrill()` in `Hardpoint.tsx`).
  - Otherwise: `openRanked()` as today.
  - `FactionPick` is no longer rendered on first launch. Leave the file.
- **Drills.** A drill's end returns to the title, not the `drills` screen. Retitle EndOverlay's "Back to training" accordingly. The `drills` screen and Skip training are unreachable from the UI; keep the test hooks.
- **Graduation** shows no Scrap line unless `scrap`.
- **RankScreen.** Hide the faction tree button without `scrap`, and the deck choice and Decks button without `decks`. Also hide whatever opens the Hall without `seasons`.
- **RankResult** hides the Scrap count-up without `scrap`.
- **Seasons.** Without `seasons`, don't render `SeasonEnd`. Instead, on title mount call `markSeen` quietly, so the scene never shows later for a season you weren't shown.
- **UnlockCard.** It shows over the title when `nextUnseenUnlock(save)` is set and no other overlay is up (season end, recruit, notice). It uses `UNLOCK_COPY` and one "Got it" button, which appends the id to `unlocksSeen`. It's static: no pulse or glow.
- **FreshStartCard.** It shows on the title when `shouldOfferFreshStart(save)` and no battle is in progress, and it takes priority over the unlock card. Keep sets `declinedRev = EARLY_GAME_REV`. Start over opens the confirm.
- **Start over.** It commits `emptySave()` and goes to the title. If the commit is refused because the tab is locked, nothing changes (that's how `commit` already behaves). It also closes the sheet and the confirm.
- **Release.** `HARDPOINT_VERSION = "0.24.0"`. The changelog's top entry is titled something like "A simpler start". In plain words: new players start with just Play; ranks, upgrades, decks, factions and seasons open up as you climb; Start over sits in the settings gear; existing players get one offer to start fresh.

- [ ] Step 1: Update `components/hardpoint/__tests__/Hardpoint.test.tsx` with these failing cases:
  - A fresh save renders `hp-play` and no `hp-decks-open`, `hp-battle-open` or `hp-tree-open` (add test ids).
  - Tapping Play on a fresh save starts a drill battle and doesn't render FactionPick.
  - A save at `bestRank` 2 with everything seen renders Decks and Practice.
  - A schema-14 save whose earned unlock isn't seen shows `hp-unlock-card`, and "Got it" hides it for good.
  - A `startedRev 0` save that has played shows `hp-fresh-start`; Keep hides it after a reload.
  - Start over → confirm leaves a fresh save (`hp-play`, no rank badge).
  - Fix the existing cases that expected `hp-ranked-open` or the faction pick.
- [ ] Step 2: Run `npx jest components/hardpoint/__tests__/Hardpoint.test.tsx` and see the new cases FAIL.
- [ ] Step 3: Implement it.
- [ ] Step 4: Run the full lane: `npx tsc --noEmit && npx eslint components/hardpoint lib/hardpoint && npx jest lib/hardpoint components/hardpoint`. Everything should PASS.
- [ ] Step 5: Screenshots (dev server on port 3189 in this worktree, iPhone 390x844 and iPad 1180x820 landscape):
  - the fresh title;
  - the title at Corporal with an unlock card up;
  - the fresh-start card;
  - the gear sheet.

  Save them to `/Users/griggen/dev/code/personal/hardpoint-shots/0.24/`.

- [ ] Step 6: Commit `feat(hardpoint): 0.24.0 — a simpler start`.
