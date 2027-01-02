# Look rules

What makes a 3D game here look real, and in what order to do it. For every game,
where it fits. Bending a rule for a style (stop-motion, chalk, pixel art) is fine;
forgetting it is not.

The twelve come from a short video by @DriftofAI, "12 words that will make your AI
game look real!", which switches them on one at a time in a boat race. Gentry sent
it on 2027-01-01 because we keep finding these things out again in each game. The
video gives the words; the rest is what three.js and our own games taught us.

## The order

Surfaces first (1 to 4), then light (5 to 9), then the air and the lens (10 to
12). Halfway through, the video stops and says **"But the light is still
wrong."** That is the lesson: with four good surfaces it still looked like a toy,
and the sky, shadows and reflection did the most. So when something looks cheap,
fix the light before adding detail.

|     | Word                      | What it does                                     | Reach for it when                          | Cost (a rough guide)                |
| --- | ------------------------- | ------------------------------------------------ | ------------------------------------------ | ----------------------------------- |
| 1   | **Procedural noise**      | flat paint becomes ground, bark, foam, wear      | any large surface is one flat colour       | low                                 |
| 2   | **Normal map**            | ripples, grain and dents without more triangles  | a surface is smooth up close               | low                                 |
| 3   | **Roughness map**         | wet, worn and polished in one material           | everything shines the same, like rubber    | low                                 |
| 4   | **Ambient occlusion**     | dark where things touch, in folds, under trees   | things seem to float                       | none baked, high live               |
| 5   | **HDRI sky**              | the surroundings light everything and show in it | metal looks grey, shade looks black        | low                                 |
| 6   | **Soft shadows**          | one clear light, edges that soften with distance | no clear time of day, or cut-out shadows   | medium                              |
| 7   | **Planar reflection**     | flat water, a mirror or a wet floor reflects     | there is a large flat shiny surface        | high: the scene is drawn again      |
| 8   | **Subsurface scattering** | leaves, lampshades, curtains, wax, ears glow     | light is behind something thin             | low when faked                      |
| 9   | **Volumetric light**      | the air is lit: beams, haze, far things fade     | the far end is as crisp as the near end    | low for haze, medium for beams      |
| 10  | **Particles**             | spray, dust, embers, steam                       | something moves or burns and nothing flies | low, if they stay small             |
| 11  | **Motion blur**           | speed is felt                                    | it is fast and doesn't feel it             | medium                              |
| 12  | **Color grade**           | one picture, warm lights and cool shade          | always, last                               | low, in a pass that is there anyway |

## How we do each one

- [ ] **1. Noise.** Two or three sizes at once, and let it change colour and
      roughness together. One size of noise looks like camouflage.
- [ ] **2. Normal map.** Three strengths matter more than one good map: strong
      near, faint far, or distant water and brick will shimmer.
- [ ] **3. Roughness.** The map most often left out. Edges that hands touch are
      smoother, corners are duller. Wet is darker **and** smoother.
- [ ] **4. Occlusion.** Bake it into anything that never moves. Live occlusion is
      half size, and the first thing to drop on a slow iPad. A soft dark patch
      under a moving thing does most of the job for nothing
      (`components/tides-out/engine/air.ts`).
- [ ] **5. Sky.** Set `scene.environment`. It needn't be a photo: draw the game's
      own sky small and light everything from that, so they always agree
      (`components/tides-out/engine/sky.ts`,
      `components/bug-safari/engine/light.ts`). Take the sun's disc out of it if
      a directional light is the sun, or it shines twice. Indoors, the room is
      the sky: light loose things from probes inside it.
- [ ] **6. Shadows.** One main light with a colour, and a fill of the opposite
      temperature; never white light and grey shade. In three 0.186
      `PCFSoftShadowMap` is gone: use `PCFShadowMap` with `shadow.radius`, or
      `VSMShadowMap` (where everything that receives a shadow also casts one).
      Fit the shadow camera tightly round what is seen. If the light and the
      place don't move, bake it: that is what makes rooms look real.
