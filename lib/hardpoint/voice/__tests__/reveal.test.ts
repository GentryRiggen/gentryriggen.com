import { brokenOff, lettersAt } from "../reveal";

const LINE = "Nice Walker.\nSix bucks.";
const STARTS = [0.1, 0.5, 1.6, 2];

describe("words keeping time with a voice", () => {
  const said = (at: number) => LINE.slice(0, lettersAt(LINE, STARTS, at));

  it("shows nothing before the first word", () => {
    expect(said(0)).toBe("");
  });

  it("shows each word as it is said, and waits through a pause", () => {
    expect(said(0.4)).toBe("Nice");
    expect(said(0.55)).toMatch(/^Nice W/);
    expect(said(1.5)).toBe("Nice Walker.");
    expect(said(1.9)).toBe("Nice Walker.\nSix");
  });

  it("ends with the whole line", () => {
    expect(said(5)).toBe(LINE);
  });

  it("never goes backwards, or past the timings it has", () => {
    let last = 0;
    for (let at = 0; at < 3; at += 0.02) {
      const now = lettersAt(LINE, STARTS, at);
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
    expect(LINE.slice(0, lettersAt(LINE, [0.1], 9))).toBe("Nice");
  });
});

describe("a line cut off part way (0.62.1)", () => {
  const starts = [0, 0.4, 0.8, 1.2];
  it("ends on the word they had reached, and a dash", () => {
    expect(brokenOff("You call that, aiming?", starts, 0.9)).toBe(
      "You call that—"
    );
  });
  it("is nothing when they had hardly begun", () => {
    expect(brokenOff("You call that, aiming?", starts, 0.1)).toBe("");
  });
});
