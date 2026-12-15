import { RANK } from "../../ranked/ranks";
import { type SaveData, emptySave } from "../../save";
import { rebuiltTo, walkerStage } from "../stages";

function at(best: number, isTrained = true): SaveData {
  const save = emptySave();
  return {
    ...save,
    drills: { ...save.drills, skipped: isTrained },
    career: {
      ...save.career,
      ladders: {
        ...save.career.ladders,
        quiet: { ...save.career.ladders.quiet, bestRank: best },
      },
    },
  };
}

describe("walkerStage", () => {
  it("is a wreck until training is over, whatever the rank", () => {
    expect(walkerStage(emptySave())).toBe("wreck");
    expect(walkerStage(at(RANK.general, false))).toBe("wreck");
  });

  it("is rebuilt by the best rank of any faction", () => {
    expect(walkerStage(at(RANK.recruit))).toBe("standing");
    expect(walkerStage(at(RANK.private))).toBe("standing");
    expect(walkerStage(at(RANK.corporal))).toBe("armoured");
    expect(walkerStage(at(RANK.lieutenant))).toBe("armoured");
    expect(walkerStage(at(RANK.captain))).toBe("armed");
    expect(walkerStage(at(RANK.general))).toBe("armed");
    expect(walkerStage(at(RANK.warlord))).toBe("warlord");
  });
});

describe("rebuiltTo", () => {
  it("names a stage only when a battle reached it", () => {
    expect(rebuiltTo(emptySave(), at(RANK.recruit))).toBe("standing");
    expect(rebuiltTo(at(RANK.private), at(RANK.corporal))).toBe("armoured");
    expect(rebuiltTo(at(RANK.corporal), at(RANK.sergeant))).toBeNull();
    expect(rebuiltTo(at(RANK.captain), at(RANK.captain))).toBeNull();
  });
});
