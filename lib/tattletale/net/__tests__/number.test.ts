import { DIGITS, isWayBack, newNumber, newWayBack, typed } from "../number";

const press = (keys: string) => [...keys].reduce(typed, "");

describe("the number", () => {
  it("is six digits with no nought, and none twice running", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 3000; i += 1) {
      const n = newNumber();
      expect(n).toMatch(/^[1-9]{6}$/);
      expect(n).not.toMatch(/(.)\1/);
      // Whatever can be hung up can be typed.
      expect(press(n)).toBe(n);
      seen.add(n);
    }
    // Three thousand out of 294,912: hardly two alike.
    expect(seen.size).toBeGreaterThan(2950);
  });

  it("leans on no digit", () => {
    const counts = new Map<string, number>();
    for (let i = 0; i < 9000; i += 1) {
      const [first] = newNumber();
      counts.set(first, (counts.get(first) ?? 0) + 1);
    }
    for (const n of counts.values()) {
      expect(n).toBeGreaterThan(800);
      expect(n).toBeLessThan(1200);
    }
  });

  it("takes a key tapped twice as tapped once, and stops when it is whole", () => {
    expect(press("448822")).toBe("482");
    expect(press("4829153")).toBe("482915");
    expect(press("4829153")).toHaveLength(DIGITS);
  });

  it("has a way back that nobody could take for a number", () => {
    const back = newWayBack();
    expect(isWayBack(back)).toBe(true);
    expect(isWayBack("482915")).toBe(false);
    expect(isWayBack(back.slice(1))).toBe(false);
    expect(isWayBack(null)).toBe(false);
    expect(newWayBack()).not.toBe(back);
  });
});
