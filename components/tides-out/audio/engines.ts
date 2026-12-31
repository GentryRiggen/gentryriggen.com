import type { VoiceEngine } from "@/components/game-audio/primitives";
import { bufferOf } from "./band";
import { biquad, keep, noiseFrom, TONE_RATE } from "./samples";
import type { MotorKind } from "./types";

/**
 * What is under each bonnet. A burning engine is worked out as samples, one
 * bang down the pipe at a time, at three speeds that fade into each other,
 * so it burbles like an engine and never buzzes like an oscillator. The two
 * that burn nothing whirr and hum instead.
 */

/** How an engine's bangs go up with the pace. */
export interface Gearbox {
  /** Where each gear runs out of breath, in pace. */
  gears: readonly number[];
  /** Bangs a second: ticking over, at the bottom of a gear, and how many
   * more by the top of it. */
  idle: number;
  low: number;
  rise: number;
  redline: number;
  /** How many more in the air, with nothing to push against. */
  air: number;
  /** How long a change up takes, s. */
  changeS: number;
}

interface Pipes {
  /** Bangs a second in the three loops. */
  loops: readonly [number, number, number];
  /** How hard each bang is, round and round, and how early. */
  strength: readonly number[];
  early: readonly number[];
  /** How many times round before the loop comes again. */
  turns: number;
  /** The bang's length, and the gas tumbling after it: how much, how long. */
  pushS: number;
  gas: readonly [level: number, seconds: number];
  /** The pipe's own notes: pitch, sharpness, how much. */
  notes: readonly (readonly [freq: number, q: number, level: number])[];
  /** A diesel's knock. */
  knock?: { freq: number; level: number };
}

const PETROL: Pipes = {
  loops: [27, 52, 92],
  strength: [1, 0.52, 0.84, 0.42],
  early: [0, 0.1, -0.05, 0.12],
  turns: 14,
  pushS: 0.0034,
  gas: [0.34, 0.006],
  // A short, fat pipe with a tin can on the end.
  notes: [
    [88, 1.2, 0.7],
    [176, 1.8, 1.3],
    [318, 2.4, 2],
    [560, 2, 1.7],
    [1050, 1.6, 0.6],
  ],
};

/** Eight big pots that never quite agree: blub-blub, blub, blub-blub. */
const BIG: Pipes = {
  loops: [15, 27, 46],
  strength: [1, 0.62, 0.86, 0.4, 0.95, 0.74, 0.5, 0.8],
  early: [0, 0.16, -0.1, 0.12, 0.05, -0.12, 0.18, -0.04],
  turns: 5,
  pushS: 0.0058,
  gas: [0.42, 0.011],
  notes: [
    [112, 1.2, 0.4],
    [215, 2, 1.5],
    [345, 2.4, 2.3],
    [590, 1.8, 2.1],
    [980, 1.4, 1],
  ],
  knock: { freq: 1450, level: 0.2 },
};

const RACE: Pipes = {
  loops: [76, 138, 246],
  strength: [1, 0.8, 0.93, 0.74],
  early: [0, 0.03, -0.02, 0.04],
  turns: 36,
  pushS: 0.0016,
  gas: [0.26, 0.0025],
  notes: [
    [300, 1.2, 1.1],
    [620, 1.7, 1.9],
    [1150, 1.8, 1.4],
    [2100, 1.5, 0.45],
  ],
};

/** Each bang is a bubble under a small boat. */
const PUTTER: Pipes = {
  loops: [7, 13, 25],
  strength: [1, 0.68, 0.88, 0.6],
  early: [0, 0.07, -0.04, 0.09],
  turns: 7,
  pushS: 0.0042,
  gas: [0.3, 0.014],
  notes: [
    [255, 4, 2.2],
    [430, 6, 3],
    [820, 5, 1.6],
  ],
};

/** Two banks of four that fire out of step: the burble. */
const EIGHT: Pipes = {
  loops: [21, 40, 74],
  strength: [1, 0.5, 0.92, 0.95, 0.46, 0.88, 0.56, 0.8],
  early: [0, 0.2, -0.14, 0.1, 0.18, -0.12, 0.06, -0.08],
  turns: 7,
  pushS: 0.0046,
  gas: [0.36, 0.009],
  notes: [
    [96, 1.3, 0.9],
    [182, 2, 1.9],
    [300, 2.4, 2.1],
    [480, 2, 1.5],
    [860, 1.5, 0.7],
  ],
};

