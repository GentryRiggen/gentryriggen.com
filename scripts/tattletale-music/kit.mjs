/**
 * Cuts Tattletale's band out of real recordings: every note it plays, one
 * after another in a single small file, and a list of where each one starts.
 *
 *   node scripts/tattletale-music/kit.mjs [cache folder]
 *
 * All of it is CC0 (public domain); README.md beside this has the sources.
 * Needs macOS (afconvert makes the AAC).
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROOT = new URL("../..", import.meta.url).pathname;
const CACHE = process.argv[2] ?? join(tmpdir(), "tattletale-kit");
/** Raise it when the recordings change: the file is cached for a year. */
const VERSION = 1;
const RATE = 44100;
const BITS = 72000;

const FROM = {
  vsco: "sgossner/VSCO-2-CE/master",
  vcsl: "sgossner/VCSL/master",
  bass: "sfzinstruments/karoryfer.sneakybass/master",
  body: "sfzinstruments/body_percussion/master",
  drums: "sfzinstruments/karoryfer.swirly-drums/main",
};
const VIBES =
  "Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_";
const HARMON = "Brass/Trumpet/harmonM-sus/Sum_SHTrumpet_harmonM-sus_";
const CLAR = "Woodwinds/Clarinet/susLong/DCClar_susLong_";
const CLARS = "Woodwinds/Clarinet/stac/DCClar_stac_";
const CELLO = "Strings/Cello Section/pizzT/pizzT_";
const VIOLIN = "Strings/Violin Section/Pizz/VlnEns_Pizz_";
const TREM = "Strings/Violin Section/Trem/VlnEns_Trem_";
const XYLO =
  "Idiophones/Struck Idiophones/Xylophone/Medium Mallets/Xylo_Medium_";
const GLOCK = "Idiophones/Struck Idiophones/Glockenspiel/glock_medium_";

const notes = (from, names, path, long, loud) =>
  names.map((n) => ({ from, files: [path(n)], long, loud, isNote: true }));
const hits = (from, files, long, loud) =>
  files.map((f) => ({ from, files: [f].flat(), long, loud }));

