import { readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";

/** Path from the repo's root, with "/" between folders, to source. */
type Sources = Map<string, string>;

const CURRICULUM = "lib/quiz/curriculum";
const isBrowserEntry = (path: string) => /^(app|components)\//.test(path);
const isCurriculum = (path: string) => path.startsWith(`${CURRICULUM}/`);

const ENDINGS = ["", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"];

/** The file a relative or `@/` import means, or null for anything else. */
function resolve(from: string, spec: string, sources: Sources): string | null {
  let base: string;
  if (spec.startsWith("@/")) base = posix.normalize(spec.slice(2));
  else if (/^\.\.?(\/|$)/.test(spec))
    base = posix.join(posix.dirname(from), spec);
  else return null;
  base = base.replace(/\/$/, "");
  const stems = [base, base.replace(/\.[cm]?js$/, ""), `${base}/index`];
  for (const stem of stems) {
    const found = ENDINGS.map((end) => stem + end).find((p) => sources.has(p));
    if (found) return found;
  }
  return null;
}

/**
 * Every file a source may load. Any string that is a path counts, so import,
 * export, require, dynamic import and `new URL` are all followed.
 */
function importsOf(path: string, sources: Sources): string[] {
  const strings = sources.get(path)!.match(/(["'`])[^"'`\n]*\1/g) ?? [];
  return strings
    .map((s) => resolve(path, s.slice(1, -1), sources))
    .filter((found): found is string => found !== null);
}

/** The imports that lead from a page or component to the curriculum. */
function leaks(sources: Sources): string[] {
  const cameFrom = new Map<string, string | null>();
  const queue = Array.from(sources.keys()).filter(isBrowserEntry);
  for (const path of queue) cameFrom.set(path, null);
  const found: string[] = [];
  // The queue grows as it is walked.
  for (const path of queue) {
    if (isCurriculum(path)) {
      const chain = [path];
      for (let p = cameFrom.get(path); p; p = cameFrom.get(p)) chain.push(p);
      found.push(chain.reverse().join(" > "));
      continue;
    }
    for (const next of importsOf(path, sources)) {
      if (cameFrom.has(next)) continue;
      cameFrom.set(next, path);
      queue.push(next);
    }
  }
  return found;
}

const ROOT = join(__dirname, "../../../..");

function readSources(dir: string, into: Sources): Sources {
  for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) readSources(path, into);
    else if (/\.[cm]?[jt]sx?$/.test(entry.name)) {
      into.set(path, readFileSync(join(ROOT, path), "utf8"));
    }
  }
  return into;
}

describe("the answers stay on the server", () => {
  const curriculum: [string, string][] = [
    [`${CURRICULUM}/index.ts`, `export { SKILLS } from "./skills";`],
    [`${CURRICULUM}/skills.ts`, "export const SKILLS = {};"],
  ];
  const PAGE = "app/dunno/page.tsx";

  it.each([
    `import { QUESTIONS } from "@/lib/quiz/curriculum";`,
    `import {\n  QUESTIONS,\n} from "../../lib/quiz/curriculum/index";`,
    `import "@/lib/quiz/curriculum/index.js";`,
    `const q = await import('@/lib/quiz/curriculum/skills');`,
    "const q = import(`@/lib/quiz/curriculum`);",
    `const q = require("../../lib/quiz/curriculum/");`,
    `export * from "@/lib/quiz/curriculum";`,
  ])("spots %s", (source) => {
    expect(leaks(new Map([[PAGE, source], ...curriculum]))).toHaveLength(1);
  });

  it("follows imports through other files", () => {
    const sources: Sources = new Map([
      [PAGE, `import Round from "@/components/dunno/Round";`],
      ["components/dunno/Round.tsx", `import { go } from "@/lib/other/go";`],
      ["lib/other/go.ts", `export * from "../quiz/round/plan";`],
      ["lib/quiz/round/plan.ts", `import { QUESTIONS } from "../curriculum";`],
      ...curriculum,
    ]);
    expect(leaks(sources)).toEqual([
      "components/dunno/Round.tsx > lib/other/go.ts > lib/quiz/round/plan.ts > lib/quiz/curriculum/index.ts",
    ]);
  });

  it("allows the rest of the quiz, and files no page loads", () => {
    const sources: Sources = new Map([
      [PAGE, `import type { Ask } from "@/lib/quiz/types";`],
      ["lib/quiz/types.ts", `import { z } from "zod";`],
      ["lib/quiz/round/plan.ts", `import { QUESTIONS } from "../curriculum";`],
      ...curriculum,
    ]);
    expect(leaks(sources)).toEqual([]);
  });

  it("isn't reached by anything a browser loads", () => {
    const sources: Sources = new Map();
    for (const dir of ["app", "components", "lib"]) readSources(dir, sources);
    expect(sources.has(`${CURRICULUM}/index.ts`)).toBe(true);
    expect(
      Array.from(sources.keys()).filter(isBrowserEntry).length
    ).toBeGreaterThan(100);
    expect(leaks(sources)).toEqual([]);

    // What the pages say to the function, before there is a page.
    sources.set(PAGE, `import type { RoundView } from "@/lib/quiz/api";`);
    expect(leaks(sources)).toEqual([]);
  });
});
