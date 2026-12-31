import { normalizePath, siteForPath } from "../site";

describe("siteForPath", () => {
  it.each([
    ["/", "home"],
    ["/ship-builder", "ship-builder"],
    ["/ship-builder/", "ship-builder"],
    ["/ship-builder/versions", "ship-builder"],
    ["/plane-builder", "plane-builder"],
    ["/plane-builder/", "plane-builder"],
    ["/plane-builder/versions", "plane-builder"],
    ["/planet-smasher", "planet-smasher"],
    ["/planet-smasher/", "planet-smasher"],
    ["/planet-smasher/versions", "planet-smasher"],
    ["/shipwreck", "shipwreck"],
    ["/shipwreck/", "shipwreck"],
    ["/shipwreck/versions", "shipwreck"],
    ["/bug-safari", "bug-safari"],
    ["/bug-safari/versions", "bug-safari"],
    ["/bug-safaris", null],
    ["/tides-out", "tides-out"],
    ["/tides-out/versions", "tides-out"],
    ["/tides-outs", null],
    ["/floodgate", "floodgate"],
    ["/floodgate/versions", "floodgate"],
    ["/floodgates", null],
    ["/admin", null],
    ["/nope", null],
    ["/ship-builders", null],
    ["/plane-builderx", null],
    ["/planet-smasherx", null],
    ["/planet-smashers", null],
    ["/ever-onward", null],
    ["/flamelings", null],
    ["/shipwreckx", null],
  ])("%s -> %s", (path, site) => {
    expect(siteForPath(path)).toBe(site);
  });
});

describe("normalizePath", () => {
  it("strips trailing slashes but keeps the root", () => {
    expect(normalizePath("/a/b/")).toBe("/a/b");
    expect(normalizePath("/")).toBe("/");
  });

  it("caps the length at 200", () => {
    expect(normalizePath("/" + "a".repeat(500))).toHaveLength(200);
  });
});
