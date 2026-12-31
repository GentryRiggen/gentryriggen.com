import {
  buildNoise,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import { biquad, noiseFrom } from "../samples";

/**
 * Just enough of Web Audio to hear the game in a test: gains, filters,
 * oscillators and buffers, worked out a few samples at a time.
 */
const BLOCK = 32;
const RATE = 16000;
const NOTHING = new Float32Array(BLOCK);

type Ramp = "set" | "linear" | "exponential" | "target" | "curve";
interface Move {
  how: Ramp;
  at: number;
  value: number;
  tau: number;
  curve?: Float32Array;
  length: number;
}

class Param {
  private moves: Move[] = [];
  private from = {
    at: 0,
    value: 0,
    how: "set" as Ramp,
    move: null as Move | null,
  };
  inputs: Node[] = [];
  constructor(public value: number) {}

  private add(how: Ramp, value: number, at: number, more: Partial<Move> = {}) {
    if (!Number.isFinite(value) || !Number.isFinite(at))
      throw new Error("not a number");
    let i = this.moves.length;
    while (i > 0 && this.moves[i - 1].at > at) i -= 1;
    this.moves.splice(i, 0, { how, value, at, tau: 0, length: 0, ...more });
  }
  setValueAtTime = (v: number, at: number) => this.add("set", v, at);
  linearRampToValueAtTime = (v: number, at: number) =>
    this.add("linear", v, at);
  exponentialRampToValueAtTime = (v: number, at: number) =>
    this.add("exponential", v, at);
  setTargetAtTime = (v: number, at: number, tau: number) =>
    this.add("target", v, at, { tau });
  setValueCurveAtTime = (curve: Float32Array, at: number, length: number) =>
    this.add("curve", curve[curve.length - 1], at, { curve, length });
  cancelScheduledValues = (at: number) => {
    this.moves = this.moves.filter((m) => m.at < at);
  };

  private under(t: number): number {
    const { at, value, move } = this.from;
    if (move?.how === "target")
      return move.value + (value - move.value) * Math.exp((at - t) / move.tau);
    if (move?.curve && t < at + move.length) {
      const x = ((t - at) / move.length) * (move.curve.length - 1);
      const i = Math.floor(x);
      const next = move.curve[Math.min(i + 1, move.curve.length - 1)];
      return move.curve[i] + (next - move.curve[i]) * (x - i);
    }
    return move ? move.value : value;
  }

  /** The value at a time; times only go forward. */
  now(t: number): number {
    if (!this.from.move) this.from.value = this.value;
    while (this.moves.length && this.moves[0].at <= t) {
      const move = this.moves.shift()!;
      this.from = {
        at: move.at,
        value: this.under(move.at),
        how: move.how,
        move,
      };
    }
    const next = this.moves[0];
    if (next?.how === "linear" || next?.how === "exponential") {
      const a = this.from.move ? this.under(this.from.at) : this.value;
      const x = (t - this.from.at) / (next.at - this.from.at);
      const start = this.from.move?.how === "set" ? this.from.move.value : a;
      return next.how === "linear"
        ? start + (next.value - start) * x
        : start * (next.value / start) ** x;
    }
    return this.under(t);
  }
}

abstract class Node {
  inputs: Node[] = [];
  private heardAt = -1;
  private heard = new Float32Array(BLOCK);
  constructor(protected ctx: Desk) {}
  connect<T extends Node | Param>(to: T): T {
    to.inputs.push(this);
    return to;
  }
  disconnect = () => this.ctx.forget(this);
  protected abstract make(
    mix: Float32Array,
    out: Float32Array,
    t: number
  ): void;
  /** Given nothing, does it give nothing? */
  protected isResting(t: number): boolean {
    return t >= 0;
  }
  pull(block: number, t: number): Float32Array {
    if (this.heardAt === block) return this.heard;
    this.heardAt = block;
    const mix = new Float32Array(BLOCK);
    let isSilent = true;
    for (const input of this.inputs) {
      const from = input.pull(block, t);
      if (from === NOTHING) continue;
      isSilent = false;
      for (let n = 0; n < BLOCK; n += 1) mix[n] += from[n];
    }
    this.heard = NOTHING;
    if (isSilent && this.isResting(t)) return this.heard;
    this.heard = new Float32Array(BLOCK);
    this.make(mix, this.heard, t);
    return this.heard;
  }
}

class Gain extends Node {
  gain = new Param(1);
  private last: number | null = null;
  protected isResting() {
    this.last = null;
    return true;
  }
  protected make(mix: Float32Array, out: Float32Array, t: number) {
    const to = this.gain.now(t);
    const from = this.last ?? to;
    this.last = to;
    for (let n = 0; n < BLOCK; n += 1)
      out[n] = mix[n] * (from + ((to - from) * n) / BLOCK);
  }
}

class Filter extends Node {
  type: BiquadFilterType = "lowpass";
  frequency = new Param(350);
  Q = new Param(1);
  private s = [0, 0, 0, 0];
  protected isResting() {
    return this.s.every((v) => Math.abs(v) < 1e-7);
  }
  protected make(mix: Float32Array, out: Float32Array, t: number) {
    const { sampleRate } = this.ctx;
    const f = Math.min(this.frequency.now(t), sampleRate * 0.49);
    const w = (2 * Math.PI * f) / sampleRate;
    const cos = Math.cos(w);
    const isBand = this.type === "bandpass";
    // Web Audio's low and high passes take their Q in decibels.
    const q = isBand ? this.Q.now(t) : 10 ** (this.Q.now(t) / 20);
    const alpha = Math.sin(w) / (2 * q);
    const edge = this.type === "lowpass" ? 1 - cos : 1 + cos;
    const b0 = isBand ? alpha : edge / 2;
    const b1 = isBand ? 0 : this.type === "lowpass" ? edge : -edge;
    const b2 = isBand ? -alpha : edge / 2;
    let [x1, x2, y1, y2] = this.s;
    for (let n = 0; n < BLOCK; n += 1) {
      const x = mix[n];
      const y =
        (b0 * x + b1 * x1 + b2 * x2 + 2 * cos * y1 - (1 - alpha) * y2) /
        (1 + alpha);
      x2 = x1;
      x1 = x;
      y2 = y1;
      y1 = y;
      out[n] = y;
    }
    this.s = [x1, x2, y1, y2];
  }
}

abstract class Source extends Node {
  onended: (() => void) | null = null;
  from = Infinity;
  until = Infinity;
  start(at = 0, offset = 0) {
    this.from = at;
    this.begin(offset);
    this.ctx.sources.push(this);
  }
  stop(at = 0) {
    this.until = at;
  }
  protected abstract begin(offset: number): void;
  protected isResting(t: number) {
    return t + BLOCK / this.ctx.sampleRate <= this.from || t >= this.until;
  }
}

class Oscillator extends Source {
  type: OscillatorType = "sine";
  frequency = new Param(440);
  detune = new Param(0);
  private phase = 0;
  protected begin() {}
  protected make(_: Float32Array, out: Float32Array, t: number) {
    const { sampleRate, block } = this.ctx;
    let cents = this.detune.now(t);
    for (const input of this.detune.inputs) cents += input.pull(block, t)[0];
    const step = (this.frequency.now(t) * 2 ** (cents / 1200)) / sampleRate;
    for (let n = 0; n < BLOCK; n += 1) {
      const at = t + n / sampleRate;
      if (at < this.from || at >= this.until) continue;
      const p = this.phase;
      out[n] =
        this.type === "sine"
          ? Math.sin(2 * Math.PI * p)
          : this.type === "square"
            ? p < 0.5
              ? 1
              : -1
            : this.type === "sawtooth"
              ? 2 * ((p + 0.5) % 1) - 1
              : 1 - 4 * Math.abs(((p + 0.75) % 1) - 0.5);
      this.phase = (p + step) % 1;
    }
  }
}

interface Samples {
  duration: number;
  length: number;
  sampleRate: number;
  getChannelData: () => Float32Array;
}

class Player extends Source {
  buffer: Samples | null = null;
  loop = false;
  playbackRate = new Param(1);
  private at = 0;
  protected begin(offset: number) {
    this.at = offset * this.buffer!.sampleRate;
  }
  protected make(_: Float32Array, out: Float32Array, t: number) {
    const { sampleRate } = this.ctx;
    const data = this.buffer!.getChannelData();
    const step =
      (this.playbackRate.now(t) * this.buffer!.sampleRate) / sampleRate;
    for (let n = 0; n < BLOCK; n += 1) {
      const at = t + n / sampleRate;
      if (at < this.from || at >= this.until) continue;
      const i = Math.floor(this.at);
      if (!this.loop && i >= data.length) return;
      const a = data[i % data.length];
      out[n] = a + (data[(i + 1) % data.length] - a) * (this.at - i);
      this.at = (this.at + step) % (this.loop ? data.length : Infinity);
    }
  }
}

/** A context that is played by hand. */
class Desk {
  sampleRate = RATE;
  block = 0;
  sources: Source[] = [];
  nodes: Node[] = [];
  get currentTime() {
    return (this.block * BLOCK) / this.sampleRate;
  }
  private keep = <T extends Node>(node: T): T => {
    this.nodes.push(node);
    return node;
  };
  createGain = () => this.keep(new Gain(this));
  createBiquadFilter = () => this.keep(new Filter(this));
  createOscillator = () => this.keep(new Oscillator(this));
  createBufferSource = () => this.keep(new Player(this));
  createBuffer = (_: number, length: number, sampleRate: number): Samples => {
    const data = new Float32Array(length);
    return {
      length,
      sampleRate,
      duration: length / sampleRate,
      getChannelData: () => data,
    };
  };
  forget(node: Node) {
    this.nodes = this.nodes.filter((other) => other !== node);
    for (const other of this.nodes)
      other.inputs = other.inputs.filter((input) => input !== node);
  }
  /** What comes out of a node for a while. */
  hear(from: Node, seconds: number): Float32Array {
    const blocks = Math.ceil((seconds * this.sampleRate) / BLOCK);
    const out = new Float32Array(blocks * BLOCK);
    for (let i = 0; i < blocks; i += 1) {
      const t = this.currentTime;
      out.set(from.pull(this.block, t), i * BLOCK);
      this.block += 1;
      for (const source of this.sources.filter((s) => s.until <= t)) {
        this.sources = this.sources.filter((s) => s !== source);
        source.onended?.();
      }
    }
    return out;
  }
}

/** An engine to hand the game, and an ear on it. */
export function listeningEngine() {
  const ctx = new Desk();
  const bus = ctx.createGain();
  const audio = ctx as unknown as AudioContext;
  const engine = {
    ctx: audio,
    bus: bus as unknown as GainNode,
    white: buildNoise(audio, false),
    brown: buildNoise(audio, true),
  } satisfies VoiceEngine;
  return { ctx, engine, hear: (seconds: number) => ctx.hear(bus, seconds) };
}

/** Chance that falls the same way every time. */
export function sameLuck(seed: number) {
  const next = noiseFrom(seed);
  return jest
    .spyOn(Math, "random")
    .mockImplementation(() => Math.min(0.999999, (next() + 1) / 2));
}

/** The loudest 400 ms, dB, as a small speaker plays it: little below 220 Hz. */
export function loudestOf(data: Float32Array, rate = RATE): number {
  const once = biquad("high", 220, 0.54, rate);
  const twice = biquad("high", 220, 1.31, rate);
  const size = Math.floor(rate * 0.1);
  const powers: number[] = [];
  for (let at = 0; at < data.length + 3 * size; at += size) {
    let sum = 0;
    for (let n = at; n < Math.min(at + size, data.length); n += 1)
      sum += twice(once(data[n])) ** 2;
    powers.push(sum / size);
  }
  let top = 0;
  for (let i = 0; i + 4 <= powers.length; i += 1)
    top = Math.max(
      top,
      (powers[i] + powers[i + 1] + powers[i + 2] + powers[i + 3]) / 4
    );
  return 10 * Math.log10(Math.max(top, 1e-12));
}
