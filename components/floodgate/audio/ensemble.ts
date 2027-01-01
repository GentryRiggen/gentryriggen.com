import {
  disconnectOnEnd,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import { hz, rootOf } from "@/components/tides-out/audio/samples";
import { luckOf } from "./dsp";
import {
  type Drum,
  HELD,
  isDrum,
  renderHit,
  renderTone,
  type Voice,
} from "./instruments";

/** Plays one note of one instrument, and keeps what was worked out for it. */

export const LEVEL: Record<Voice | Drum, number> = {
  piano: 0.95,
  harp: 0.7,
  guitar: 0.85,
  marimba: 0.85,
  kalimba: 0.8,
  pizz: 0.95,
  bass: 0.95,
  horn: 0.62,
  whistle: 0.5,
  strings: 0.6,
  pad: 0.42,
  kick: 0.7,
  tom: 0.62,
  brush: 0.34,
  shaker: 0.17,
  rim: 0.2,
  tamb: 0.16,
  snare: 0.34,
  crash: 0.24,
  big: 0.95,
  swell: 0.3,
};

/** Once a visit: a buffer outlives the context iOS throws away. */
const buffers = new Map<string, AudioBuffer>();

/** What `make` works out, as a buffer, made the first time it is wanted. */
export function kept(
  ctx: BaseAudioContext,
  key: string,
  make: () => { data: readonly Float32Array[]; rate: number }
): AudioBuffer {
  let buffer = buffers.get(key);
  if (!buffer) {
    const { data, rate } = make();
    buffer = ctx.createBuffer(data.length, data[0].length, rate);
    for (let side = 0; side < data.length; side += 1)
      buffer.getChannelData(side).set(data[side]);
    buffers.set(key, buffer);
  }
  return buffer;
}
export const isKept = (key: string): boolean => buffers.has(key);

const TOM_MIDI = 45;
export const keyOfSound = (voice: Voice | Drum, midi: number): string =>
  isDrum(voice) ? `drum:${voice}` : `tone:${voice}${rootOf(midi)}`;

export function bufferFor(
  ctx: BaseAudioContext,
  voice: Voice | Drum,
  midi: number
): AudioBuffer {
  return kept(ctx, keyOfSound(voice, midi), () => {
    const { data, rate } = isDrum(voice)
      ? renderHit(voice)
      : renderTone(voice, rootOf(midi));
    return { data: [data], rate };
  });
}

export function panned(ctx: BaseAudioContext, pan: number): AudioNode {
  if (typeof ctx.createStereoPanner !== "function") return ctx.createGain();
  const node = ctx.createStereoPanner();
  node.pan.value = pan;
  return node;
}

/** Notes start here, last this long, and go to `out`. */
export function sound(
  ctx: BaseAudioContext,
  out: AudioNode,
  note: { voice: Voice | Drum; midi: number; level: number; pan?: number },
  at: number,
  seconds: number
) {
  const { voice, midi } = note;
  const buffer = bufferFor(ctx, voice, midi);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const level = ctx.createGain();
  const size = note.level * LEVEL[voice];
  let speed = 1;
  if (voice === "tom") speed = hz(midi) / hz(TOM_MIDI);
  else if (!isDrum(voice)) speed = hz(midi) / hz(rootOf(midi));
  source.playbackRate.value = speed;
  level.gain.setValueAtTime(size, at);
  let end = at + buffer.duration / speed;
  if (!isDrum(voice)) {
    const off = Math.min(end, at + seconds);
    const tau = voice === "pad" ? 0.28 : HELD.has(voice) ? 0.06 : 0.09;
    level.gain.setTargetAtTime(0, off, tau);
    end = Math.min(end, off + tau * 7);
  }
  source.connect(level);
  const nodes: AudioNode[] = [source, level];
  if (note.pan) {
    const place = panned(ctx, note.pan);
    level.connect(place).connect(out);
    nodes.push(place);
  } else level.connect(out);
  source.start(at);
  source.stop(end);
  disconnectOnEnd(source, nodes);
}

/** A hall made of wood: early steps, then a tail that darkens as it goes. */
export function createHall(engine: VoiceEngine): ConvolverNode {
  const { ctx } = engine;
  const hall = ctx.createConvolver();
  hall.normalize = false;
  hall.buffer = kept(ctx, "hall", () => {
    const rate = ctx.sampleRate;
    const data = [0, 1].map((side) => {
      const luck = luckOf(500 + side);
      const out = new Float32Array(Math.floor(1.7 * rate));
      let low = 0;
      let energy = 0;
      for (let n = 0; n < out.length; n += 1) {
        const t = n / rate;
        const open =
          1 -
          Math.exp((-2 * Math.PI * (900 + 4200 * Math.exp(-t / 0.35))) / rate);
        low += (luck() * 2 - 1 - low) * open;
        out[n] =
          low *
          Math.min(1, t / 0.012) *
          Math.exp(-t / 0.36) *
          (1 - n / out.length);
      }
      for (let i = 0; i < 7; i += 1)
        out[Math.floor((0.008 + 0.055 * luck()) * rate)] +=
          (luck() - 0.5) * 1.2;
      for (const v of out) energy += v * v;
      const scale = 1 / Math.sqrt(energy);
      return out.map((v) => v * scale);
    });
    return { data, rate };
  });
  return hall;
}
