import sitemap from "../sitemap";

describe("sitemap", () => {
  it("lists the home page and the games", () => {
    expect(sitemap().map((entry) => entry.url)).toEqual([
      "https://gentryriggen.com",
      "https://gentryriggen.com/ship-builder",
      "https://gentryriggen.com/plane-builder",
      "https://gentryriggen.com/planet-smasher",
      "https://gentryriggen.com/flamelings",
      "https://gentryriggen.com/shipwreck",
      "https://gentryriggen.com/hardpoint",
      "https://gentryriggen.com/wingworks",
      "https://gentryriggen.com/bug-safari",
      "https://gentryriggen.com/ever-onward",
    ]);
  });
});
