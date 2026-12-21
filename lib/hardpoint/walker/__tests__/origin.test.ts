import { emptySave, withFirstFaction } from "../../save";
import {
  NARRATOR_LINES,
  OPENING,
  ORIGIN_REV,
  readingMs,
  shouldRetellOrigin,
} from "../origin";
import { REBUILT_COPY } from "../stages";

describe("where your Walker came from (0.69.0)", () => {
  it("is told again once to a save that found its Walker in the old field", () => {
    const fresh = emptySave();
    // A new player sees it on their first Play instead.
    expect(shouldRetellOrigin(fresh)).toBe(false);
    const found = withFirstFaction(fresh, "brass", () => 0.5);
    expect(found.origin).toBe(0);
    expect(shouldRetellOrigin(found)).toBe(true);
    expect(shouldRetellOrigin({ ...found, origin: ORIGIN_REV })).toBe(false);
  });

  it("rebuilds from the Meridian frames, the vent and the farmer's gloves kept", () => {
    expect(REBUILT_COPY.standing.line).toMatch(/vent/);
    expect(REBUILT_COPY.standing.line).toMatch(/mowing round it/);
    expect(REBUILT_COPY.armoured.line).toMatch(/frames/);
    expect(REBUILT_COPY.warlord.line).toMatch(/gloves/);
    for (const { line } of Object.values(REBUILT_COPY))
      expect(line).not.toMatch(/rust|face down/);
  });
});

describe("the opening, retold (0.87.0), on the late show (0.88.0)", () => {
  it("waits for Tune in, goes war, 02:14, salt, ending on her waiting and her eye", () => {
    const ids = OPENING.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.slice(0, 2)).toEqual(["tune", "step"]);
    expect(OPENING[0]).toMatchObject({ line: null, place: null });
    expect(ids.slice(-2)).toEqual(["climb", "lit"]);
    expect(OPENING[OPENING.length - 1].line).toBeNull();
    const parts = OPENING.map((b) => b.part);
    expect(parts.indexOf("stall")).toBeGreaterThan(parts.lastIndexOf("war"));
    expect(parts.indexOf("salt")).toBeGreaterThan(parts.lastIndexOf("stall"));
    expect(OPENING.find((b) => b.id === "march")?.card).toBe("02:14");
    expect(OPENING.find((b) => b.id === "frames")?.stamp).toBe("Meridian");
    expect(ORIGIN_REV).toBe(2);
  });

  it("loses Teller underground: nothing is said once you go down", () => {
    const down = OPENING.findIndex((b) => b.id === "salt");
    expect(OPENING.slice(down).every((b) => b.line === null)).toBe(true);
  });

  it("stays under a minute and a half of talk", () => {
    const words = NARRATOR_LINES.join(" ").split(/\s+/).length;
    expect(words).toBeLessThanOrEqual(160);
  });

  it("keeps the tone, never genders you, never says who flew her", () => {
    for (const line of NARRATOR_LINES) {
      expect(line).not.toMatch(/!/);
      expect(line).not.toMatch(/\b(he|his|him|her|hers)\b/i);
    }
    // "she" is only ever the farmer.
    const withShe = OPENING.filter((b) => b.line && /\bshe\b/i.test(b.line));
    expect(withShe.map((b) => b.id)).toEqual(["rope"]);
    const flew = NARRATOR_LINES.filter((line) => /flew/.test(line));
    expect(flew).toEqual([expect.stringMatching(/^Nobody/)]);
  });

  it("gives an unspoken line time to be read", () => {
    expect(readingMs("abc")).toBe(1765);
  });
});
