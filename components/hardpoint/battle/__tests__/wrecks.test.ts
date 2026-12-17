import { SHOT_LOOK, dronesOf, shooterOf } from "../impact/looks";
import {
  nextWrecks,
  pickWreck,
  WRECKS,
  type WreckId,
  wreckPieces,
} from "../impact/wrecks";
import { FX_MS } from "../fx";

describe("how a wrecked card comes apart", () => {
  it("shows every way before any comes round again", () => {
    let seen: readonly WreckId[] = [];
    const shown = new Set<WreckId>();
    for (let seed = 1; seed <= WRECKS.length; seed++) {
      const id = pickWreck("quiet", seed, seen);
      expect(shown).not.toContain(id);
      shown.add(id);
      seen = nextWrecks(seen, id);
    }
    expect(shown.size).toBe(WRECKS.length);
  });

  it.each(WRECKS)("is over before it is cleared away: %s", (id) => {
    for (const { ms, delay = 0, frames } of wreckPieces(id, 0.4)) {
      expect(ms + delay).toBeLessThanOrEqual(FX_MS);
      // Nothing is left standing at the end.
      const last = frames[frames.length - 1];
      expect(
        last.opacity === 0 ||
          /scale\(0\)|circle\(0%/.test(`${last.transform}${last.clipPath}`)
      ).toBe(true);
    }
  });

  it("knows whose shot it was", () => {
    expect(shooterOf(SHOT_LOOK.brass)).toBe("brass");
    expect(shooterOf(dronesOf(SHOT_LOOK.overwatch))).toBe("overwatch");
    expect(shooterOf(undefined)).toBe("neutral");
  });
});
