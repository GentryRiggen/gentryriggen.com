/** What a change needs checked (changed.mjs does the running). Pure. */

/** A change to one of these can break any test, so all of them run. */
const SHARED = [
  [/^package(-lock)?\.json$/, "the packages"],
  [/^jest\.(config|setup)\.js$/, "how the tests run"],
  [/^tsconfig\.json$/, "how the code compiles"],
  [/^next\.config\.ts$/, "how the code compiles"],
  [/^\.env/, "how the code compiles"],
  [/^lib\/game-kit\/(?!.*__tests__\/)/, "what every game is built on"],
  [/^scripts\/ci\//, "how the tests are chosen"],
  [/^\.github\/(workflows\/ci\.yml|actions\/)/, "how CI runs"],
];

/** A change to one of these can bring a lint error to any file. */
const LINT_RULES =
  /^(package(-lock)?\.json|eslint\.config\.mjs|tsconfig\.json|next\.config\.ts|scripts\/ci\/.*|\.github\/workflows\/ci\.yml)$/;
const CODE = /\.(js|jsx|mjs|cjs|ts|tsx|mts|cts)$/;

const UNKNOWN = "it couldn't be told what changed";

/** @param {string[] | null} changed */
export function testPlan(changed) {
  if (!changed) return { isAll: true, why: UNKNOWN };
  for (const path of changed)
    for (const [pattern, what] of SHARED)
      if (pattern.test(path))
        return { isAll: true, why: `${path} changed (${what})` };
  return { isAll: false, why: "" };
}

/** @param {string[] | null} changed */
export function lintPlan(changed) {
  const why = changed
    ? changed.find((path) => LINT_RULES.test(path))
    : undefined;
  if (!changed) return { isAll: true, why: UNKNOWN, files: [] };
  if (why) return { isAll: true, why: `${why} changed`, files: [] };
  return { isAll: false, why: "", files: changed.filter((p) => CODE.test(p)) };
}

/**
 * Whether a file reads others as files: then what it checks can change with
 * nothing it imports changing (the rules, the art, the changelogs, the safe
 * area guard), so the tests that use it always run. Found from the code, not
 * from a list, so a new guard joins by itself.
 */
export function readsDisk(path, source) {
  if (/^(e2e|functions|firestore-tests|scripts\/ci)\//.test(path)) return false;
  // next.config.ts asks git for the commit; no test depends on that.
  if (path === "next.config.ts") return false;
  return /(from|require\(|import\(|import|requireActual(<[^>]*>)?\()\s*["'](node:)?(fs|fs\/promises|child_process)["']/.test(
    source
  );
}

/**
 * Slow tests of one game that read only that game's own files: they run when
 * anything of it changes. Everything else that reads files always runs.
 */
export const ONLY_WHEN = [
  {
    test: /^scripts\/quiz\/__tests__\/cloudSetup\.test\.ts$/,
    when: /^(scripts\/quiz\/|functions\/quiz\/|\.github\/workflows\/|firestore\.rules$|firebase)/,
  },
  {
    test: /^lib\/quiz\/voice\/__tests__\/clips\.test\.ts$/,
    when: /quiz|dunno/,
  },
  {
    test: /^components\/floodgate\/audio\/__tests__\/sound\.test\.ts$/,
    when: /floodgate/,
  },
  {
    test: /^components\/tides-out\/audio\/__tests__\/openWorld\.test\.ts$/,
    when: /tides-out/,
  },
  {
    test: /^components\/tattletale\/audio\/__tests__\/music\.test\.ts$/,
    when: /tattletale/,
  },
  {
    test: /^lib\/shipwreck\/sim\/__tests__\/(\w+Golden|torpedoSpec)\.test\.ts$/,
    when: /shipwreck/,
  },
];

/** The sims a diff of jest.sims.js takes off the list: fast tests now. */
export function unlistedSims(diff) {
  const paths = (sign) =>
    [...diff.matchAll(new RegExp(`^\\${sign}\\s*"(.+)",?$`, "gm"))].map(
      (m) => m[1]
    );
  const listed = new Set(paths("+"));
  return paths("-").filter((path) => !listed.has(path));
}

/**
 * The tests to run, and the words for the log.
 * @param {{ changed: string[], related: string[], always: string[], sims: string[], total: number }} found
 */
export function sayTests({ changed, related, always, sims, total }) {
  const isRelated = new Set(related);
  const held = always.filter(
    (path) =>
      !isRelated.has(path) &&
      ONLY_WHEN.some(
        ({ test, when }) =>
          test.test(path) && !changed.some((one) => when.test(one))
      )
  );
  const guards = always.filter((t) => !isRelated.has(t) && !held.includes(t));
  const tests = [...related, ...guards].sort();
  const list = (paths) => [...paths].sort().map((path) => `  ${path}`);
  return {
    tests,
    text: [
      `Unit tests: ${tests.length} of ${total} files, for ${changed.length} changed files.`,
      `${related.length} import something that changed:`,
      ...list(related),
      `${guards.length} read files instead of importing them, so they always run:`,
      ...list(guards),
      ...(held.length
        ? ["Left out, as nothing they read changed:", ...list(held)]
        : []),
      `The other ${total - tests.length - held.length} import nothing that changed, and were left out. All of them: npm test.`,
      ...(sims.length
        ? [
            `${sims.length} sims import something that changed. They take minutes, so CI leaves them to you: JEST_LANE=sims npx jest <file>`,
            ...list(sims),
          ]
        : []),
    ].join("\n"),
  };
}
