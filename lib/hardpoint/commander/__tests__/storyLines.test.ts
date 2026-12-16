import { LIEUTENANTS, opponentFor, RANK } from "../../ranked/ranks";
import { FACTION_IDS } from "../../battle/factions";
import { COMMANDER_IDS } from "../commanders";
import { RECOGNISED, storyLine, TROPHY_SEEN } from "../storyLines";

const words = (line: string) => line.split(/\s+/).length;

describe("the story of your Walker", () => {
  it("is told in short lines", () => {
    const all = [
      ...Object.values(RECOGNISED).map((r) => r.line),
      ...Object.values(TROPHY_SEEN),
    ];
    for (const line of all) {
      expect(line.length).toBeLessThanOrEqual(60);
      expect(words(line)).toBeGreaterThanOrEqual(4);
      expect(words(line)).toBeLessThanOrEqual(12);
    }
  });

  it("is all told on the ranked ladder, whatever your faction", () => {
    const ladder = [
      ...Object.values(LIEUTENANTS),
      ...FACTION_IDS.map((f) => opponentFor(f, RANK.captain)),
    ];
    for (const id of COMMANDER_IDS)
      if (RECOGNISED[id]) expect(ladder).toContain(id);
  });

  it("starts at the first meeting, and comes back every fourth fight", () => {
    const heard = [0, 1, 2, 3, 4].map(
      (fights) =>
        storyLine("rook", { stage: "standing", trophy: null, fights }) !== null
    );
    expect(heard).toEqual([true, false, false, false, true]);
  });

  it("keeps the leaders' part until Captain", () => {
    const wren = (stage: "armoured" | "armed" | "warlord") =>
      storyLine("wren", { stage, trophy: null, fights: 0 });
    expect(wren("armoured")).toBeNull();
    expect(wren("armed")).toBe(RECOGNISED.wren?.line);
    expect(wren("warlord")).toBe(RECOGNISED.wren?.line);
  });

  it("has them notice their own part on you, and nobody else's", () => {
    const meet = (trophy: "rook" | "brix") =>
      storyLine("rook", { stage: "standing", trophy, fights: 1 });
    expect(meet("rook")).toBe(TROPHY_SEEN.rook);
    expect(meet("brix")).toBeNull();
  });
});
