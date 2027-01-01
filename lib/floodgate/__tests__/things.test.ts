import { KINDS, pivotOf } from "../things";
import { THING_IDS, TOY_IDS } from "../types";

test("every thing has a size and a depth that lifts it", () => {
  for (const id of THING_IDS) {
    const k = KINDS[id];
    expect(k.r).toBeGreaterThanOrEqual(0.5);
    expect(k.h).toBeGreaterThan(1);
    expect(k.floatsAt).toBeGreaterThan(0);
    expect(pivotOf(id)).toBeLessThanOrEqual(k.h / 2);
  }
});

test("only toys are loose, and what is built needs a current to go", () => {
  for (const id of THING_IDS) {
    const isToy = (TOY_IDS as readonly string[]).includes(id);
    expect([id, KINDS[id].grip === 0]).toEqual([id, isToy]);
  }
});
