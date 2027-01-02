import { newState, seenBy } from "../../../session";
import { ARMOURY_PLACE } from "..";
import { BEATS } from "../beats";
import { alongOf, RANKS, rowAt } from "../ranks";

const round = (seed: number, level = 0, isSeek = false) =>
  newState({
    how: isSeek ? "seek" : "solo",
    room: "armoury",
    seed,
    level,
    roles: isSeek ? ["seek", "hide"] : ["hide", "seek"],
  });

const keyOf = (s: ReturnType<typeof round>): number => {
  const it = s.players.find((p) => p.role === "hide");
  return it?.role === "hide" ? it.key : -1;
};

describe("the armoury", () => {
  it("has everything in rows with a gap or two, never the same twice", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed < 6; seed += 1) {
      const s = round(seed);
      const mine = keyOf(s);
      const gaps = RANKS.map((r) => {
        const at = s.things
          .filter((t) => t.key !== mine && rowAt(t.pose) === r)
          .map((t) => Math.round((alongOf(r, t.pose) - r.from) / r.pitch))
          .sort((a, b) => a - b);
        expect(at[0] === 0).toBe(true);
        expect(at[at.length - 1]).toBe(r.slots - 1);
        expect(new Set(at).size).toBe(at.length);
        expect([1, 2]).toContain(r.slots - at.length);
        return at.join();
      });
      seen.add(gaps.join(" "));
    }
    expect(seen.size).toBe(5);
  });

  it("is walked row by row, and every row is checked", () => {
    for (const r of RANKS)
      expect(BEATS.filter((b) => b.ranks.includes(r))).toHaveLength(1);
  });

  it("says how finely he looks, the same to everybody, and nothing else", () => {
    for (const level of [0, 3]) {
      const s = round(3, level);
      const all = s.players.map((_, i) => seenBy(s, i as 0 | 1).extra);
      expect(all[0]).toEqual({ sharp: level });
      expect(all[1]).toEqual(all[0]);
      expect(ARMOURY_PLACE.isExtra?.(all[0])).toBe(true);
    }
    for (const no of [null, 1, {}, { sharp: 9 }, { sharp: 1, who: 4 }])
      expect(ARMOURY_PLACE.isExtra?.(no)).toBe(false);
  });

  it("hides somebody in a row when you look, and never as the same twice", () => {
    for (let seed = 1; seed < 8; seed += 1) {
      const s = round(seed, 0, true);
      const last = { be: s.hand[0], on: "" };
      const to = ARMOURY_PLACE.tuck?.(s, keyOf(s), { s: seed }, last);
      expect(to?.be).not.toBe(last.be);
      expect(to && rowAt(to.stand)?.kind).toBe(to?.be);
    }
  });
});
