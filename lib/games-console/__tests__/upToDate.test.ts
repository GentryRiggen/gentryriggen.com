import fs from "node:fs";
import path from "node:path";
import sitemap from "@/app/sitemap";
import { GAMES } from "@/components/designs/design1/games";
import { GAME_CARDS } from "@/components/designs/design1/portfolio/games";
import { CLOUD_SLUGS } from "@/lib/account/games";
import { coverUrl, wideCoverUrl } from "@/lib/game-kit/covers";
import { CONSOLE_GAMES, KINDS } from "../catalog";
import { PROGRESS } from "../progress";
import { buildReleases, buildShelf } from "../shelf";
import { CONSOLE_VERSION } from "../version";

/**
 * The games console (/games) keeps itself up to date: releases, versions and
 * order come from the changelogs. This is the other half: a game that joins
 * (or leaves) the site's list can't ship until the console knows all it needs.
 */

const ROOT = path.join(__dirname, "../../..");
const ids = GAMES.map((g) => g.id).sort();

it("knows every game on the site, and no others", () => {
  expect(Object.keys(CONSOLE_GAMES).sort()).toEqual(ids);
  expect(Object.keys(PROGRESS).sort()).toEqual(ids);
  expect(Object.keys(GAME_CARDS).sort()).toEqual(ids);
});

describe.each(GAMES.map((g) => [g.id, g] as const))("%s", (id, game) => {
  it("has both its pictures (scripts/game-covers.mjs)", () => {
    for (const url of [coverUrl(id), wideCoverUrl(id)])
      expect(fs.existsSync(path.join(ROOT, "public", url))).toBe(true);
  });

  it("can be found: a kind, and a place in the sitemap", () => {
    expect(CONSOLE_GAMES[id].kinds.length).toBeGreaterThan(0);
    for (const kind of CONSOLE_GAMES[id].kinds)
      expect(KINDS).toHaveProperty(kind);
    expect(sitemap().map((e) => e.url)).toContain(
      `https://gentryriggen.com${game.href}`
    );
  });

  it("counts nothing in its description, which the next release would age", () => {
    expect(GAME_CARDS[id].description).not.toMatch(
      /\b(\d+|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|dozens?|twenty|thirty|forty|fifty|hundreds?)\b/i
    );
  });

  it("shows its newest release", () => {
    const shelf = buildShelf().find((g) => g.id === id);
    expect(shelf?.version).toBe(game.version);
    expect(shelf?.news).toBeTruthy();
    expect(shelf?.latestDay).toMatch(/^\d{4}-\d\d-\d\d$/);
    expect(CONSOLE_VERSION).toContain(`${id}@${game.version}`);
  });
});

it("looks for each save where the game really keeps it", () => {
  for (const slug of CLOUD_SLUGS) {
    const source = fs.readFileSync(
      path.join(ROOT, `lib/${slug}/cloudSave.ts`),
      "utf8"
    );
    const code = [source, ...saveFiles(slug)].join("\n");
    for (const key of PROGRESS[slug].keys) expect(code).toContain(`"${key}"`);
  }
});

function saveFiles(slug: string): string[] {
  return ["save.ts", "progress.ts"]
    .map((file) => path.join(ROOT, "lib", slug, file))
    .filter((file) => fs.existsSync(file))
    .map((file) => fs.readFileSync(file, "utf8"));
}

it("lists every release, newest first", () => {
  const releases = buildReleases();
  expect(releases).toHaveLength(
    buildShelf().reduce((n, g) => n + g.releases, 0)
  );
  const days = releases.map((r) => r.d);
  expect(days).toEqual([...days].sort().reverse());
});