/** Twelve small even bangs through long thin pipes: nearly a note. */
const TWELVE: Pipes = {
  loops: [84, 160, 290],
  strength: [1, 0.9, 0.96, 0.88, 0.98, 0.91],
  early: [0, 0.02, -0.02, 0.015, -0.01, 0.02],
  turns: 26,
  pushS: 0.0015,
  gas: [0.18, 0.002],
  notes: [
    [250, 1.4, 1],
    [500, 2.2, 1.9],
    [980, 2.4, 1.7],
    [1700, 1.8, 0.8],
    [2700, 1.5, 0.35],
  ],
};

/** Five uneven bangs a turn, sharp and raspy. */
const FIVE: Pipes = {
  loops: [38, 72, 130],
  strength: [1, 0.72, 0.9, 0.6, 0.82],
  early: [0, 0.09, -0.06, 0.08, -0.04],
  turns: 14,
  pushS: 0.0026,
  gas: [0.4, 0.0045],
  notes: [
    [150, 1.3, 0.8],
    [330, 2.2, 1.8],
    [640, 2.2, 1.9],
    [1180, 1.8, 1],
    [1900, 1.4, 0.4],
  ],
};

/** Six big slow pots with a knock in each. */
const OIL: Pipes = {
  loops: [14, 24, 40],
  strength: [1, 0.86, 0.94, 0.8, 0.97, 0.88],
  early: [0, 0.04, -0.03, 0.05, -0.02, 0.03],
  turns: 5,
  pushS: 0.0064,
  gas: [0.3, 0.012],
  notes: [
    [104, 1.3, 0.9],
    [190, 2, 1.8],
    [330, 2.2, 1.9],
    [620, 1.8, 1.5],
    [1200, 1.4, 0.8],
  ],
  knock: { freq: 1750, level: 0.34 },
};

/** A loop of exhaust, seamless: it is run round twice and the second kept. */
export function renderExhaust(
  perSecond: number,
  pipes: Pipes = PETROL
): Float32Array {
  const rate = TONE_RATE;
  const { strength, early, turns, pushS, gas, notes, knock } = pipes;
  const gap = Math.round(rate / perSecond);
  const bangs = strength.length * turns;
  const length = gap * bangs;
  const random = noiseFrom(perSecond * 101);
  const hits = new Float32Array(length);
  const starts: number[] = [];
  for (let bang = 0; bang < bangs; bang += 1) {
    const size = strength[bang % strength.length] * (1 + 0.2 * random());
    const at = Math.round(
      gap * (bang + early[bang % strength.length] + 0.025 * random()) + length
    );
    starts.push(at);
    // The bang, then gas tumbling after it.
    const push = Math.floor(rate * pushS);
    for (let n = 0; n < push; n += 1)
      hits[(at + n) % length] += size * Math.sin((Math.PI * n) / push) * 1.5;
    for (let n = 0; n < rate * gas[1] * 3.4; n += 1)
      hits[(at + push + n) % length] +=
        size * gas[0] * random() * Math.exp(-n / (rate * gas[1]));
  }
  const pipe = notes.map(
    ([freq, q, level]) => [biquad("band", freq, q, rate), level] as const
  );
  const out = new Float32Array(length);
  for (let n = 0; n < length * 2; n += 1) {
    let v = 0;
    for (const [note, level] of pipe) v += level * note(hits[n % length]);
    out[n % length] = Math.tanh(v * 1.7);
  }
  if (knock)
    for (const at of starts) {
      const f = knock.freq * (1 + 0.18 * random());
      const level = knock.level * (1 + 0.4 * random());
      for (let n = 0; n < rate * 0.014; n += 1)
        out[(at + n) % length] +=
          level *
          Math.sin((2 * Math.PI * f * n) / rate) *
          Math.exp(-n / (rate * 0.0026));
    }
  return levelled(out);
}

/** Every loop is made equally strong. */
function levelled(out: Float32Array): Float32Array {
  let energy = 0;
  for (const v of out) energy += v * v;
  const scale = 0.2 / Math.sqrt(energy / out.length);
  for (let n = 0; n < out.length; n += 1) out[n] *= scale;
  return out;
}

/** Loose tappets: what a cheap engine has instead of power. */
export function renderTappets(): Float32Array {
  const rate = TONE_RATE;
  const gap = Math.round(rate / PETROL.loops[1]);
  const hits = 4 * PETROL.turns;
  const length = gap * hits;
  const random = noiseFrom(77);
  const out = new Float32Array(length);
  for (let hit = 0; hit < hits; hit += 1) {
    if (hit % 4 === 2) continue;
    const at = Math.round(gap * (hit + 0.4 + 0.04 * random()));
    const f = 1900 + 500 * (hit % 3);
    for (let n = 0; n < rate * 0.012; n += 1)
      out[(at + n) % length] +=
        (0.4 + 0.2 * random()) *
        Math.sin((2 * Math.PI * f * n) / rate) *
        Math.exp(-n / (rate * 0.0022));
  }
  return out;
}

