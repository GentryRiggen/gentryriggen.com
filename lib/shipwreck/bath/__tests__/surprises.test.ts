import {
  foundWords,
  hasAllSurprises,
  isSurprise,
  SURPRISES,
  surprisesFound,
} from "../surprises";

describe("the bathroom's surprises", () => {
  const all = SURPRISES.map((s) => s.id);

  it("has twelve, each its own", () => {
    expect(new Set(all).size).toBe(12);
    for (const { id } of SURPRISES) expect(id).toMatch(/^[a-z0-9-]{1,48}$/);
  });

  it("counts only the ones it knows, once each", () => {
    expect(surprisesFound(undefined)).toBe(0);
    expect(surprisesFound(["cat", "cat", "dragon"])).toBe(1);
    expect(isSurprise("cat")).toBe(true);
    expect(isSurprise("dragon")).toBe(false);
  });

  it("gives the prize for all of them", () => {
    expect(hasAllSurprises(all.slice(1))).toBe(false);
    expect(hasAllSurprises([...all, "dragon"])).toBe(true);
    expect(foundWords("cat", 3)).toBe("Meow! Surprise 3 of 12!");
    expect(foundWords("cat", 12)).toContain("hat");
  });
});
