import { createRequire } from "node:module";
import { join } from "node:path";

/** The function's own packages: this repository's root hasn't got them. */
export const ownRequire = createRequire(
  join(process.cwd(), "functions/quiz/package.json")
);
