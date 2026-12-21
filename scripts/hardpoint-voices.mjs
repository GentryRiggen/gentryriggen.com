// Records the Hardpoint commanders' lines with Google's Gemini voices.
//
// Run: npm run voices:hardpoint
// Needs gcloud (signed in, with the Text-to-Speech and Agent Platform APIs on
// for the project), ffmpeg, and uv (for the word timings, made on this Mac).
//
// Reads every spoken line and how to play it (lib/hardpoint/voice/script.ts)
// and, for each with no clip yet:
//   1. records a few takes,
//   2. has a listening model pick the best one that says the right words,
//   3. mixes it for the cockpit and levels it,
//   4. finds when each word starts (scripts/hardpoint-voice-timings.py).
// Writes public/hardpoint/voice/<commander>/<key>.mp3 and the list of clips
// (lib/hardpoint/voice/clips.json), and deletes clips no line uses. Takes are
// kept in node_modules/.cache, so a run that stops carries on, and a new mix
// costs nothing. Nothing calls the API at runtime.
import { execFile, execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { promisify } from "node:util";
import { dirname, join, relative } from "node:path";
import { createHash } from "node:crypto";
import { accessToken, listClips, loadLines, ROOT } from "./lib/tts.mjs";

const PROJECT = "gentryriggen";
const LIST = join(ROOT, "lib/hardpoint/voice/clips.json");
const VOICE_DIR = join(ROOT, "public/hardpoint/voice");
const CACHE = join(ROOT, "node_modules/.cache/hardpoint-voices");
const LISTENER = "gemini-3.8-flash";
// TAKES=2 for a long script: each take costs a fraction of a cent.
const TAKES = Number(process.env.TAKES ?? 3);
const AT_ONCE = Number(process.env.AT_ONCE ?? 12);

const run = promisify(execFile);

/** Acted worse than this out of 10, a line gets another round of takes. */
const WEAK = 7;

/** How loud every clip is, in LUFS. */
const LOUDNESS = -16;

// ---------------------------------------------------------------------------
// The mix. Changed it? Bump VOICE_MIX in lib/hardpoint/voice/cast.ts.
//
// The voice itself stays whole (until 0.58.0 everything over 6.5 kHz was cut
// off). The radio is a second, driven copy tucked underneath, and the cockpit
// is a short metal room: each faction has its own.

/** radio and room: how loud each is under the voice, in dB. */
const COCKPIT = {
  brass: { radio: -19, room: -17, decay: 13, drive: 3 },
  rattlers: { radio: -13, room: -20, decay: 24, drive: 7 },
  quiet: { radio: -24, room: -21, decay: 17, drive: 2 },
  overwatch: { radio: -14, room: -24, decay: 30, drive: 4 },
};
const FACTION = {
  ...{ rook: "brass", varga: "brass", vane: "brass" },
  ...{ brix: "rattlers", rattle: "rattlers" },
  ...{ okoro: "quiet", wren: "quiet" },
  ...{ harrow: "overwatch", kessra: "overwatch", pell: "overwatch" },
  ...{ odell: "brass", ratchet: "rattlers", gristle: "rattlers" },
  ...{ teller: "quiet", hollis: "quiet", imre: "overwatch" },
};

const TRIM = "silenceremove=start_periods=1:start_threshold=-48dB";

/**
 * The narrator: Teller on his late show (0.88.0), heard through a small
 * valve set: no lows or highs, a little drive, a faint mains hum and hiss
 * under him. Lighter than a cockpit radio, so every word is clear.
 */
const SET =
  `[0:a]aresample=48000,aformat=channel_layouts=mono,${TRIM},areverse,${TRIM},areverse,` +
  "highpass=f=150,lowpass=f=5200,equalizer=f=280:t=q:w=1:g=-1.5,equalizer=f=1900:t=q:w=1:g=2," +
  "deesser=i=0.4,acompressor=threshold=0.1:ratio=3:attack=6:release=140:makeup=2," +
  "volume=1.4,asoftclip=type=tanh,apad=pad_dur=0.3[voice];" +
  "anoisesrc=c=pink:a=0.006:r=48000,highpass=f=400,lowpass=f=4500[hiss];" +
  "aevalsrc='0.004*sin(2*PI*60*t)+0.002*sin(2*PI*120*t)':s=48000[hum];" +
  "[voice][hiss][hum]amix=inputs=3:normalize=0:duration=first[out]";

/**
 * The farmer (0.91.0): in the salt beside your Walker, no set and no
 * cockpit. A clean, close voice and a little of the cavern round her.
 */
const SALT =
  `[0:a]aresample=48000,aformat=channel_layouts=mono,${TRIM},areverse,${TRIM},areverse,` +
  "highpass=f=75,equalizer=f=280:t=q:w=1:g=-2,equalizer=f=4200:t=q:w=0.8:g=1," +
  "deesser=i=0.45,acompressor=threshold=0.09:ratio=3:attack=6:release=120:makeup=2," +
  "apad=pad_dur=0.4,aecho=0.8:0.35:60|140:0.18|0.1[out]";

function mixOf(id) {
  if (id === "narrator") return SET;
  if (id === "farmer") return SALT;
  const { radio, room, decay, drive } = COCKPIT[FACTION[id]];
  return [
    `[0:a]aresample=48000,aformat=channel_layouts=mono,${TRIM},areverse,${TRIM},areverse,` +
      // A clean, close voice: no rumble or mud, a little presence, held steady.
      "highpass=f=75,equalizer=f=280:t=q:w=1:g=-2.5,equalizer=f=150:t=q:w=0.8:g=1.5,equalizer=f=4200:t=q:w=0.8:g=1.2," +
      "deesser=i=0.45,acompressor=threshold=0.09:ratio=3:attack=6:release=120:makeup=2," +
      "apad=pad_dur=0.22,asplit=3[voice][toRadio][toRoom]",
    `[toRadio]highpass=f=450,lowpass=f=2700,volume=${drive},asoftclip=type=tanh,` +
      `volume=${radio}dB[radio]`,
    `aevalsrc='(random(0)*2-1)*exp(-t*${decay})':d=0.3:s=48000,highpass=f=250,lowpass=f=2800[metal]`,
    `[toRoom][metal]afir=gtype=gn:irnorm=2,volume=${room + 6}dB[room]`,
    "[voice][radio][room]amix=inputs=3:normalize=0:duration=first[out]",
  ].join(";");
}

async function ffmpeg(...args) {
  const { stderr } = await run("ffmpeg", ["-y", "-hide_banner", ...args], {
    maxBuffer: 1 << 26,
  });
  return stderr;
}

/** Loudness in LUFS, looped so a short shout measures too. */
async function loudness(path) {
  const log = await ffmpeg(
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

/** The chosen take in its cockpit and levelled, as a small mono MP3. */
async function finish(id, raw, out, work) {
  const mixed = `${work}-mixed.wav`;
  const level = `${work}-level.wav`;
  await ffmpeg(
    ...["-i", raw, "-filter_complex", mixOf(id)],
    ...["-map", "[out]", "-ar", "48000", mixed]
  );
  // The limiter takes a little off the peaks, so level in a few steps.
  let gain = LOUDNESS - (await loudness(mixed));
  for (let i = 0; i < 3; i += 1) {
    const chain = `volume=${gain.toFixed(2)}dB,alimiter=limit=0.8:level=false`;
    await ffmpeg("-i", mixed, "-af", chain, level);
    gain += LOUDNESS - (await loudness(level));
  }
  mkdirSync(dirname(out), { recursive: true });
  await ffmpeg(
    ...["-i", level, "-ac", "1", "-ar", "24000", "-map_metadata", "-1"],
    ...["-c:a", "libmp3lame", "-b:a", "64k", out]
  );
}

// ---------------------------------------------------------------------------
// The recording.

let token = null;

async function post(url, body) {
  for (let attempt = 0; ; attempt += 1) {
    token ??= accessToken();
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "x-goog-user-project": PROJECT,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (res.ok) return res.json();
    const why = `${res.status}: ${(await res.text()).slice(0, 300)}`;
    if (res.status === 401) token = null;
    else if (res.status !== 429 && res.status < 500) throw new Error(why);
    if (attempt >= 6) throw new Error(why);
    await new Promise((done) => setTimeout(done, 2500 * 2 ** attempt));
  }
}

const modelUrl = (model) =>
  `https://aiplatform.googleapis.com/v1/projects/${PROJECT}/locations/global/publishers/google/models/${model}:generateContent`;

const partsOf = (answer) => answer.candidates?.[0]?.content?.parts ?? [];

/** One take of a line: a WAV file's bytes. */
async function perform(line) {
  // "At ME" comes out as "at M. E.": short words lose their capitals.
  const said = line.text
    .replace(/\n/g, " ")
    .replace(/\b[A-Z]{2}\b/g, (word) => word.toLowerCase());
  if (line.engine === "gemini-2.5-pro-tts") {
    const { audioContent } = await post(
      "https://texttospeech.googleapis.com/v1/text:synthesize",
      {
        input: {
          // The narrator talks plainly: "lively" fought his direction (0.88.0).
          prompt: `${line.scene} ${line.id === "narrator" || line.id === "farmer" ? "Say it:" : "Say it in character, at a natural, lively pace:"}`,
          text: said,
        },
        voice: {
          languageCode: line.language,
          name: line.voice,
          modelName: line.engine,
        },
        audioConfig: { audioEncoding: "LINEAR16" },
      }
    );
    return Buffer.from(audioContent, "base64");
  }
  const answer = await post(modelUrl(line.engine), {
    contents: [
      {
        role: "user",
        parts: [{ text: said, speechMetadata: { style: line.style } }],
      },
    ],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: { voiceConfig: { voice: line.voice } },
    },
  });
  const audio = partsOf(answer)[0]?.inlineData?.data;
  if (!audio) throw new Error(`no audio: ${JSON.stringify(answer)}`);
  return Buffer.from(audio, "base64");
}

/** Which take is best: its place in `takes`, and what the listener made of it. */
async function listen(line, takes) {
  const answer = await post(modelUrl(LISTENER), {
    contents: [
      {
        role: "user",
        parts: [
          ...takes.flatMap((take, i) => [
            { text: `Take ${i}:` },
            {
              inlineData: {
                mimeType: "audio/wav",
                data: readFileSync(take).toString("base64"),
              },
            },
          ]),
          {
            text: `You are casting a video game. These are takes of one line: ${JSON.stringify(line.text)}
How it should be played: ${line.scene}
Score each take from 1 to 10: "acting" (alive, in character, funny where the line is funny), "clarity" (every word understood the first time, no glitches), "pace" (10: natural for a game; low if it drags or rushes). "exact" is true only if it says exactly these words, with none added, dropped or spelled out (a laugh or a sigh is fine). "note": under 10 words.
Answer as a JSON array of {"take","acting","clarity","pace","exact","note"}.`,
          },
        ],
      },
    ],
    generationConfig: { responseMimeType: "application/json", temperature: 0 },
  });
  const answers = JSON.parse(
    partsOf(answer)
      .map((part) => part.text ?? "")
      .join("")
  );
  // It sometimes calls a take "Take 1", or leaves its number out.
  const scores = answers.flat().map((score, i) => {
    const take = Number(String(score.take ?? i).match(/\d+/)?.[0] ?? i);
    return { ...score, take: takes[take] ? take : i % takes.length };
  });
  return scores.sort((a, b) => total(b) - total(a))[0];
}

const total = (s) => (s.exact ? 100 : 0) + s.acting * 1.5 + s.clarity + s.pace;

/** A take's name doesn't know about the mix: a new mix reuses it. */
function cacheOf(line) {
  const { voice, engine, take, scene, style, text } = line;
  const how = engine === "gemini-2.5-pro-tts" ? scene : style;
  const name = createHash("sha1")
    .update([engine, voice, take, how, text].join("|"))
    .digest("hex")
    .slice(0, 16);
  return join(CACHE, line.id, name);
}

/** Records `TAKES` takes of a line and picks the best of them. */
async function audition(line, base, first) {
  const takes = [];
  let why = null;
  await Promise.all(
    Array.from({ length: TAKES }, async (_, i) => {
      const path = `${base}-${first + i}.wav`;
      try {
        if (!existsSync(path)) writeFileSync(path, await perform(line));
        takes.push(path);
      } catch (error) {
        // The odd line trips a filter; another take usually doesn't.
        why = error;
      }
    })
  );
  if (takes.length === 0) throw new Error(`${line.text}\n${why}`);
  const best = await listen(line, takes);
  return { ...best, path: relative(CACHE, takes[best.take]) };
}

/** The best take of a line, recording what isn't in the cache yet. */
async function record(line) {
  const base = cacheOf(line);
  const choice = `${base}.json`;
  if (!existsSync(choice)) {
    mkdirSync(dirname(base), { recursive: true });
    let best = null;
    // Nobody got the words right, or it fell flat? Once more, from the top.
    for (let round = 0; round < 2; round += 1) {
      if (best?.exact && best.acting >= WEAK) break;
      const next = await audition(line, base, round * TAKES);
      if (!best || total(next) > total(best)) best = next;
    }
    writeFileSync(choice, JSON.stringify(best));
  }
  const best = JSON.parse(readFileSync(choice, "utf8"));
  return { ...best, path: join(CACHE, best.path) };
}

async function forEach(items, job) {
  const queue = [...items];
  const worker = async () => {
    for (let item = queue.shift(); item; item = queue.shift()) await job(item);
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
}

// ---------------------------------------------------------------------------

const only = process.argv[2];
const lines = loadLines("./lib/hardpoint/voice/script.ts", "m.spokenLines()");
const old = JSON.parse(readFileSync(LIST, "utf8"));
const pathOf = (line) => join(ROOT, "public", line.file);
const missing = lines.filter(
  (line) =>
    (!only || line.id === only) &&
    (!existsSync(pathOf(line)) || !old[line.id]?.[line.key])
);

const starts = {};
if (missing.length > 0) {
  const work = mkdtempSync(join(tmpdir(), "hp-voices-"));
  const failed = [];
  const recordOne = async (line) => {
    try {
      const best = await record(line);
      await finish(line.id, best.path, pathOf(line), join(work, line.key));
      console.log(
        `${line.id} ${best.acting}/${best.clarity}/${best.pace}${best.exact ? "" : " NOT EXACT"}: ${line.text.replace(/\n/g, " ")} (${best.note})`
      );
    } catch (error) {
      failed.push(line);
      console.error(`FAILED ${line.id}: ${error.message}`);
    }
  };
  // Each engine has its own quota: neither waits for the other.
  const engines = [...new Set(missing.map((line) => line.engine))];
  await Promise.all(
    engines.map((engine) =>
      forEach(
        missing.filter((line) => line.engine === engine),
        recordOne
      )
    )
  );
  const job = join(work, "timings.json");
  writeFileSync(
    job,
    JSON.stringify(
      missing
        .filter((line) => !failed.includes(line))
        .map((line) => ({ ...line, path: pathOf(line) }))
    )
  );
  const out = execFileSync(
    "uv",
    ["run", join(ROOT, "scripts/hardpoint-voice-timings.py"), job],
    { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }
  );
  Object.assign(starts, JSON.parse(out.trim().split("\n").pop()));
  rmSync(work, { recursive: true });
}

const list = {};
for (const line of lines) {
  const clip = starts[line.key]
    ? [secondsOf(pathOf(line)), ...starts[line.key]]
    : old[line.id]?.[line.key];
  if (clip) (list[line.id] ??= {})[line.key] = clip;
}
// A clip to a line: short enough to read in a diff.
const json = Object.entries(list).map(
  ([id, clips]) =>
    `  "${id}": {\n${Object.entries(clips)
      .map(([key, clip]) => `    "${key}": ${JSON.stringify(clip)}`)
      .join(",\n")}\n  }`
);
writeFileSync(LIST, `{\n${json.join(",\n")}\n}\n`);

if (!only) {
  const wanted = new Set(lines.map(pathOf));
  for (const clip of listClips(VOICE_DIR).filter((c) => !wanted.has(c))) {
    rmSync(clip);
  }
}
console.log(`${lines.length} lines: ${missing.length} recorded`);
