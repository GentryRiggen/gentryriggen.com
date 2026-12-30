import fs from "fs";
import path from "path";
import { KID_COLORS } from "@/lib/quiz/api";
import { inkOf } from "@/lib/quiz/inks";

const css = fs.readFileSync(
  path.join(__dirname, "../../../app/globals.css"),
  "utf8"
);
const [, block] = css.split("/* Dunno (components/quiz)");
const [day, rest] = block.split("@media (prefers-color-scheme: dark) {");

type Colors = Record<string, string>;

/** Every colour set under `selector`. The last one counts. */
function under(source: string, selector: string): Colors {
  const colors: Colors = {};
  const [, body = ""] = source.split(`${selector} {`);
  for (const [, name, value] of body
    .split("}")[0]
    .matchAll(/--color-dunno-(\w+): (#\w{6});/g)) {
    colors[name] = value;
  }
  return colors;
}

function colorsOf(ink: string, mode: "day" | "night"): Colors {
  const own = under(day, `[data-ink="${ink}"]`);
  const light = { ...under(day, "@theme"), ...own, line: own.ink };
  if (mode === "day") return light;
  return {
    ...light,
    ...under(rest, "[data-ink]"),
    ...under(rest, `[data-ink="${ink}"]`),
  };
}

/** Where he has his own work: components/quiz/round/HisWork.tsx. */
function hisGround(ink: string): Colors {
  const [, his] = block.split("@media (prefers-color-scheme: light) {");
  const own = under(his, `[data-ink="${ink}"] .dunno-his`);
  return { ...under(his, "  .dunno-his"), ...own };
}

function lightness(color: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const part = parseInt(color.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [low, high] = [lightness(a), lightness(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

/** Words, and everything they are ever put on. */
const WORDS: [string, string[]][] = [
  ["on", ["body"]],
  ["ink", ["page", "sun", "ear", "lit", "story", "number", "world"]],
  ["line", ["paper", "shade", "blank"]],
  ["soft", ["page"]],
];

describe.each(KID_COLORS)("%s", (ink) => {
  it.each(["day", "night"] as const)("can be read by %s", (mode) => {
    const colors = colorsOf(ink, mode);
    for (const [words, grounds] of WORDS) {
      for (const ground of grounds) {
        const ratio = contrast(colors[words], colors[ground]);
        // Named, so that it says which one fails.
        expect([words, ground, ratio >= 4.5]).toEqual([words, ground, true]);
      }
    }
  });

  it("can be read where he has his own work, and he can be seen there", () => {
    const { ink: words, body } = colorsOf(ink, "day");
    const { paper, shade } = hisGround(ink);
    expect(contrast(words, paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(words, shade)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(body, paper)).toBeGreaterThan(1.1);
  });

  it("is never the yellow of now, nor the pink of their own voice", () => {
    const { body, sun, ear } = colorsOf(ink, "day");
    expect([sun, ear]).not.toContain(body);
  });
});

it("is one of its own, whichever two children pick", () => {
  const bodies = KID_COLORS.map((ink) => colorsOf(ink, "day").body);
  expect(new Set(bodies).size).toBe(KID_COLORS.length);
});

it("makes do with the usual one for a colour it has never heard of", () => {
  expect(inkOf("purple")).toBe("purple");
  for (const other of [undefined, null, "", "beige", 3, "toString"]) {
    expect(inkOf(other)).toBe("midnight");
  }
});
