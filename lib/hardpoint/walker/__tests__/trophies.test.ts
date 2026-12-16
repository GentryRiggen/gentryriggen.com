import { OPPONENTS } from "../../commander/commanders";
import { emptySave } from "../../save";
import { hasTrophy, TROPHIES, trophyWon } from "../trophies";

const { vs } = emptySave();
const wins = (won: number) => ({ ...vs, rook: { won, lost: 2 } });

describe("trophies", () => {
  it("every commander has a part worth taking", () => {
    for (const { id } of OPPONENTS) {
      expect(TROPHIES[id].name).not.toBe("");
      expect(TROPHIES[id].line).not.toBe("");
    }
  });

  it("the first win takes it; a loss or a second win doesn't", () => {
    expect(hasTrophy(wins(0), "rook")).toBe(false);
    expect(hasTrophy(wins(1), "rook")).toBe(true);
    expect(trophyWon(wins(0), wins(1))).toBe("rook");
    expect(trophyWon(wins(1), wins(2))).toBeNull();
    expect(trophyWon(wins(0), wins(0))).toBeNull();
  });
});
