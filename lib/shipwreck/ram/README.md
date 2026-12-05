# Rammers (the ship that struck her)

The Olympic was struck by HMS Hawke in the Solent on 20 September 1911.
Everything about the ship that struck her lives here, as plain data and
pure functions that do not know who the struck ship is. That is the seam
for a later **ram mode** (spec R12: any ship rams any ship). Nothing here
is ram mode; it is only shaped so ram mode can be added without
rewriting the Olympic.

## Files

| File                                          | What                                                                                                                                                                                                                                                                                        |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `types.ts`                                    | `RammerSpec`: which model (`kind`), where along her (`hitX`, struck ship's frame), which side, the angle and speed at contact, how long her run-in is shown (`approachS`). A ship carries one as `ShipSpec.rammer`.                                                                         |
| `hawke.ts`                                    | HMS Hawke's particulars, cited (118.1 m, 18.29 m beam, 7.24 m draught, two funnels, two masts).                                                                                                                                                                                             |
| `hit.ts`                                      | `rammerHitXFor(spec, openedIds)`: where the bow strikes in a run (the real place, or a What if's aftmost chosen room).                                                                                                                                                                      |
| `motion.ts`                                   | `rammerPose(rammer, t, target, out)`: the rammer's place, heading, heel and how smashed her bow is at shown time `t` (contact at 0), from the struck ship's place, heading, speed and half-breadth at the hit. Pure, closed form, no allocation with `out`. `rammerTurnAtS`, `rammerSpray`. |
| `components/shipwreck/model/hawkeGeometry.ts` | The Hawke's model: one `BufferGeometry`, bow at +x, waterline at y 0, an `aPart` per vertex (hull, deck, houses, funnels, masts, gun shields, guns, boats). About 506 triangles.                                                                                                            |
| `components/shipwreck/scene/Rammer.tsx`       | Draws `spec.rammer.kind`'s model (`BUILDERS` per kind) posed by `rammerPose`, crushes its bow in the vertex shader, and writes `SceneRuntime.rammer` for the spray, her wake and the camera. One draw call.                                                                                 |

## The path (`motion.ts`)

Worked in the sim's earth frame (x, y to port, heading as yaw), anchored
on the struck ship's pose at the hit (her run's first frame). In the hit
frame (u along her course, v out from her side):

1. **Run-in:** the rammer steams the struck ship's course and speed,
   abeam and astern of her, about 60 m off her side.
2. **Turn:** an arc at 2°/s toward her (`TURN_DEG_S`) until she is
   `angleDeg` off her course, starting at `rammerTurnAtS` (−21 s for the
   Hawke's 30°).
3. **Final run:** 6 s steady (`FINAL_S`) into the side at `hitX`, her ram
   at 3 m deep (`RAM_DEPTH_M`). At 0 her bow tip is on the side there.
4. **After:** her bow smashed over 1 s (`SMASH_S`), a recoil off the side
   (2.5 m/s, τ 8 s), her heading swinging back to keep 15% of the angle
   (τ 5 s), her way along the struck ship's course capped at 90% of the
   struck ship's speed and decaying (τ 15 s), so she falls astern and
   stops; a heel of about 10° peaking at 2.5 s and gone within 20 s.

`motion.test.ts` checks contact, the run-in, the angle, the smash, the
heel, purity, and that her bow never ends up inside the struck hull after
2 s, for a moving, a slower and a stopped target, on either side.

## What ram mode would add

- **More kinds.** `RammerKind` grows to any `ShipId`, and `BUILDERS` in
  `Rammer.tsx` builds that ship's model (a cheap stand-in at first: the
  full models are tens of thousands of triangles).
- **Holes from the rammer.** A `ramOpenings(target, rammer)` that opens
  the struck ship's rooms from the rammer's bow shape, speed and angle,
  instead of the Olympic's real (or What if) openings.
- **Either side.** The pose already handles `side: "port"`; the camera's
  Olympic shots assume starboard and would need a mirrored set.
- **Words.** The run-in captions ("She steams past the town of Cowes…",
  "HMS Hawke turns toward her!") are the Olympic's; ram mode needs words
  built from the two ships' names.
- **A picker.** UI to pick the rammer, the target, the side and the
  angle; none of it exists.