/** name: what to cut. `loud` is how loud its first moment is made, in dB. */
const KIT = {
  bass: notes(
    "bass",
    ["ab2", "bb2", "c3", "d3", "e3", "gb3", "ab3", "bb3", "c4", "d4", "e4"],
    (n) => `Samples/pluck/sneakybass_${n}_pluck_rr1.wav`,
    1.5,
    -17
  ),
  vibes: notes(
    "vcsl",
    // The two below these only clank; C goes down far enough.
    ["C3", "E3", "G3", "B3", "D4", "F4", "A4"],
    (n) => `${VIBES}${n}_v2_rr1_Main.wav`,
    2.1,
    -20
  ),
  horn: notes(
    "vsco",
    ["A#2", "D#3", "G#3", "A#3", "D4", "F4", "A4"],
    (n) => `${HARMON}${n}_v3_rr1.wav`,
    1.5,
    -19
  ),
  reed: notes(
    "vsco",
    ["F2", "A#2", "D3", "F3", "A#3", "D4", "F4"],
    (n) => `${CLAR}${n}_v2_rr1_sum.wav`,
    1.7,
    -19
  ),
  reedShort: notes(
    "vsco",
    ["D3", "F3", "A#3", "D4"],
    (n) => `${CLARS}${n}_v2_rr1_sum.wav`,
    0.45,
    -18
  ),
  pizz: [
    ...notes(
      "vsco",
      ["D2", "F2", "A2", "C3", "E3"],
      (n) => `${CELLO}${n}_v2_RR1.wav`,
      0.85,
      -18
    ),
    ...notes(
      "vsco",
      ["F#3", "A3", "C4", "E4", "G4", "B4"],
      (n) => `${VIOLIN}${n}_v2_rr1.wav`,
      0.7,
      -18
    ),
  ],
  trem: notes(
    "vsco",
    ["D3", "A3", "E4"],
    (n) => `${TREM}${n}_v1.wav`,
    1.9,
    -22
  ),
  xylo: notes(
    "vcsl",
    ["G3", "C4", "G4", "C5"],
    (n) => `${XYLO}${n}_ff_01_far.wav`,
    0.45,
    -18
  ),
  glock: notes(
    "vcsl",
    ["G4", "C5", "G5"],
    (n) => `${GLOCK}${n}_01.wav`,
    1.5,
    -21
  ),
  snap: hits(
    "body",
    [1, 2, 3, 5].map(
      (n) => `Samples/body/snap_${n % 2 ? "r" : "l"}_rr${n}.wav`
    ),
    0.22,
    -16
  ),
  clap: hits(
    "body",
    [1, 2].map((n) => `Samples/body/handclap_vl2_rr${n}.wav`),
    0.25,
    -16
  ),
  kick: hits(
    "drums",
    [6, 7].map((n) => [
      `Samples/marching_kick/marching_kick_vl${n}_rr1_beater.wav`,
      `Samples/marching_kick/marching_kick_vl${n}_rr1_reso.wav`,
    ]),
    0.35,
    -15
  ),
  brush: hits(
    "drums",
    [
      [3, 1],
      [3, 2],
      [7, 1],
      [7, 3],
      [11, 1],
      [11, 2],
    ].map(([v, r]) => `Samples/snare_main/snare_hit_vl${v}_rr${r}_top.wav`),
    0.34,
    -18
  ),
  stir: hits("drums", ["Samples/snare_stir/stir_dl2_rr1.wav"], 2.2, -24),
  hat: hits(
    "drums",
    [3, 6].map((n) => `Samples/hat_foot/hh_foot_vl${n}_rr1.wav`),
    0.22,
    -20
  ),
  ride: hits(
    "drums",
    [5, 7, 9].map((n) => `Samples/ride/ride_vl${n}_rr1.wav`),
    1.3,
    -22
  ),
  splash: hits("drums", ["Samples/splash/splash_vl6_rr1.wav"], 1.5, -19),
  tom: hits(
    "drums",
    [
      "Samples/tom_floor/tom_floor_vl7_rr1.wav",
      "Samples/tom_mhi/tom_mhi_vl6_rr1.wav",
    ],
    0.6,
    -17
  ),
  wood: hits(
    "vsco",
    [
      "Percussion/LogDrumHi_MedM_v2_rr1_Sum.wav",
      "Percussion/LogDrumLo_MedM_v2_rr1_Sum.wav",
      "Percussion/Claves1_Hit_v2_rr1_Sum.wav",
    ],
    0.3,
    -18
  ),
};

