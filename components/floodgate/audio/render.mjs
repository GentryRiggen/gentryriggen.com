// Renders the game's sound to files, so it can be measured and heard without
// playing. It runs the real engine in headless Chrome on an offline context,
// with the clock and the timers of the page tied to that context's.
//
// Run: node components/floodgate/audio/render.mjs [outDir] [--only a,b*]
//
// Writes a WAV and an M4A (macOS's afconvert) for each scene (default
// node_modules/.cache/flood-sound) and prints loudness, peak, where the sound
// sits, and how much of it a phone's speaker can play.
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { chromium } from "playwright";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const RATE = 44100;
const args = process.argv.slice(2);
const only = args.includes("--only")
  ? args[args.indexOf("--only") + 1].split(",")
  : null;
const outDir = resolve(
  args[0] && !args[0].startsWith("--")
    ? args[0]
    : join(ROOT, "node_modules/.cache/flood-sound")
);

const VALLEYS = ["creek", "canyon", "volcano", "beach"];
const NOISES =
  "dig pile stone boom plop splash burst steam gate-up gate-down wave tap gone no-earth quack piano goal awake find held over best scratch undo pin stop drop-1 won lost offer boon-cart boon-masons boon-sandbags boon-clay boon-pumps boon-spade surge sheep goat pig gull creak groan".split(
    " "
  );

/** `world()` ten times a second; `at(t)` says what has changed by then. */
const told = (seconds, at) =>
  Array.from({ length: Math.floor(seconds * 10) }, (_, i) => {
    const w = {
      rush: 0,
      gate: 0,
      mood: "off",
      valley: "creek",
      lava: 0,
      tank: 0,
      surge: 0,
      green: 0,
    };
    return [0.02 + i / 10, "world", { ...w, ...at(i / 10) }];
  });
const ramp = (t, from, to) =>
  Math.min(1, Math.max(0, (t - from) / (to - from)));

/** Each event: when, which function, its arguments. */
const SCENES = {
  title: {
    seconds: 100,
    events: told(100, () => ({ mood: "title", rush: 0.15 })),
  },
  build: { seconds: 45, events: told(45, () => ({ mood: "build" })) },
};
for (const valley of VALLEYS) {
  const lava = valley === "volcano" ? 0.6 : 0;
  // Dry, then the river, then a flood, then quiet again.
  SCENES[`story-${valley}`] = {
    seconds: 80,
    events: told(80, (t) => ({
      valley,
      lava,
      mood: t < 14 ? "calm" : t < 38 || t > 62 ? "river" : "flood",
      gate: t < 14 ? 0 : t < 38 || t > 62 ? 1 : 2,
      green: 0.7 * ramp(t, 24, 70),
      rush:
        0.42 * ramp(t, 14.5, 20) +
        0.55 * ramp(t, 38.5, 43) -
        0.7 * ramp(t, 62, 70),
    })),
  };
  // The band alone: how loud each force is.
  for (const mood of ["calm", "river", "flood"])
    SCENES[`band-${valley}-${mood}`] = {
      seconds: 40,
      isBandOnly: true,
      events: told(40, () => ({ valley, mood })),
    };
}
for (const rush of [0.08, 0.3, 0.6, 1])
  SCENES[`water-${rush}`] = {
    seconds: 14,
    events: told(14, () => ({ mood: "title", rush })),
    isWaterOnly: true,
  };
