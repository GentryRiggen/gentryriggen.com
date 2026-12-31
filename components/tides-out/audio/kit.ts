import {
  disconnectOnEnd,
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";

/** What every noise in the game is made with. */

/** The key the band is in, so pearls and stars are in tune with it. */
export interface Key {
  tonic: number;
  isMinor: boolean;
}

/** Straight lines through evenly spaced values, `x` 0 to 1. */
export function along(values: readonly number[], x: number): number {
  const at = Math.min(0.9999, Math.max(0, x)) * (values.length - 1);
  const i = Math.floor(at);
  if (i + 1 >= values.length) return values[i];
  return values[i] + (values[i + 1] - values[i]) * (at - i);
}

function curve(seconds: number, f: (x: number) => number): Float32Array {
  const points = Math.max(8, Math.round(seconds * 90));
  return Float32Array.from({ length: points }, (_, n) => f(n / (points - 1)));
}

/** In quickly, out softly, level between. */
export const hold = (x: number) => Math.min(1, x * 16, (1 - x) * 7);
export const fall = (x: number) => Math.min(1, x * 40) * (1 - x) ** 1.8;

export interface Kit {
  /** A tone whose pitch (Hz) and loudness follow curves over 0 to 1. */
  bend: (
    at: number,
    seconds: number,
    pitch: (x: number) => number,
    gain: number,
    type?: OscillatorType,
    env?: (x: number) => number
  ) => void;
  note: (
    at: number,
    seconds: number,
    from: number,
    to: number,
    gain: number,
    type?: OscillatorType
  ) => void;
  /** Bright, wet noise sweeping from one pitch to another. */
  wet: (
    at: number,
    seconds: number,
    from: number,
    to: number,
    gain: number,
    chop?: number,
    q?: number
  ) => void;
  /** A thud, a rumble. */
  low: (at: number, seconds: number, freq: number, gain: number) => void;
  /** A throat: a buzz at a pitch, through a mouth that opens and shuts. */
  mouth: (
    at: number,
    seconds: number,
    pitch: readonly number[],
    shape: readonly (readonly [number, number])[],
    gain: number,
    rough?: number
  ) => void;
  /** Something struck: a bell, a hubcap. */
  ring: (at: number, seconds: number, freq: number, gain: number) => void;
  /** A crowd, or water: held noise with a mouth's shape. */
  crowd: (
    at: number,
    seconds: number,
    from: number,
    to: number,
    gain: number
  ) => void;
}

export function kitOf(e: VoiceEngine, size: number): Kit {
  const { ctx, bus } = e;
  const t = ctx.currentTime + 0.01;
  const kit: Kit = {
    bend(at, seconds, pitch, gain, type = "sine", env = hold) {
      const osc = ctx.createOscillator();
      osc.type = type;
      const level = ctx.createGain();
      level.gain.value = 0;
      osc.frequency.setValueCurveAtTime(curve(seconds, pitch), t + at, seconds);
      level.gain.setValueCurveAtTime(
        curve(seconds, (x) => size * gain * env(x)),
        t + at,
        seconds
      );
      osc.connect(level).connect(bus);
      osc.start(t + at);
      osc.stop(t + at + seconds);
      disconnectOnEnd(osc, [osc, level]);
    },
    note: (at, duration, freq, freqEnd, gain, type = "sine") =>
      tone(e, {
        type,
        start: t + at,
        duration,
        freq,
        freqEnd,
        gain: size * gain,
        attack: 0.006,
      }),
    wet: (at, duration, freq, freqEnd, gain, chop, q = 0.9) =>
      void noise(e, {
        buffer: e.white,
        start: t + at,
        duration,
        filter: "bandpass",
        freq,
        freqEnd,
        q,
        gain: size * gain,
        attack: 0.01,
        ...(chop ? { chop } : {}),
      }),
    low: (at, duration, freq, gain) =>
      void noise(e, {
        buffer: e.brown,
        start: t + at,
        duration,
        filter: "lowpass",
        freq,
        gain: size * gain,
        attack: 0.006,
      }),
    mouth(at, seconds, pitch, shape, gain, rough = 0.03) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueCurveAtTime(
        curve(
          seconds,
          (x) => along(pitch, x) * (1 + rough * (Math.random() * 2 - 1))
        ),
        t + at,
        seconds
      );
      const level = ctx.createGain();
      level.gain.value = 0;
      level.gain.setValueCurveAtTime(
        curve(
          seconds,
          (x) => size * gain * hold(x) * (1 - 2 * rough * Math.random())
        ),
        t + at,
        seconds
      );
      const nodes: AudioNode[] = [osc, level];
      [0, 1].forEach((i) => {
        const f = ctx.createBiquadFilter();
        f.type = "bandpass";
        f.Q.value = i ? 5 : 3.2;
        f.frequency.setValueCurveAtTime(
          curve(seconds, (x) =>
            along(
              shape.map((s) => s[i]),
              x
            )
          ),
          t + at,
          seconds
        );
        osc.connect(f).connect(level);
        nodes.push(f);
      });
      level.connect(bus);
      osc.start(t + at);
      osc.stop(t + at + seconds);
      disconnectOnEnd(osc, nodes);
    },
    ring(at, seconds, freq, gain) {
      kit.note(at, seconds, freq, freq, gain, "triangle");
      kit.note(at, seconds * 0.6, freq * 2.76, freq * 2.76, gain * 0.35);
    },
    crowd(at, seconds, from, to, gain) {
      const source = ctx.createBufferSource();
      source.buffer = e.white;
      source.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.Q.value = 1.6;
      f.frequency.setValueCurveAtTime(
        curve(seconds, (x) => along([from, to, to * 0.92], x)),
        t + at,
        seconds
      );
      const level = ctx.createGain();
      level.gain.value = 0;
      level.gain.setValueCurveAtTime(
        curve(seconds, (x) => size * gain * Math.min(1, x * 7, (1 - x) * 1.6)),
        t + at,
        seconds
      );
      source.connect(f).connect(level).connect(bus);
      source.start(t + at, Math.random() * 2);
      source.stop(t + at + seconds);
      disconnectOnEnd(source, [source, f, level]);
    },
  };
  return kit;
}