/** The note the whirr is made at, and its teeth a second. */
const WHIRR_HZ = 240;
const TEETH = 30;

/** An electric motor: a rounded note chopped by its teeth, no two alike. */
export function renderWhirr(): Float32Array {
  const rate = TONE_RATE;
  const random = noiseFrom(4099);
  const teeth = Array.from({ length: TEETH }, () => 0.36 + 0.14 * random());
  const out = new Float32Array(rate);
  for (let n = 0; n < rate; n += 1) {
    const t = n / rate;
    let v = 0;
    for (const [of, level] of [
      [1, 0.8],
      [2, 0.5],
      [3, 0.34],
      [5, 0.16],
      [8, 0.07],
    ])
      v += level * Math.sin(2 * Math.PI * WHIRR_HZ * of * t + of);
    const tooth = teeth[Math.floor(t * TEETH) % TEETH];
    out[n] = v * (1 - tooth * (0.5 - 0.5 * Math.cos(2 * Math.PI * TEETH * t)));
  }
  return levelled(out);
}

/** What the driver's foot is doing, worked out once for every engine. */
export interface Foot {
  now: number;
  pace: number;
  /** 0 to 1: how hard she is pulling. */
  load: number;
  /** The engine part, 0 to 1. */
  part: number;
  bangs: number;
  isAir: boolean;
  isTurbo: boolean;
}

type To = (param: AudioParam, value: number, tau: number) => void;

/** An engine running, silent until its `out` is turned up. */
export interface Running {
  out: GainNode;
  set: (foot: Foot, to: To) => void;
  /** Fades it out and clears it away; it never clicks. */
  leave: (now: number) => void;
}

interface Bench {
  out: GainNode;
  gain: (value: number, ...to: (AudioNode | AudioParam)[]) => GainNode;
  loop: (key: string, make: () => Float32Array, to: AudioNode) => AudioParam;
  hum: (type: OscillatorType, freq: number, to: AudioNode) => OscillatorNode;
  filter: (
    type: BiquadFilterType,
    freq: number,
    q: number,
    to: AudioNode
  ) => BiquadFilterNode;
}

type Build = (b: Bench) => Running["set"];

/** An engine that burns something. */
const burning =
  (
    name: string,
    pipes: Pipes,
    throat: { from: number; pace: number; load: number },
    extra?: Build
  ): Build =>
  (b) => {
    const { loops } = pipes;
    const mouth = b.filter("lowpass", throat.from + 200, 0.6, b.out);
    const thin = b.filter("highpass", 90, 0.6, mouth);
    const exhaust = loops.map((perSecond) => {
      const level = b.gain(0, thin);
      return {
        perSecond,
        level,
        rate: b.loop(
          `${name}${perSecond}`,
          () => renderExhaust(perSecond, pipes),
          level
        ),
      };
    });
    // Half speed under it all: the deep lope of an engine worth having.
    const deepLevel = b.gain(0, thin);
    const deep = b.loop(
      `${name}${loops[1]}`,
      () => renderExhaust(loops[1], pipes),
      deepLevel
    );
    const more = extra?.(b);
    return (foot, to) => {
      const { bangs, pace, load, part, isAir } = foot;
      const tau = isAir ? 0.11 : 0.075;
      const x = Math.log(bangs);
      exhaust.forEach(({ perSecond, level, rate }, i) => {
        to(rate, bangs / perSecond, tau);
        // Each fades out as its neighbour comes in.
        const here = Math.log(perSecond);
        const side = x < here ? loops[i - 1] : loops[i + 1];
        const away = side ? (x - here) / (Math.log(side) - here) : 0;
        to(level.gain, Math.cos(Math.min(1, away) * (Math.PI / 2)), tau);
      });
      to(deep, bangs / 2 / loops[1], tau);
      to(deepLevel.gain, 0.2 + 0.75 * part, 0.2);
      to(
        mouth.frequency,
        throat.from +
          throat.pace * pace +
          throat.load * load +
          (isAir ? 500 : 0),
        0.09
      );
      more?.(foot, to);
    };
  };

