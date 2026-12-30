import fs from "fs";
import path from "path";
import sitemap from "@/app/sitemap";
import { metadata } from "@/app/dunno/page";
import { buildPageview } from "@/lib/analytics/event";
import { GAMES } from "@/components/designs/design1/games";

jest.mock("next/font/local", () => ({
  __esModule: true,
  default: () => ({ variable: "font" }),
}));

const ROOT = path.join(__dirname, "../../..");
const EXTENSIONS = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];

/** Imports that are still there once the types are gone. */
function importsOf(file: string): string[] {
  const source = fs.readFileSync(file, "utf8");
  return [
    ...source.matchAll(
      /(?:^|\n)\s*(?:import|export)\s+(?!type\b)(?:[^;"']*?from\s+)?["']([^"']+)["']/g
    ),
    ...source.matchAll(/import\(\s*["']([^"']+)["']\s*\)/g),
  ].map((match) => match[1]);
}

/** Every file of ours the page brings along. */
function reached(file: string, seen = new Set<string>()): Set<string> {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const name of importsOf(file)) {
    const base = name.startsWith("@/")
      ? path.join(ROOT, name.slice(2))
      : name.startsWith(".")
        ? path.join(path.dirname(file), name)
        : null;
    if (!base) continue;
    const found = EXTENSIONS.map((end) => base + end).find(
      (one) => fs.existsSync(one) && fs.statSync(one).isFile()
    );
    if (found && /\.tsx?$/.test(found)) reached(found, seen);
  }
  return seen;
}

const files = [...reached(path.join(ROOT, "app/dunno/page.tsx"))].map((file) =>
  path.relative(ROOT, file)
);

it("follows the page's imports", () => {
  expect(files).toEqual(
    expect.arrayContaining([
      "components/quiz/RoundScreen.tsx",
      "lib/quiz/client/roundStore.ts",
      "lib/quiz/client/wav.ts",
    ])
  );
});

it("brings along no questions, no answers and nothing that judges them", () => {
  expect(
    files.filter((file) =>
      /^lib\/quiz\/(curriculum|judge|round|types)/.test(file)
    )
  ).toEqual([]);
});

it("counts nothing and loads no Firebase", () => {
  expect(
    files.filter((file) => /analytics|leaderboard|firebase|account/.test(file))
  ).toEqual([]);
  for (const pathname of ["/dunno", "/dunno/", "/dunno/parent"]) {
    expect(
      buildPageview({
        pathname,
        hostname: "gentryriggen.com",
        referrer: "",
        userAgent:
          "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/604.1",
        webdriver: false,
        maxTouchPoints: 5,
        screenWidth: 744,
        timeZone: "UTC",
        isProduction: true,
        storage: null,
        firstView: true,
      })
    ).toBeNull();
  }
});

it("keeps only the iPad's key, how they climb, and the ink and voice each picked", () => {
  const writers = files.filter(
    (file) =>
      /^(components\/quiz|lib\/quiz)/.test(file) &&
      /localStorage|sessionStorage|indexedDB|document\.cookie/.test(
        fs.readFileSync(path.join(ROOT, file), "utf8")
      )
  );
  expect(writers.sort()).toEqual([
    "lib/quiz/client/deviceKey.ts",
    "lib/quiz/client/kidInks.ts",
    "lib/quiz/client/voiceChoice.ts",
    "lib/quiz/games/ledges/saved.ts",
  ]);
});

it("is found only by being told the address", () => {
  expect(metadata.robots).toEqual({ index: false, follow: false });
  expect(sitemap().some(({ url }) => url.includes("dunno"))).toBe(false);
  expect(GAMES.some(({ id }) => (id as string) === "dunno")).toBe(false);
});
