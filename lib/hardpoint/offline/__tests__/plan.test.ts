import { offlineWords, stalePaths } from "../plan";

describe("stalePaths", () => {
  it("drops saved pictures and clips this build doesn't list", () => {
    const saved = [
      "/hardpoint/art/5/mech-lancer.webp",
      "/hardpoint/art/6/mech-lancer.webp",
      "/hardpoint/grounds/1/ground-brass-tall.webp",
      "/hardpoint/voice/brix/old.mp3",
      "/hardpoint/voice/brix/kept.mp3",
      // Not ours to drop: the page, the code, the icons.
      "/hardpoint",
      "/_next/static/chunks/a.js",
      "/hardpoint-icons/icon-192-v6.png",
    ];
    const wanted = [
      "/hardpoint/art/6/mech-lancer.webp",
      "/hardpoint/voice/brix/kept.mp3",
    ];
    expect(stalePaths(saved, wanted)).toEqual([
      "/hardpoint/art/5/mech-lancer.webp",
      "/hardpoint/grounds/1/ground-brass-tall.webp",
      "/hardpoint/voice/brix/old.mp3",
    ]);
  });
});

describe("offlineWords", () => {
  it("says nothing where there is no offline play", () => {
    expect(offlineWords({ kind: "off" })).toBeNull();
  });

  it("counts as it saves and says when it is ready", () => {
    expect(offlineWords({ kind: "saving", done: 1234, total: 2196 })).toBe(
      "Saving for offline play: 1,234 of 2,196. Keep the game open."
    );
    expect(offlineWords({ kind: "ready", total: 2196 })).toMatch(
      /^Ready to play offline/
    );
    expect(offlineWords({ kind: "waiting", done: 0, total: 0 })).toBe(
      "Offline play saves the game once you're online."
    );
  });
});
