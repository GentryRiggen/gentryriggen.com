import { newRun, RUN } from "../run";
import { autoplayRun } from "../testing/autoplay";

const RUNS = 1000;

describe("Hardpoint run sim (AI plays, greedy rewards)", () => {
  it("most runs reach battle 3, and roughly 15-35% win", () => {
    /** reached[n]: runs that got to battle n + 1. */
    const reached = Array.from({ length: RUN.battles }, () => 0);
    /** Walker hull summed over the runs entering each battle. */
    const hullIn = Array.from({ length: RUN.battles }, () => 0);
    let wins = 0;
    let stalled = 0;
    for (let seed = 1; seed <= RUNS; seed += 1) {
      const run = autoplayRun(newRun(seed * 7919), (stage, walker) => {
        reached[stage] += 1;
        hullIn[stage] += walker;
      });
      if (run.phase !== "over") stalled += 1;
      if (run.result === "won") wins += 1;
    }
    const pct = (n: number, of = RUNS) => `${Math.round((n / of) * 100)}%`;
    console.log(
      [
        `Runs: ${RUNS}`,
        ...reached.map(
          (n, i) =>
            `battle ${i + 1}: reached ${pct(n)}, won ${pct(
              i + 1 < RUN.battles ? reached[i + 1] : wins,
              n
            )} of those, Walker in ${(hullIn[i] / Math.max(1, n)).toFixed(1)}`
        ),
        `win the run: ${pct(wins)}`,
      ].join("\n")
    );
    expect(stalled).toBe(0);
    expect(reached[2] / RUNS).toBeGreaterThanOrEqual(0.75);
    expect(wins / RUNS).toBeGreaterThanOrEqual(0.15);
    expect(wins / RUNS).toBeLessThanOrEqual(0.35);
  });
});