SCENES["water-rising"] = {
  seconds: 40,
  events: told(40, (t) => ({ mood: "title", rush: ramp(t, 1, 34) })),
  isWaterOnly: true,
};
SCENES["water-lava"] = {
  seconds: 14,
  events: told(14, () => ({ mood: "title", lava: 0.8 })),
  isWaterOnly: true,
};
SCENES["water-surf"] = {
  seconds: 40,
  events: told(40, () => ({ mood: "calm", valley: "beach" })),
  isWaterOnly: true,
};
for (const id of NOISES)
  SCENES[`fx-${id}`] = {
    seconds: id === "surge" ? 40 : 16,
    events: [0, 1, 2, 3].map((i) => [
      0.1 + (id === "surge" ? 10 : 4) * i,
      "play",
      id,
      i / 3,
    ]),
  };
{
  const reel = [];
  let t = 0.4;
  const add = (id, n, wait) => {
    reel.push([t, "play", id, n]);
    t += wait;
  };
  for (let i = 0; i < 9; i += 1) add("dig", 0.3 + i / 15, 0.15);
  t += 0.5;
  for (let i = 0; i < 7; i += 1) add("pile", 0.5, 0.17);
  t += 0.5;
  for (let i = 0; i < 6; i += 1) add("stone", 0.2 + i / 8, 0.22);
  t += 0.6;
  for (const [id, n, wait] of [
    ["gate-up", 1, 2.2],
    ["gate-down", 1, 2],
    ["boom", 0.2, 2.2],
    ["boom", 1, 3],
    ["burst", 0.3, 3.4],
    ["burst", 1, 4],
    ["plop", 0, 0.7],
    ["plop", 1, 0.9],
    ["splash", 0.2, 1],
    ["splash", 1, 1.4],
    ["quack", 0.5, 1.2],
    ["quack", 0.5, 1.3],
    ["piano", 1, 2.8],
    ["gone", 0.5, 2],
    ["steam", 0.2, 1],
    ["steam", 1, 1.7],
    ["wave", 0.8, 3.2],
    ["no-earth", 0.5, 0.8],
    ["tap", 0.5, 0.4],
    ["goal", 0.5, 2.2],
    ["goal", 0.5, 2.4],
    ["find", 0.5, 3.4],
    ["held", 0.5, 2.6],
    ["over", 0.5, 3],
    ["awake", 0.5, 4.4],
    ["best", 0.5, 4.4],
    ["scratch", 0.5, 0.4],
    ["scratch", 0.5, 1],
    ["undo", 0.5, 0.9],
    ["stop", 0, 0.5],
    ["stop", 0.5, 0.5],
    ["stop", 1, 1],
    ["pin", 0.5, 1],
    ["drop-1", 1, 0.35],
    ["drop-2", 1, 0.35],
    ["drop-3", 1, 1.8],
    ["won", 1, 2.6],
    ["lost", 1, 1.6],
    ["offer", 1, 1.6],
    ["boon-cart", 1, 1.4],
    ["boon-masons", 1, 1.4],
    ["boon-sandbags", 1, 1.3],
    ["boon-clay", 1, 1.1],
    ["boon-pumps", 1, 1.6],
    ["boon-spade", 1, 1.7],
    ["sheep", 1, 2.2],
    ["goat", 1, 1.8],
    ["pig", 1, 1.8],
    ["gull", 1, 2.4],
    ["surge", 1, 9],
  ])
    add(id, n, wait);
  SCENES["effects-reel"] = { seconds: Math.ceil(t), events: reel };
}
// Everything at once: flood, dam, blasts, a goal and the narrator.
SCENES["all-at-once"] = {
  seconds: 34,
  events: [
    ...told(34, (t) => ({
      valley: "creek",
      mood: "flood",
      gate: 2,
      rush: ramp(t, 0.5, 4),
    })),
    ...Array.from({ length: 80 }, (_, i) => [
      12 + i * 0.13,
      "play",
      "dig",
      0.6,
    ]),
    ...[13, 15, 17, 19].map((t) => [t, "play", "boom", 1]),
    ...[13.6, 16.2, 20].map((t) => [t, "play", "burst", 1]),
    ...[14, 14.3, 14.6, 17.5].map((t) => [t, "play", "splash", 1]),
    [18, "play", "goal", 1],
    [21, "play", "awake", 1],
    [8, "say", "burst"],
    [18.5, "say", "done"],
    [25, "say", "awake-creek"],
  ],
};
/**
 * The tank fills for 25 seconds, stays full, and is let go: the surge of
 * `size`, the flood after it, and a river at the end.
 */
