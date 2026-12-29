import {
  BURPED,
  isBurped,
  leftWords,
  THROWN_KINDS,
  THROWN_NAMES,
} from "../throwing";

describe("throwing things down the hole", () => {
  it("has a name and a burp for each", () => {
    for (const k of THROWN_KINDS) {
      expect(THROWN_NAMES[k]).toBeTruthy();
      expect(BURPED[k]).toMatch(/^BURP!/);
    }
  });
  it("burps now and then, never twice running", () => {
    expect(isBurped(1, 0, 0)).toBe(false);
    expect(isBurped(5, 0, 0)).toBe(true);
    expect(isBurped(5, 0, 0.9)).toBe(false);
    expect(isBurped(7, 5, 0)).toBe(false);
  });
  it("says what is in the sea now", () => {
    expect(leftWords(["duck", "duck"])).toBeNull();
    expect(leftWords(["duck", "piano"])).toBe(
      "There's also a piano in the sea now."
    );
    expect(leftWords(["sofa", "toilet", "toilet"])).toBe(
      "There are also 2 toilets in the sea now."
    );
  });
});
