import { edgeAt, parAt } from "../par";
import { RANK } from "../ranks";

describe("par", () => {
  it("runs from C1 at Recruit to C10 at Warlord", () => {
    expect(parAt(RANK.recruit)).toBe(1);
    expect(parAt(RANK.sergeant)).toBe(4);
    expect(parAt(RANK.warlord)).toBe(10);
  });

  it("a shared deck may be 2 heavier than par, C10 at most", () => {
    expect(edgeAt(RANK.recruit)).toBe(3);
    expect(edgeAt(RANK.sergeant)).toBe(6);
    expect(edgeAt(RANK.colonel)).toBe(10);
    expect(edgeAt(RANK.warlord)).toBe(10);
  });
});
