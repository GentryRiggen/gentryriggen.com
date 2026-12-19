// Renders Hardpoint's score offline, so it can be heard (and measured)
// without playing a battle.
//
// Run: node scripts/hardpoint-score-render.mjs [outDir] [--only name,name]
//        [--solo instrument,instrument]
//
// Transpiles the score's own files (components/hardpoint/audio: the
// conductor, the score and the desk), runs them in headless Chromium against
// an OfflineAudioContext through the same master chain the game uses, and
// writes one WAV and one MP3 (ffmpeg) per scene to outDir (default
// node_modules/.cache/hardpoint-score). Prints each scene's loudness, peak
// and how much of it sits where a phone speaker can play it.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { chromium } from "playwright";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const RATE = 44100;

const args = process.argv.slice(2);
const flag = (name) => {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1].split(",") : null;
};
const only = flag("--only");
const solo = flag("--solo");
const outDir = resolve(
  args.find((a, n) => !a.startsWith("--") && !args[n - 1]?.startsWith("--")) ??
    join(ROOT, "node_modules/.cache/hardpoint-score")
);

/** What each scene does, second by second. */
const fight = (faction, own, extra = {}) => ({
  mood: "battle",
  faction,
  own,
  isArrival: false,
  outcome: null,
  edge: null,
  ...extra,
});

/** A fight that gets worse: calm, burning, then desperate. */
const escalating = (own, theirs) => ({
  seconds: 34,
  first: fight(theirs, own),
  events: [
    { t: 10.1, set: fight(theirs, own, { mood: "burning", edge: "them" }) },
    { t: 12.6, cue: { kind: "wreck", weight: 2 } },
    { t: 17.3, cue: { kind: "turn", isTheirs: true } },
    { t: 20.2, cue: { kind: "turn", isTheirs: false } },
    { t: 21.1, set: fight(theirs, own, { mood: "desperate", edge: "you" }) },
    { t: 25.4, cue: { kind: "overdrive", faction: own } },
    { t: 29.0, cue: { kind: "wreck", weight: 3 } },
  ],
});

const SCENES = {
  "battle-brass": escalating("brass", "overwatch"),
  "battle-rattlers": escalating("rattlers", "brass"),
  "battle-quiet": escalating("quiet", "rattlers"),
  "battle-overwatch": escalating("overwatch", "quiet"),
  menu: {
    seconds: 30,
    first: { mood: "menu", faction: "overwatch", own: "overwatch" },
    events: [],
  },
  "arrival-drop": {
    seconds: 26,
    first: { mood: "menu", faction: "brass", own: "brass" },
    events: [
      {
        t: 3,
        set: { ...fight("rattlers", "brass"), isArrival: true },
      },
      { t: 14.3, set: fight("rattlers", "brass") },
    ],
  },
  victory: {
    seconds: 16,
    first: fight("quiet", "overwatch", { mood: "desperate", edge: "you" }),
    events: [
      {
        t: 5.2,
        set: fight("quiet", "overwatch", {
          mood: "desperate",
          edge: "you",
          outcome: "won",
        }),
      },
      { t: 5.2, cue: { kind: "finish" } },
      { t: 6.4, cue: { kind: "result", isWin: true } },
    ],
  },
  defeat: {
    seconds: 16,
    first: fight("brass", "rattlers", { mood: "desperate", edge: "you" }),
    events: [
      {
        t: 5.2,
        set: fight("brass", "rattlers", {
          mood: "desperate",
          edge: "you",
          outcome: "lost",
        }),
      },
      { t: 5.2, cue: { kind: "finish" } },
      { t: 6.4, cue: { kind: "result", isWin: false } },
    ],
  },
};

