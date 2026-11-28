# Shipwreck 1.19: pick where you walk — design (short)

## Why

1.17.1 took the door arrow away (Gentry's kids hated it). Rooms can still
be picked, but only from the camera picker before a walk starts; once
walking, the picker is hidden and the only way to another place is Fly →
Cameras → a room. Kids want to choose where to go while they walk, with no
arrows. Success: walking on either ship, a child taps one button, sees
pictures of places, taps one and is standing there.

## Goals

1. **A Places button on the walk screen** (big round picture button, as
   Fly), shown while walking on her (deck phase) on a ship with places.
   Not in the water or a boat.
2. **Tap it: a panel of picture buttons**, the ship's rooms (the existing
   `entries`, same hide rules: rooms closed or the spot under wading depth
   → hidden, never greyed) plus a few **deck spots** (new per-ship data).
   Words only in `aria-label` ("Go to: Grand Staircase").
3. **Tap a place: the dark wipe, then you're there**, through
   `requestWalkPlace` (the room buttons' path), facing the place's yaw.
   Reduced motion: no wipe, just there. The panel closes.
4. **Deck spots**, data next to each walk map:
   - Titanic: bow (forecastle), Boat deck by the lifeboats, stern (poop).
   - Concordia: pool deck, bow, lifeboats.
     A deck spot is hidden when its floor is under wading depth or it is on
     a piece that has broken away / a part walking can't reach now.

## Non-goals

- Walking there by itself, route-finding, tap-the-floor walking.
- Any arrow, line or marker pointing the way.
- Changes to the camera picker's room buttons (they stay as they are).
- Analytics.

## Constraints

- Deck walking, lifts, seep and the 30° walk-out behave as before; existing
  walk tests pass unchanged.
- Same placement path as the picker (`requestWalkPlace`), so inside,
  FOV, water, lights and the torch start correctly.
- Pictures only, Tailwind only, light and dark, safe areas, Safari 15, no
  per-frame allocations. The panel must not cover the stick and must fit a
  landscape phone.
- Existing `e2e/perf-budget.json` entries unchanged (HUD only, no new
  draws).
- Release: `SHIPWRECK_VERSION` 1.19.0, changelog in plain words.

## Approaches

- **Jump there** (picked by Gentry): a Places panel, dark wipe, placed.
  Small; reuses the room buttons' rules and path.
- Walk there by itself: watchable trip, but needs route-finding through
  doors, stairs and lifts on both ships; several times the work.
- Tap the floor to walk: fine for short hops, doesn't find rooms you can't
  see.

## Left to the builder

Exact deck spot positions and yaws, the Places icon and new deck-spot
icons, the button's spot in the walk HUD at each width, panel layout,
whether the jump reuses the lift wipe or its own.

## Checks

Unit: deck spot data (each on its deck's outline, on the floor), hide
rules for deck spots, the panel listing rooms plus spots and only in the
deck phase, picking one calls the place path and closes the panel. e2e
(local, chromium): walking on each ship → Places → a room → `getWalk()`
area is that room; → a deck spot → on that deck. Screenshots at iPad
landscape, iPad portrait and phone with the panel open.
