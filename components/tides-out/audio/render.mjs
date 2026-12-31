// Renders the game's sound to files, so it can be measured and heard without
// playing. It runs the real engine in headless Chrome on an offline context.
//
// Run: node components/tides-out/audio/render.mjs [outDir] [--only a,b] [--solo lead]
//
// Writes a WAV and an M4A (macOS's afconvert) for each scene (default
// node_modules/.cache/tides-sound) and prints loudness, peak, and how much of
// it a phone's speaker can play.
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
/** One part of the band alone, to set its level. */
const solo = args.includes("--solo") ? args[args.indexOf("--solo") + 1] : null;
const outDir = resolve(
  args[0] && !args[0].startsWith("--")
    ? args[0]
    : join(ROOT, "node_modules/.cache/tides-sound")
);

const SEAS = ["coral", "wrecks", "smokers", "ice", "trench"];
const SOUNDS =
  "heave pop gulp burp splash bigsplash pearl gold chest jump land bigland bump flip trick combo botch turbo empty honk ping echo dig found fish tip gate wronggate count go thief caught horn wave float geyser ice tick win nearly star buy nope tap open".split(
    " "
  );
/** In the order of HORN_IDS (lib/tides-out/cars.ts). */
const HORNS = "beep ahooga quack moo train tune siren laser roar fart".split(
  " "
);
/** The open world's; each is heard five times, as no two are the same. */
const WORLD =
  "boing cannon whoosh smash topple strike goal mystery quackrain grow shrink tractor bonk fireworks swap".split(
    " "
  );
/** The Giant's Kitchen's. */
const KITCHEN =
  "rumble boop plug crack hatch click ding creak fall flop chop boing tada slurp gurgle splash mew purr eye sniff sneeze paw snore blow spoon squelch".split(
    " "
  );
const five = (id, n) => ({
  seconds: 15,
  events: [0, 1, 2, 3, 4].map((i) => [0.1 + 3 * i, "play", id, n(i)]),
});

/** Each event: when, which function, its arguments. */
const SCENES = {};
for (const id of KITCHEN)
  SCENES[`k-${id}`] = { seconds: 5, events: [[0.1, "play", `k-${id}`, 1]] };
for (const sea of SEAS) {
  SCENES[`theme-${sea}`] = {
    seconds: 44,
    events: [[0.05, "music", "job", sea]],
  };
  for (const mood of ["title", "free", "hurry", "garage"])
    SCENES[`${mood}-${sea}`] = {
      seconds: 30,
      events: [[0.05, "music", mood, sea]],
    };
  SCENES[`story-${sea}`] = {
    seconds: 46,
    events: [
      [0.05, "music", "title", sea],
      [6, "music", "drain", sea],
      [17, "music", "free", sea],
      [24, "music", "job", sea],
      [34, "music", "hurry", sea],
      [41, "tag", "win"],
    ],
  };
  // Once through the whole song.
  SCENES[`full-${sea}`] = {
    seconds: 130,
    events: [[0.05, "music", "job", sea]],
  };
  SCENES[`nearly-${sea}`] = {
    seconds: 12,
    events: [
      [0.05, "music", "job", sea],
      [5, "tag", "nearly"],
    ],
  };
}
for (const id of SOUNDS)
  SCENES[`fx-${id}`] = {
    seconds: 4,
    events: [[0.1, "play", id, id === "echo" ? 1 : 0]],
  };
HORNS.forEach((name, n) => {
  SCENES[`horn-${name}`] = five("honk", () => n);
});
for (const id of WORLD)
  SCENES[`world-${id}`] = five(id, (i) =>
    id === "smash" ? i / 4 : id === "boing" || id === "topple" ? i * 1.5 : 0
  );
