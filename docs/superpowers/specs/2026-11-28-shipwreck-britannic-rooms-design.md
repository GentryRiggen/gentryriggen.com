# Shipwreck: Britannic's rooms + a cheap room pipeline — design (short)

## Why

The kids want more rooms and more ships to walk. The Titanic (1.15) and
Concordia (1.17/1.18) interiors each took a 5–10k-line PR, mostly new engine
pieces and per-ship tests. Goal: make a new ship's rooms a small data job,
proven by giving the Britannic (already walkable on deck, 1.6.0) her rooms.
Gentry: "Dive in", hospital-ship rooms, and use the offline Ollama model
(`qwen3.8`, `localhost:11434`) where it helps.

## Goals

1. **One shared check for every interior.** `lib/shipwreck/interior/validate.ts`:
   `validateInterior(ship, interior, deckMap): string[]` (plain-English
   problems, empty = good). It holds the generic rules now in
   `titanicMap.test.ts`: rooms on a real deck, CCW simple outlines, inside
   the hull's beam, seams are an edge of both rooms and level, no sharp
   reflex corners, every walkable room reachable from a deck door, link ends
   clear, 2.1 m headroom, shut doors on walls, furniture in its room and
   clear of doorways, BFS passability with the body radius, every room has a
   zone and a look, entries point at walkable rooms. One test
   (`__tests__/allInteriors.test.ts`) runs it over every `SHIP_WALKS`
   interior. Per-ship tests keep only ship-specific facts (remove what moved).
2. **Liner templates.** `lib/shipwreck/interior/liner.ts`: the Titanic's
   builders made reusable and parameterised by ship spec and position:
   `grandStaircase` (foyers + flights down a well, walked decks + a roped
   flight), `cabinCorridor` (corridor with cabins off one side), the lift
   pair, `stairTower` (the third-class C→D→E switchback), and a new `ward`
   (a long room, rows of `single-bed`s along both sides, enamel walls,
   lino, caged bulbs, portholes on its side). `titanic.ts` is rebuilt on
   them; **its `TITANIC_INTERIOR` must be deep-equal to today's** (a JSON
   fixture captured before the refactor).
3. **Britannic's rooms (hospital ship, 21 Nov 1916)**, on the templates,
   in `lib/shipwreck/interior/britannic.ts`, registered in `SHIP_WALKS`:
   - the forward Grand Staircase, Boat → A → B walked, B → C roped (her
     staircase house is the Titanic's, `britannicDecks.ts`);
   - B deck: the corridor with the nurses' cabins (single beds, washstand,
     wardrobe) where the Titanic has suites;
   - the lift, B and E;
   - the forward stair tower C → D → E from the forward well door, into
     **the E-deck ward** forward (rows of hospital beds under the row of
     portholes the nurses opened, `BRITANNIC_E_DECK_ROW_Z`), and a long
     E-deck working alleyway aft (her "Scotland Road");
   - camera-picker / Places entries (staircase, ward, nurses' cabin);
     deck spots for Places as the Titanic's.
     Water comes from her compartments as on the Titanic (no new rules); the
     ward floods early because her E-deck portholes are open.
4. **An Ollama draft script.** `scripts/shipwreck-draft-rooms.mjs <ship>
"<brief>"`: sends `qwen3.8` the room types, the template API, the
   Titanic's file as an example and the ship's numbers; writes
   `lib/shipwreck/interior/drafts/<ship>.ts`; runs the shared check on it
   (via `jiti`) and feeds the problems back, up to N rounds; prints what is
   still wrong. Local and free; Claude only finishes and reviews. Fails
   cleanly if Ollama isn't running.
5. **The recipe** for the next ship in `lib/shipwreck/interior/README.md`:
   "Adding a ship's rooms" (draft with Ollama → fix with the shared check →
   register → entries → release).
6. Release: next free `SHIPWRECK_VERSION` minor (1.20.0 unless taken),
   changelog in kid words ("Go inside the Britannic: her hospital ward…").

## Non-goals / anti-goals

- **No new engine pieces, systems, finishes or textures.** Existing pieces
  only (`single-bed`, `washstand`, `wardrobe`, `caged-bulb`, `porthole`,
  `chair`, `table`…). If something seems to need a new piece, leave it out
  and note it as a follow-up.
- No changes to the Titanic's or Concordia's behaviour or look.
- No red crosses, organ, operating theatre, people (follow-ups).
- No new CI jobs; no slow tests.

## Approaches

- **Copy Titanic's rooms verbatim** — fastest, but no templates, so the next
  ship is no cheaper. Rejected.
- **Templates + shared check, Britannic as the proof (picked)** — a bit more
  work now, each later ship is mostly data.
- **Full generator from deck plans** — too speculative; the local model is
  weak at geometry. Rejected; Ollama drafts, the check decides.

## Left to the builder

Exact room positions (inside her hull, staying clear of her deck map's
houses), bed counts and spacing, ward length (bounded by her compartments:
the ward must sit in one compartment so water is simple), template
signatures.
