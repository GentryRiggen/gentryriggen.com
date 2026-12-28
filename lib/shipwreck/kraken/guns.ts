import {
  VASA_GUNPORTS,
  VASA_PORTS_A_SIDE,
  vasaHB,
  vasaSheerZ,
} from "../ships/vasa";
import type { KrakenGun } from "./ships";

/** The Vasa's guns on one side, in her own gunports' places (as her model
 *  spaces them): two decks of them, bow first. */
export function vasaGuns(): KrakenGun[] {
  const out: KrakenGun[] = [];
  for (const row of VASA_GUNPORTS) {
    if (row.side !== "port") continue;
    const step = (row.toX - row.fromX) / VASA_PORTS_A_SIDE;
    const mid = (row.fromX + row.toX) / 2;
    for (let i = 0; i < VASA_PORTS_A_SIDE; i += 1) {
      const x = row.toX - step * (i + 0.5);
      const z = row.z + vasaSheerZ(x) - vasaSheerZ(mid);
      out.push({ x, y: vasaHB(x, z) + 0.45, z });
    }
  }
  return out.sort((a, b) => b.x - a.x);
}
