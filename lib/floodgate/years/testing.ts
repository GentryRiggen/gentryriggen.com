import { dawn, newYears, carryBridge, dropBridge } from "../session";
import type { Session } from "../types";
import { Player } from "../__tests__/player";
import { makeLand } from "./land";
import { newHad, type YearsHad } from "./run";
import { SEEDS } from "./seeds";

/** What the flood years' tests share. */

export const SEED = SEEDS[0].seed;

export const open = (had: YearsHad = newHad(SEED), size?: number): Player => {
  const s = newYears(had, size);
  dawn(s);
  return new Player(s).wait(0.1);
};
export const years = (p: Player) => p.s.years!;
/** Nothing comes down at all, or far too much does. */
export const DRY = 0.01;
export const DROWNED = 40;
/** To the end of the flood. */
export const sitOut = (p: Player) => {
  p.letItCome();
  p.waitFor(() => years(p).stage !== "flood", 60);
  return p;
};
export const landOf = (s: Session) => s.field.ground.slice();
export const aside = [
  [-20, 30],
  [-12, 30],
] as const;

/** A year with a bridge to put somewhere. */
export const river = makeLand(SEED).riverX;
export const had: YearsHad = {
  ...newHad(SEED),
  year: 2,
  past: [1],
  boons: ["cart"],
  grown: [{ plot: -1, want: "bridge" }],
  bridge: { x: river(30) + 9, z: 30, yaw: 0 },
};
export const put = (p: Player, x: number, z: number) => {
  carryBridge(p.s, x + 4, z);
  carryBridge(p.s, x, z);
  dropBridge(p.s);
  p.wait(0.2);
};
