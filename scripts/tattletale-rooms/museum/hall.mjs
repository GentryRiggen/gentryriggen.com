// Writes WORK/hall.json: what the rules and the lights say about the hall, for
// room.py to build it from. ROOM_WORK=... node hall.mjs
import fs from "node:fs";
import path from "node:path";
import Module, { createRequire } from "node:module";

const WORK = process.env.ROOM_WORK;
if (!WORK) throw new Error("Set ROOM_WORK to a folder outside the repo");
const REPO = path.resolve(import.meta.dirname, "../../..");
const require = createRequire(import.meta.url);
const ts = require("typescript");
// Just enough to read a few plain .ts files.
const plain = Module._resolveFilename;
Module._resolveFilename = function (id, from, ...rest) {
  const at = id.startsWith("@/")
    ? path.join(REPO, id.slice(2))
    : path.resolve(path.dirname(from?.filename ?? "."), id);
  for (const end of [".ts", "/index.ts"])
    if (/^[.@]/.test(id) && fs.existsSync(at + end)) return at + end;
  return plain.call(this, id, from, ...rest);
};
Module._extensions[".ts"] = (m, file) =>
  m._compile(
    ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: { module: 1, target: 9 },
    }).outputText,
    file
  );

const H = require("../../../lib/tattletale/inside/places/museum/hall.ts");
const L = require("../../../components/tattletale/inside/places/museum/lights.ts");
fs.writeFileSync(
  path.join(WORK, "hall.json"),
  JSON.stringify(
    {
      wide: H.WIDE,
      deep: H.DEEP,
      rows: H.ROWS,
      stump: H.STUMP,
      glass: H.GLASS,
      cushion: H.CUSHION,
      solids: H.SOLIDS,
      things: H.HALL.things,
      moon: L.MOON,
      lamps: L.LAMPS,
      arm: L.ARM,
      ends: L.ENDS,
      globes: L.GLOBES,
    },
    null,
    1
  )
);
