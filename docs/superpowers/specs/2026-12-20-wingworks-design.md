# Wingworks: build a plane, fly it yourself

Working name **Wingworks**, slug `wingworks` (Claude's call; Gentry said the
name comes later, so renaming before 1.0.0 ships is cheap and expected).

## Why

Gentry's 8-year-old saw **Aviassembly** (Jelle Booij, Steam, Windows only) on
YouTube and really wants a game like it. He can't play it: it's PC only. The
6-year-old will play it too. Both play on an iPad mini 6 (Safari, touch), and
sometimes a computer.

What he wants, in his and Gentry's words:

- **Building is the game, about 70/30 with flying.** Part of why he loves
  building is *watching the flying improve*: the new wing makes it climb, the
  redesign finally clears the mountain.
- **He flies it himself.**
- **Free flight**: "just to fly, he doesn't want to have to do a challenge".
- **Challenges too**; "just deliveries to start is fine".
- **Cool parts and clever parts/pieces** that let him make cooler and crazier
  and even traditional planes. He doesn't know which parts; we researched it
  (below).
- **Pictures first, very little reading. "Yes always."**
- **It must not look childish.** He hated the first wireframes as "ghetto,
  simplistic and childish". Easy to play must never mean babyish to look at.
- **Look: Aviassembly's.** Soft, sunny, clean low-poly 3D, mostly white
  planes with colour accents, big skies, quiet small menus. Ours, not a copy:
  our own part designs, islands, colours and name.
- **Fighting and blowing things up: a later mechanic**, not now.
- Don't treat Ship Builder as gospel ("an old game, the first we built"):
  invent what's needed from best practice.

Success: the 8-year-old builds a plane, it flies the way he built it, he sees
why, changes it, and it flies better; he keeps coming back to build crazier
planes; the 6-year-old can slap one together and fly on day one.

## Goals, non-goals, anti-goals

**Goals**
- A builder where where-you-put-things matters, so flight shows the design.
- Flying a 6- and 8-year-old can manage on a touchscreen.
- A parts catalog that grows with play and allows normal and silly planes.
- Free flight and deliveries in one world of islands.
- Real-game finish in the Aviassembly family.

**Non-goals (for 1.0)**
- Weapons, bombs, fighting (later; the drop hatch is designed so bombs or
  water bombs can come later without redesign).
- Money, shops, currencies.
- Multiplayer, sharing planes between players, leaderboards.
- Hinged/floppy machines (real joints). Moving parts move on purpose only.
- A realistic flight sim.

