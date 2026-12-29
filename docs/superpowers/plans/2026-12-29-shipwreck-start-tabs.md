# Shipwreck start screen tabs: plan (release 1)

**Goal:** the start screen in the spec's "Release 1", with every feature kept.

**Spec:** `docs/superpowers/specs/2026-12-29-shipwreck-find-everything-design.md`

Executed inline by the author, with one review of the whole branch. Test ids
stay the same wherever a control survives.

- [ ] **1. The pieces.** `ui/TitleTabs.tsx` (`TitleTab = "ships" | "games" |
"things"`), `ui/WhatHappens.tsx` (the row), `ui/WreckPage.tsx` (the full page:
      disasters, or the ships to bump into her), `ui/TitleTiles.tsx` (Games and My
      things; replaces `ModeTiles`), `groupOfWreck` in `shipGroups.ts`.
- [ ] **2. Put together.** `TitleScreen`, `ShipPicker`, `LiveryButton` (a pill),
      `JumpSwitch`, and the tab's state in `Shipwreck.tsx` (the scene rests while
      another tab covers it).
- [ ] **3. Pictures** for Games: `public/shipwreck-thumbs/games/*-1.webp`, kept
      offline through `PICTURE_URLS`.
- [ ] **4. Tests** (unit and e2e) on the new way in; screenshots at iPad mini
      both ways, a phone both ways.
- [ ] **5. Release:** version, changelog, CLAUDE.md, review, PR.

## Review focus

- A kraken chosen, then another ship or disaster: Play must play what is lit.
- Ship crash on the Olympic, then her real story: HMS Hawke again, not physics.
- Back from a game lands on the tab and tile it was opened from.
- A small phone on its side (667 by 375): Play and the tabs on screen.
- Ships with no wreck of their own (the Icon): no star, and never "her real".