const tappets: Build = (b) => {
  const level = b.gain(0, b.out);
  const rate = b.loop("tappets", renderTappets, level);
  return ({ bangs, part }, to) => {
    to(rate, bangs / PETROL.loops[1], 0.075);
    to(level.gain, 0.09 * (1 - part), 0.2);
  };
};

/** A turbo the size of a dustbin, whistling as she pulls. */
const blower: Build = (b) => {
  const level = b.gain(0, b.out);
  const osc = b.hum("sine", 900, level);
  return ({ load, part }, to) => {
    to(osc.frequency, 900 + 1100 * load, 0.35);
    to(level.gain, (0.008 + 0.02 * part) * load, 0.3);
  };
};

/** It whistles up as she pulls, and chatters when the foot comes off. */
const flutter: Build = (b) => {
  const level = b.gain(0, b.out);
  const osc = b.hum("sine", 1200, level);
  const depth = b.gain(0, level.gain);
  const beat = b.hum("triangle", 24, depth);
  let was = 0;
  let chatter = 0;
  return ({ load, part }, to) => {
    if (was - load > 0.06) chatter = 1;
    was = load;
    chatter *= 0.72;
    if (chatter < 0.05) chatter = 0;
    to(osc.frequency, 1150 + 1500 * load + 300 * chatter, 0.18);
    to(level.gain, (0.012 + 0.016 * part) * load + 0.03 * chatter, 0.05);
    to(depth.gain, 0.03 * chatter, 0.03);
    to(beat.frequency, 17 + 9 * chatter, 0.1);
  };
};

const whirring: Build = (b) => {
  const mouth = b.filter("lowpass", 1400, 0.5, b.out);
  const one = b.gain(1, mouth);
  const rate = b.loop("whirr", renderWhirr, one);
  // A second motor on the other axle, a fifth up, for a better one.
  const two = b.gain(0, mouth);
  const second = b.loop("whirr", renderWhirr, two);
  return ({ pace, load, part, isAir, isTurbo, now }, to) => {
    const spin =
      (0.75 + 1.75 * pace) *
      (isTurbo ? 1.12 : 1) *
      (isAir ? 1.3 : 1) *
      (1 + 0.012 * Math.sin(now * 2.3) + 0.008 * Math.sin(now * 5.9));
    to(rate, spin, 0.1);
    to(second, spin * 1.503, 0.12);
    to(one.gain, 0.9 - 0.2 * part, 0.2);
    to(two.gain, 0.12 + 0.38 * part, 0.2);
    to(mouth.frequency, 1000 + 1100 * pace + 800 * load, 0.1);
  };
};

const humming: Build = (b) => {
  const main = b.gain(0.2, b.out);
  const fifth = b.gain(0.05, b.out);
  const under = b.gain(0.05, b.filter("lowpass", 900, 0.6, b.out));
  const voices = [
    [b.hum("sine", 250, main), 1],
    [b.hum("triangle", 376, fifth), 1.503],
    [b.hum("sawtooth", 125, under), 0.5],
  ] as const;
  // A hand that is never quite still.
  const shake = b.gain(40, ...voices.map(([osc]) => osc.detune));
  b.hum("sine", 5.4, shake);
  return ({ pace, load, part, isAir, isTurbo, now }, to) => {
    const f =
      (250 + 290 * pace) *
      (isTurbo ? 1.18 : 1) *
      (isAir ? 1.34 : 1) *
      (1 + 0.05 * Math.sin(now * 0.83) + 0.03 * Math.sin(now * 2.1));
    for (const [osc, up] of voices) to(osc.frequency, f * up, 0.16);
    to(shake.gain, 36 + 30 * load, 0.2);
    to(main.gain, 0.2 + 0.03 * Math.sin(now * 3.1), 0.12);
    to(fifth.gain, 0.03 + 0.07 * part, 0.2);
    to(under.gain, 0.04 + 0.05 * load, 0.1);
  };
};

export interface Engine {
  box: Gearbox;
  /** Beside petrol, set by measuring them (`render.mjs`). */
  level: number;
  /** How loud ticking over, beside driving. */
  rest: number;
  build: Build;
}

const SMOOTH: Gearbox = {
  gears: [1.6],
  idle: 26,
  low: 33,
  rise: 50,
  redline: 118,
  air: 14,
  changeS: 0,
};

