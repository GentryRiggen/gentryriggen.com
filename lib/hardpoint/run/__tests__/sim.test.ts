import { newRun, RUN } from "../run";
import { type PathPicker, autoplayRun } from "../testing/autoplay";

const RUNS = 1000;

/** Plays RUNS runs with `picker` paths and prints what happened. */
function simulate(picker: PathPicker) {
  /** reached[n]: runs that got to row n + 1. */
  const reached = Array.from({ length: RUN.rows }, () => 0);
  const fights: Record<string, { met: number; won: number; hull: number }> = {};
  const kinds: Record<string, number> = {};
  let wins = 0;
  let stalled = 0;
  let battles = 0;
  for (let seed = 1; seed <= RUNS; seed += 1) {
    let lastFight: string | null = null;
    const run = autoplayRun(
      newRun(seed * 7919),
      {
        onNode: (row, kind) => {
          reached[row] += 1;
          kinds[kind] = (kinds[kind] ?? 0) + 1;
        },
        onBattle: (row, walker, kind) => {
          const key = kind === "skirmish" ? kind : `${kind} r${row + 1}`;
          fights[key] ??= { met: 0, won: 0, hull: 0 };
          fights[key].met += 1;
          fights[key].hull += walker;
          if (lastFight) fights[lastFight].won += 1;
          lastFight = key;
          battles += 1;
        },
      },
      picker
    );
    if (run.phase !== "over") stalled += 1;
    if (run.result === "won") {
      wins += 1;
      if (lastFight) fights[lastFight].won += 1;
    }
  }
  const pct = (n: number, of = RUNS) => `${Math.round((n / of) * 100)}%`;
  console.log(
    [
      `Runs: ${RUNS}, ${picker} paths`,
      `reached by row: ${reached.map((n) => pct(n)).join(" ")}`,
      `nodes taken: ${Object.entries(kinds)
        .map(([k, n]) => `${k} ${(n / RUNS).toFixed(2)}`)
        .join(", ")} per run; fights ${(battles / RUNS).toFixed(2)}`,
      ...Object.entries(fights)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(
          ([key, f]) =>
            `${key}: met ${f.met}, won ${pct(f.won, f.met)}, Walker in ${(
              f.hull / f.met
            ).toFixed(1)}`
        ),
      `win the run: ${pct(wins)}`,
    ].join("\n")
  );
  return { reached, wins, stalled };
}

describe("Hardpoint run sim (AI plays, greedy picks)", () => {
  it("greedy paths: most runs reach row 3, and roughly 15-35% win", () => {
    const { reached, wins, stalled } = simulate("greedy");
    expect(stalled).toBe(0);
    expect(reached[2] / RUNS).toBeGreaterThanOrEqual(0.75);
    expect(wins / RUNS).toBeGreaterThanOrEqual(0.15);
    expect(wins / RUNS).toBeLessThanOrEqual(0.35);
  });

  it("random paths finish every run too", () => {
    const { stalled } = simulate("random");
    expect(stalled).toBe(0);
  });
});