**Anti-goals (a failure even if it works)**
- Looks babyish: emoji, flat clip-art, toddler-app UI, cartoon outlines.
- Reading needed to play.
- A plane that can't be controlled at all because of how it was built.
- Losing a build (crash, bug, reload).
- Fiddly placement, two-finger gestures required, tiny targets.
- Shape not mattering (that's Plane Builder; this must not feel like it).

## Constraints

- This repo: Next.js 16 static export, React 19, three.js 0.186 with
  `@react-three/fiber` 9, drei, postprocessing. No physics engine today.
- **Game kit is mandatory**: follow the `new-game` skill
  (`.claude/skills/new-game/SKILL.md`) and `docs/games/foundation.md`
  (home-screen app, safe areas, touch, resilient audio, update card,
  compat with Safari 15, versioned salvaging save, tab lock, visibility pause,
  analytics for children, test hooks, changelog).
- Accounts and cloud saves: register a `CloudGame` like the other games
  (CLAUDE.md "Accounts").
- Analytics: children. Closed enums and small numbers only; **plane names are
  typed and never reach analytics or any shared doc**.
- iPad mini 6 is the performance target. Keep a perf budget e2e like
  `e2e/perf.spec.ts`.
- CI stays small (lint, types, fast unit tests, build, smoke e2e). Sims go
  in `jest.sims.js`.
- 3D models: the repo's Blender asset pipeline (`assets/`, `/asset-studio`,
  `npm run assets:*`, see Plane Builder's `planeGlbRegistry.ts`) can produce
  GLBs; procedural three.js geometry is acceptable where it looks as good.

## Approaches (how real the flying is)

- **A. One solid plane, every part pushing on it (picked by Gentry).** The
  plane is one rigid body. Each part adds its mass where it sits; each
  wing/fin makes lift and drag at its own spot and angle from the local
  airflow; each engine pushes along its direction from its mount. Summed
  forces and torques move the body. Clever parts are forces, timers and
  detachments. Invisible helpers keep it flyable. Deterministic and ours to
  tune; runs well on an iPad mini; robot pilots can test it.
- B. A full physics engine (e.g. Rapier) with every part its own body and real
  joints. Most freedom, but a big download, builds that shake apart, hard to
  make forgiving, heavier, not deterministic. Rejected.
- C. Sum the parts into stats and fly an arcade model (Plane Builder's way).
  Shape barely matters, so it fails the "watch the flying improve because of
  how I built it" reason. Rejected.

If a later part truly needs a joint (the claw), a small physics engine may be
added for that part only.

## The game

### Places and modes

The world is **one archipelago**. The hangar sits on the home airfield.

1. **Hangar (build).** Where most time is spent. One tap on **Fly** rolls the
   plane out onto the home runway.
2. **Free flight.** Fly anywhere that is open, no goal, no timer. Land at any
   airport to refuel. A **Back to hangar** button is always there.
3. **Deliveries.** A board of jobs, each a picture (cargo → destination).
   Pick one: the cargo loads at its airport, fly it to the destination
   airport and land. Each delivery gives up to **3 stars** (Bad Piggies
   style, each a picture): ★ delivered; ★ a twist specific to the job (no
   crash on the way, under a time, fragile cargo unbroken, a part type not
   used); ★ a second twist. Stars are kept per job, best ever.

**Progression (Claude's call):** total stars unlock part groups and islands
at thresholds. Free flight uses whatever is unlocked. There is **no
everything-unlocked creative mode in 1.0** (so stars keep their pull); a
creative mode is a natural later release.

### Parts (data-driven catalog)

Every part is data: id, group, picture, model, mass, size, attach sockets,
and the forces it makes. Groups and the 1.0 catalog (exact numbers are the
builder's, tuned by the sims):

| Group | Starting kit | Unlocked by stars (1.0) |
|---|---|---|
| Body | cockpit (1-seat), fuselage block, nose cone, tail cone | big cockpit, long fuselage, wedge |
| Wings | small wing, big wing | delta wing, biplane wing pair |
| Tail | tail fin, tailplane | big fin |
| Engines | propeller | twin propeller, jet |
| Fuel | small tank | big tank, wing tank |
| Gear | small wheels | big wheels, skid |
| Cargo | cargo box | big cargo box |
| Clever | — | balloon, rocket booster (burns out, drops off), parachute, floats (land on water) |

Later releases (not 1.0): drop hatch, stabiliser, air brake, spring launcher,
tilting engine mount (straight-up takeoff), helicopter rotor, folding wings,
cargo claw, paint and decals, then fighting.

Each clever part on the plane gets its own big round button in flight
(Boost, Chute...). A plane with no clever parts has no extra buttons.

### Building (touch-first)

- **Snap to sockets.** Every part has attach sockets. Drag a part tile from
  the tray onto the plane: nearby free sockets show; a ghost of the part
  sits on the nearest valid one (green fits, red doesn't); lift the finger to
  place it. No free placement in 1.0.
- **Mirror on by default**: a part placed off the centre line gets its twin
  on the other side; a toggle turns it off.
- **Rotate** by tapping a selected part: steps through 2–4 sensible poses.
- **Select** a placed part by tapping it: shows Rotate, Remove (and its twin
  with mirror on). Drag a part onto the bin to remove it.
- **Undo / Redo**, big, with history for the session.
- **Camera:** one finger on empty space orbits the plane; big buttons zoom and
  reset view. Pinch also zooms but is never required.
- **Every join clunks**: a sound, a small spark, a visible rivet/seam.
- **Why it flies, in pictures**: markers on the plane for balance point,
  lift (arrow grows with wing), push (arrow per engine); picture gauges for
  weight, lift, speed, fuel and cargo; a one-line verdict with an icon
  ("Ready to fly", "Nose heavy", "Needs more wing", "No engine", "Too
  heavy to lift off"). The verdict comes from the same model that flies.
- **My Planes shelf**: every plane saved with a name (typed, optional,
  defaulted) and a thumbnail rendered on the device from its parts (never
  stored in the save). New, copy, rename, delete (asks
  first). Both boys share one shelf (no profiles).
- **A starter plane** is on the shelf at first launch so the 6-year-old can
  fly immediately.
- The parts tray shows **rendered pictures of the real parts**, in groups
  (Body, Wings, Tail, Engines, Fuel, Gear, Cargo, Clever). Locked parts show
  as dimmed silhouettes with a lock and the stars they need.
- A plane must have a cockpit to fly. Parts must connect to the cockpit
  through sockets (one connected tree).

### Flight model (approach A)

Pure TypeScript in `lib/wingworks/sim/`: no React, no three.js, no
`Math.random`, no clock. Fixed step (1/60 s); the scene runs as many steps as
real time needs. Same plane, world, inputs ⇒ same flight.

- **Body:** total mass, centre of mass and inertia tensor from the parts
  (each part a box of mass at its position). Recomputed when parts detach or
  fuel burns.
- **Surfaces:** every wing/fin/tailplane is a lifting surface with area,
  orientation and position; lift and drag from the local airflow
  (`v + ω × r`), with a lift curve that stalls **softly** (lift falls off
  gently, never a death spin). Body parts add drag by frontal area.
- **Engines:** thrust along the mount direction at the mount point, while
  fuel lasts. Propellers lose thrust with speed; jets don't.
- **Steering helper (Claude's call):** the player steers any plane, even one
  without a tail. The finger sets a wanted bank and pitch; a helper adds
  torque toward it, capped so the build still shows: a lopsided plane pulls
  to one side, a nose-heavy one wants to dive, a plane with good tail
  surfaces turns crisper and steadier. Let go and it levels itself.
- **Protections:** limited bank and pitch, soft stall recovery (nose dips,
  speed returns), a gentle cushion near the ground on approach.
- **Throttle (Claude's call):** no throttle control in 1.0. Engines run at
  full while there is fuel; Boost (rocket booster) is a button. Fuel empty ⇒
  glide. **Auto-approach:** inside an airport's approach zone (its ring of
  lights) while heading down toward the runway, engines ease to approach
  power and the landing helper slows the descent, so a slow, gentle
  touchdown happens without a throttle. On touchdown the engines cut and the
  wheels brake.
- **Takeoff:** hold nothing; the plane rolls and lifts off on its own when it
  makes enough lift. If it can't, the verdict said why, and after a few
  seconds on the runway a **Back to hangar** card offers to fix it.
- **Landing:** touching down on wheels, slowly and roughly level, lands. On
  water, floats land; otherwise water is a splash crash. Near an airport, a
  ring of lights shows the way in.
- **Crashes:** each part has a strength; a hard hit tears that part off
  (debris flies, a funny sound). Losing a wing makes the plane spiral down;
  a hard hit to the cockpit ends the flight. Then slow motion, then one tap:
  **Back to hangar** (the build is unchanged) or **Fly again**. No lives, no
  fail screen. (A pilot ejecting under a parachute is a nice touch the
  builder may add.)
- **Balloons** add constant lift at their position; **boosters** push hard for
  a few seconds then drop off as debris; **parachutes** open on their button,
  add big drag, and land the plane slowly anywhere (a soft landing counts on
  land only at an airport for deliveries); **floats** make water a landing
  surface.
- **Fuel:** tanks hold fuel; engines burn it; landing at an airport refuels.
  Fuel left is a picture bar that turns orange, then red.
- **Cargo:** cargo boxes (and the cockpit's spare seat) have capacity in
  units; cargo is mass placed in them. **Every cockpit holds one cargo
  unit**, so the first job works with any plane. Fragile cargo breaks on a hard
  landing.

### Controls (flight)

- **Drag anywhere** (relative to where the finger first touched) steers: up
  and down pitch, sideways banks and turns. Release levels. Keyboard arrows /
  WASD and mouse drag on a computer.
- **Part buttons** bottom right (Boost, Chute...). **Back to hangar** top
  left. Fuel bar and the job picture top. Mini-map top right.
- **Camera:** chase camera behind the plane; a button swaps to a farther
  view.

### World (1.0)

- **Home island** with the home airfield and hangar, plus **two or three
  nearby islands** with small airports, open from the start.
- **Farther islands** (e.g. a high mountain island, a long-range island far
  out) open with stars and need better planes (more lift, more fuel, floats
  for a lagoon with no runway).
- Low-poly islands with trees, rocks, lighthouses, windsocks, a calm sea,
  soft sun and sky, gentle clouds. Out of bounds: a soft invisible wall turns
  the plane back.
- **Deliveries in 1.0: about 12**, across the islands, teaching one thing
  each in roughly this order: carry a crate next door (any plane), carry
  more (cargo box), go farther (fuel), climb over the mountain (lift/power),
  heavy load (big wings), apples before they spoil (speed), fragile glass
  (gentle landing), lagoon drop (floats), far island (range), and a couple
  that need two at once. Every job must be solvable with parts unlocked
  before it opens (the sims check).

### Look and feel

- Aviassembly's family: soft, sunny, clean low-poly 3D; mostly white planes
  with one or two accent colours; big skies, low sun, soft shadows, light
  fog with distance. Our own parts, islands and colours.
- UI is small, calm and grown-up: rounded panels on frosted glass, clean
  type, real rendered part pictures, icons drawn for the game (no emoji).
  Nothing babyish. Pictures carry meaning; words are short captions.
- Sound: a satisfying clunk per join, engine hum per engine type, wind with
  speed, whoosh and crunch on crash, a soft chime per star. Through
  `useResilientAudio`; a sound toggle.

### Saves, accounts, analytics

- Save `localStorage["wingworks:v1"]`: settings, the My Planes list (id,
  name, parts, updated), stars per job, unlocked set (derived from stars
  where possible), last plane. Versioned, validated, salvaging (copy
  `lib/flamelings/save.ts`), tab lock.
- `CloudGame` with `merge` (My Planes joined by id, the newer of each; stars
  per job the max), added to `ACCOUNT_GAMES` and `cloudSlug()`.
- `trackGame` events (closed enums, small numbers): flight started (mode),
  delivery finished (job id enum, stars), crash (cause enum), part unlocked
  (part id enum). Schema, rules, rules tests and dashboard in one change.
  Plane names never.

### Testing

- Unit tests for the sim (forces, mass properties, soft stall, detachment,
  determinism), the builder model (sockets, mirror, connected tree, undo),
  the save and the cloud merge.
- **Sims (jest.sims.js):** a bot pilot flies reference builds: the starter
  plane takes off and lands; a lopsided build is still controllable; every
  delivery is completed by a build using only parts unlocked when it opens;
  every verdict agrees with flight.
- Playwright e2e for the build → fly → back loop and a save surviving a
  reload; a perf budget spec for the hangar and a flight scene.

## Settled after the design check (Claude's calls)

- **After touchdown:** the plane rolls to a stop. At an airport it refuels
  and cargo loads or unloads by itself, then a big **Take off** button
  appears. **A delivery starts on the pickup airport's runway, already
  loaded** (Fly from the delivery board places the plane there). **Fly
  again** restarts the same flight from its start.
- **Unlocks don't need challenges.** Stars come from deliveries **and from
  free flight**: the first landing at each airport and finding each landmark
  (lighthouse, waterfall, wreck...) gives a discovery star. Thresholds are
  low: the first handful of stars open the clever parts, so a free-flier
  still gets the cool parts.
- **What a bad build does:** to fly at all a plane needs a cockpit, a
  connected tree, and something that pushes or lifts (engine or balloon).
  Once airborne, the steering helper can fly anything, but it is capped so a
  lopsided plane still pulls and a nose-heavy one still dives. A build that
  can't make enough lift stays on the runway (funny wheel-spin) with the
  verdict saying why; an engine facing backwards rolls it backwards. The
  sims fly reference bad builds and assert they stay controllable.
- **Collisions:** the world is height maps (terrain), a flat sea and runway
  boxes; each part is one box. A part hit hard enough tears off and takes
  every part attached through it.
- **Twist stars are pictures from a fixed set** of about five icons
  (clock, unbroken glass, no crash, part not used, fuel left), shown ticking
  live in flight, so no reading is needed.
- **Water:** with floats, the takeoff roll works on water too.
- **Touch:** a touch that starts on a button never steers; steering follows
  the first finger only.
- **Ship early and often.** The route ships unlisted (not on the home page or
  sitemap) as soon as the hangar, starter parts and free flight on the home
  island work, so the boys can try the flight feel first. Content (islands,
  deliveries, clever parts) follows in small releases. 1.0.0 is the first
  version that goes on the home page; until then each shipped build is a
  pre-release (0.x).
- **Offline** is not in the first builds. Models live in one versioned
  folder (`public/wingworks/models/`) so the service worker can be added in
  a later release without moving anything.

## Release plan

- **0.1.0 (first ship, unlisted):** hangar with the starting kit, the
  verdict and markers, My Planes, free flight around the home island, crashes,
  save. **0.2–0.x:** more islands and airports with discovery stars,
  deliveries and twist stars, the unlockable parts and clever parts, cloud
  save and analytics, sims, polish and perf.
- **1.0.0:** everything above marked 1.0, linked from the home page and
  sitemap.
- Later releases, in rough order: drop hatch and stabiliser; tilting engine
  mount and helicopter rotor; folding wings; creative mode; paint and
  decals; more islands and cargo; the claw; then fighting (bombs/water
  bombs from the drop hatch).

## Left to the builder

Exact numbers (masses, areas, thrusts, thresholds), the socket layout per
part, how models are made per part (Blender pipeline or procedural), the
exact jobs and island layouts within the guidance above, how the scene is
split into components, the analytics event names, and the perf budget
numbers.
