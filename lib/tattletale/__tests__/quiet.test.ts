import {
  newQuiet,
  QUIET_IDS,
  type Quiet,
  type QuietId,
  stepQuiet,
  type Touch,
} from "../quiet";
import { natural, play } from "../testing/bots";
import { fingerOn, type Finger, NONE, QUICK, SMALL, SURE } from "../fingers";

const DT = 1 / 30;
const TRIES = 120;

function one(id: QuietId, seed: number, hard: number): Quiet {
  const rng = { s: seed * 7 + 3 };
  const other = QUIET_IDS.find((o) => o !== id)!;
  let q = newQuiet(rng, other, hard);
  while (q.id !== id) q = newQuiet(rng, other, hard);
  return q;
}

function run(q: Quiet, hand: (q: Quiet) => Touch) {
  let how = stepQuiet(q, hand(q), DT);
  while (how === "on") how = stepQuiet(q, hand(q), DT);
  return how;
}

/** How often that finger keeps it in, in a hundred. */
function kept(id: QuietId, hard: number, f: Finger): number {
  let n = 0;
  for (let i = 0; i < TRIES; i += 1)
    if (run(one(id, i, hard), fingerOn(f, { s: i * 31 })) === "kept") n += 1;
  return (100 * n) / TRIES;
}

describe.each(QUIET_IDS)("%s", (id) => {
  it("is kind to a small child on the first night", () => {
    expect(kept(id, 0, SMALL)).toBeGreaterThanOrEqual(65);
    expect(kept(id, 0, SURE)).toBeGreaterThanOrEqual(85);
  });

  it("pays for a better finger, and can be done on the last", () => {
    expect(kept(id, 0.9, QUICK)).toBeGreaterThanOrEqual(90);
    expect(kept(id, 0.9, SURE)).toBeGreaterThan(kept(id, 0.9, SMALL));
  });

  it("isn't won by doing nothing, nor by only pressing", () => {
    expect(kept(id, 0, NONE)).toBeLessThanOrEqual(5);
    const pressed = Array.from({ length: 40 }, (_, i) =>
      run(one(id, i, 0), () => ({ isDown: true, lean: 0, caught: null }))
    );
    expect(pressed.filter((how) => how === "kept").length).toBeLessThan(8);
  });

  it("takes a few seconds", () => {
    for (const hard of [0, 0.5, 1])
      for (let i = 0; i < 40; i += 1) {
        const { secs } = one(id, i, hard);
        expect(secs).toBeGreaterThan(1.9);
        expect(secs).toBeLessThan(6);
      }
  });
});

test("the same one never comes twice running, and all of them come", () => {
  const rng = { s: 5 };
  const seen = new Set<QuietId>();
  let last: QuietId | null = null;
  for (let i = 0; i < 60; i += 1) {
    const { id } = newQuiet(rng, last, 0.4);
    expect(id).not.toBe(last);
    seen.add(id);
    last = id;
  }
  expect(seen.size).toBe(QUIET_IDS.length);
});

test("a round with her close by has a few, and never a crowd of them", () => {
  const counts = Array.from(
    { length: 24 },
    (_, i) =>
      play(natural, 1 + (i % 6), i * 101 + 1).log.filter(
        (l) => l.event.is === "hush"
      ).length
  );
  const mean = counts.reduce((a, b) => a + b, 0) / counts.length;
  expect(mean).toBeGreaterThan(0.9);
  expect(Math.max(...counts)).toBeLessThanOrEqual(8);
});
