import type { Opening, ShipSpec } from "../ships/types";

/**
 * An air raid's What if (the Arizona's, `ShipSpec.bomb`). Spots are her
 * compartments: where the big bomb strikes. Every run keeps the near
 * misses' sprung plates (her real openings before `bomb.hitT`): they
 * happen whatever is chosen. Her real spot gives her real blast exactly
 * (the real openings from `hitT` on, and the torn bulkheads with them:
 * `holdsRealBlast`). Another magazine (`bomb.magazines`) blows up the same
 * way, the blast moved along her to it. Any other space gets one bomb's
 * hole (`bomb.hole`) at its middle. None chosen: the big bomb misses.
 */
export function bombOpenings(
  spec: ShipSpec,
  ids: readonly string[]
): Opening[] {
  const bomb = spec.bomb;
  if (!bomb) return [...spec.realNight];
  const near = spec.realNight.filter((o) => (o.t ?? 0) < bomb.hitT);
  const blast = spec.realNight.filter((o) => (o.t ?? 0) >= bomb.hitT);
  const out: Opening[] = [...near];
  const comps = spec.compartments;
  const realComp = comps.find((c) => c.id === bomb.spot);
  for (const id of ids) {
    const comp = comps.find((c) => c.id === id);
    if (!comp) continue;
    if (id === bomb.spot) {
      out.push(...blast);
      continue;
    }
    if (bomb.magazines.includes(id) && realComp) {
      const dx =
        (comp.fromX + comp.toX) / 2 - (realComp.fromX + realComp.toX) / 2;
      for (const o of blast) {
        const x = o.x + dx;
        const at = comps.find((c) => x >= c.fromX && x < c.toX);
        if (!at) continue;
        out.push({ ...o, x, compartmentId: at.id });
      }
      continue;
    }
    out.push({
      compartmentId: id,
      areaM2: bomb.hole.areaM2,
      zLow: bomb.hole.zLow,
      zHigh: bomb.hole.zHigh,
      x: (comp.fromX + comp.toX) / 2,
      side: bomb.side,
      t: bomb.hitT,
    });
  }
  return out;
}

/**
 * Does a run hold her real blast (her real openings from `bomb.hitT` on,
 * each matched by place, area and time)? Her torn bulkheads (`kind:
 * "damage"` doors) come only with it.
 */
export function holdsRealBlast(
  spec: ShipSpec,
  openings: readonly Opening[]
): boolean {
  const bomb = spec.bomb;
  if (!bomb) return false;
  const blast = spec.realNight.filter((o) => (o.t ?? 0) >= bomb.hitT);
  if (blast.length === 0) return false;
  return blast.every((b) =>
    openings.some(
      (o) =>
        o.compartmentId === b.compartmentId &&
        o.x === b.x &&
        o.areaM2 === b.areaM2 &&
        o.side === b.side &&
        (o.t ?? 0) === (b.t ?? 0)
    )
  );
}

/** Does a run's big bomb set off a magazine (an opening at `bomb.blastT`)? */
export function hasBlast(
  spec: Pick<ShipSpec, "bomb">,
  openings: readonly Pick<Opening, "t">[]
): boolean {
  const bomb = spec.bomb;
  return !!bomb && openings.some((o) => (o.t ?? 0) === bomb.blastT);
}

/** Does a run's big bomb strike her at all (any opening from `hitT` on)? */
export function hasBigBomb(
  spec: Pick<ShipSpec, "bomb">,
  openings: readonly Pick<Opening, "t">[]
): boolean {
  const bomb = spec.bomb;
  return !!bomb && openings.some((o) => (o.t ?? 0) >= bomb.hitT);
}
