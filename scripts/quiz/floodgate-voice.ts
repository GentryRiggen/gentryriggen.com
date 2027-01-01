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
import { VOICE_FOLDER } from "@/lib/floodgate/voice/clips";
import { LINE_IDS, LINES } from "@/lib/floodgate/voice/lines";
import { isNoise, wordsIn } from "./tides-out-sounds";
import { finished, writeM4a } from "./voice/audio";
import { fetchModel } from "./voice/fetch";
import { kokoro, RATE } from "./voice/kokoro";
import { listener, samplesOf } from "./voice/listen";
import { readingOf } from "./voice/sounds";

// Records Floodgate's narrator, on this computer and for nothing:
//   node scripts/quiz/run.mjs floodgate-voice               what is new
//   node scripts/quiz/run.mjs floodgate-voice --check       and listens to it
// Then commit public/floodgate-voice and lib/floodgate/voice/clips.json. She
// is Kokoro's Heart, as in Tide's Out, but drier: less up and down, and at her
// own pitch. It needs `npm ci` in functions/quiz. Nothing is played out loud.

const VOICE = "af_heart";
const LIVELY = 1.3;
const PACE = 0.96;
const BITS = 24_000;

const folder = join(process.cwd(), "public", VOICE_FOLDER);
const listFile = join(process.cwd(), "lib/floodgate/voice/clips.json");

const letters = (text: string) => text.toLowerCase().replace(/[^a-z]/g, "");

async function main() {
  await fetchModel([VOICE, "af_bella", "bf_emma"]);
  mkdirSync(folder, { recursive: true });
  const { reader, say } = await kokoro(VOICE, LIVELY);
  const clips: Record<string, string> = {};
  const fresh: { words: string; file: string }[] = [];
  for (const id of LINE_IDS) {
    const words = LINES[id].say;
    const odd = wordsIn(words).find(isNoise);
    if (odd) throw new Error(`The voice would spell "${odd}" (${id})`);
    const { sounds } = await readingOf(words, reader);
    const take = createHash("sha256")
      .update([VOICE, LIVELY, sounds, PACE, BITS].join("|"))
      .digest("hex")
      .slice(0, 5);
    clips[id] = take;
    const file = join(folder, `${id}-${take}.m4a`);
    if (existsSync(file)) continue;
    const { samples } = await say(sounds, PACE);
    writeM4a(finished(samples, RATE).samples, RATE, file, BITS);
    fresh.push({ words, file });
  }
  writeFileSync(listFile, `${JSON.stringify(clips, null, 2)}\n`);
  const wanted = new Set(
    Object.entries(clips).map(([id, take]) => `${id}-${take}.m4a`)
  );
  for (const name of readdirSync(folder))
    if (!wanted.has(name)) rmSync(join(folder, name));
  const bytes = [...wanted].reduce(
    (n, name) => n + statSync(join(folder, name)).size,
    0
  );
  console.log(
    `${wanted.size} clips, ${Math.round(bytes / 1000)} KB, ${fresh.length} new`
  );
  if (!process.argv.includes("--check")) return;
  const hear = await listener();
  for (const { words, file } of fresh) {
    const heard = await hear(samplesOf(file));
    if (letters(heard) !== letters(words))
      console.log(`"${words}" -> "${heard}"`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
