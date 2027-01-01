/**
 * Hold it! in every valley, by a pretend builder: a wall round the town where
 * the floods it has seen came highest, more earth where it is lowest for that,
 * and whatever help comes first.
 */
import { heightAt, levelAt, waterAt } from "../sim";
import { VALLEY_IDS, type Hold, type ValleyId } from "../types";
import { VALLEYS } from "../valleys";
import { playIn, type Player } from "./player";

/** Pieces of wall all the way round. */
const PIECES = 20;
/** Higher than the water has been by this much is enough. */
const SPARE = 5;
const NEVER = -99;
type Spot = readonly [x: number, z: number];

/** The middle of each piece, close round the houses; `out`: further away. */
function ringOf(id: ValleyId): (k: number, out?: number) => Spot {
  const { things, hold } = VALLEYS[id];
  const { x, z, r } = hold.town;
  const homes = things.filter(
    (t) => t.kind === "house" && Math.hypot(t.x - x, t.z - z) <= r
  );
  const cx = homes.reduce((sum, t) => sum + t.x, 0) / homes.length;
  const cz = homes.reduce((sum, t) => sum + t.z, 0) / homes.length;
  return (k, out = 0) => {
    const a = (k / PIECES) * Math.PI * 2;
    const [ux, uz] = [Math.cos(a), Math.sin(a)];
    const reach = homes.map((t) => (t.x - cx) * ux + (t.z - cz) * uz + 4.5);
    const far = Math.max(5, ...reach) + out;
    return [cx + ux * far, cz + uz * far];
  };
}

const stageOf = (p: Player): Hold["stage"] => p.s.hold!.stage;

/** Lets it come and remembers how high the water stood outside. */
function watch(p: Player, id: ValleyId, seen: number[]): void {
  const at = ringOf(id);
  p.letItCome();
  while (stageOf(p) === "flood") {
    p.wait(0.25);
    for (let k = 0; k < PIECES; k++)
      for (const out of [2, 4]) {
        const [x, z] = at(k, out);
        if (waterAt(p.s.field, x, z) < 0.15) continue;
        seen[k] = Math.max(seen[k], levelAt(p.s.field, x, z));
      }
  }
}

function build(p: Player, id: ValleyId, seen: readonly number[]): void {
  const at = ringOf(id);
  const { field } = p.s;
  for (let n = 0; n < 80 && p.s.hold!.earthLeft > 4; n++) {
    let least = SPARE;
    let worst = -1;
    for (let k = 0; k < PIECES; k++) {
      const next = (k + 1) % PIECES;
      const [[ax, az], [bx, bz]] = [at(k), at(next)];
      const top = Math.min(
        heightAt(field, ax, az),
        heightAt(field, (ax + bx) / 2, (az + bz) / 2),
        heightAt(field, bx, bz)
      );
      const over = top - Math.max(seen[k], seen[next]);
      if (over < least) [least, worst] = [over, k];
    }
    if (worst < 0) return;
    p.stroke("pile", [at(worst), at(worst + 1)], 60);
  }
}

/** How many floods the builder holds, who has lost to `known` floods before. */
function holds(id: ValleyId, known: number, most: number): number {
  const seen = Array<number>(PIECES).fill(NEVER);
  for (const flood of [2, known]) {
    const before = playIn(id, "hold");
    before.s.hold!.held = flood - 1;
    watch(before, id, seen);
  }
  const p = playIn(id, "hold");
  const hold = p.s.hold!;
  build(p, id, seen);
  while (hold.held < most) {
    watch(p, id, seen);
    if (stageOf(p) === "over") break;
    p.take(hold.offer![0]).wait(5);
    build(p, id, seen);
  }
  return hold.held;
}

describe.each(VALLEY_IDS)("%s", (id) => {
  test("the town is dry to begin with, and its finds are hidden", () => {
    const p = playIn(id, "hold").wait(10);
    expect(stageOf(p)).toBe("build");
    expect(p.s.finds.every((f) => !f.isFound)).toBe(true);
    const { town } = VALLEYS[id].hold;
    const homes = p.s.things.filter(
      (t) =>
        t.kind === "house" && Math.hypot(t.x - town.x, t.z - town.z) <= town.r
    );
    expect(homes.length).toBeGreaterThan(1);
  });

  test("nothing done, the town is wet by the third flood", () => {
    const p = playIn(id, "hold");
    const hold = p.s.hold!;
    while (stageOf(p) !== "over" && hold.held < 3) {
      p.letItCome().wait(17);
      if (hold.offer) p.take(hold.offer[0]);
    }
    expect(hold.held).toBeLessThan(3);
  });

  test("a decent wall holds two floods or more, and not for ever", () => {
    const tries = [3, 4].map((known) => holds(id, known, 12));
    expect(Math.max(...tries)).toBeGreaterThanOrEqual(3);
    expect(Math.min(...tries)).toBeGreaterThanOrEqual(2);
    expect(Math.max(...tries)).toBeLessThan(12);
  });
});