const tankScene = (size, isRiverOnly) => {
  const full = 1 + 25 * size;
  const go = full + (size === 1 ? 8 : 0.5);
  return {
    seconds: Math.ceil(go + 24),
    isWaterOnly: isRiverOnly,
    events: [
      ...told(go + 24, (t) => ({
        valley: "creek",
        mood: t < go ? "calm" : t < go + 15 ? "flood" : "river",
        gate: t < go ? 0 : 2,
        tank: t < go ? size * ramp(t, 1, full) : 0,
        surge: t < go ? 0 : size * (1 - ramp(t, go + 0.5, go + 7)),
        rush:
          0.9 * ramp(t, go + 1.5, go + 3) -
          0.2 * ramp(t, go + 8, go + 12) -
          0.35 * ramp(t, go + 15, go + 19),
        green: 0.4,
      })),
      [go, "play", "stop", 1],
      [go + 0.05, "play", "surge", size],
      [go + 5.5, "say", "surge", false],
    ],
  };
};
SCENES["tank-full-then-flood"] = tankScene(1, false);
SCENES["tank-river-only"] = tankScene(1, true);
SCENES["tank-a-little"] = tankScene(0.3, false);
SCENES["dry-to-green"] = {
  seconds: 70,
  events: told(70, (t) => ({
    valley: "creek",
    mood: "calm",
    gate: 1,
    rush: 0.12 * ramp(t, 10, 20),
    green: ramp(t, 15, 50),
  })),
};
SCENES["dare-won"] = {
  seconds: 12,
  events: [
    ...told(12, () => ({ mood: "river", valley: "creek", rush: 0.3 })),
    [5, "play", "won", 1],
    [5.35, "play", "drop-1", 1],
    [5.7, "play", "drop-2", 1],
    [6.05, "play", "drop-3", 1],
    [6.9, "say", "three", true],
  ],
};
SCENES["voice-over"] = {
  seconds: 30,
  events: [
    ...told(30, () => ({ valley: "creek", mood: "river", rush: 0.45 })),
    [14, "say", "hello-creek"],
    [19, "say", "wants-creek-mill"],
    [24, "say", "find-mammoth"],
  ],
};
/** The worst place for her: right behind the front of a full tank. */
SCENES["voice-in-a-flood"] = {
  seconds: 22,
  events: [
    ...told(22, (t) => ({
      valley: "creek",
      mood: t < 5 ? "river" : "flood",
      tank: t < 5 ? 1 : 0,
      gate: t < 5 ? 0 : 1,
      rush: t < 6 ? 0.1 : 1 - 0.4 * ramp(t, 9, 20),
      surge: t < 6 ? 0 : 1 - ramp(t, 8, 16),
    })),
    [5, "play", "surge", 1],
    [10, "say", "surge", true],
    [15, "say", "woke-creek-sawmill"],
  ],
};
SCENES["voice-lines"] = {
  seconds: 62,
  events: [
    "hello-volcano",
    "how-boom",
    "first-tank",
    "wants-canyon-far",
    "woke-creek-pumpkins",
    "find-mammoth",
    "peek",
    "undo",
    "burst",
    "surge",
    "edge-piano",
    "over",
  ].map((cue, i) => [0.6 + 5 * i, "say", cue]),
};

