import { SHANTY, SHANTY_S } from "@/components/shipwreck/audio/shanty";
import { emptySave, loadSave, persistSave } from "@/lib/shipwreck/save";
import { FLAG_IDS, flagOf } from "../flags";
import { clearPerches, PERCHES } from "../parrot";

describe("the pirate extras", () => {
  beforeEach(() => localStorage.clear());

  it("flies only a flag it knows", () => {
    for (const id of FLAG_IDS) expect(flagOf(id)).toBe(id);
    expect(flagOf(undefined)).toBe(FLAG_IDS[0]);
    expect(flagOf("toString")).toBe(FLAG_IDS[0]);
  });

  it("remembers the flag", () => {
    persistSave({ ...emptySave(), flag: "duck" });
    expect(loadSave(0).flag).toBe("duck");
  });

  it("keeps the parrot off a perch under water", () => {
    const high = PERCHES.map(() => 9);
    expect(clearPerches(high, true)).toHaveLength(PERCHES.length);
    expect(clearPerches(high, false)).not.toContain(0);
    expect(
      clearPerches(
        high.map(() => 0),
        true
      )
    ).toEqual([]);
  });

  it("keeps every note of the jig inside its round, in order", () => {
    expect(SHANTY.length).toBeGreaterThan(100);
    let last = 0;
    for (const n of SHANTY) {
      expect(n.at).toBeGreaterThanOrEqual(last);
      expect(n.at).toBeLessThan(SHANTY_S);
      last = n.at;
    }
  });
});
