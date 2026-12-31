import fs from "node:fs";
import path from "node:path";
import { ALL_PICTURES } from "../pictures";

it("has a picture of everything it shows", () => {
  const missing = ALL_PICTURES.filter(
    (p) => !fs.existsSync(path.join(process.cwd(), "public", p))
  );
  expect(missing).toEqual([]);
});
