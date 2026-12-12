import type { BoatRecipe, RigPart, V3 } from "./titanicRecipe";

/**
 * Gravity davits for boats stowed on deck (the 1950s liners': the Andrea
 * Doria's and the Stockholm's): at each end of a boat an arm rising from
 * its foot inboard of her, curving up and out over her outboard gunwale,
 * and its frame's foot on the deck (medium and high quality). One fixed
 * rig part (`ShipRecipe.rig`), so they cost no draw call of their own; the
 * recipe's own `davits` (the Titanic's radial ones) stay empty.
 */
export function gravityDavits(
  boats: readonly BoatRecipe[],
  color: number,
  id = "davits"
): RigPart {
  const spars: RigPart["spars"] = [];
  const boxes: NonNullable<RigPart["boxes"]> = [];
  for (const b of boats) {
    const s = b.side === "port" ? 1 : -1;
    const y = Math.abs(b.y);
    const yIn = y - b.beam / 2 - 0.6;
    const yOut = y + b.beam / 2 + 0.15;
    const gunwale = b.z + b.depth;
    for (const dx of [-1, 1]) {
      const x = b.x + dx * (b.length / 2 - Math.min(1.2, b.length * 0.15));
      const z0 = b.deckZ;
      const pts: V3[] = [
        [x, s * yIn, z0],
        [x, s * yIn, z0 + 1.1],
        [x, s * (yIn + 0.9), gunwale + 0.7],
        [x, s * (y + 0.4), gunwale + 1.05],
        [x, s * yOut, gunwale + 0.55],
      ];
      for (let i = 0; i < pts.length - 1; i += 1)
        spars.push({
          a: pts[i],
          b: pts[i + 1],
          r0: i === 0 ? 0.2 : 0.15,
          r1: 0.15,
          paint: color,
          thin: true,
        });
      boxes.push({
        c: [x, s * (yIn - 0.3), z0 + 0.3],
        size: [0.4, 0.9, 0.6],
        paint: color,
        lod: 1,
      });
    }
  }
  const mid = boats.length ? boats[0] : null;
  return {
    id,
    pivot: [mid?.x ?? 0, 0, mid?.deckZ ?? 0],
    spars,
    boxes,
    fixed: true,
  };
}
