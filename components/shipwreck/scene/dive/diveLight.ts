import type { Camera, Color, FogExp2, SpotLight, Vector3 } from "three";
import type { DiveWaterLook } from "@/lib/shipwreck/dive";

/**
 * The deep's darkness, murk and searchlight (spec R13, R14): while diving,
 * every environment (night, afternoon, storm and Giglio's night) takes its
 * fog, background, ambient light, daylight and lamp from the site's water
 * at the sub's depth (`diveWater`). Outside a dive nothing here runs.
 */

/** A spot light's shape: how wide, how soft its edge, how it falls off. */
export interface LampShape {
  /** Half-angle of the cone (rad). */
  angle: number;
  /** 0..1 of the cone that is the soft edge. */
  penumbra: number;
  /** How fast it dims with distance (2 is physical, 0 none). */
  decay: number;
}

/**
 * The searchlight while diving (R13). Tuned so a hull 2–3 m off keeps its
 * paint and texture (no white wash over the frame: the 1.0 lamp's 320 cd
 * at decay 1.1 clipped even 8 m off) while 15–25 m off still shows in
 * clear water (as far as the fog lets anything show), and the dark stays
 * dark outside the beam:
 *
 * - `decay` 0.7 (gentler than physical) squeezes the near-to-far range: a
 *   hull 3 m off gets 2× the light of one 8 m off, not 7×, so a dark
 *   thing in the beam 5–10 m off reads (Task 7: an anchor 8 m ahead went
 *   from near black to plainly rust-brown).
 * - `candela` at full power (the abyss): white paint 3 m off stays just
 *   under white after the tone mapper (brightest pixel about 235, no
 *   bloom), black paint 3 m off shows its plates and rivets.
 * - A wide cone with a wide soft edge (`angle`, `penumbra`), so a hull
 *   filling the window close up is lit across it with no hard rim.
 * - It hangs `aboveM` over the window and points along the look (its
 *   axis parallel to the view's, `aimM` ahead), so the beam's middle is
 *   the window's middle at every distance: a thing straight ahead 5–10 m
 *   off is in the hot spot, not under it. (Task 6 hung it 1.5 m up aimed
 *   at the view 10 m ahead, which put the hot spot over the middle
 *   nearer in and left an anchor 8 m ahead dark under a lit strake.)
 */
export const DIVE_LAMP = {
  candela: 10,
  angle: 0.62,
  penumbra: 0.85,
  decay: 0.7,
  aimM: 10,
  aboveM: 0.5,
} as const;

/**
 * Hangs the dive's lamp on the camera (spec R13): `DIVE_LAMP.aboveM` over
 * it, aimed along the camera's look (`aimM` ahead, parallel to the view).
 * Writes `pos` and `target` (world). The environments' lamp, the beam's
 * cone and the snow's lit specks all use it, so they agree.
 */
export function placeDiveLamp(
  camera: Camera,
  pos: Vector3,
  target: Vector3
): void {
  pos.copy(camera.position);
  pos.y += DIVE_LAMP.aboveM;
  camera.getWorldDirection(target);
  target.multiplyScalar(DIVE_LAMP.aimM).add(pos);
}

/** The lamp's colour (a cool white LED, as the environments' lamps). */
export const DIVE_LAMP_COLOR = 0xd8ecff;

/**
 * Each environment's light levels at the top of the water, which the
 * site's water scales (`look.ambient` is 0.04..0.6, `look.sun` 0..1).
 */
export interface DiveLightBase {
  /** Ambient (hemisphere) intensity that `look.ambient` multiplies. */
  ambient: number;
  /** The sun's intensity that `look.sun` multiplies (0 without a sun). */
  sun: number;
}

/**
 * Lights the dive (R13, R14) from the water at the sub's depth: the fog
 * and the background are the water's colour and density, ambient is the
 * base's times the water's (a whisper in the abyss), the sun the base's
 * times daylight's share (none without one), and the lamp the dive's
 * shape, `DIVE_LAMP.candela` times the water's lamp power, reaching
 * `look.lampRangeM`. The lamp's aim (along the camera's look) is the
 * environment's, as outside the dive. Writes the three objects in place.
 */
export function applyDiveLight(
  look: DiveWaterLook,
  fog: FogExp2,
  background: Color,
  lamp: SpotLight,
  ambient: { intensity: number },
  sun: { intensity: number } | null,
  base: DiveLightBase
): void {
  fog.color.setHex(look.fog);
  fog.density = look.density;
  background.copy(fog.color);
  ambient.intensity = base.ambient * look.ambient;
  if (sun) sun.intensity = base.sun * look.sun;
  setLampShape(lamp, DIVE_LAMP);
  lamp.intensity = DIVE_LAMP.candela * look.lamp;
  lamp.distance = look.lampRangeM;
}

/**
 * Puts a lamp's shape (angle, soft edge, falloff) back, or on: plain
 * uniforms, so nothing recompiles. Each environment calls it with its own
 * shape when not diving, so a dive's lamp never lingers after it.
 */
export function setLampShape(lamp: SpotLight, shape: LampShape): void {
  lamp.angle = shape.angle;
  lamp.penumbra = shape.penumbra;
  lamp.decay = shape.decay;
}
