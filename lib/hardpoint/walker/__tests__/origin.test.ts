import { emptySave, withFirstFaction } from "../../save";
import { ORIGIN_REV, SALT_STORY, shouldRetellOrigin } from "../origin";
import { REBUILT_COPY } from "../stages";

describe("where your Walker came from (0.69.0)", () => {
  it("is told in beats: a line each, then her waiting, then her eye", () => {
    const ids = SALT_STORY.map((b) => b.id);
    expect(ids).toEqual([
      "stall",
      "plain",
      "morning",
      "rope",
      "salt",
      "walker",
      "frames",
      "climb",
      "lit",
    ]);
    expect(new Set(ids).size).toBe(ids.length);
    // Six to eight told beats, each one short line; the last is wordless.
    const told = SALT_STORY.filter((b) => b.line !== null);
    expect(told.length).toBeGreaterThanOrEqual(6);
    expect(told.length).toBeLessThanOrEqual(8);
    expect(SALT_STORY[SALT_STORY.length - 1].line).toBeNull();
    for (const { line } of told) {
      expect(line!.length).toBeLessThanOrEqual(90);
      // The tone rules: no exclamations, no shouting.
      expect(line).not.toMatch(/!/);
      expect(line).not.toMatch(/\b[A-Z]{3,}\b/);
    }
  });

  it("tells the salt, the shaft and the Meridian frames", () => {
    const text = SALT_STORY.map((b) => b.line ?? "").join(" ");
    expect(text).toMatch(/salt/);
    expect(text).toMatch(/Meridian/);
    expect(text).not.toMatch(/face down in a field/);
  });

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
