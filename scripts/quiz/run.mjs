// Runs one of this folder's TypeScript scripts:
//   node scripts/quiz/run.mjs judge-eval
// It bundles it with the function's own esbuild-wasm (npm ci in functions/quiz
// first), because tsx needs a native program that some Macs refuse to start.

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../..");
const functionDir = join(root, "functions/quiz");
const [name, ...args] = process.argv.slice(2);
// quiz:dev needs the function's own packages to type-check, so it lives there.
const source = [here, join(functionDir, "dev")]
  .map((folder) => join(folder, `${name}.ts`))
  .find((file) => /^[a-z-]+$/.test(name ?? "") && existsSync(file));
if (!source) {
  console.error("Which one? judge-eval, blind-check, voices or dev");
  process.exit(1);
}

const require = createRequire(join(functionDir, "package.json"));
const { build } = require("esbuild-wasm");
// Inside functions/quiz, so that zod is found there. Git ignores dist.
const outfile = join(functionDir, "dist/scripts", `${name}.js`);
await build({
  absWorkingDir: root,
  entryPoints: [source],
  outfile,
  bundle: true,
  platform: "node",
  target: "node24",
  format: "cjs",
  packages: "external",
  tsconfigRaw: {},
  alias: { "@": root },
});
const { status } = spawnSync(process.execPath, [outfile, ...args], {
  stdio: "inherit",
});
process.exit(status ?? 1);
