import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild-wasm";

// dist/index.js, with lib/quiz inside, and dist/whisperWorker.js beside it. The packages stay outside and
// are found in this folder's node_modules, zod for lib/quiz too.

const here = dirname(fileURLToPath(import.meta.url));
/** Beside src when Google builds what deploy.sh sent, up there in the repo. */
const quiz = [join(here, "lib/quiz"), join(here, "../../lib/quiz")].find(
  (folder) => existsSync(join(folder, "types.ts"))
);
if (!quiz) throw new Error("lib/quiz isn't here");

await build({
  absWorkingDir: here,
  entryPoints: ["src/index.ts", "src/whisperWorker.ts"],
  outdir: "dist",
  bundle: true,
  platform: "node",
  target: "node24",
  format: "cjs",
  sourcemap: "inline",
  // Not the repository's tsconfig: its "@/" points elsewhere when uploaded.
  tsconfigRaw: {},
  plugins: [
    {
      name: "quiz",
      setup({ onResolve, resolve }) {
        onResolve({ filter: /^@\/lib\/quiz\// }, ({ path, ...from }) =>
          resolve(`./${path.slice("@/lib/quiz/".length)}`, {
            kind: from.kind,
            resolveDir: quiz,
          })
        );
        onResolve({ filter: /^[^./]/ }, ({ kind }) =>
          kind === "entry-point" ? undefined : { external: true }
        );
      },
    },
  ],
});
