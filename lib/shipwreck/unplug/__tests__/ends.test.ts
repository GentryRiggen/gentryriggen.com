import {
  END_IDS,
  ENDS,
  flush,
  FLUSH_S,
  LAND_S,
  newStay,
  nextEnd,
  poke,
  stepStay,
  type StayEvent,
} from "../ends";

const run = (stay: ReturnType<typeof newStay>, seconds: number) => {
  const seen: StayEvent[] = [];
  for (let t = 0; t < seconds; t += 1 / 60)
    seen.push(...stepStay(stay, 1 / 60));
  return seen;
};

describe("the end of the drain", () => {
  it("shows every place once before any comes again", () => {
    for (let n = 0; n < 40; n += 1) {
      const seen: string[] = [];
      let last = null as (typeof END_IDS)[number] | null;
      for (let i = 0; i < END_IDS.length; i += 1) {
        last = nextEnd(seen, last, ((n * 7 + i * 13) % 40) / 40);
        expect(seen).not.toContain(last);
        seen.push(last);
      }
      expect(nextEnd(seen, last, n / 40)).not.toBe(last);
    }
  });

  it("has four things to poke in each, with words that fit the card", () => {
    const ids = END_IDS.flatMap((id) => ENDS[id].pokes.map((p) => p.id));
    expect(new Set(ids).size).toBe(16);
    for (const id of END_IDS) {
      expect(ENDS[id].pokes).toHaveLength(4);
      const lines = ENDS[id].pokes.flatMap((p) => p.lines);
      for (const line of [ENDS[id].hello, ENDS[id].all, ...lines])
        expect(line.length).toBeLessThanOrEqual(70);
    }
  });

  it("lands, is poked, has its big moment once, and flushes home", () => {
    for (const id of END_IDS) {
      const stay = newStay(id);
      const [first] = ENDS[id].pokes;
      expect(poke(stay, first.id)).toBeNull();
      expect(run(stay, LAND_S + 0.1)).toEqual(["land"]);
      expect(poke(stay, "nothing")).toBeNull();
      expect(poke(stay, first.id)).toBe(first.lines[0]);
      expect(poke(stay, first.id)).toBeNull();
      expect(run(stay, 1.1)).toEqual([]);
      expect(poke(stay, first.id)).toBe(first.lines[1]);
      for (const p of ENDS[id].pokes.slice(1)) poke(stay, p.id);
      expect(run(stay, 10)).toEqual(["all"]);
      expect(flush(stay)).toBe(true);
      expect(flush(stay)).toBe(false);
      expect(poke(stay, first.id)).toBeNull();
      expect(run(stay, FLUSH_S + 1)).toEqual(["home"]);
    }
  });
});
