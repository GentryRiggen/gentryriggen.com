import { giveUpCopy } from "../giveUp";
import type { Match } from "../match";

const match = (mode: Match["mode"], winner: "player" | "enemy" | null) =>
  ({ mode, battle: { winner } }) as unknown as Match;

const MODES = ["ranked", "practice", "draft", "drill"] as const;

describe("ending the battle in progress", () => {
  it.each(MODES)("already won (%s): collects it, never a loss", (mode) => {
    const copy = giveUpCopy(match(mode, "player"), false);
    expect(copy.button).toBe("Collect the win");
    expect(copy.confirm).toBe("Collect the win");
    expect(copy.isLoss).toBe(false);
    expect(Object.values(copy).join(" ")).not.toMatch(/\bloss\b|give up/i);
  });

  it("says where a win counts", () => {
    const body = (mode: Match["mode"], isDuel = false) =>
      giveUpCopy(match(mode, "player"), isDuel).body;
    expect(body("ranked")).toContain("ranked win");
    expect(body("draft")).toContain("win in this Scrapyard run");
    expect(body("practice")).toContain("a win, for you and for your deck");
    expect(body("practice", true)).toContain("win in Duels");
  });

  it("already lost: a loss, but nothing is given up", () => {
    const copy = giveUpCopy(match("ranked", "enemy"), false);
    expect(copy.body).toContain("ranked loss");
    expect(copy.body).not.toContain("no Scrap");
    expect(copy.isLoss).toBe(false);
  });

  it.each(MODES)("still on (%s): give up", (mode) => {
    const copy = giveUpCopy(match(mode, null), false);
    expect(copy).toMatchObject({ confirm: "Give up", isLoss: true });
  });
});