/** The score's files, transpiled to plain modules the page can import. */
function build() {
  const dir = mkdtempSync(join(tmpdir(), "hp-score-"));
  const done = new Map();
  const visit = (file) => {
    if (done.has(file)) return done.get(file);
    const name = relative(ROOT, file).replace(/\.ts$/, ".js");
    done.set(file, name);
    const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.ES2020,
        target: ts.ScriptTarget.ES2020,
      },
    });
    const code = outputText.replace(
      /(from\s+|import\s+)["']([^"']+)["']/g,
      (whole, lead, spec) => {
        const target = spec.startsWith("@/")
          ? join(ROOT, spec.slice(2))
          : spec.startsWith(".")
            ? resolve(dirname(file), spec)
            : null;
        if (!target) throw new Error(`Can't bundle ${spec} in ${file}`);
        const path = visit(`${target}.ts`);
        let rel = relative(dirname(name), path);
        if (!rel.startsWith(".")) rel = `./${rel}`;
        return `${lead}"${rel}"`;
      }
    );
    const out = join(dir, name);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, code);
    return name;
  };
  const player = visit(join(ROOT, "components/hardpoint/audio/scorePlayer.ts"));
  const conductor = visit(
    join(ROOT, "components/hardpoint/audio/conductor.ts")
  );
  const primitives = visit(join(ROOT, "components/game-audio/primitives.ts"));
  writeFileSync(
    join(dir, "index.html"),
    `<!doctype html><script type="module">
import { createDesk, perform } from "./${player}";
import { createConductor } from "./${conductor}";
import { buildNoise } from "./${primitives}";
window.renderScene = async ({ seconds, first, events }, solo) => {
  const heard = (done) =>
    solo ? done.filter((p) => p.type !== "note" || solo.includes(p.note.instrument)) : done;
  const rate = ${RATE};
  const ctx = new OfflineAudioContext(2, Math.ceil(rate * seconds), rate);
  // The game's master chain (resilientAudio.ts): a gain, then a limiter.
  const master = ctx.createGain();
  master.gain.value = 0.8;
  const limiter = ctx.createDynamicsCompressor();
  master.connect(limiter).connect(ctx.destination);
  const bus = ctx.createGain();
  bus.connect(master);
  const engine = { ctx, bus, white: buildNoise(ctx, false), brown: buildNoise(ctx, true) };
  const desk = createDesk(engine);
  desk.fader.gain.setTargetAtTime(1, 0, 0.4);
  const conductor = createConductor(first);
  conductor.restart(0);
  const queue = [...events].sort((a, b) => a.t - b.t);
  for (let now = 0; now < seconds; now += 0.06) {
    while (queue.length && queue[0].t <= now) {
      const e = queue.shift();
      if (e.set) conductor.set(e.set, now);
      if (e.cue) conductor.cue(e.cue, now);
      perform(desk, heard(conductor.play(now, now + 0.3)));
    }
    perform(desk, heard(conductor.play(now, now + 0.3)));
  }
  const rendered = await ctx.startRendering();
  const out = [];
  for (let c = 0; c < 2; c += 1) {
    const bytes = new Uint8Array(rendered.getChannelData(c).buffer);
    let text = "";
    for (let n = 0; n < bytes.length; n += 0x8000)
      text += String.fromCharCode.apply(null, bytes.subarray(n, n + 0x8000));
    out.push(btoa(text));
  }
  return out;
};
window.ready = true;
</script>`
  );
  return dir;
}

