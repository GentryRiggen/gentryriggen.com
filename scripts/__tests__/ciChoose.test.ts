import { execFileSync } from "node:child_process";
import {
  lintPlan,
  ONLY_WHEN,
  readsDisk,
  sayTests,
  testPlan,
  unlistedSims,
} from "../ci/choose.mjs";

describe("which unit tests a pull request runs", () => {
  it("is some of them for a change to one game", () => {
    for (const path of [
      "lib/tattletale/changelog.ts",
      "components/shipwreck/Shipwreck.tsx",
      "lib/game-kit/__tests__/safeAreaGuard.test.ts",
      "jest.sims.js",
      "CLAUDE.md",
    ])
      expect(testPlan([path]).isAll).toBe(false);
  });

  it("is all of them for a change every test stands on, and says so", () => {
    for (const path of [
      "package.json",
      "package-lock.json",
      "jest.config.js",
      "jest.setup.js",
      "tsconfig.json",
      "next.config.ts",
      "lib/game-kit/compat.ts",
      "lib/game-kit/serviceWorker/generate.ts",
      "scripts/ci/choose.mjs",
      ".github/workflows/ci.yml",
      ".github/actions/setup/action.yml",
    ]) {
      const plan = testPlan(["lib/tattletale/changelog.ts", path]);
      expect(plan.isAll).toBe(true);
      expect(plan.why).toContain(path);
    }
  });

  it("is all of them when it can't be told what changed", () => {
    expect(testPlan(null).isAll).toBe(true);
    expect(lintPlan(null).isAll).toBe(true);
  });

  it("always has the tests that read files, found from their code", () => {
    for (const source of [
      'import { readFileSync } from "node:fs";',
      'import fs from "fs";',
      'import {\n  readFileSync,\n  readdirSync,\n} from "node:fs";',
      'import { readFile } from "node:fs/promises";',
      'const { readFileSync } = require("fs");',
      'const fs = await import("node:fs");',
      'const fs = jest.requireActual<typeof import("x")>("node:fs");',
      'import { spawnSync } from "node:child_process";',
    ])
      expect([source, readsDisk("lib/a.test.ts", source)]).toEqual([
        source,
        true,
      ]);
    expect(readsDisk("lib/a.ts", 'import { b } from "./fs";')).toBe(false);
  });

  it("says what was chosen, what wasn't, and why", () => {
    const slow = "scripts/quiz/__tests__/cloudSetup.test.ts";
    const asked = {
      related: ["a.test.ts", "both.test.ts"],
      always: ["both.test.ts", "guard.test.ts", slow],
      sims: ["play.sim.test.ts"],
      total: 10,
    };
    const some = sayTests({ ...asked, changed: ["a.ts"] });
    expect(some.tests).toEqual(["a.test.ts", "both.test.ts", "guard.test.ts"]);
    expect(some.text).toContain("3 of 10 files, for 1 changed files");
    expect(some.text).toContain(slow);
    expect(some.text).toContain("The other 6 import nothing that changed");
    expect(some.text).toContain("play.sim.test.ts");
    expect(some.tests).not.toContain("play.sim.test.ts");
    // What the slow one reads has changed.
    const both = sayTests({ ...asked, changed: ["scripts/quiz/deploy.sh"] });
    expect(both.tests).toContain(slow);
  });

  it("holds back only tests that are there", () => {
    const tests = execFileSync("git", ["ls-files", "*.test.ts"], {
      encoding: "utf8",
    }).split("\n");
    for (const { test, when } of ONLY_WHEN) {
      const held = tests.filter((path) => test.test(path));
      expect([test, held.length > 0]).toEqual([test, true]);
      // A change to the test itself is one that runs it.
      expect(held.every((path) => when.test(path))).toBe(true);
    }
  });

  it("has a test that is a sim no more, but not one only moved", () => {
    expect(
      unlistedSims(
        '--- a/jest.sims.js\n+++ b/jest.sims.js\n-  "lib/a.test.ts",\n-  "lib/b.test.ts",\n+  "lib/b.test.ts",\n+  "lib/c.test.ts",'
      )
    ).toEqual(["lib/a.test.ts"]);
  });
});

describe("what a pull request lints", () => {
  it("is the code that changed", () => {
    expect(lintPlan(["lib/a.ts", "b.css", "c.mjs", "README.md"])).toEqual({
      isAll: false,
      why: "",
      files: ["lib/a.ts", "c.mjs"],
    });
  });

  it("is everything when the rules change", () => {
    for (const path of ["eslint.config.mjs", "package-lock.json"])
      expect(lintPlan([path]).isAll).toBe(true);
  });
});
