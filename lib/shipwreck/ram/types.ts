import type { ShipId } from "../ships/types";

/**
 * A rammer: the ship that struck her (spec R12 of the Olympic, R13 of ram
 * mode). Plain data, independent of who she is: what struck her, where
 * along her, from which side, at what angle and speed. The scene draws
 * whatever `kind` names.
 */

/** Which ship strikes: HMS Hawke (the Olympic's real afternoon) or, in ram
 *  mode, any ship of the game (her `ShipId`). */
export type RammerKind = ShipId | "hawke";

export interface RammerSpec {
  kind: RammerKind;
  /** Where her bow strikes, ship-frame x of the struck ship (m). */
  hitX: number;
  /** The struck ship's side it hits. */
  side: "port" | "starboard";
  /** Degrees between the rammer's course and the struck ship's at contact. */
  angleDeg: number;
  /** The rammer's speed at contact (knots). */
  speedKn: number;
  /** Shown seconds of her run-in before contact. */
  approachS: number;
  /**
   * Her run-in (`rammerPose`): `"beside"` steams beside the struck ship
   * and turns in (the Hawke's, the real afternoon); `"straight"` comes
   * straight in on her final course for the whole run-in, laid out back
   * from the hit point (ram mode: on time whatever the struck ship's
   * speed, stopped included). Missing: `"beside"`.
   */
  path?: "beside" | "straight";
  /** How far her bow tip is ahead of her origin (m, her ship frame's
   *  midships). Missing: the Hawke's (`RAMMER_BOW_X`). */
  bowXM?: number;
  /** How far her bow went in and crushed (m, `ram/energy.ts`): the
   *  scene's crush. Missing: the Hawke's model crush (as before). */
  crushM?: number;
  /** How far her bow went on past first touching the struck side (m,
   *  along her line: `RamDamage.approachM`): the scene drives her in that
   *  far while her bow crushes (`rammerPose`), so her crushed stem stays
   *  at the side. Missing: none (the Hawke's, as before). */
  approachM?: number;
  /**
   * Seconds her bow stays in the struck side after contact before she
   * backs off (`rammerPose`): her bow crushes and drives in as usual, but
   * the recoil, the swing, the heel and the loss of way wait this long.
   * The Storstad's "about five seconds" in the Empress's side (the
   * Empress's `BOW_OUT_S`). Missing: 0 (she comes off at once).
   */
  holdS?: number;
  /**
   * After her recoil she keeps drifting out from the struck side at this
   * speed (m/s), as the Storstad fell away from the Empress into the fog.
   * Missing: 0 (she stops about `RECOIL_MS × RECOIL_TAU_S` off).
   */
  driftMs?: number;
  /**
   * Her bow stays in the side for good (the Empress's What-if toggle
   * "Storstad backs out" off: R10, Kendall's request that she keep her
   * bow in the gash): no recoil, swing, heel or drift after the blow.
   * Missing: false.
   */
  staysIn?: boolean;
  /**
   * Her steering holds and she never touches the struck ship (the American
   * Heritage's What-if toggle "Steering works": R9 of her spec): she keeps
   * her straight course up the struck ship's line at `speedKn` for the whole
   * run, `PASS_BY_OFF_M` out from the struck side, abreast the hit point at
   * contact (`rammerPose`). No blow, crush, spray, hold or recoil. Missing:
   * false.
   */
  passBy?: boolean;
  /**
   * A ram-mode rammer (`ramRun`): a ship of the game the player aimed at
   * her, in either ram sea (`isRamSpec` reads it). Missing: a story's own
   * rammer (HMS Hawke, the Storstad, the Stockholm, ...).
   */
  ram?: true;
}
