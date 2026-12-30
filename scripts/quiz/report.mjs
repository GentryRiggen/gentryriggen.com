// Turns what read.mjs saved into something to read, on this computer only:
//   node scripts/quiz/report.mjs           what has come since the last --done
//   node scripts/quiz/report.mjs --all     everything
//   node scripts/quiz/report.mjs --hear    and what the speech model makes of each
//                                          recording now, beside what it made then
//   node scripts/quiz/report.mjs --done    next time, only what is newer than this
//
// It writes ~/.config/dunno/report.txt and prints only counts, because this
// repository, its logs and its pull requests are public.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const RATE = 16_000;
const folder = join(homedir(), ".config/dunno");
const read = (name) => JSON.parse(readFileSync(join(folder, name), "utf8"));
const save = (name, text) =>
  writeFileSync(join(folder, name), text, { mode: 0o600 });
const flags = new Set(process.argv.slice(2));

const { kids, rounds } = read("results.json");
const every = rounds.flatMap((round) => round.answers);

if (flags.has("--done")) {
  save("seen.json", JSON.stringify(every.map(({ id }) => id)));
  console.log(`${every.length} answers marked as gone through`);
  process.exit();
}

const seen = new Set(
  flags.has("--all") || !existsSync(join(folder, "seen.json"))
    ? []
    : read("seen.json")
);

function samplesOf(answerId) {
  const file = join(folder, "clips", `${answerId}.wav`);
  if (!existsSync(file)) return null;
  const wav = readFileSync(file);
  return Float32Array.from(
    { length: (wav.length - 44) / 2 },
    (_, i) => wav.readInt16LE(44 + i * 2) / 32_768
  );
}

const inDb = (power) => Math.round(10 * Math.log10(power + 1e-12));

/** How much there is at this pitch, by Goertzel, over the whole recording. */
function powerAt(samples, hertz) {
  const size = 1024;
  const k = 2 * Math.cos((2 * Math.PI * hertz) / RATE);
  let sum = 0;
  for (let at = 0; at + size <= samples.length; at += size) {
    let [one, two] = [0, 0];
    for (let i = 0; i < size; i += 1) {
      const hann = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size);
      const next = samples[at + i] * hann + k * one - two;
      two = one;
      one = next;
    }
    sum += one * one + two * two - k * one * two;
  }
  return sum;
}
const band = (samples, from, to) => {
  let sum = 0;
  for (let hertz = from; hertz < to; hertz += 125) {
    sum += powerAt(samples, hertz);
  }
  return sum;
};

/** What is wrong with the sound itself, before blaming anybody's hearing. */
function sound(samples) {
  const frames = [];
  for (let at = 0; at + 1600 <= samples.length; at += 1600) {
    const frame = samples.subarray(at, at + 1600);
    frames.push(frame.reduce((sum, s) => sum + s * s, 0) / 1600);
  }
  const loud = frames.slice().sort((a, b) => a - b);
  const voice = inDb(loud[Math.floor(loud.length * 0.9)] ?? 0);
  const room = inDb(loud[Math.floor(loud.length * 0.1)] ?? 0);
  const broken = samples.filter((s) => Math.abs(s) > 0.985).length;
  const high = inDb(
    band(samples, 4500, 7500) / (band(samples, 250, 3500) + 1e-12)
  );
  const wrong = [
    voice < -45 && "FAINT",
    voice - room < 12 && "NOISY, or nobody spoke",
    broken > 20 && "TOO LOUD, distorted",
    high < -45 && "TELEPHONE SOUND: a Bluetooth microphone?",
    inDb(frames[0] ?? 0) > voice - 10 && "begins mid-word?",
  ].filter(Boolean);
  return `voice ${voice} dB, room ${room} dB, high ${high} dB${wrong.length ? `: ${wrong.join("; ")}` : ""}`;
}

async function ears() {
  const quiz = join(import.meta.dirname, "../../functions/quiz");
  const { MODEL } = await import(
    pathToFileURL(join(quiz, "model-files.mjs")).href
  );
  const from = createRequire(join(quiz, "package.json"));
  const { env, pipeline } = await import(
    pathToFileURL(from.resolve("@huggingface/transformers")).href
  );
  env.cacheDir = join(folder, "models");
  const listen = await pipeline("automatic-speech-recognition", MODEL.repo, {
    device: "cpu",
    dtype: "q8",
    revision: MODEL.commit,
  });
  return async (samples) => {
    const isLong = samples.length > 30 * RATE;
    const { text } = await listen(samples, {
      language: "en",
      task: "transcribe",
      do_sample: false,
      num_beams: 1,
      max_new_tokens: 320,
      ...(isLong && { chunk_length_s: 30, stride_length_s: 5 }),
    });
    return text;
  };
}

const seconds = (ms) => (ms === null ? "-" : `${(ms / 1000).toFixed(1)}s`);
const hear = flags.has("--hear") ? await ears() : null;
const lines = [];
let count = 0;

for (const round of rounds) {
  const answers = round.answers.filter(({ id }) => !seen.has(id));
  if (!answers.length) continue;
  const kid = kids.find(({ id }) => id === round.kidId)?.name ?? "?";
  const [first, last] = [answers[0].at, answers[answers.length - 1].at];
  lines.push(
    "",
    `===== ${kid}, ${new Date(round.createdAt).toLocaleString()}, ${round.status}, ${Math.round((last - first) / 60_000)} minutes from the first answer to the last`
  );
  for (const item of round.items) {
    const { questionId, result, changedTo } = item;
    lines.push(
      `  ${questionId}: ${result}${changedTo ? `, changed to ${changedTo}` : ""}`
    );
  }
  let passage;
  let question;
  let before = null;
  for (const a of answers) {
    count += 1;
    if (a.questionId !== question) {
      question = a.questionId;
      passage = undefined;
      lines.push("", `## ${question}. Answer: ${a.answer ?? "-"}`);
    }
    const { shown } = a;
    if (shown.passage && shown.passage !== passage) {
      passage = shown.passage;
      const how = shown.isReadAloud
        ? "to read aloud"
        : shown.wasPassageRead
          ? "read to them"
          : "to read in their head";
      lines.push(`   [${how}] ${passage}`);
    }
    const choices = shown.choices?.map(({ label }) => label).join(" / ");
    const since = before === null ? null : a.at - before;
    before = a.at;
    lines.push(
      `   ${a.id}  go ${a.go}, turn ${a.turn}, ${a.stage}, ${seconds(since)} after the last`,
      `     asked: ${shown.say}${choices ? ` {${choices}}` : ""}`,
      `     ${a.answeredBy}: ${JSON.stringify(a.words ?? a.tapped)} -> ${a.verdict} (${a.decidedBy}) ${a.reason ?? ""}`,
      `     thought ${seconds(a.thinkMs)}, spoke ${seconds(a.clipMs)}, took ${seconds(a.hearMs ?? null)} to hear${a.concern ? `, CONCERN ${a.concern}` : ""}`
    );
    const samples = samplesOf(a.id);
    if (!samples) continue;
    lines.push(`     sound: ${sound(samples)}`);
    if (hear) lines.push(`     now heard as: ${await hear(samples)}`);
  }
}
save("report.txt", `${lines.join("\n").trim()}\n`);
console.log(`${count} answers in ${join(folder, "report.txt")}`);
