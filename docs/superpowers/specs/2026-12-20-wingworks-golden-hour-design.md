# Wingworks 0.3.0 "Golden hour": design note

Gentry saw four painted key-art pieces (`wingworks-shots/art/1-4` in the main
checkout, also `public/home/games/wingworks.jpg`) and said: "this beach sunset
vibe with that beautiful color of water and sunset is amazing. The game needs
to actually feel like this!!! In Game! I love the art style of blocky
landscapes yet elegant and pretty." The art is the target, not a marketing
lie. This release makes the game look like it. Looks only: the sim, physics,
world heights and saves do not change (one exception, the attach fix below,
which changes where two kinds of part sit, not what any save holds).

## What the art has and the game lacks

| Art                                                                                          | Game today (0.2.0)                                 |
| -------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Low warm sun (15-25 degrees up), long shadows, sun shafts, warm haze toward the horizon      | Sun 37 degrees up, white-blue haze, midday feel    |
| Faceted terrain, each facet a slightly different tone, yellow-green lit and deep green shade | Flat even greens, facets barely read               |
| Sandy beaches, rocky headlands, a white foam line                                            | Thin sand, no rock at the shore, a faint foam band |
| Glowing turquoise shallows into deep blue, faceted, a glitter path toward the sun            | Mostly flat mid blue                               |
| Big soft sunlit clouds, gold on the sun side, lavender-peach underneath                      | Small white puffs high up                          |
| Palms and rounded trees                                                                      | Present, colours cool                              |
| White, orange and blue paint warmed by the light, soft shadows                               | Cool, flat white                                   |
| A warm sunlit hangar, doors open, sunbeams across the floor                                  | Cool grey hangar, plain concrete                   |

## Decisions

1. **One sun for both screens.** Direction to the sun, world space (+x east
   along the runway, +y up, +z south): `normalize(0.45, 0.36, -0.82)`, about
   21 degrees up, ahead and to the left on takeoff, and shining in through the
   hangar's open doors (which face -z). Both scenes read it from one module,
   `components/wingworks/look/goldenHour.ts`, with the sky, haze and light
   colours. Tuning may move the elevation between 14 and 24 degrees.
2. **One golden sky.** `Sky.tsx` and `FlightSky.tsx` become one `GoldenSky`:
   warm gold-peach at the horizon, soft teal-blue overhead, a wide glow round
   the sun, a soft sun disc with a bloom sprite. Haze (fog) is the horizon
   colour, warmer toward the sun.
3. **One world.** The hangar's doors open on the same island the flight draws
   (the flight's land, sea, woods, buildings and clouds), not the hangar's
   separate `Island`. What you see outside the doors is where you take off.
4. **Cheap tricks, no post-processing.** Vertex colour, flat shading,
   the existing single shadow map, procedural shaders, additive sprites for
   shafts and glows. No EffectComposer, no bloom pass, no SSAO, no extra
   render targets. Per-pixel cost is watched: the sea already covers most of
   the screen, so shafts and glows are few, soft and small in overdraw.
5. **Fewer draw calls for the plane in flight.** Each part's still pieces are
   merged into one mesh per paint for the flying plane (rebuilt when a part
   tears off). The hangar keeps one group per part for picking.
6. **A budget.** `e2e/perf.spec.ts` gets Wingworks scenes (hangar, flight over
   the island, flight over the sea) in `e2e/perf-budget.json`, measured before
   the look changes and after; the flight's draw calls should go down, not up.
7. **Reduced motion.** The water's waves and glitter slow to near still, no
   drifting dust in the hangar, no moving shafts; the look stays the same.
8. **The attach fix.** On a swept wing (the delta) an engine, pod or jet under
   the wing or on its tip sits at the leading edge where it is attached, not
   ahead of the wing's root. A twin pod under a wing hangs below it and
   clears the big wheels. Saves hold sockets, not positions, so old planes
   simply lay out the new way; none may become blocked or overlapping.

## Out of scope

New islands, deliveries, stars and locks (0.4.0). New parts. Changes to the
height function, collisions or flight model. UI restyling beyond what the
warmer scene needs for contrast.

## What a real iPad must check (Gentry)

Frame rate in flight over the island and over the sea on the iPad mini 6
home-screen app, load time to the hangar, the HUD's legibility against the
brighter sky, and the look in Reduce Motion.
