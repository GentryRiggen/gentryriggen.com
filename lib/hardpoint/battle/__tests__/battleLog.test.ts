import { logBefore, logMove, MAX_HITS, NO_LOG } from "../battleLog";
import type { Hit } from "../hitLog";
import { NO_TALLY } from "../../service/tally";

const hit = (round: number): Hit => ({
  source: { kind: "gun" },
  victim: "walker",
  damage: 2,
  round,
  lane: null,
});

describe("what a battle remembers", () => {
  it("keeps the longest chain and every hit, and nothing for a quiet move", () => {
    const quiet = { best: null, hits: [], round: 1 };
    expect(logMove(NO_LOG, quiet)).toBe(NO_LOG);
    let log = logMove(NO_LOG, {
      best: { count: 2, id: "breach" },
      hits: [hit(2)],
      round: 2,
    });
    // The same best again is no news; a longer one is.
    expect(
      logMove(log, { best: { count: 2, id: "breach" }, hits: [], round: 3 })
    ).toBe(log);
    log = logMove(log, {
      best: { count: 4, id: "ambush" },
      hits: [hit(5)],
      round: 5,
    });
    expect(log.chain).toEqual({ count: 4, id: "ambush", round: 5 });
    expect(log.hits).toHaveLength(2);
    // Round 5 is played again: what it did is gone.
    expect(logBefore(log, 5)).toEqual({
      chain: null,
      hits: [hit(2)],
      tally: NO_TALLY,
    });
    const full = logMove(NO_LOG, {
      best: null,
      hits: Array.from({ length: MAX_HITS + 5 }, () => hit(1)),
      round: 1,
    });
    expect(full.hits).toHaveLength(MAX_HITS);
  });
});
