import { BRITANNIC_INTERIOR } from "../britannic";
import fixture from "./fixtures/britannicInterior.json";

/**
 * What the Britannic's staircase, cabins, lift, alleyway, tower and
 * forward ward were when they were rebuilt on the liner templates (1.20),
 * captured before the staircase's furniture moved into `liner.ts` (1.21):
 * the templates must keep producing every one of those rooms, doorways,
 * links, shut doors and pieces, to the last digit. Later rooms only add to
 * them, so each captured item must still be there (compared as JSON: that
 * is what the fixture is).
 */
const now = JSON.parse(JSON.stringify(BRITANNIC_INTERIOR)) as typeof fixture;

describe("the Britannic's interior data", () => {
  it("is hers", () => {
    expect(now.ship).toBe(fixture.ship);
  });

  for (const key of [
    "rooms",
    "seams",
    "links",
    "shutDoors",
    "furniture",
    "entries",
  ] as const)
    it(`still has every captured ${key} item, unchanged`, () => {
      // Except the alleyway's outline: each doorway cut into it for a later
      // room (the big ward, the theatre) changes it.
      const captured = fixture[key].filter(
        (item) => !("outline" in item && item.id === "e-alleyway")
      );
      expect(now[key]).toEqual(expect.arrayContaining(captured));
    });
});
