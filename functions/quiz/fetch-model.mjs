import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { copyFile, mkdir, rename, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { MODEL } from "./model-files.mjs";

// Puts Whisper's files in model/, while Google builds the function, so nothing
// is fetched while a child waits. Each file has to be the very one in
// model-files.mjs, wherever it came from.
//
// QUIZ_MODEL_CACHE names a folder that keeps them between builds (for tests).

const here = dirname(fileURLToPath(import.meta.url));
const cache = process.env.QUIZ_MODEL_CACHE;

async function sha256(path) {
  const hash = createHash("sha256");
  try {
    await pipeline(createReadStream(path), hash);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
  return hash.digest("hex");
}

async function download(name, to) {
  const url = `${MODEL.host}/${MODEL.repo}/resolve/${MODEL.commit}/${name}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  await pipeline(Readable.fromWeb(response.body), createWriteStream(to));
}

/** Another build may be writing the same file, so it only appears when whole. */
async function place(to, fill, wanted) {
  const part = `${to}.${process.pid}.part`;
  await mkdir(dirname(to), { recursive: true });
  try {
    await fill(part);
    const got = await sha256(part);
    if (got !== wanted) throw new Error(`${to} isn't the right file: ${got}`);
    await rename(part, to);
  } finally {
    await rm(part, { force: true });
  }
}

for (const [name, wanted] of Object.entries(MODEL.files)) {
  const to = join(here, "model", name);
  if ((await sha256(to)) === wanted) continue;
  if (cache) {
    const kept = join(cache, MODEL.commit, name);
    if ((await sha256(kept)) !== wanted) {
      await place(kept, (part) => download(name, part), wanted);
    }
    await place(to, (part) => copyFile(kept, part), wanted);
  } else {
    await place(to, (part) => download(name, part), wanted);
  }
}
console.log(`Whisper is here: ${MODEL.repo} at ${MODEL.commit}`);
