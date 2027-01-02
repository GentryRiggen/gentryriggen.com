import { writeFileSync } from "fs";
import path from "path";
import bodies from "@/lib/tattletale/inside/bodies.json";
import { INDOORS, SIZE } from "@/lib/tattletale/inside/sizes";
import { MODELS } from "../../models/things";
import { measure, type Slice } from "../engine/measure";

/**
 * The rules know how big each thing is from a file, measured from its model.
 * After changing a model or a size: BODIES=write npx jest <this file>
 */
const FILE = path.join(process.cwd(), "lib/tattletale/inside/bodies.json");

test("the rules' boxes are as big as the models", () => {
  const now: Record<string, Slice[]> = {};
  for (const kind of INDOORS)
    now[kind] = measure(MODELS[kind]().craft.done(), SIZE[kind]);
  if (process.env.BODIES === "write") {
    const rows = Object.entries(now).map(
      ([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`
    );
    writeFileSync(FILE, `{\n${rows.join(",\n")}\n}\n`);
    return;
  }
  expect(bodies).toEqual(now);
});
