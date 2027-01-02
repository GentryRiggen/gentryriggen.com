/**
 * Checks only what a pull request touches, and says what it chose and why.
 *
 *   node scripts/ci/changed.mjs test [jest options]   npm run test:changed
 *   node scripts/ci/changed.mjs lint
 *   ... --list   says what it would do, and does nothing
 *
 * CHECK_BASE is what to compare with. CI sets HEAD^1: it checks out the pull
 * request merged into main, whose first parent is main. On your own machine it
 * is where the branch left origin/main, and uncommitted work counts too.
 *
 * Whenever it can't tell what changed, everything runs.
 */
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { relative } from "node:path";
import {
  lintPlan,
  readsDisk,
  sayTests,
  testPlan,
  unlistedSims,
} from "./choose.mjs";

const [what, ...rest] = process.argv.slice(2);
const isListing = rest.includes("--list");
const options = rest.filter((o) => o !== "--list");

function output(command, args, env = {}) {
  const { status, stdout, stderr, error } = spawnSync(command, args, {
    encoding: "utf8",
    env: { ...process.env, ...env },
    maxBuffer: 1 << 28,
  });
  if (error || status !== 0)
    throw new Error(
      `${command} ${args.slice(0, 3).join(" ")} failed: ${error ?? stderr}`
    );
  return stdout;
}
const git = (...args) => output("git", args);
const lines = (text) => text.split("\n").filter(Boolean);

/** Runs a check and passes its result on. */
function run(script, args, env = {}) {
  if (isListing) return;
  const { status, error } = spawnSync(process.execPath, [script, ...args], {
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  if (error) throw error;
  process.exitCode = status ?? 1;
}

/** In the log, and on the run's own page on GitHub. */
function say(text) {
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n\n`);
}

/** What changed: null when it can't be told. */
function readChanges() {
  try {
    const base =
      process.env.CHECK_BASE || git("merge-base", "HEAD", "origin/main").trim();
    git("rev-parse", "--verify", `${base}^{commit}`);
    const diff = ["diff", "--name-only", "--no-renames", "-z"];
    const split = (text) => text.split("\0").filter(Boolean);
    return {
      base,
      changed: [
        ...split(git(...diff, base)),
        ...split(git("ls-files", "-z", "--others", "--exclude-standard")),
      ],
    };
  } catch (e) {
    console.log(`Can't tell what changed. ${e.message}`);
    return null;
  }
}

const JEST = "node_modules/jest/bin/jest.js";
const FAST = { JEST_LANE: "fast" };

/** A lane's tests that import any of `files`, however far away. */
const testsOf = (files, lane = FAST) =>
  files.length
    ? lines(
        output(
          process.execPath,
          [JEST, "--listTests", "--findRelatedTests", ...files],
          lane
        )
      ).map((path) => relative(process.cwd(), path))
    : [];

function test() {
  const found = readChanges();
  const plan = testPlan(found?.changed ?? null);
  if (plan.isAll) {
    say(`Unit tests: all of them, because ${plan.why}.`);
    return run(JEST, options, FAST);
  }
  const { base, changed } = found;
  const code = lines(
    git("ls-files", "--", "*.ts", "*.tsx", "*.js", "*.mjs", "*.cjs")
  ).filter(existsSync);
  const readers = code.filter((path) =>
    readsDisk(path, readFileSync(path, "utf8"))
  );
  const unlisted = changed.includes("jest.sims.js")
    ? unlistedSims(git("diff", "-U0", base, "--", "jest.sims.js"))
    : [];
  const here = [...changed, ...unlisted].filter((path) => existsSync(path));
  const related = testsOf(here);
  const { tests, text } = sayTests({
    changed,
    related,
    always: testsOf(readers),
    sims: testsOf(here, { JEST_LANE: "sims" }),
    total: lines(output(process.execPath, [JEST, "--listTests"], FAST)).length,
  });
  say(text);
  if (tests.length) run(JEST, [...options, "--runTestsByPath", ...tests], FAST);
}

function lint() {
  const plan = lintPlan(readChanges()?.changed ?? null);
  const files = plan.files.filter((path) => existsSync(path));
  if (plan.isAll) say(`Lint: every file, because ${plan.why}.`);
  else
    say(
      `Lint: the ${files.length} changed code files. The rest is as main has it.\n${files.map((f) => `  ${f}`).join("\n")}`
    );
  if (plan.isAll || files.length)
    run(
      "node_modules/eslint/bin/eslint.js",
      plan.isAll ? ["."] : ["--no-warn-ignored", "--", ...files]
    );
}

if (what === "test") test();
else if (what === "lint") lint();
else throw new Error("Say what to check: test or lint.");
