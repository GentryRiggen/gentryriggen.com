import type { VoiceEngine } from "@/components/game-audio/primitives";
import { bufferOf } from "./band";
import { biquad, keep, noiseFrom, TONE_RATE } from "./samples";
import type { MotorState } from "./types";

/**
 * The buggy's motor: an air-cooled flat four, heard more than anything else
 * in the game. Each bang down the pipe is worked out as a sample, four
 * uneven ones to a turn, at three speeds that fade into each other, so it
 * burbles like an engine and never buzzes like an oscillator.
 */

/** Bangs a second in the three loops, and the ends of the range. */
const LOOPS = [27, 52, 92] as const;
export const IDLE = 26;
export const REDLINE = 118;
const TURNS = 14;

/** Where each gear runs out of breath, in pace. */
const GEARS = [0.27, 0.55, 0.88, 1.6] as const;

/** The gear for a pace: up at the top of one, down well below it. */
export function gearFor(pace: number, gear: number): number {
  let next = gear;
  while (next < GEARS.length - 1 && pace > GEARS[next]) next += 1;
  while (next > 0 && pace < GEARS[next - 1] * 0.82) next -= 1;
  return next;
}

/** Bangs a second: up through each gear, back a bit at the change. */
export function bangsFor(
  pace: number,
  gear: number,
  isAir: boolean,
  isTurbo: boolean
): number {
  if (pace < 0.03 && !isAir) return IDLE;
  const top = gear === GEARS.length - 1 ? 1.25 : GEARS[gear];
  let bangs = 33 + 50 * Math.min(1.12, pace / top);
  if (isTurbo) bangs *= 1.09;
  // Nothing to push against: up she goes.
  if (isAir) bangs = bangs * 1.25 + 14;
  return Math.min(REDLINE, bangs);
}

/** A loop of exhaust, seamless: it is run round twice and the second kept. */
export function renderExhaust(perSecond: number): Float32Array {
  const rate = TONE_RATE;
  const gap = Math.round(rate / perSecond);
  const length = gap * 4 * TURNS;
  const random = noiseFrom(perSecond * 101);
  const hits = new Float32Array(length);
  const strength = [1, 0.52, 0.84, 0.42];
  const early = [0, 0.1, -0.05, 0.12];
  for (let bang = 0; bang < 4 * TURNS; bang += 1) {
    const size = strength[bang % 4] * (1 + 0.2 * random());
    const at = Math.round(
      gap * (bang + early[bang % 4] + 0.025 * random()) + length
    );
    // The bang, then gas tumbling after it.
    const push = Math.floor(rate * 0.0034);
    for (let n = 0; n < push; n += 1)
      hits[(at + n) % length] += size * Math.sin((Math.PI * n) / push) * 1.5;
    for (let n = 0; n < rate * 0.02; n += 1)
      hits[(at + push + n) % length] +=
        size * 0.34 * random() * Math.exp(-n / (rate * 0.006));
  }
  // A short, fat pipe with a tin can on the end.
  const pipes = [
    [biquad("band", 88, 1.2, rate), 0.7],
    [biquad("band", 176, 1.8, rate), 1.3],
    [biquad("band", 318, 2.4, rate), 2],
    [biquad("band", 560, 2, rate), 1.7],
    [biquad("band", 1050, 1.6, rate), 0.6],
  ] as const;
  const out = new Float32Array(length);
  for (let n = 0; n < length * 2; n += 1) {
    let v = 0;
    for (const [pipe, level] of pipes) v += level * pipe(hits[n % length]);
    out[n % length] = Math.tanh(v * 1.7);
  }
  let energy = 0;
  for (const v of out) energy += v * v;
  const scale = 0.2 / Math.sqrt(energy / length);
  for (let n = 0; n < length; n += 1) out[n] *= scale;
  return out;
}