// A whole toy box at once, and a long row of dominoes into a strike.
SCENES["world-crash"] = {
  seconds: 6,
  events: [
    ...Array.from({ length: 40 }, (_, i) => [
      0.1 + i * 0.05,
      "play",
      "smash",
      ((i * 7) % 10) / 9,
    ]),
    ...Array.from({ length: 24 }, (_, i) => [
      2.4 + i * 0.07,
      "play",
      "topple",
      i,
    ]),
    [4.1, "play", "strike"],
  ].sort((a, b) => a[0] - b[0]),
};
for (const x of [0, 0.5])
  SCENES[`fx-echo${x}`] = { seconds: 3, events: [[0.1, "play", "echo", x]] };

/** A drive: off, through the gears, a jump, a slide, turbo, and home. */
const drive = (engine, car) => {
  const events = [];
  for (let i = 0; i < 180; i += 1) {
    const t = i / 10;
    const pace =
      t < 2
        ? 0
        : t < 8
          ? (t - 2) / 6
          : t < 14
            ? 1
            : Math.max(0, 1 - (t - 14) / 2);
    const isTurbo = t > 11 && t < 13;
    events.push([
      t + 0.02,
      "motor",
      {
        pace: isTurbo ? 1.35 : pace,
        slide: t > 9.6 && t < 10.6 ? 0.8 : 0,
        isAir: t > 8.2 && t < 9.2,
        isTurbo,
        engine,
        car,
        ground: t < 9.6 ? "sand" : "wet",
      },
    ]);
  }
  events.push([18, "motor", null]);
  return events;
};
SCENES["motor-0"] = { seconds: 19, events: drive(0) };
SCENES["motor-4"] = { seconds: 19, events: drive(4) };
const CARS = "petrol big race electric putter space v8 v12 turbo diesel".split(
  " "
);
const steady = (car, pace = 0.8) => ({
  pace,
  slide: 0,
  isAir: false,
  isTurbo: false,
  engine: 2,
  car,
  ground: "sand",
});
for (const car of CARS) {
  SCENES[`motor-${car}`] = { seconds: 19, events: drive(1, car) };
  for (const [name, pace] of [
    ["steady", 0.8],
    ["idle", 0],
  ])
    SCENES[`motor-${name}-${car}`] = {
      seconds: 6,
      events: Array.from({ length: 58 }, (_, i) => [
        0.02 + i / 10,
        "motor",
        steady(car, pace),
      ]),
    };
}
/** Through every car and back while driving: no clicks. */
SCENES["motor-swap"] = {
  seconds: 12,
  events: Array.from({ length: 118 }, (_, i) => [
    0.02 + i / 10,
    "motor",
    steady(CARS[Math.floor(i / 10) % CARS.length]),
  ]),
};
SCENES["sea"] = {
  seconds: 10,
  events: [
    [0.1, "sea", 0.3],
    [3, "sea", 1],
    [7, "sea", 0],
  ],
};
// What a job really sounds like: band, motor, sea and all the noises at once.
SCENES["play-coral"] = {
  seconds: 30,
  events: [
    [0.05, "music", "job", "coral"],
    ...drive(1),
    ...drive(2).map(([t, ...rest]) => [t + 18.2, ...rest]),
    ...[2.4, 2.7, 3, 3.3, 3.6].map((t, i) => [t, "play", "pearl", i]),
    [8.2, "play", "jump"],
    [8.6, "play", "flip", 0],
    [9.2, "play", "land"],
    [9.5, "play", "trick", 1],
    [11, "play", "turbo"],
    [14, "play", "honk", 0],
    [16, "sea", 0.7],
    [17, "play", "horn"],
    [20, "play", "bigland"],
    [22, "play", "bigsplash"],
    [24, "sea", 0],
  ].filter(([t]) => t < 30),
};
/** Every noise once, in the order a player meets them. */
const reel = [];
{
  let t = 0.3;
  const add = (id, n, wait) => {
    reel.push([t, "play", id, n]);
    t += wait;
  };
  for (const n of [0, 1, 2]) add("heave", n, 1.1);
  add("pop", 0, 2.4);
  add("gulp", 0, 1.1);
  add("burp", 0, 2.5);
  for (let n = 0; n < 11; n += 1) add("pearl", n, 0.19);
  t += 0.4;
  for (let n = 0; n < 3; n += 1) {
    add("jump", n, 0.55);
    for (let turn = 0; turn <= n; turn += 1) add("flip", turn, 0.42);
    add(n === 2 ? "bigland" : "land", 0, 0.35);
    add("trick", n, n === 2 ? 2.4 : 0.9);
  }
  for (let n = 0; n < HORNS.length; n += 1) add("honk", n, 1.9);
  for (let n = 0; n < 7; n += 1) add("boing", n, 0.95);
  for (const n of [0, 0.3, 0.6, 1, 0.8]) add("smash", n, 0.3);
  for (let n = 0; n < 20; n += 1) add("topple", n, 0.08);
  for (const id of WORLD)
    if (!["boing", "smash", "topple"].includes(id)) add(id, 0, 2.5);
  for (const [id, wait] of [
    ["splash", 0.8],
    ["bigsplash", 2],
    ["gold", 1],
    ["chest", 1.7],
    ["bump", 0.6],
    ["combo", 1.5],
    ["botch", 1.6],
    ["turbo", 1.3],
    ["empty", 1.3],
    ["ping", 1.1],
    ["echo", 1.2],
    ["dig", 0.9],
    ["found", 1.5],
    ["fish", 0.9],
    ["tip", 1.5],
    ["gate", 0.8],
    ["wronggate", 0.8],
    ["count", 0.7],
    ["count", 0.7],
    ["count", 0.7],
    ["go", 1.1],
    ["thief", 1.2],
    ["caught", 1.2],
    ["horn", 2.6],
    ["wave", 3.4],
    ["float", 2.1],
    ["geyser", 1.9],
    ["ice", 1],
    ["tick", 0.5],
    ["tick", 0.5],
    ["win", 2.3],
    ["nearly", 1.4],
    ["star", 0.8],
    ["star", 0.8],
    ["star", 1.2],
    ["buy", 1.4],
    ["nope", 0.7],
    ["tap", 0.4],
    ["open", 0.6],
  ])
    add(
      id,
      id === "echo"
        ? 0.8
        : id === "star"
          ? reel.filter((e) => e[2] === "star").length + 1
          : id === "tick"
            ? reel.length
            : 0,
      wait
    );
  SCENES["effects-reel"] = { seconds: Math.ceil(t + 1), events: reel };
}

