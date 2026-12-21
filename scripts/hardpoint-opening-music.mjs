// Records the music of Hardpoint's opening film (0.87.0; the slow record 0.88.0) with Google's
// Lyria model on Vertex AI, and writes public/hardpoint/film/<cue>.mp3.
//
// Run: node scripts/hardpoint-opening-music.mjs [cue,cue]
// Needs gcloud (signed in, with the Agent Platform API on) and ffmpeg.
//
// Each cue is one or more 32-second takes, joined with a crossfade, levelled
// and faded at the ends. Takes are kept in node_modules/.cache, so a run
// that stops carries on; delete a take to record it again. Nothing calls
// the API at runtime: the game plays the MP3s.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { accessToken, ROOT } from "./lib/tts.mjs";

const PROJECT = "gentryriggen";
const URL = `https://us-central1-aiplatform.googleapis.com/v1/projects/${PROJECT}/locations/us-central1/publishers/google/models/lyria-002:predict`;
const OUT = join(ROOT, "public/hardpoint/film");
const CACHE = join(ROOT, "node_modules/.cache/hardpoint-film");
/** How loud each cue is, in LUFS: under the narrator's -16. */
const LOUDNESS = -20;

const NO =
  "vocals, singing, choir words, cheerful, upbeat, electronic dance, synth pop, comedy";

/** Each cue: how many takes, joined, and what to ask for. */
const CUES = {
  war: {
    takes: 2,
    prompt:
      "Cinematic war film score, dark and full of dread. Slow, enormous percussion hits like the footsteps of giants, one every two seconds, shaking the floor; low brass and contrabass drones; the distant rumble of artillery; dissonant strings slowly rising. Minor key, 60 bpm. Terrifying and huge, no melody.",
  },
  after: {
    takes: 1,
    prompt:
      "Sparse, melancholic film score: a lonely solo cello and soft felt piano over a warm string pad and a little wind. Nostalgic and eerie, a field of wheat twenty years after a war. Slow and quiet, minor key, no percussion.",
  },
  salt: {
    takes: 2,
    prompt:
      "Dark ambient underground drone: a deep low hum, distant dripping water, faint shimmering high harmonics like salt crystals catching a lamp. Slow and mysterious, a vast silent cathedral-like cavern. No percussion, no melody.",
  },
  // "Something slow" (0.88.0): the record Teller plays on the late show,
  // heard through a small valve set.
  slow: {
    takes: 1,
    radio: true,
    prompt:
      "A slow, tender old jazz ballad from the 1940s: solo piano and a soft muted trumpet, played late at night. Lonely and gentle, a simple memorable melody, 64 bpm, like a worn shellac record. No vocals, no drums.",
  },
  wake: {
    takes: 1,
    prompt:
      "Cinematic film score swell: an old machine waking. A low pulse begins like a heartbeat, then deep strings and horns rise into a grave, hopeful heroic theme, a slow build to a powerful held final chord.",
  },
};

async function take(cue, n) {
  const file = join(CACHE, `${cue}-${n}.wav`);
  if (existsSync(file)) return file;
  const res = await fetch(URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken()}`,
      "x-goog-user-project": PROJECT,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      instances: [
        { prompt: CUES[cue].prompt, negative_prompt: NO, seed: 87 + n },
      ],
      parameters: {},
    }),
  });
  const answer = await res.json();
  const bytes = answer.predictions?.[0]?.bytesBase64Encoded;
  if (!res.ok || !bytes)
    throw new Error(
      `${cue}: ${res.status} ${JSON.stringify(answer).slice(0, 300)}`
    );
  writeFileSync(file, Buffer.from(bytes, "base64"));
  console.log(`recorded ${cue} take ${n}`);
  return file;
}

function ffmpeg(...args) {
  execFileSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...args]);
}

function secondsOf(path) {
  return Number(
    execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "csv=p=0",
        path,
      ],
      { encoding: "utf8" }
    )
  );
}

async function record(cue) {
  const takes = [];
  for (let n = 0; n < CUES[cue].takes; n += 1) takes.push(await take(cue, n));
  const joined = join(CACHE, `${cue}-joined.wav`);
  if (takes.length === 1) {
    ffmpeg("-i", takes[0], joined);
  } else {
    const inputs = takes.flatMap((t) => ["-i", t]);
    const chain = takes
      .slice(1)
      .map(
        (_, i) =>
          `${i === 0 ? "[0]" : `[x${i}]`}[${i + 1}]acrossfade=d=4:c1=tri:c2=tri${i === takes.length - 2 ? "" : `[x${i + 1}]`}`
      )
      .join(";");
    ffmpeg(...inputs, "-filter_complex", chain, joined);
  }
  const length = secondsOf(joined);
  mkdirSync(OUT, { recursive: true });
  // A record through a small set: no lows or highs, a little drive and crackle.
  const set = CUES[cue].radio
    ? "highpass=f=280,lowpass=f=3600,equalizer=f=1400:t=q:w=1:g=3,volume=2,asoftclip=type=tanh,"
    : "";
  ffmpeg(
    "-i",
    joined,
    "-af",
    `${set}loudnorm=I=${LOUDNESS}:TP=-2:LRA=11,afade=t=in:d=0.4,afade=t=out:st=${(length - 2.5).toFixed(2)}:d=2.5`,
    ...[
      "-ar",
      "44100",
      "-ac",
      CUES[cue].radio ? "1" : "2",
      "-map_metadata",
      "-1",
    ],
    ...["-c:a", "libmp3lame", "-b:a", "112k", join(OUT, `${cue}.mp3`)]
  );
  console.log(`wrote film/${cue}.mp3 (${length.toFixed(1)} s)`);
}

mkdirSync(CACHE, { recursive: true });
const only = process.argv[2]?.split(",") ?? Object.keys(CUES);
for (const cue of only) await record(cue);
