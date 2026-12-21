import { ISLANDS, WORLD } from "@/lib/wingworks/world/archipelago";
import type { AirportId } from "@/lib/wingworks/world/world";
import { landTemplate } from "../look/World";
import { share } from "../flight/world/buildCache";
import { buildingsTemplate } from "../flight/world/Buildings";
import { forestOf } from "../flight/world/Forest";
import { patchOf, seaDepth } from "../flight/world/Sea";

const ALL: AirportId[] = ISLANDS.map((d) => d.id);
const landmarks = WORLD.landmarks;

describe("the islands are built once per page load", () => {
  it("a second flight reuses the land, sea, woods and buildings", () => {
    const patches = ALL.map(patchOf);
    const first = {
      land: landTemplate(ALL),
      sea: seaDepth(WORLD, patches),
      forest: forestOf(WORLD, ALL),
      buildings: buildingsTemplate(WORLD, ALL, landmarks),
    };
    // A new mount asks again with new arrays of the same ids.
    const again = [...ALL];
    expect(landTemplate(again)).toBe(first.land);
    expect(seaDepth(WORLD, again.map(patchOf)).data).toBe(first.sea.data);
    expect(forestOf(WORLD, again).round.matrices).toBe(
      first.forest.round.matrices
    );
    expect(buildingsTemplate(WORLD, again, [...landmarks])).toBe(
      first.buildings
    );
  });

  it("the hangar's home is cached apart from the whole archipelago", () => {
    expect(landTemplate(["home"])).toBe(landTemplate(["home"]));
    expect(landTemplate(["home"])).not.toBe(landTemplate(ALL));
  });

  it("each mount's geometry shares the arrays, and disposing it keeps them", () => {
    const template = landTemplate(["home"]);
    const a = share(template);
    const b = share(template);
    expect(a).not.toBe(b);
    expect(a.getAttribute("position").array).toBe(
      template.getAttribute("position").array
    );
    expect(a.getAttribute("color").array).toBe(
      template.getAttribute("color").array
    );
    a.dispose();
    expect(b.getAttribute("position").array.length).toBeGreaterThan(0);
    expect(share(template).getAttribute("position").count).toBe(
      template.getAttribute("position").count
    );
  });
});
