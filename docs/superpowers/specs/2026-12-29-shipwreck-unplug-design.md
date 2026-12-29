# Shipwreck: Pull the plug (1.96)

**Why:** the sons (6 and 8) asked to unplug the ocean. Fun and funny, but the
sea and the ships look real: the joke is the plug, not a cartoon.

**What:** a "Pull the plug" tile on the start screen opens its own screen and
its own 3D (one WebGL context at a time, as Bath time and the beach).

1. `ready`: the picked ship beside a giant chain. Five heaves pull the plug.
2. `pop`: under the sea, the plug comes out.
3. `drain`: a whirlpool. Ships go round, taps throw rubber ducks in.
4. `stuck`: she goes in nose first and blocks the hole. Six shoves.
5. `gulp`: through she goes, and the last of the sea after her.
6. `dry`: stand on the sea bed and look all round for eight things out of a
   pool, laid out differently every visit. An octopus runs off twice. Finds are
   kept in the save (`seabed`, optional, no new save version).
7. `fill`: plug in, a giant tap fills the sea, and she comes out of the tap.

**Rules:** nobody aboard ("everybody got off first"), nothing is hurt (every
animal has a puddle), pretend things say they are pretend. The Arizona, the
Lexington and the Fitzgerald are graves: the Poseidon (made up) stands in.

**Approaches:** in the main night scene (real water and ships, but its sea is
flat, endless and tied to the sim: too much to unpick) or its own screen
(chosen: nothing else can break). No new analytics event.

**Where:** `lib/shipwreck/unplug/` (pure: the run, the finds, the words) and
`components/shipwreck/unplug/` (the scene, the screen, the sounds).
