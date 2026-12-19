import { RULES } from "@/lib/hardpoint/battle/cards";
import { turnBanner } from "../fx";

describe("turnBanner", () => {
  it("says your turn plainly", () => {
    expect(turnBanner(1, "player", 1, RULES.startPower)).toEqual({
      id: 1,
      text: "Your turn",
      tone: "player",
    });
  });

  it("names the catch-up on their first turn", () => {
    const banner = turnBanner(
      2,
      "enemy",
      1,
      RULES.startPower + RULES.secondSidePower
    );
    expect(banner.text).toBe("Enemy turn");
    expect(banner.sub).toBe("Going second: +1 card, +2 power");
    expect(banner.isOnce).toBe(true);
  });

  it("says nothing more when they started even", () => {
    expect(turnBanner(2, "enemy", 1, RULES.startPower).sub).toBeUndefined();
  });

  it("says nothing more after the first round", () => {
    expect(turnBanner(3, "enemy", 2, 4).sub).toBeUndefined();
  });
});
