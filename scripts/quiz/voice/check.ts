import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { castName, folderOf, type VoiceId } from "@/lib/quiz/voice/cast";
import { fileFor, unpack } from "@/lib/quiz/voice/clips";
import { aloud, numberWords } from "./aloud";
import { loudness, LOUDNESS } from "./audio";
import { HOME } from "./fetch";
import type { Line } from "./lines";
import { listener, RATE, samplesOf } from "./listen";

// Has Whisper listen to the clips, and says which ones don't come out as the
// words they are for. It hears a good many at once, then any it wasn't sure
// about by themselves. What was heard right isn't listened to again.

/** Whisper's window is 30 s, and it takes as long for less. */
const BATCH_S = 25;
const PAUSE = new Float32Array(RATE * 0.7);
/** Further off than this and one is louder than the next. */
const UNEVEN_DB = 1.5;

/** It writes down money and times its own way: "$3.25" and "8.05". */
const wordsIn = (text: string): string[] =>
  text
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/\$([\d,]+)\.(\d\d)/g, "$1 dollars and $2 cents")
    .replace(/\$([\d,]+)/g, "$1 dollars")
    .replace(/\b(1 dollar|01 cent)s/g, "$1")
    .replace(/\b(\d\d?)[.:]0(\d)\b/g, "$1 oh $2")
    .replace(/\b(\d\d?)[.:](\d\d)\b/g, "$1 $2")
    .replace(/(\d),(\d{3})/g, "$1$2")
    .replace(/\d+/g, (digits) => ` ${numberWords(Number(digits))} `)
    .replace(/[^a-z']+/g, " ")
    .replace(/\ba (hundred|thousand)\b/g, "one $1")
    .replace(/\b(hundred|thousand) and\b/g, "$1")
    .split(" ")
    .filter(Boolean);

/** Letters only: "sea shell" is as good as "seashell". */
const letters = (text: string) =>
  wordsIn(text).join("").replace(/'/g, "").replace(/okay/g, "ok");

const meant = (text: string) =>
  aloud(text)
    .flatMap(({ words }) => words)
    .join(" ");

/** Which of the letters of `a` have a partner in `b`, in order. */
function matched(a: string, b: string): boolean[] {
  const width = b.length + 1;
  const best = new Uint16Array((a.length + 1) * width);
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      best[i * width + j] =
        a[i] === b[j]
          ? best[(i + 1) * width + j + 1] + 1
          : Math.max(best[(i + 1) * width + j], best[i * width + j + 1]);
    }
  }
  const found = new Array<boolean>(a.length).fill(false);
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) {
      found[i] = true;
      i += 1;
      j += 1;
    } else if (best[(i + 1) * width + j] >= best[i * width + j + 1]) i += 1;
    else j += 1;
  }
  return found;
}

function joined(parts: Float32Array[]): Float32Array {
  const all = new Float32Array(parts.reduce((n, part) => n + part.length, 0));
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
}

export async function check(
  id: VoiceId,
  lines: readonly Line[],
  clips: Readonly<Record<string, string>>
): Promise<void> {
  const kept = join(HOME, "heard", `${castName(id)}.json`);
  const right = new Set<string>(
    existsSync(kept) ? (JSON.parse(readFileSync(kept, "utf8")) as string[]) : []
  );
  const nameOf = ({ key }: Line) => `${key}-${unpack(clips[key]).take}`;
  const save = () => {
    mkdirSync(dirname(kept), { recursive: true });
    writeFileSync(kept, JSON.stringify(Array.from(right)));
  };
  const todo = lines.filter((line) => !right.has(nameOf(line)));
  if (todo.length === 0) return console.log(`${id}: nothing new to check`);
  console.log(`${id}: listening to ${todo.length} clips in ${folderOf(id)}`);

  const hear = await listener();
  const load = (line: Line) =>
    samplesOf(join(process.cwd(), "public", fileFor(id, line.key, clips)!));
  const again: Line[] = [];
  const uneven: string[] = [];
  let heardCount = 0;

  async function listen(batch: { line: Line; samples: Float32Array }[]) {
    const words = letters(
      await hear(joined(batch.flatMap(({ samples }) => [samples, PAUSE])))
    );
    const all = batch.map(({ line }) => letters(meant(line.text)));
    const found = matched(all.join(""), words);
    let at = 0;
    batch.forEach(({ line }, i) => {
      const isRight = found.slice(at, at + all[i].length).every(Boolean);
      at += all[i].length;
      if (isRight) right.add(nameOf(line));
      else again.push(line);
    });
    heardCount += batch.length;
    save();
    if (heardCount % 500 < batch.length) console.log(`${id}: ${heardCount}`);
  }

  let batch: Parameters<typeof listen>[0] = [];
  let length = 0;
  for (const line of todo) {
    const samples = load(line);
    const db = loudness(samples, RATE) - LOUDNESS;
    if (Math.abs(db) > UNEVEN_DB) uneven.push(`${db.toFixed(1)} ${line.text}`);
    const seconds = (samples.length + PAUSE.length) / RATE;
    if (batch.length > 0 && length + seconds > BATCH_S) {
      await listen(batch);
      [batch, length] = [[], 0];
    }
    batch.push({ line, samples });
    length += seconds;
  }
  await listen(batch);

  console.log(`${id}: ${again.length} to hear once more by themselves`);
  for (const line of again) {
    const heard = await hear(joined([PAUSE, load(line), PAUSE]));
    if (letters(heard) === letters(meant(line.text))) right.add(nameOf(line));
    else console.log(`  ${line.from}: "${line.text}" was heard as "${heard}"`);
  }
  save();
  if (uneven.length > 0) {
    console.log(`Too loud or too soft, in dB:\n  ${uneven.join("\n  ")}`);
  }
}