export const ENGINES: Record<MotorKind, Engine> = {
  petrol: {
    box: { ...SMOOTH, gears: [0.27, 0.55, 0.88, 1.6], changeS: 0.13 },
    level: 1,
    rest: 1,
    build: burning(
      "exhaust",
      PETROL,
      { from: 520, pace: 480, load: 950 },
      tappets
    ),
  },
  big: {
    box: {
      gears: [0.18, 0.4, 0.66, 0.96, 1.6],
      idle: 12.5,
      low: 19,
      rise: 23,
      redline: 52,
      air: 6,
      changeS: 0.26,
    },
    level: 1.1,
    rest: 1,
    build: burning("big", BIG, { from: 950, pace: 380, load: 900 }, blower),
  },
  race: {
    box: {
      gears: [0.17, 0.34, 0.53, 0.74, 0.98, 1.6],
      idle: 62,
      low: 120,
      rise: 130,
      redline: 300,
      air: 30,
      changeS: 0.07,
    },
    level: 0.76,
    rest: 0.8,
    build: burning("race", RACE, { from: 900, pace: 700, load: 1300 }),
  },
  electric: { box: SMOOTH, level: 0.72, rest: 0.85, build: whirring },
  putter: {
    box: {
      gears: [1.6],
      idle: 6.2,
      low: 9,
      rise: 17,
      redline: 32,
      air: 5,
      changeS: 0,
    },
    level: 0.9,
    rest: 1,
    build: burning("putter", PUTTER, { from: 900, pace: 500, load: 700 }),
  },
  space: { box: SMOOTH, level: 0.85, rest: 0.9, build: humming },
  v8: {
    box: {
      gears: [0.24, 0.5, 0.82, 1.6],
      idle: 15,
      low: 26,
      rise: 44,
      redline: 92,
      air: 14,
      changeS: 0.16,
    },
    level: 1.08,
    rest: 1.05,
    build: burning("eight", EIGHT, { from: 640, pace: 520, load: 1150 }),
  },
  v12: {
    box: {
      gears: [0.18, 0.36, 0.56, 0.78, 1.02, 1.6],
      idle: 64,
      low: 128,
      rise: 175,
      redline: 380,
      air: 40,
      changeS: 0.06,
    },
    level: 0.72,
    rest: 0.8,
    build: burning("twelve", TWELVE, { from: 950, pace: 900, load: 1700 }),
  },
  turbo: {
    box: {
      gears: [0.17, 0.35, 0.56, 0.8, 1.6],
      idle: 30,
      low: 58,
      rise: 78,
      redline: 168,
      air: 24,
      changeS: 0.1,
    },
    level: 0.92,
    rest: 0.9,
    build: burning("five", FIVE, { from: 750, pace: 600, load: 1300 }, flutter),
  },
  diesel: {
    box: {
      gears: [0.14, 0.3, 0.48, 0.7, 0.96, 1.6],
      idle: 11.5,
      low: 17,
      rise: 21,
      redline: 46,
      air: 6,
      changeS: 0.28,
    },
    level: 1.1,
    rest: 1,
    build: burning("oil", OIL, { from: 900, pace: 420, load: 850 }, blower),
  },
};

/** Starts one, silent. */
export function start(
  engine: VoiceEngine,
  kind: MotorKind,
  to: AudioNode
): Running {
  const { ctx } = engine;
  const made: AudioNode[] = [];
  const sources: AudioScheduledSourceNode[] = [];
  const own = <T extends AudioNode>(node: T, next: AudioNode): T => {
    node.connect(next);
    made.push(node);
    return node;
  };
  const bench: Bench = {
    out: own(ctx.createGain(), to),
    gain(value, ...next) {
      const node = ctx.createGain();
      node.gain.value = value;
      made.push(node);
      for (const one of next) {
        if ("connect" in one) node.connect(one);
        else node.connect(one);
      }
      return node;
    },
    loop(key, make, next) {
      const source = ctx.createBufferSource();
      source.buffer = bufferOf(ctx, keep(key, make), TONE_RATE);
      source.loop = true;
      source.connect(next);
      source.start(0, source.buffer.duration * 0.3);
      sources.push(source);
      return source.playbackRate;
    },
    hum(type, freq, next) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      osc.connect(next);
      osc.start();
      sources.push(osc);
      return osc;
    },
    filter(type, freq, q, next) {
      const node = own(ctx.createBiquadFilter(), next);
      node.type = type;
      node.frequency.value = freq;
      node.Q.value = q;
      return node;
    },
  };
  bench.out.gain.value = 0;
  const set = ENGINES[kind].build(bench);
  return {
    out: bench.out,
    set,
    leave(now) {
      bench.out.gain.setTargetAtTime(0, now, 0.05);
      for (const source of sources) source.stop(now + 0.4);
      sources[0].onended = () => {
        for (const node of [...sources, ...made]) node.disconnect();
      };
    },
  };
}