async function get(from, file) {
  const path = join(CACHE, `${from}_${file.replace(/[^\w#.-]+/g, "_")}`);
  if (!existsSync(path)) {
    const url = `https://raw.githubusercontent.com/${FROM[from]}/${file
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    writeFileSync(path, Buffer.from(await r.arrayBuffer()));
  }
  return readFileSync(path);
}

/** 16, 24 or 32 bit, any channels, to one at RATE. */
function read(b) {
  let at = 12;
  let fmt = null;
  let data = null;
  while (at + 8 <= b.length) {
    const id = b.toString("latin1", at, at + 4);
    const size = b.readUInt32LE(at + 4);
    if (id === "fmt ")
      fmt = {
        kind: b.readUInt16LE(at + 8),
        ch: b.readUInt16LE(at + 10),
        rate: b.readUInt32LE(at + 12),
        bits: b.readUInt16LE(at + 22),
      };
    if (id === "data") data = b.subarray(at + 8, at + 8 + size);
    at += 8 + size + (size % 2);
  }
  const bytes = fmt.bits / 8;
  const n = Math.floor(data.length / bytes / fmt.ch);
  const one = (i) =>
    bytes === 2
      ? data.readInt16LE(i) / 32768
      : bytes === 3
        ? data.readIntLE(i, 3) / 8388608
        : fmt.kind === 3
          ? data.readFloatLE(i)
          : data.readInt32LE(i) / 2147483648;
  const mono = new Float64Array(n);
  for (let i = 0; i < n; i += 1) {
    let sum = 0;
    for (let c = 0; c < fmt.ch; c += 1) sum += one((i * fmt.ch + c) * bytes);
    mono[i] = sum / fmt.ch;
  }
  if (fmt.rate === RATE) return mono;
  // A windowed sinc, as these only go down from 48 or 96 kHz.
  const k = fmt.rate / RATE;
  const cut = Math.min(1, 1 / k) * 0.97;
  const out = new Float64Array(Math.floor(n / k));
  for (let i = 0; i < out.length; i += 1) {
    const x = i * k;
    const mid = Math.floor(x);
    let sum = 0;
    for (let j = mid - 24; j <= mid + 24; j += 1) {
      if (j < 0 || j >= n) continue;
      const d = x - j;
      const w = 0.5 + 0.5 * Math.cos((Math.PI * d) / 25);
      const s = d === 0 ? cut : Math.sin(Math.PI * d * cut) / (Math.PI * d);
      sum += mono[j] * s * w;
    }
    out[i] = sum;
  }
  return out;
}

const db = (x) => 20 * Math.log10(x + 1e-12);
const rms = (x, a, b) => {
  let s = 0;
  const end = Math.min(b, x.length);
  for (let i = a; i < end; i += 1) s += x[i] * x[i];
  return Math.sqrt(s / Math.max(1, end - a));
};

/**
 * How loud, of its loudest, it is when it counts as begun. Winds and bows take
 * their time to speak: the band would sound late, so they are caught further in.
 */
const SPEAKS = { reed: 0.3, trem: 0.4, horn: 0.16, pizz: 0.16 };
/** Where it begins: a whisker before that. */
function onset(x, much = 0.06) {
  let peak = 0;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  const first = x.findIndex((v) => Math.abs(v) > peak * much);
  return Math.max(0, first - Math.round(RATE * 0.002));
}

/**
 * What it sounds, within 70 cents of `guess` hertz: where its first few
 * overtones (bars and bells: only the first) ring loudest together.
 */
function pitch(x, guess, isBar) {
  const a = Math.round(RATE * 0.03);
  const n = Math.min(x.length - a, Math.round(RATE * 0.9));
  const ring = (hz) => {
    const w = (2 * Math.PI * hz) / RATE;
    let re = 0;
    let im = 0;
    for (let i = 0; i < n; i += 1) {
      const v = x[a + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
      re += v * Math.cos(w * i);
      im += v * Math.sin(w * i);
    }
    return Math.hypot(re, im);
  };
  const at = (c) => guess * 2 ** (c / 1200);
  const score = (c) =>
    isBar
      ? ring(at(c))
      : [1, 2, 3, 4].reduce((s, h) => s + Math.sqrt(ring(at(c) * h)), 0);
  let best = 0;
  let most = 0;
  for (let c = -70; c <= 70; c += 4) {
    const s = score(c);
    if (s > most) [most, best] = [s, c];
  }
  for (let c = best - 4; c <= best + 4; c += 1) {
    const s = score(c);
    if (s > most) [most, best] = [s, c];
  }
  return { hz: at(best), cents: best };
}
const toMidi = (hz) => 69 + 12 * Math.log2(hz / 440);

/** How its name says it should sound: each library counts octaves its way. */
const LETTERS = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
function named(name, file) {
  const m =
    name === "bass"
      ? /_([a-g])(b?)(\d)_/.exec(file)
      : /_([A-G])(#?)(\d)_/.exec(file);
  const up = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0;
  return LETTERS[m[1].toLowerCase()] + up + 12 * Number(m[3]);
}

mkdirSync(CACHE, { recursive: true });
const parts = [new Float64Array(Math.round(RATE * 0.1))];
// A click at the very start: where it is heard says how far the decoder is out.
parts[0][Math.round(RATE * 0.05)] = 0.9;
let at = parts[0].length;
const list = {};
const report = [];
for (const [name, cuts] of Object.entries(KIT)) {
  list[name] = [];
  for (const cut of cuts) {
    const all = [];
    for (const f of cut.files) all.push(read(await get(cut.from, f)));
    const mix = new Float64Array(Math.max(...all.map((x) => x.length)));
    for (const x of all) x.forEach((v, i) => (mix[i] += v / all.length));
    const from = onset(mix, SPEAKS[name]);
    const n = Math.min(Math.round(cut.long * RATE), mix.length - from);
    const x = mix.slice(from, from + n);
    let note = 0;
    if (cut.isNote) {
      // Versilian's octaves are two under everybody else's.
      const told = named(name, cut.files[0]) + (name === "bass" ? 0 : 24);
      const isBar = name === "vibes" || name === "glock" || name === "xylo";
      const fine = pitch(x, 440 * 2 ** ((told - 69) / 12), isBar);
      note = toMidi(fine.hz);
      report.push(
        `${name.padEnd(10)} ${cut.files[0].split("/").pop().padEnd(44)} told ${told} note ${note.toFixed(2)}`
      );
    }
    // As loud as the others in its first moment.
    const loud = rms(x, 0, Math.round(RATE * (cut.isNote ? 0.3 : 0.06)));
    const gain = 10 ** ((cut.loud - db(loud)) / 20);
    let peak = 0;
    for (const v of x) peak = Math.max(peak, Math.abs(v * gain));
    const safe = Math.min(1, 0.89 / peak);
    const soft = SPEAKS[name] > 0.2 ? 0.012 : 0.0012;
    const fade = Math.round(Math.min(0.35, cut.long * 0.35) * RATE);
    for (let i = 0; i < n; i += 1) {
      const out =
        i > n - fade
          ? 0.5 + 0.5 * Math.cos((Math.PI * (i - n + fade)) / fade)
          : 1;
      const into = Math.min(1, i / (RATE * soft));
      x[i] *= gain * safe * out * into;
    }
    parts.push(x, new Float64Array(Math.round(RATE * 0.03)));
    list[name].push([
      Number((at / RATE).toFixed(4)),
      Number((n / RATE).toFixed(3)),
      ...(cut.isNote ? [Number(note.toFixed(2))] : []),
    ]);
    if (safe < 0.98)
      report.push(`  ${name}: peak held down ${db(safe).toFixed(1)} dB`);
    at += n + Math.round(RATE * 0.03);
  }
}

const whole = Buffer.alloc(44 + at * 2);
whole.write("RIFF", 0);
whole.writeUInt32LE(36 + at * 2, 4);
whole.write("WAVEfmt ", 8);
whole.writeUInt32LE(16, 16);
whole.writeUInt16LE(1, 20);
whole.writeUInt16LE(1, 22);
whole.writeUInt32LE(RATE, 24);
whole.writeUInt32LE(RATE * 2, 28);
whole.writeUInt16LE(2, 32);
whole.writeUInt16LE(16, 34);
whole.write("data", 36);
whole.writeUInt32LE(at * 2, 40);
let o = 44;
for (const p of parts)
  for (const v of p) {
    whole.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), o);
    o += 2;
  }
const wav = join(CACHE, "kit.wav");
writeFileSync(wav, whole);
mkdirSync(join(ROOT, "public/tattletale-music"), { recursive: true });
const out = join(ROOT, `public/tattletale-music/band-${VERSION}.m4a`);
execFileSync("/usr/bin/afconvert", [
  ...["-f", "m4af", "-d", "aac", "-b", String(BITS), "-q", "127", "-s", "0"],
  wav,
  out,
]);
writeFileSync(
  join(ROOT, "components/tattletale/audio/music/kit.json"),
  `${JSON.stringify({ file: `/tattletale-music/band-${VERSION}.m4a`, click: 0.05, cuts: list })}\n`
);
console.log(report.join("\n"));
console.log(
  `${(at / RATE).toFixed(1)} s, ${(readFileSync(out).length / 1024).toFixed(0)} KB`
);