const PENTA = { major: [0, 2, 4, 7, 9], minor: [0, 3, 5, 7, 10] };

/** The nth step of a five-note ladder above E5 or so, Hz; it tops out. */
export function rungOf(key: Key, n: number, from = 76): number {
  const scale = key.isMinor ? PENTA.minor : PENTA.major;
  const step = Math.min(Math.max(0, Math.floor(n)), 14);
  const base = from + ((((key.tonic - from) % 12) + 12) % 12);
  const midi = base - 12 + scale[step % 5] + 12 * Math.floor(step / 5);
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Springs under the seat: eek-a-eek. */
export function squeaks(k: Kit, at: number, times: number, gain: number) {
  for (let i = 0; i < times; i += 1) {
    const high = 900 + 260 * Math.random();
    k.bend(
      at + i * 0.15,
      0.11,
      (x) => high * (1 + 0.45 * Math.sin(Math.PI * x) * (i % 2 ? -0.6 : 1)),
      gain * 0.75 ** i,
      "triangle"
    );
  }
}

/** Somewhere near a number: nothing sounds quite the same twice. */
export const about = (value: number, spread = 0.05): number =>
  value * (1 + spread * (Math.random() * 2 - 1));

const dealt = new Map<string, number>();

/** One of several versions, never the one heard last. */
export function another<T>(name: string, versions: readonly T[]): T {
  const last = dealt.get(name);
  let pick = Math.floor(
    Math.random() * (versions.length - (last === undefined ? 0 : 1))
  );
  if (last !== undefined && pick >= last) pick += 1;
  dealt.set(name, pick);
  return versions[pick];
}

export type Effect = (k: Kit, n: number, key: Key) => void;
