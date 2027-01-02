import {
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { VOICE_FOLDER } from "@/lib/tattletale/voice/clips";
import { LINES, type LineId } from "@/lib/tattletale/voice/lines";
import { letters, RATE, record, takesInUse } from "./tattletale/record";
import { writeM4a } from "./voice/audio";
import { listener, samplesOf } from "./voice/listen";

// Records Gran, and the house that tells on you, on this computer and for
// nothing:
//   node scripts/quiz/run.mjs tattletale-voice            what is new
//   node scripts/quiz/run.mjs tattletale-voice --check    and listens to it
//   node scripts/quiz/run.mjs tattletale-voice --all      listens to them all
// Then commit public/tattletale-voice, lib/tattletale/voice/clips.json and
// scripts/quiz/tattletale/takes.json. It needs `npm ci` in functions/quiz
// and scripts/quiz/tattletale/setup.sh once. Nothing is played out loud; every
// take is kept as it is made, so if it is stopped, run it again. Whose voices they are: scripts/quiz/tattletale/README.md.

const BITS = 24_000;

const folder = join(process.cwd(), "public", VOICE_FOLDER);
const listFile = join(process.cwd(), "lib/tattletale/voice/clips.json");
const clips: Record<LineId, string> = {};
const takeOf = (key: string) =>
  createHash("sha256").update(`${key}|${BITS}`).digest("hex").slice(0, 5);
const fileOf = (id: LineId) => join(folder, `${id}-${clips[id]}.m4a`);

async function main() {
  mkdirSync(folder, { recursive: true });
  const fresh: LineId[] = [];
  const keep = (id: LineId, samples: Float32Array, key: string) => {
    clips[id] = takeOf(key);
    writeM4a(samples, RATE, fileOf(id), BITS);
    fresh.push(id);
  };

  const taken = takesInUse();
  for (const [id, name] of taken) clips[id] = takeOf(name);
  // Two of this computer's cores: it is somebody's Mac.
  let ears: ReturnType<typeof listener> | undefined;
  const hear = async (samples: Float32Array) =>
    (await (ears ??= listener(2)))(samples);
  await record(
    (ids) => ids.some((id) => !taken.has(id) || !existsSync(fileOf(id))),
    hear,
    keep
  );

  const ids = Object.keys(LINES);
  const silent = ids.filter((id) => !clips[id]);
  if (silent.length > 0) console.log(`NO CLIP: ${silent.join(", ")}`);
  const wanted = ids.filter((id) => clips[id]);
  writeFileSync(
    listFile,
    `${JSON.stringify(
      Object.fromEntries(wanted.map((id) => [id, clips[id]])),
      null,
      2
    )}\n`
  );
  const files = new Set(wanted.map((id) => `${id}-${clips[id]}.m4a`));
  for (const name of readdirSync(folder))
    if (!files.has(name)) rmSync(join(folder, name));
  const bytes = wanted.reduce((n, id) => n + statSync(fileOf(id)).size, 0);
  console.log(
    `${files.size} clips, ${Math.round(bytes / 1000)} KB, ${fresh.length} new`
  );

  const isAll = process.argv.includes("--all");
  if (!isAll && !process.argv.includes("--check")) return;
  for (const id of isAll ? wanted : fresh) {
    const heard = await hear(samplesOf(fileOf(id)));
    const { say: words } = LINES[id];
    if (letters(heard) !== letters(words))
      console.log(`${id}: "${words}" -> "${heard}"`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
