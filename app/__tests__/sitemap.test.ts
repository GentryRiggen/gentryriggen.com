import sitemap from "../sitemap";

describe("sitemap", () => {
  it("lists the home page and the games", () => {
    expect(sitemap().map((entry) => entry.url)).toEqual([
      "https://gentryriggen.com",
      "https://gentryriggen.com/games",
      "https://gentryriggen.com/ship-builder",
      "https://gentryriggen.com/plane-builder",
      "https://gentryriggen.com/planet-smasher",
      "https://gentryriggen.com/shipwreck",
      "https://gentryriggen.com/hardpoint",
      "https://gentryriggen.com/wingworks",
      "https://gentryriggen.com/tides-out",
      "https://gentryriggen.com/floodgate",
      "https://gentryriggen.com/tattletale",
      "https://gentryriggen.com/bug-safari",
    ]);
  });
});
