import {
  extractApi,
  doorwayHint,
  extractCodeBlock,
  formatProblems,
  parseArgs,
  stripThink,
  tscErrorsFor,
} from "../shipwreck-draft-rooms.mjs";

describe("shipwreck-draft-rooms helpers", () => {
  it("strips think blocks, closed or not", () => {
    expect(stripThink("<think>hmm</think>answer")).toBe("answer");
    expect(stripThink("ok<think>never ends")).toBe("ok");
  });

  it("takes the longest fenced block, even when cut off", () => {
    const reply =
      "<think>x</think>Here:\n```ts\nshort\n```\n```ts\nexport const A = 1;\nmore\n";
    expect(extractCodeBlock(reply)).toBe("export const A = 1;\nmore");
  });

  it("accepts an unfenced module and rejects prose", () => {
    expect(extractCodeBlock("export const A = 1;")).toBe("export const A = 1;");
    expect(extractCodeBlock("I cannot do that.")).toBeNull();
  });

  it("keeps signatures and drops function bodies", () => {
    const src = [
      'import { a } from "./a";',
      "/** Adds. */",
      "export function add(",
      "  x: number",
      "): number {",
      "  return x + 1;",
      "}",
      "export const K = 2;",
    ].join("\n");
    const api = extractApi(src);
    expect(api).toContain("export function add(");
    expect(api).toContain("): number { … }");
    expect(api).not.toContain("return x + 1");
    expect(api).toContain("export const K = 2;");
    expect(api).not.toContain("import");
  });

  it("numbers, de-duplicates and caps problems", () => {
    expect(formatProblems(["a", "a", "b"])).toBe("1. a\n2. b");
    expect(formatProblems(["a", "b", "c"], 2)).toBe("1. a\n2. b\n…and 1 more.");
  });

  it("keeps only the draft's type errors", () => {
    const out = [
      "lib/x/drafts/b.ts(3,5): error TS2322: Bad.",
      "lib/other.ts(1,1): error TS1: No.",
    ].join("\n");
    expect(tscErrorsFor(out, "/r/lib/x/drafts/b.ts")).toEqual([
      "line (3,5): error TS2322: Bad.",
    ]);
  });

  it("parses options", () => {
    const { shipId, brief, opts } = parseArgs([
      "britannic",
      "b",
      "--rounds",
      "2",
      "--think",
    ]);
    expect([shipId, brief, opts.rounds, opts.think]).toEqual([
      "britannic",
      "b",
      2,
      true,
    ]);
    expect(() => parseArgs(["a", "b", "--rounds", "0"])).toThrow();
  });

  it("explains a doorway that has no shared wall", () => {
    const hint = doorwayHint([
      "Loading the file threw: doorway a↔b at 42.4, 3: no shared wall 1.4 m wide",
    ]);
    expect(hint).toContain('"a" and "b"');
    expect(doorwayHint(["something else"])).toBe("");
  });
});