/** The sound's files as plain modules a page can import. */
function build() {
  const dir = mkdtempSync(join(tmpdir(), "flood-sound-"));
  const done = new Map();
  const visit = (file) => {
    if (done.has(file)) return done.get(file);
    const name = relative(ROOT, file).replace(/(\.ts)?$/, ".js");
    done.set(file, name);
    const text = readFileSync(file, "utf8");
    const { outputText } = file.endsWith(".json")
      ? { outputText: `export default ${text}` }
      : ts.transpileModule(text, {
          compilerOptions: {
            module: ts.ModuleKind.ES2020,
            target: ts.ScriptTarget.ES2020,
          },
        });
    const code = outputText.replace(
      /(from\s+|import\s+)["']([^"']+)["']/g,
      (_, lead, spec) => {
        const target = spec.startsWith("@/")
          ? join(ROOT, spec.slice(2))
          : resolve(dirname(file), spec);
        const found = [target, `${target}.ts`, `${target}/index.ts`].find(
          (f) => /\.(ts|json)$/.test(f) && existsSync(f)
        );
        const rel = relative(dirname(name), visit(found));
        return `${lead}"${rel.startsWith(".") ? rel : `./${rel}`}"`;
      }
    );
    const out = join(dir, name);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, code);
    return name;
  };
  const sound = visit(join(ROOT, "components/floodgate/audio/floodSound.ts"));
  const primitives = visit(join(ROOT, "components/game-audio/primitives.ts"));
  writeFileSync(
    join(dir, "index.html"),
    `<!doctype html><script type="module">
import { createFloodSound } from "./${sound}";
import { buildNoise } from "./${primitives}";
const later = window.setTimeout.bind(window);
window.renderScene = async ({ seconds, events, isBandOnly, isWaterOnly }) => {
  const rate = ${RATE};
  const ctx = new OfflineAudioContext(2, Math.ceil(rate * seconds), rate);
  // The page's time is the context's.
  const timers = new Map();
  let ids = 0;
  Date.now = () => 1e12 + ctx.currentTime * 1000;
  window.setTimeout = (f, ms = 0) => {
    ids += 1;
    timers.set(ids, { f, at: Date.now() + ms });
    return ids;
  };
  window.clearTimeout = (id) => timers.delete(id);
  // The game's master chain (resilientAudio.ts).
  const master = ctx.createGain();
  master.gain.value = 0.8;
  const limiter = ctx.createDynamicsCompressor();
  master.connect(limiter).connect(ctx.destination);
  const bus = ctx.createGain();
  bus.connect(master);
  const engine = { ctx, bus, white: buildNoise(ctx, false), brown: buildNoise(ctx, true) };
  const sound = createFloodSound(() => engine);
  if (isBandOnly) sound.setEffectsOn(false);
  if (isWaterOnly) sound.setMusicOn(false);
  const queue = [...events].sort((a, b) => a[0] - b[0]);
  let slowest = 0;
  const step = async () => {
    const from = performance.now();
    let isSaying = false;
    for (const [id, timer] of [...timers])
      if (timer.at <= Date.now()) {
        timers.delete(id);
        timer.f();
      }
    while (queue.length && queue[0][0] <= ctx.currentTime + 1e-4) {
      const [, name, ...rest] = queue.shift();
      isSaying ||= name === "say";
      sound[name](...rest);
    }
    sound.tick();
    if (ctx.currentTime > 3) slowest = Math.max(slowest, performance.now() - from);
    // A clip has to be fetched and unpacked, which takes real time.
    if (isSaying) await new Promise((go) => later(go, 250));
  };
  await step();
  for (let t = 0.05; t < seconds; t += 0.05)
    void ctx.suspend(t).then(step).then(() => ctx.resume());
  const began = performance.now();
  const rendered = await ctx.startRendering();
  const took = performance.now() - began;
  const out = [];
  for (let c = 0; c < 2; c += 1) {
    const bytes = new Uint8Array(rendered.getChannelData(c).buffer);
    let text = "";
    for (let n = 0; n < bytes.length; n += 0x8000)
      text += String.fromCharCode.apply(null, bytes.subarray(n, n + 0x8000));
    out.push(btoa(text));
  }
  return { out, slowest, share: took / 1000 / seconds };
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
  buffer.writeUInt16LE(3, 20);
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

const db = (v) => (v > 1e-9 ? 20 * Math.log10(v) : -99);

/** A second-order filter run over a signal; coefficients b0 b1 b2 a1 a2. */
function run(signal, [b0, b1, b2, a1, a2]) {
  const out = new Float32Array(signal.length);
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  for (let n = 0; n < signal.length; n += 1) {
    const x = signal[n];
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    out[n] = y;
  }
  return out;
}

function pass(freq, q, isHigh) {
  const k = Math.tan((Math.PI * freq) / RATE);
  const a0 = 1 + k / q + k * k;
  const b = isHigh ? [1, -2, 1] : [k * k, 2 * k * k, k * k];
  return [
    ...b.map((v) => v / a0),
    (2 * (k * k - 1)) / a0,
    (1 - k / q + k * k) / a0,
  ];
}

/** The ear's tilt in ITU-R BS.1770: a shelf up, then a high-pass. */
function shelf() {
  const k = Math.tan((Math.PI * 1681.974450955533) / RATE);
  const q = 0.7071752369554196;
  const vh = 10 ** (3.999843853973347 / 20);
  const vb = vh ** 0.4996667741545416;
  const a0 = 1 + k / q + k * k;
  return [
    (vh + (vb * k) / q + k * k) / a0,
    (2 * (k * k - vh)) / a0,
    (vh - (vb * k) / q + k * k) / a0,
    (2 * (k * k - 1)) / a0,
    (1 - k / q + k * k) / a0,
  ];
}

/** Loudness as people hear it (BS.1770, gated), and the loudest 400 ms. */
function loudness(channels, isPhone) {
  const heard = channels.map((c) => {
    let v = c;
    if (isPhone) v = run(run(v, pass(220, 0.54, true)), pass(220, 1.31, true));
    return run(
      run(v, shelf()),
      pass(38.13547087602444, 0.5003270373238773, true)
    );
  });
  const size = Math.floor(RATE * 0.4);
  const powers = [];
  for (let at = 0; at + size <= heard[0].length; at += size / 4) {
    let sum = 0;
    for (const c of heard)
      for (let n = Math.floor(at); n < at + size; n += 1) sum += c[n] * c[n];
    powers.push(sum / size);
  }
  const lufs = (p) => -0.691 + 10 * Math.log10(Math.max(p, 1e-12));
  const mean = (list) => list.reduce((a, b) => a + b, 0) / (list.length || 1);
  const loud = powers.filter((p) => lufs(p) > -70);
  const gate = lufs(mean(loud)) - 10;
  return {
    lufs: lufs(mean(loud.filter((p) => lufs(p) > gate))).toFixed(1),
    top: lufs(powers.reduce((a, b) => Math.max(a, b), 0)).toFixed(1),
  };
}

const EDGES = [0, 200, 500, 1200, 3000, 7000, 20000];
/** How the sound is shared out between low and high, in %. */
function spread(signal) {
  const parts = EDGES.slice(1).map((to, i) => {
    let v = signal;
    if (EDGES[i])
      v = run(run(v, pass(EDGES[i], 0.54, true)), pass(EDGES[i], 1.31, true));
    v = run(run(v, pass(to, 0.54, false)), pass(to, 1.31, false));
    return v.reduce((sum, x) => sum + x * x, 0);
  });
  const all = parts.reduce((a, b) => a + b, 0) || 1;
  return parts
    .map((p) => String(Math.round((100 * p) / all)).padStart(3))
    .join("");
}

/** Peak, and the biggest jump between two samples. */
function look(left, right) {
  let peak = 0;
  let jump = 0;
  for (let n = 1; n < left.length; n += 1) {
    peak = Math.max(peak, Math.abs(left[n]), Math.abs(right[n]));
    jump = Math.max(jump, Math.abs(left[n] - left[n - 1]));
  }
  return { peak: db(peak).toFixed(1), jump: jump.toFixed(2) };
}

async function main() {
  mkdirSync(outDir, { recursive: true });
  const dir = build();
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--mute-audio"],
  });
  const page = await browser.newPage();
  page.on("console", (m) => console.error("page:", m.text()));
  page.on("pageerror", (e) => console.error(e));
  await page.route("http://sound.local/**", (route) => {
    const path =
      new URL(route.request().url()).pathname.slice(1) || "index.html";
    const file = [join(dir, path), join(ROOT, "public", path)].find((f) =>
      existsSync(f)
    );
    if (!file) return route.fulfill({ status: 404 });
    route.fulfill({
      body: readFileSync(file),
      contentType: path.endsWith(".html")
        ? "text/html"
        : path.endsWith(".js")
          ? "text/javascript"
          : "audio/mp4",
    });
  });
  await page.goto("http://sound.local/index.html");
  await page.waitForFunction(() => window.ready === true);
  console.log(
    "scene                LUFS  loudest  phone       peak   jump  tick  cpu    % under 200 500 1.2k 3k 7k over"
  );
  for (const [name, scene] of Object.entries(SCENES)) {
    const isWanted = (o) =>
      name === o || (o.endsWith("*") && name.startsWith(o.slice(0, -1)));
    if (only && !only.some(isWanted)) continue;
    const { out, slowest, share } = await page.evaluate(
      (s) => window.renderScene(s),
      scene
    );
    const [left, right] = out.map((b64) => {
      const bytes = Buffer.from(b64, "base64");
      return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
    });
    const file = join(outDir, `${name}.wav`);
    writeFileSync(file, wav(left, right));
    execFileSync("afconvert", [
      ...["-f", "m4af", "-d", "aac", "-b", "192000"],
      file,
      file.replace(/\.wav$/, ".m4a"),
    ]);
    const all = loudness([left, right], false);
    const phone = loudness([left, right], true);
    const { peak, jump } = look(left, right);
    console.log(
      `${name.padEnd(20)} ${all.lufs.padStart(5)}  ${all.top.padStart(5)}  ${phone.lufs.padStart(5)}/${phone.top.padStart(5)}  ${peak.padStart(5)}  ${jump}  ${slowest.toFixed(0).padStart(3)}ms ${(share * 100).toFixed(1).padStart(4)}%  ${spread(left)}`
    );
  }
  await browser.close();
  console.log(`Wrote ${outDir}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
