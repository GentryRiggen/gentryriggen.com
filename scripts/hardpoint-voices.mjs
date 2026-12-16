// Records the Hardpoint commanders' lines with Google Cloud Text-to-Speech.
//
// Run: npm run voices:hardpoint   (needs gcloud, signed in, and ffmpeg)
//
// Reads every spoken line (lib/hardpoint/voice/script.ts), records only the
// ones with no clip yet, puts each through the cockpit radio, levels it,
// writes public/hardpoint/voice/<commander>/<key>.mp3 and the list of clips
// (lib/hardpoint/voice/clips.json), and deletes clips no line uses. Nothing
// calls the API at runtime.
import { execFileSync, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import {
  accessToken,
  listClips,
  loadLines,
  ROOT,
  synthesize,
} from "./lib/tts.mjs";

const LIST = join(ROOT, "lib/hardpoint/voice/clips.json");
const VOICE_DIR = join(ROOT, "public/hardpoint/voice");
const AT_ONCE = 6;

/** How loud every clip is, in LUFS. */
const LOUDNESS = -16;

// Changing the radio or the loudness? Bump VOICE_MIX in
// lib/hardpoint/voice/cast.ts.
const TRIM = "silenceremove=start_periods=1:start_threshold=-45dB";
const RADIO = [
  TRIM,
  `areverse,${TRIM},areverse`,
  "highpass=f=150",
  "lowpass=f=6500",
  "acompressor=threshold=0.1:ratio=3:makeup=1.5",
  "apad=pad_dur=0.08",
  "aecho=0.8:0.4:26:0.1",
  "aformat=channel_layouts=mono",
].join(",");

function ffmpeg(...args) {
  const run = spawnSync("ffmpeg", ["-y", "-hide_banner", ...args], {
    encoding: "utf8",
  });
  if (run.status !== 0) throw new Error(run.stderr.slice(-1500));
  return run.stderr;
}

/** Loudness in LUFS, looped so a short shout measures too. */
function loudness(path) {
  const log = ffmpeg(
    ...["-stream_loop", "3", "-i", path],
    ...["-af", "ebur128", "-f", "null", "-"]
  );
  return Number(
    log
      .match(/I:\s+(-?[\d.]+) LUFS/g)
      .pop()
      .match(/-?[\d.]+/)[0]
  );
}

function secondsOf(path) {
  const out = execFileSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
    { encoding: "utf8" }
  );
  return Math.round(Number(out) * 100) / 100;
}

/** The raw recording, through the radio and levelled, as a small mono MP3. */
function finish(raw, out, work) {
  const radio = `${work}-radio.wav`;
  const level = `${work}-level.wav`;
  ffmpeg("-i", raw, "-af", RADIO, "-ar", "48000", radio);
  // The limiter takes a little off the peaks, so level in a few steps.
  let gain = LOUDNESS - loudness(radio);
  for (let i = 0; i < 3; i += 1) {
    const chain = `volume=${gain.toFixed(2)}dB,alimiter=limit=0.8:level=false`;
    ffmpeg("-i", radio, "-af", chain, level);
    gain += LOUDNESS - loudness(level);
  }
  mkdirSync(dirname(out), { recursive: true });
  ffmpeg(
    ...["-i", level, "-ac", "1", "-ar", "24000", "-map_metadata", "-1"],
    ...["-c:a", "libmp3lame", "-b:a", "48k", out]
  );
}

const lines = loadLines("./lib/hardpoint/voice/script.ts", "m.spokenLines()");
const old = JSON.parse(readFileSync(LIST, "utf8"));
const work = mkdtempSync(join(tmpdir(), "hp-voices-"));
const pathOf = (line) => join(ROOT, "public", line.file);
const missing = lines.filter(
  (line) => !existsSync(pathOf(line)) || !old[line.id]?.[line.key]
);

if (missing.length > 0) {
  const token = accessToken();
  const queue = [...missing];
  const worker = async () => {
    for (let line = queue.shift(); line; line = queue.shift()) {
      const raw = join(work, `${line.id}-${line.key}`);
      // "At ME" comes out as "at M. E.": short words lose their capitals.
      const said = line.text
        .replace(/\n/g, " ")
        .replace(/\b[A-Z]{2}\b/g, (word) => word.toLowerCase());
      const { voice, rate } = line;
      writeFileSync(
        `${raw}.wav`,
        await synthesize(said, token, voice, rate, "LINEAR16")
      );
      finish(`${raw}.wav`, pathOf(line), raw);
      console.log(`${line.id}: ${said}`);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
}
rmSync(work, { recursive: true });

const list = {};
for (const line of lines) {
  list[line.id] ??= {};
  list[line.id][line.key] =
    (!missing.includes(line) && old[line.id]?.[line.key]) ||
    secondsOf(pathOf(line));
}
writeFileSync(LIST, `${JSON.stringify(list, null, 2)}\n`);

const wanted = new Set(lines.map(pathOf));
const unused = listClips(VOICE_DIR).filter((clip) => !wanted.has(clip));
for (const clip of unused) {
  rmSync(clip);
  console.log(`removed ${relative(ROOT, clip)}`);
}
console.log(
  `${lines.length} lines: ${missing.length} recorded, ${unused.length} removed`
);