function wav(left, right) {
  const frames = left.length;
  const buffer = Buffer.alloc(44 + frames * 8);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + frames * 8, 4);
  buffer.write("WAVEfmt ", 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(3, 20); // float
  buffer.writeUInt16LE(2, 22);
  buffer.writeUInt32LE(RATE, 24);
  buffer.writeUInt32LE(RATE * 8, 28);
  buffer.writeUInt16LE(8, 32);
  buffer.writeUInt16LE(32, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(frames * 8, 40);
  for (let n = 0; n < frames; n += 1) {
    buffer.writeFloatLE(left[n], 44 + n * 8);
    buffer.writeFloatLE(right[n], 48 + n * 8);
  }
  return buffer;
}

/** A second-order filter (RBJ), run over a signal. */
function biquad(signal, type, freq, q = 0.707) {
  const w = (2 * Math.PI * freq) / RATE;
  const alpha = Math.sin(w) / (2 * q);
  const cos = Math.cos(w);
  let b0, b1, b2;
  if (type === "highpass")
    [b0, b1, b2] = [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2];
  else if (type === "lowpass")
    [b0, b1, b2] = [(1 - cos) / 2, 1 - cos, (1 - cos) / 2];
  else [b0, b1, b2] = [alpha, 0, -alpha];
  const a0 = 1 + alpha;
  const a1 = -2 * cos;
  const a2 = 1 - alpha;
  const out = new Float32Array(signal.length);
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  for (let n = 0; n < signal.length; n += 1) {
    const x = signal[n];
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    out[n] = y;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
  }
  return out;
}

const db = (v) => (v > 0 ? 20 * Math.log10(v) : -Infinity);
const rms = (s, from = 0, to = s.length) => {
  let sum = 0;
  for (let n = from; n < to; n += 1) sum += s[n] * s[n];
  return Math.sqrt(sum / Math.max(1, to - from));
};

/**
 * Loudness, peak, and the share in each band: under 100 Hz (a phone can't
 * play it), 100-250 (where a phone's thump lives), 250-2k, over 2k. "Phone"
 * is the level through a 200 Hz high-pass; "thump" how far the 100-250 band
 * jumps on its hits over its floor (p95 over median of 10 ms windows).
 */
function measure(left, right, from = 0, to = left.length) {
  const mono = new Float32Array(to - from);
  let peak = 0;
  for (let n = from; n < to; n += 1) {
    mono[n - from] = (left[n] + right[n]) / 2;
    peak = Math.max(peak, Math.abs(left[n]), Math.abs(right[n]));
  }
  const total = rms(mono) ** 2;
  const share = (s) => ((rms(s) ** 2 / total) * 100).toFixed(0);
  const low = biquad(biquad(mono, "lowpass", 100), "lowpass", 100);
  const thumpBand = biquad(biquad(mono, "highpass", 100), "lowpass", 250);
  const mid = biquad(biquad(mono, "highpass", 250), "lowpass", 2000);
  const high = biquad(biquad(mono, "highpass", 2000), "highpass", 2000);
  const phone = biquad(biquad(mono, "highpass", 200), "highpass", 200);
  const win = Math.floor(RATE * 0.01);
  const env = [];
  for (let n = 0; n + win < thumpBand.length; n += win)
    env.push(rms(thumpBand, n, n + win));
  env.sort((a, b) => a - b);
  const p = (q) => env[Math.floor(q * (env.length - 1))] || 1e-9;
  return {
    rms: db(Math.sqrt(total)).toFixed(1),
    peak: db(peak).toFixed(1),
    phone: db(rms(phone)).toFixed(1),
    band100_250: db(rms(thumpBand)).toFixed(1),
    thump: db(p(0.95) / p(0.5)).toFixed(1),
    shares: `<100 ${share(low)}% | 100-250 ${share(thumpBand)}% | 250-2k ${share(mid)}% | >2k ${share(high)}%`,
  };
}

async function main() {
  mkdirSync(outDir, { recursive: true });
  const dir = build();
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on("console", (m) => m.type() === "error" && console.error(m.text()));
  page.on("pageerror", (e) => console.error(e));
  await page.route("http://score.local/**", (route) => {
    const path =
      new URL(route.request().url()).pathname.slice(1) || "index.html";
    route.fulfill({
      body: readFileSync(join(dir, path)),
      contentType: path.endsWith(".html") ? "text/html" : "text/javascript",
    });
  });
  await page.goto("http://score.local/index.html");
  await page.waitForFunction(() => window.ready === true);
  const report = {};
  for (const [name, scene] of Object.entries(SCENES)) {
    if (only && !only.includes(name)) continue;
    const [l, r] = await page.evaluate(
      ([s, only]) => window.renderScene(s, only),
      [scene, solo]
    );
    const toFloats = (b64) => {
      const bytes = Buffer.from(b64, "base64");
      return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
    };
    const left = toFloats(l);
    const right = toFloats(r);
    const file = join(outDir, `${name}.wav`);
    writeFileSync(file, wav(left, right));
    execFileSync("ffmpeg", [
      "-y",
      "-loglevel",
      "error",
      "-i",
      file,
      "-b:a",
      "192k",
      file.replace(/\.wav$/, ".mp3"),
    ]);
    const whole = measure(left, right);
    const parts =
      scene.events.length && name.startsWith("battle")
        ? {
            calm: measure(left, right, 2 * RATE, 10 * RATE),
            burning: measure(left, right, 12 * RATE, 21 * RATE),
            desperate: measure(left, right, 23 * RATE, 34 * RATE),
          }
        : {};
    report[name] = { whole, ...parts };
    console.log(`\n${name}`);
    for (const [part, m] of Object.entries(report[name]))
      console.log(
        `  ${part.padEnd(9)} rms ${m.rms} dB  peak ${m.peak} dB  phone ${m.phone} dB  100-250 ${m.band100_250} dB  thump ${m.thump} dB\n            ${m.shares}`
      );
  }
  writeFileSync(join(outDir, "report.json"), JSON.stringify(report, null, 2));
  await browser.close();
  console.log(`\nWrote ${outDir}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
