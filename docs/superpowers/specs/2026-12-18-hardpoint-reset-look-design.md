# Hardpoint: the Reset look (decided 2026-12-18, replaces Blacklight)

Gentry's words: "way too army military brown… I hate the military", "the Walkers look cheesy, too bulky, like a Buzz Lightyear toy… we need sleeker, higher fidelity", like the step from Ship Builder to Shipwreck. "Post-apocalyptic, but it's a farm… a cultural reset." Inspiration: the film **Oblivion** (2013): beautiful landscapes (snow, water, greenery, ocean) with sleek high tech in them. Ranks and duels stay; military styling goes.

## The world on screen

- **Nature is the colour.** Big, clean, beautiful places in clear daylight or golden hour: green valleys, wheat, still lakes, ocean cliffs, snow peaks, long views, soft haze, real skies. Not brown, not grim, not rubble.
- **Tech is sleek and clean:** pale ceramic white and soft grey panels, dark smoked glass, brushed light metal, thin light seams. Think Oblivion's Bubbleship, Tower 49 and drones: smooth curves, tight panel lines, precise. No rust, no camo, no stencils, no sandbags, no ammo crates, no splatter paint.
- **Faction colour** appears as light (seams, visors, thin lines, numbers), never as paint splats or big fills. Brass Legion warm gold `#f2c14e`, Red Rattlers signal coral-red `#ff4d3d`, The Quiet violet `#9b7bff`, Overwatch cyan `#3fd8ff`. Neutral is soft white.
- **Each faction's ground (battle backdrop):** Brass: terraced farmland valley at golden hour with a white relay spire. Rattlers: ocean cliffs and a long beach, surf, wind. The Quiet: a misty lake in a pine forest at dawn, a drowned white tower. Overwatch: a snow ridge above the clouds, a glass observatory. Your farm: the green plain, wheat, the vent in the field.

## The Walkers

- Tall, slim, sleek, athletic proportions (long legs, narrow waist, compact cockpit/head), not bulky boxes. Smooth, curved, beveled panels with tight seams; layered armour over a visible dark mechanical frame (pistons, cables) at the joints. Pale ceramic panels with smoked-glass canopy and faction-colour light seams. Each commander's Walker keeps its silhouette identity (its weapon, its signature part) in the sleek language.
- Higher fidelity: more geometry where it shows (curves, bevels), physically based materials with environment reflections (an environment map / PMREM from a sky), soft shadows, a little ambient occlusion. Learn from Shipwreck (components/shipwreck/model, components/shipwreck/scene/Environment.tsx). Prebuilt animations are fine; they don't need to be interactive.
- Must stay cheap enough for an older iPad: instancing and merged geometry, one shadow-casting light, sensible poly budgets; `e2e/perf.spec.ts` style budgets may be raised once if needed (PERF_UPDATE=1).

## UI

- Clean, light and precise: dark smoked-glass panels with soft blur over the landscape, thin 1px light lines, soft white text, faction colour for numbers and the primary button. Rounded 6px corners on panels, 4px on buttons. Keep Saira / Saira Extra Condensed but sentence case; no stencil, no all-caps shouting except the HARDPOINT wordmark.
- Still no nudges: nothing pulses to beg for a tap.

## End of battle (replaces the slapstick falls)

Killing blow → hit-stop (a short freeze) and the music cuts → the losing Walker is "doomed": sparks, it staggers and lists, smoke, the camera pushes in and the colour drains from everything but it → the core goes: white flash, shockwave, debris → the wreck held for a beat in the landscape, embers and smoke drifting → a clean title appears (thin bright type on a smoked-glass bar, e.g. VICTORY / HARDPOINT HELD, or WALKER DOWN in defeat), no bounce → the debrief counts up. Defeat is cool and quiet, the winner's one line, never mockery. Several variations so it doesn't repeat, all dignified: no gags.

## Tone

Adult, for Gentry. World and tone rules: docs/superpowers/specs/2026-12-17-hardpoint-world-design.md.

## Addendum (Gentry, later that night)

"Oblivion is kind of stark, but they'd have pretty bright colours… great lasers… clean sleek whites, majestic landscapes. That's exactly where we gotta go." Stark clean white tech; majestic landscapes; bright saturated accent colour used boldly but sparingly; crisp bright laser and light-beam effects with a soft glow.

## How it is built (0.66.0)

- **Tokens in one place.** `components/hardpoint/styles.ts` (`HANGAR_BG`, `GLASS`, `SCREEN_VEIL`, `PANEL`, the buttons, `THIN` for the wordmark and end titles), `menu/look.ts` (headings, sheets, the backdrop), `faction/factionStyle.ts` (faction light: `NEON_VAR`, `SIDE_NEON`, the card frames). Lines are white at 15-25% opacity; glass is `#0a1017` at 55-80% with a blur.

| Token     | Value           | Use                                   |
| --------- | --------------- | ------------------------------------- |
| base      | `#0b1118`       | under the landscape, card bodies      |
| glass     | `#0a1017` / 60% | panels, slots, bars, sheets           |
| line      | white / 15%     | 1px borders, dividers                 |
| ink       | `#eef2f7`       | text                                  |
| muted     | `#a9b4c2`       | secondary text                        |
| brass     | `#f2c14e`       | Brass Legion                          |
| rattlers  | `#ff4d3d`       | Red Rattlers                          |
| quiet     | `#9b7bff`       | The Quiet                             |
| overwatch | `#3fd8ff`       | Overwatch (`#7fe6ff` where it's text) |
| neutral   | `#e8eef6`       | neutral cards                         |
| danger    | `#ff5a4e`       | damage                                |

- **Grounds.** `scripts/hardpoint-grounds/` raymarches each ground in a shader (terrain, water, snow, cloud sea, fog, the white structures with a seam of faction light) and bakes `public/hardpoint/grounds/<GROUND_VERSION>/ground-<id>-wide|tall.webp`. `components/hardpoint/ground/Ground.tsx` lays one under a screen with a veil of smoked glass. The title is the farm, menus are your faction's ground, a battle is fought on the foe's ground.
- **End of a battle.** `components/hardpoint/cinema/doom/`: a clear 3D canvas over the ground picture (`doomStage.ts`), the picture drained and pushed in from the film's `look`. Nine endings: doomed by `stagger`, `kneel` or `sag`; the core goes in a `flash`, a `pillar` of light or an `implode` (`battle/falls.ts` deals them; a Warlord's is always a pillar). The killing blow is a white laser held through the freeze; the music cuts with `cueScore({ kind: "finish" })`. Then `CommanderDefeat` / `EndOverlay`: the face on a pane of glass, the last words, a thin VICTORY or WALKER DOWN title on a glass bar, the rounds counted up.
- **Not yet:** the Walker and unit art is still the Blacklight paint (the sleek Walkers are their own release); the matchup entrance and the Hangar still stand in the black hall.