- [ ] **7. Reflection.** Only for a surface that is flat and large. Half size or
      less, leave out small things, and bend it with the normal map. Anything
      smaller or curved takes the sky from rule 5. Never two in one view.
- [ ] **8. Glow through thin things.** No real scattering needed: add some of the
      light from behind, tinted with the thing's own colour, strongest when you
      look towards the light.
- [ ] **9. Air.** Haze in the horizon's colour so land melts into the sky
      (`components/wingworks/look/goldenHour.ts`), and warmer towards the sun.
      Beams need something to pass through and a gap to come in by. Go easy: too
      much looks like a dirty window.
- [ ] **10. Particles.** In the video spray starts as white balls and becomes thin
      streaks: that one change is most of it. Many small, stretched the way they
      fly, lit by the scene, gone in under a second. A few big soft ones close to
      the camera cost more than hundreds of small ones.
- [ ] **11. Motion blur.** Only for speed, and only on what rushes past: the thing
      you steer, and whatever you must read, stays sharp. Streaks and a slightly
      wider view do most of it. Off with reduced motion. Not for slow games.
- [ ] **12. Grade.** Do it last, in one place, and check it against the frame
      without it. Amber lights, cool shade, no pure black or white, a little bloom
      on what is really bright only. Choose the tone mapping by looking: ACES
      greyed Wingworks' greens and sea, Neutral kept them, and AgX suits dark
      rooms with bright lamps.

## Which ones matter where

- **Water and boats:** 5, 7, 2, 10, then 9.
- **Rooms:** baked light first (4 and 6 together), then 3, 5 from inside the room,
  8 on lampshades and curtains, 12. A little dust in a beam. No 11.
- **Outdoors, seen from afar:** 6, 9, 1, 8 on leaves.
- **Fast games:** 10, 11, then a wider view. Keep the road readable.
- **Small things close up:** 3, 2, 5, and a lens with shallow focus.

## Rules that come before all of it

- **It still has to play.** What matters must be easier to see afterwards, not
  harder. Haze, grade and blur all hide things. In a hiding game, no light may
  point at a good hiding place, and a player must be lit like the things around
  them.
- **Shape before shine.** These don't save a blobby model or an empty place.
- **The boys' iPad mini 6 decides.** Have steps down, drop the most expensive
  first (live occlusion, blur, reflection) and keep the grade: it costs least and
  carries the look. Step down only, never back up
  (`components/tattletale/engine/pace.ts`).
- **Show it with and without.** One camera, one change, two pictures. If nobody can
  tell them apart, take it out.
- **One bad dot spreads.** A single broken pixel (NaN) grows into a black hole in
  bloom and blur: clamp what goes in. Ours came from `pow` of a number just below 0.

## A room baked in Blender

What Gran's real living room taught us (`scripts/tattletale-rooms/real/`,
`components/tattletale/rooms/real/`).

- **Bake the bounce, keep the lamps live.** What can move (a player, and every
  thing that could be one) is never in the bake. It takes bounced light from a grid
  of probes and the lamps themselves from live lights, all of it, so what just
  arrived looks the same as what was always there. Prove it by swapping one for the
  other and comparing photos dot by dot (`proof.mjs`).
- **A live lamp must reach all that its baked self does.** Its shadow camera sees
  only so wide. Past that the walls are lit and tall things aren't, which looks like
  a dull material and isn't.
- **A mirror needs a flat normal map.** One number all over the glass, and a fair
  bit of roughness. Compression leaves steps in a scanned one, and each step tears
  the reflection. Carry it on a little under the frame, or the edge is a staircase.
- **Normal maps at a third of the size:** x in the color, y in the alpha, as ETC1S,
  and work z out in the shader. Nobody could tell it from UASTC.
- **Feel where things stand from the mesh that is drawn.** Let a script write the
  rules' shelves and boxes (`rules.py`), and press seats level, or things float.
- **Name the files by what's in them** (`?v=`, written by `pack.mjs`). Browsers keep
  them, and an old mesh under new light is a broken room.
- **Two three.js traps.** The clear color is converted for whatever target is bound
  when you set it. And a look that was thrown away must not touch the renderer
  again when its files arrive late.
