/**
 * A rammer: the ship that struck her (spec R12). Plain data, independent of
 * who she is, so a later "ram mode" (any ship rams any ship) can reuse it:
 * what struck her, where along her, from which side, at what angle and
 * speed. The scene draws whatever `kind` names (only the Hawke now).
 */

/** Which model strikes. Ram mode later adds kinds (any ShipId's model). */
export type RammerKind = "hawke";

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
}
