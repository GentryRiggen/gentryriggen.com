import { hullWidth } from "../WalkerBar";

describe("hullWidth", () => {
  it("rounds to 5% steps and never hides a live Walker", () => {
    expect(hullWidth(100)).toBe("w-full");
    expect(hullWidth(0)).toBe("w-0");
    expect(hullWidth(1)).toBe("w-[5%]");
    expect(hullWidth(52)).toBe("w-[50%]");
    expect(hullWidth(53)).toBe("w-[55%]");
  });
});
