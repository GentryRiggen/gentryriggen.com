import { ALL_BUGS, BUGS, type BugId } from "../bugs";
import {
  hideLevel,
  mastered,
  seekerMarks,
  SNEAKY,
  spotsFor,
  type HideLevel,
} from "../hiding";
import { cluesFor, newMystery, suspects, whyNot } from "../mystery";
import { newProgress, type Progress } from "../progress";
import { RARE_IDS } from "../rare";
import { rareChance, SURE_AFTER, waitingRares } from "../rareTrail";

const knows = (times: number): Progress => ({
  ...newProgress(),
  met: Object.fromEntries(ALL_BUGS.map((bug) => [bug.id, times])),
});

describe("hiding", () => {
  it("gets harder and harder", () => {
    expect([0, 1, 2, 3, 5, 6, 9, 10, 500].map(hideLevel)).toEqual([
      0, 1, 1, 2, 2, 3, 3, 4, 4,
    ]);
    const easiest = ([0, 1, 2, 3, 4] as HideLevel[]).map(
      (level) => spotsFor(12, level)[0]
    );
    expect(easiest).toEqual([0, 0, 4, 6, 6]);
    expect(spotsFor(12, 0)).toHaveLength(6);
  });

  it("keeps away from the last few spots, and always has one", () => {
    expect(spotsFor(12, 3, [6, 7, 8, 9])).toEqual([10, 11]);
    // Too few to avoid them all: at least not the last one.
    expect(spotsFor(4, 3, [2, 3])).toEqual([2]);
    for (let count = 1; count < 20; count += 1)
      for (const level of [0, 1, 2, 3, 4] as HideLevel[])
        expect(
          spotsFor(count, level, [0, 1, 2, 3]).every((i) => i < count) &&
            spotsFor(count, level, [0, 1, 2, 3]).length > 0
        ).toBe(true);
  });

  it("marks who has been found a lot, and only the ones that hide", () => {
    expect(SNEAKY).not.toContain("orbweaver");
    for (const id of SNEAKY) expect(BUGS[id].way).toBe("perch");
    expect(seekerMarks(knows(5), "mantis")).toBe(0);
    expect(seekerMarks(knows(6), "mantis")).toBe(1);
    expect(seekerMarks(knows(10), "mantis")).toBe(2);
    expect(seekerMarks(knows(10), "ladybug")).toBe(0);
    expect(mastered(knows(10))).toBe(SNEAKY.length);
  });
});

describe("mysteries", () => {
  it("has short, whole clues for everybody", () => {
    for (const id of suspects(knows(1)))
      for (const turn of [0, 0.4, 0.9]) {
        const clues = cluesFor(id, () => turn);
        expect(new Set(clues).size).toBe(5);
        for (const clue of clues) {
          expect(clue).not.toMatch(/undefined/);
          expect(clue.length).toBeLessThanOrEqual(120);
          // The answer is never in the question.
          expect(clue).not.toContain(BUGS[id].name);
        }
      }
  });

  it("asks only about bugs that were met and can be walked up to", () => {
    expect(newMystery(newProgress())).toBeNull();
    const five: Progress = {
      ...newProgress(),
      met: { ladybug: 1, monarch: 1, mantis: 1, bumblebee: 1, earthworm: 1 },
    };
    // The worm is only found with a trick.
    expect(suspects(five)).toHaveLength(4);
    const all = knows(1);
    const recent: BugId[] = [];
    for (let i = 0; i < 100; i += 1) {
      const next = newMystery(all, recent.slice(-6))!;
      expect(BUGS[next.id].trick).toBeUndefined();
      expect(recent.slice(-6)).not.toContain(next.id);
      recent.push(next.id);
    }
  });

  it("says something true about a wrong guess", () => {
    expect(whyNot("ladybug", "jumpingspider")).toContain("eight legs");
    expect(whyNot("ladybug", "stagbeetle")).toContain("bigger");
    expect(whyNot("hercules", "stagbeetle")).toContain("smaller");
    for (const a of ALL_BUGS)
      for (const b of ALL_BUGS)
        expect(whyNot(a.id, b.id)).not.toMatch(/undefined/);
  });
});

describe("rare colour trails", () => {
  it("is sure to turn up in the end", () => {
    expect(rareChance(0, false)).toBeLessThan(rareChance(0, true));
    expect(rareChance(SURE_AFTER - 1, true)).toBeLessThan(1);
    expect(rareChance(SURE_AFTER, false)).toBe(1);
  });

  it("waits only for the ones who are ready and not met", () => {
    expect(waitingRares(knows(2))).toEqual([]);
    expect(waitingRares(knows(3))).toEqual(RARE_IDS);
    expect(waitingRares({ ...knows(3), rare: { monarch: 1 } })).not.toContain(
      "monarch"
    );
  });
});