/** The sound's files as plain modules a page can import. */
function build() {
  const dir = mkdtempSync(join(tmpdir(), "tides-sound-"));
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
    const heard =
      solo && file.endsWith("band.ts")
        ? outputText.replace(/const LEVEL = \{[^}]*\}/, (levels) =>
            levels.replace(/(\w+): [\d.]+/g, (all, part) =>
              part === solo ? all : `${part}: 0`
            )
          )
        : outputText;
    const code = heard.replace(
      /(from\s+|import\s+)["']([^"']+)["']/g,
      (_, lead, spec) => {
        const target = spec.startsWith("@/")
          ? join(ROOT, spec.slice(2))
          : resolve(dirname(file), spec);
        let rel = relative(
          dirname(name),
          visit(
            // A folder stands for its index.
            existsSync(`${target}.ts`) ? `${target}.ts` : `${target}/index.ts`
          )
        );
        if (!rel.startsWith(".")) rel = `./${rel}`;
        return `${lead}"${rel}"`;
      }
    );
    const out = join(dir, name);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, code);
    return name;
  };
  const sound = visit(join(ROOT, "components/tides-out/audio/tideSound.ts"));
  const primitives = visit(join(ROOT, "components/game-audio/primitives.ts"));
  writeFileSync(
    join(dir, "index.html"),
    `<!doctype html><script type="module">
import { createTideSound } from "./${sound}";
import { buildNoise } from "./${primitives}";
window.renderScene = async ({ seconds, events }) => {
  const rate = ${RATE};
  const ctx = new OfflineAudioContext(2, Math.ceil(rate * seconds), rate);
  // The game's master chain (resilientAudio.ts).
  const master = ctx.createGain();
  master.gain.value = 0.8;
  const limiter = ctx.createDynamicsCompressor();
  master.connect(limiter).connect(ctx.destination);
  const bus = ctx.createGain();
  bus.connect(master);
  const engine = { ctx, bus, white: buildNoise(ctx, false), brown: buildNoise(ctx, true) };
  const sound = createTideSound(() => engine);
  const queue = [...events].sort((a, b) => a[0] - b[0]);
  let slowest = 0;
  const step = () => {
    const from = performance.now();
    while (queue.length && queue[0][0] <= ctx.currentTime + 1e-4) {
      const [, name, ...rest] = queue.shift();
      sound[name](...rest);
    }
    sound.tick();
    if (ctx.currentTime > 3) slowest = Math.max(slowest, performance.now() - from);
  };
  step();
  for (let t = 0.05; t < seconds; t += 0.05)
    void ctx.suspend(t).then(() => { step(); return ctx.resume(); });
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
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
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

function highpass(freq, q) {
  const k = Math.tan((Math.PI * freq) / RATE);
  const a0 = 1 + k / q + k * k;
  return [
    1 / a0,
    -2 / a0,
    1 / a0,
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
    if (isPhone) v = run(run(v, highpass(220, 0.54)), highpass(220, 1.31));
    return run(
      run(v, shelf()),
      highpass(38.13547087602444, 0.5003270373238773)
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

/** Peak, the biggest jump between two samples, and any hole over 60 ms. */
function look(left, right) {
  let peak = 0;
  let jump = 0;
  for (let n = 1; n < left.length; n += 1) {
    peak = Math.max(peak, Math.abs(left[n]), Math.abs(right[n]));
    jump = Math.max(jump, Math.abs(left[n] - left[n - 1]));
  }
  return { peak: db(peak).toFixed(1), jump: jump.toFixed(2) };
}

/** The song a section at a time: how loud, and where its sound sits. */
function sections(sea, [left, right]) {
  const bar =
    240 / { coral: 152, wrecks: 138, smokers: 166, ice: 144, trench: 120 }[sea];
  let at = 0.08;
  for (const name of ["intro", "A", "A2", "B", "A2", "S", "B", "A2", "D"]) {
    const long = bar * (name === "intro" || name === "D" ? 4 : 8);
    const cut = [left, right].map((c) =>
      c.subarray(Math.floor(at * RATE), Math.floor((at + long) * RATE))
    );
    let crossings = 0;
    for (let n = 1; n < cut[0].length; n += 1)
      if (cut[0][n] > 0 !== cut[0][n - 1] > 0) crossings += 1;
    console.log(
      `   ${name.padEnd(6)} ${loudness(cut, false).lufs} LUFS  phone ${loudness(cut, true).lufs}  brightness ${Math.round(crossings / 2 / long)}`
    );
    at += long;
  }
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
    route.fulfill({
      body: readFileSync(join(dir, path)),
      contentType: path.endsWith(".html") ? "text/html" : "text/javascript",
    });
  });
  await page.goto("http://sound.local/index.html");
  await page.waitForFunction(() => window.ready === true);
  for (const [name, scene] of Object.entries(SCENES)) {
    if (
      only &&
      !only.some(
        (o) =>
          name === o || (o.endsWith("*") && name.startsWith(o.slice(0, -1)))
      )
    )
      continue;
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
    if (name.startsWith("full")) sections(name.slice(5), [left, right]);
    console.log(
      `${name.padEnd(17)} ${String(all.lufs).padStart(6)} LUFS  loudest ${String(all.top).padStart(6)}  phone ${String(phone.lufs).padStart(6)}/${String(phone.top).padStart(6)}  peak ${peak.padStart(6)}  jump ${jump}  tick ${slowest.toFixed(1)}ms  cpu ${(share * 100).toFixed(1)}%`
    );
  }
  await browser.close();
  console.log(`Wrote ${outDir}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
