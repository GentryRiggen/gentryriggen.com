import { BRITANNIC_INTERIOR } from "../britannic";
import fixture from "./fixtures/britannicInterior.json";

/**
 * The Britannic's rooms are pinned to the data captured before they were
 * rebuilt on the liner templates (`liner.ts`): the templates must produce
 * the same rooms, seams, links, furniture and entries, to the last digit.
 * (Compared as JSON: that is what the fixture is.)
 */
describe("the Britannic's interior data", () => {
  it("is exactly what it was before the liner templates", () => {
    expect(JSON.parse(JSON.stringify(BRITANNIC_INTERIOR))).toEqual(fixture);
  });
});
