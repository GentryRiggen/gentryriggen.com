import { CHANGELOG } from "../changelog";
import { BUG_SAFARI_VERSION } from "../version";

it("has an entry for the current version at the top", () => {
  // Bumped the version? Add its notes to lib/bug-safari/changelog.ts.
  expect(CHANGELOG[0].version).toBe(BUG_SAFARI_VERSION);
});

it("gives every release a version, date, title and highlights", () => {
  for (const release of CHANGELOG) {
    expect(release.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(release.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(release.title.trim()).not.toBe("");
    expect(release.highlights.length).toBeGreaterThan(0);
  }
});