/** Loose tappets: what a cheap engine has instead of power. */
export function renderTappets(): Float32Array {
  const rate = TONE_RATE;
  const gap = Math.round(rate / LOOPS[1]);
  const length = gap * 4 * TURNS;
  const random = noiseFrom(77);
  const out = new Float32Array(length);
  for (let hit = 0; hit < 4 * TURNS; hit += 1) {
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

/** What each ground sounds like under four fat tyres. */
const GROUND: Record<
  string,
  { freq: number; q: number; roll: number; slide: number }
> = {
  sand: { freq: 950, q: 0.6, roll: 0.05, slide: 0.2 },
  ice: { freq: 3900, q: 2.6, roll: 0.03, slide: 0.26 },
  rock: { freq: 430, q: 0.9, roll: 0.13, slide: 0.3 },
  wet: { freq: 2100, q: 0.5, roll: 0.1, slide: 0.2 },
};

export interface Motor {
  set: (state: MotorState | null, now: number) => void;
  stop: (now: number) => void;
}

export function createMotor(engine: VoiceEngine, out: AudioNode): Motor {
  const { ctx } = engine;
  const made: AudioNode[] = [];
  const sources: AudioBufferSourceNode[] = [];
  const gain = (value: number, to: AudioNode) => {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(to);
    made.push(node);
    return node;
  };
  const loop = (buffer: AudioBuffer, to: AudioNode) => {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(to);
    source.start(0, buffer.duration * 0.3);
    sources.push(source);
    return source;
  };
  const filter = (type: BiquadFilterType, freq: number, q: number) => {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = freq;
    node.Q.value = q;
    made.push(node);
    return node;
  };

  const all = gain(0, out);
  const throat = filter("lowpass", 700, 0.6);
  throat.connect(all);
  const thin = filter("highpass", 90, 0.6);
  thin.connect(throat);
  const exhaust = LOOPS.map((perSecond) => {
    const level = gain(0, thin);
    const data = keep(`exhaust${perSecond}`, () => renderExhaust(perSecond));
    return {
      perSecond,
      level,
      source: loop(bufferOf(ctx, data, TONE_RATE), level),
    };
  });
  // Half speed under it all: the deep lope of an engine worth having.
  const deepLevel = gain(0, thin);
  const deep = loop(
    bufferOf(
      ctx,
      keep(`exhaust${LOOPS[1]}`, () => renderExhaust(LOOPS[1])),
      TONE_RATE
    ),
    deepLevel
  );
  const tinLevel = gain(0, all);
  const tin = loop(
    bufferOf(ctx, keep("tappets", renderTappets), TONE_RATE),
    tinLevel
  );
  const tyreLevel = gain(0, out);
  const tyre = filter("bandpass", 900, 0.6);
  tyre.connect(tyreLevel);
  loop(engine.white, tyre);

  let gear = 0;
  let lastPace = 0;
  let load = 0;
  let changedAt = -1;
  let idleSince = -1;

  return {
    set(state, now) {
      const to = (param: AudioParam, value: number, tau: number) =>
        param.setTargetAtTime(value, now, tau);
      if (!state) {
        to(all.gain, 0, 0.15);
        to(tyreLevel.gain, 0, 0.1);
        idleSince = -1;
        return;
      }
      const pace = Math.min(1.5, Math.max(0, state.pace));
      const part = Math.min(4, Math.max(0, state.engine)) / 4;
      const was = gear;
      gear = gearFor(pace, gear);
      if (gear > was) changedAt = now;
      const isChanging = changedAt >= 0 && now - changedAt < 0.13;
      const gained = pace - lastPace;
      lastPace = pace;
      const push = state.isTurbo ? 1 : gained > 0.004 ? 0.85 : pace * 0.42;
      load += ((isChanging ? 0.1 : push) - load) * 0.4;
      // No engine holds one note: sand drags, a foot shifts.
      const wander =
        1 +
        0.022 * Math.sin(now * 1.7) +
        0.016 * Math.sin(now * 4.3 + 1) +
        0.012 * Math.sin(now * 0.61);
      const bangs = bangsFor(pace, gear, state.isAir, state.isTurbo) * wander;
      const tau = state.isAir ? 0.11 : 0.075;
      const x = Math.log(bangs);
      exhaust.forEach(({ perSecond, level, source }, i) => {
        to(source.playbackRate, bangs / perSecond, tau);
        // Each fades out as its neighbour comes in.
        const here = Math.log(perSecond);
        const side = x < here ? LOOPS[i - 1] : LOOPS[i + 1];
        const away = side ? (x - here) / (Math.log(side) - here) : 0;
        to(level.gain, Math.cos(Math.min(1, away) * (Math.PI / 2)), tau);
      });
      to(deep.playbackRate, bangs / 2 / LOOPS[1], tau);
      to(deepLevel.gain, 0.2 + 0.75 * part, 0.2);
      to(tin.playbackRate, bangs / LOOPS[1], tau);
      to(tinLevel.gain, 0.09 * (1 - part), 0.2);
      to(
        throat.frequency,
        520 + 480 * pace + 950 * load + (state.isAir ? 500 : 0),
        0.09
      );
      // Ticking over for a while, she settles down and lets you listen.
      const isIdle = pace < 0.03 && !state.isAir;
      if (!isIdle) idleSince = -1;
      else if (idleSince < 0) idleSince = now;
      const rest = isIdle && now - idleSince > 4 ? 0.5 : 1;
      const level =
        (0.34 + 0.16 * Math.min(1, pace) + 0.24 * load) *
        (isChanging ? 0.5 : 1) *
        (state.isAir ? 0.85 : 1) *
        rest;
      to(all.gain, level, isChanging ? 0.03 : 0.09);

      const ground = GROUND[state.ground] ?? GROUND.sand;
      to(tyre.frequency, ground.freq * (0.8 + 0.35 * pace), 0.12);
      to(tyre.Q, ground.q, 0.1);
      const slide = Math.min(1, Math.max(0, state.slide));
      const rolling =
        ground.roll * Math.min(1.2, pace) +
        ground.slide * slide +
        (state.isTurbo ? 0.1 : 0);
      to(tyreLevel.gain, state.isAir ? 0 : rolling, state.isAir ? 0.04 : 0.08);
    },
    stop(now) {
      all.gain.setTargetAtTime(0, now, 0.05);
      tyreLevel.gain.setTargetAtTime(0, now, 0.05);
      for (const source of sources) source.stop(now + 0.4);
      sources[0].onended = () => {
        for (const node of [...sources, ...made]) node.disconnect();
      };
    },
  };
}
