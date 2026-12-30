import {
  disconnectOnEnd,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import type { SeaId } from "@/lib/tides-out/ids";
import { type Conductor, createConductor, type Cue } from "./conductor";
import {
  DRUM_RATE,
  DRUMS,
  type DrumName,
  hz,
  keep,
  renderDrum,
  renderSpring,
  renderVoice,
  rootOf,
  TOM_MIDI,
  TONE_RATE,
  type Voice,
} from "./samples";
import {
  barNotes,
  type Note,
  type Part,
  type Song,
  songBars,
  type Tag,
  tagBars,
} from "./score";

/** The mixing desk: amplifiers, the spring tank, and one fader for it all. */

/** How far ahead notes are handed to the audio clock. */
export const AHEAD_S = 0.4;
/** The music makes room while somebody talks. */
const UNDER_VOICE = 0.45;

/** The whole band beside the effects: about -20 LUFS on its own. */
const TRIM = 0.155;

const LEVEL: Record<Part, number> = {
  lead: 0.62,
  sig: 0.4,
  rhythm: 0.3,
  bass: 0.62,
  drums: 0.9,
  sea: 0.5,
  riser: 0.16,
};

const VOICE_LEVEL: Partial<Record<Voice, number>> = {
  twang: 1.15,
  glass: 1.05,
  slack: 1.1,
  organ: 0.62,
  sax: 0.8,
  trumpet: 0.82,
  theremin: 0.45,
  bells: 0.85,
};

const DRUM_LEVEL: Record<DrumName, number> = {
  kick: 0.78,
  snare: 0.6,
  brush: 0.4,
  rim: 0.3,
  hat: 0.22,
  ride: 0.26,
  crash: 0.4,
  tom: 0.55,
  tamb: 0.22,
  clap: 0.36,
  shaker: 0.2,
};

/** Pushes the peaks round, as a small valve amplifier does. */
export function drive(ctx: BaseAudioContext, amount: number): WaveShaperNode {
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(1025);
  const top = Math.tanh(amount);
  for (let n = 0; n < curve.length; n += 1)
    curve[n] = Math.tanh(((n - 512) / 512) * amount) / top;
  shaper.curve = curve;
  return shaper;
}

function filter(
  ctx: BaseAudioContext,
  type: BiquadFilterType,
  freq: number,
  q = 0.7,
  gain = 0
): BiquadFilterNode {
  const node = ctx.createBiquadFilter();
  node.type = type;
  node.frequency.value = freq;
  node.Q.value = q;
  node.gain.value = gain;
  return node;
}

function panner(ctx: BaseAudioContext, pan: number): AudioNode {
  if (typeof ctx.createStereoPanner !== "function") return ctx.createGain();
  const node = ctx.createStereoPanner();
  node.pan.value = pan;
  return node;
}

/** A buffer of worked-out samples. */
export function bufferOf(
  ctx: BaseAudioContext,
  data: Float32Array,
  rate: number
): AudioBuffer {
  const buffer = ctx.createBuffer(1, data.length, rate);
  buffer.getChannelData(0).set(data);
  return buffer;
}

type Take = Record<Part, GainNode>;

export interface Band {
  ctx: BaseAudioContext;
  conductor: Conductor;
  /** Hands over everything due soon. Call it often. */
  tick: (now: number) => void;
  /** Works out the sounds a sea needs, a few at each tick. */
  prepare: (sea: SeaId) => void;
  fade: (level: number, tau: number) => void;
  dip: (isTalking: boolean) => void;
  close: () => void;
}

const isDrum = (name: Note["voice"]): name is DrumName =>
  (DRUMS as readonly string[]).includes(name);

export function createBand(engine: VoiceEngine): Band {
  const { ctx } = engine;
  const made: AudioNode[] = [];
  const add = <T extends AudioNode>(node: T): T => {
    made.push(node);
    return node;
  };
  const gain = (value: number) => {
    const node = add(ctx.createGain());
    node.gain.value = value;
    return node;
  };

  const fader = gain(0);
  const trim = gain(TRIM);
  const under = gain(1);
  const glue = add(ctx.createDynamicsCompressor());
  glue.threshold.value = -14;
  glue.ratio.value = 2.5;
  glue.attack.value = 0.008;
  glue.release.value = 0.18;
  const floor = add(filter(ctx, "highpass", 42));
  glue
    .connect(floor)
    .connect(trim)
    .connect(fader)
    .connect(under)
    .connect(engine.bus);

  const spring = add(ctx.createConvolver());
  spring.normalize = false;
  const tank = ctx.createBuffer(
    2,
    keep(`spring0@${ctx.sampleRate}`, () => renderSpring(ctx.sampleRate, 0))
      .length,
    ctx.sampleRate
  );
  for (const side of [0, 1])
    tank
      .getChannelData(side)
      .set(
        keep(`spring${side}@${ctx.sampleRate}`, () =>
          renderSpring(ctx.sampleRate, side)
        )
      );
  spring.buffer = tank;
  const springOut = add(filter(ctx, "highpass", 230));
  spring.connect(springOut).connect(glue);

  /** An amplifier and its speaker: in, driven, shaped, out and to the tank. */
  const amp = (
    push: number,
    low: number,
    bite: readonly [number, number],
    high: number,
    pan: number,
    out: number,
    wet: number
  ): GainNode => {
    const input = gain(1);
    const valve = add(drive(ctx, push));
    const thin = add(filter(ctx, "highpass", low));
    const peak = add(filter(ctx, "peaking", bite[0], 0.9, bite[1]));
    const box = add(filter(ctx, "lowpass", high, 0.8));
    const level = gain(out);
    input.connect(valve).connect(thin).connect(peak).connect(box);
    box.connect(level);
    if (pan) level.connect(add(panner(ctx, pan))).connect(glue);
    else level.connect(glue);
    if (wet) level.connect(gain(wet)).connect(spring);
    return input;
  };

  const drums = gain(1);
  const punch = add(drive(ctx, 1.25));
  drums.connect(punch).connect(glue);
  punch.connect(gain(0.07)).connect(spring);
  const sea = gain(1);
  sea.connect(glue);
  const desk: Take = {
    lead: amp(1.9, 150, [2300, 4], 5200, 0.08, 0.42, 0.62),
    sig: amp(1.1, 160, [1700, 1.5], 6500, -0.22, 1.5, 0.35),
    rhythm: amp(1.6, 170, [1800, 3], 4200, -0.42, 1.5, 0.24),
    // Driven, so a phone hears the bass by its overtones.
    bass: amp(2.4, 50, [780, 5], 2400, 0, 0.62, 0),
    drums,
    sea,
    riser: sea,
  };

  const open = (): Take => {
    const take = {} as Take;
    for (const part of Object.keys(desk) as Part[]) {
      const node = ctx.createGain();
      node.gain.value = LEVEL[part];
      node.connect(desk[part]);
      take[part] = node;
    }
    return take;
  };
  let take = open();

  const buffers = new Map<string, AudioBuffer>();
  const bufferFor = (voice: Voice | DrumName, midi: number): AudioBuffer => {
    const key = isDrum(voice) ? voice : `${voice}${rootOf(midi)}`;
    let buffer = buffers.get(key);
    if (!buffer) {
      buffer = isDrum(voice)
        ? bufferOf(
            ctx,
            keep(key, () => renderDrum(voice)),
            DRUM_RATE
          )
        : bufferOf(
            ctx,
            keep(key, () => renderVoice(voice, rootOf(midi))),
            TONE_RATE
          );
      buffers.set(key, buffer);
    }
    return buffer;
  };

  /** Air, or water: a band of noise that swells and falls. */
  const wash = (note: Note, time: number, seconds: number, out: AudioNode) => {
    const isRiser = note.voice === "riser";
    const source = noiseAt(ctx, engine.white, time);
    const shape = filter(ctx, "bandpass", 400, isRiser ? 1.6 : 0.5);
    const env = ctx.createGain();
    const f = shape.frequency;
    const g = env.gain;
    const level = note.level;
    if (isRiser) {
      f.setValueAtTime(500 + 1200 * level, time);
      f.exponentialRampToValueAtTime(900 + 2600 * level, time + seconds);
      g.setValueAtTime(0, time);
      g.linearRampToValueAtTime(level, time + seconds * 0.9);
      g.linearRampToValueAtTime(0, time + seconds);
    } else {
      f.setValueAtTime(320, time);
      f.linearRampToValueAtTime(1100, time + seconds * 0.45);
      f.linearRampToValueAtTime(420, time + seconds);
      g.setValueAtTime(0, time);
      g.linearRampToValueAtTime(level, time + seconds * 0.45);
      g.setTargetAtTime(0, time + seconds * 0.45, seconds * 0.16);
    }
    source.connect(shape).connect(env).connect(out);
    source.stop(time + seconds);
    disconnectOnEnd(source, [source, shape, env]);
  };

  const sound = (note: Note, at: number, seconds: number) => {
    const { voice } = note;
    const out = take[note.part];
    if (voice === "swell" || voice === "riser") {
      wash(note, at, seconds, out);
      return;
    }
    const isHit = isDrum(voice);
    const buffer = bufferFor(voice, note.midi);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const level = ctx.createGain();
    const size =
      note.level * (isHit ? DRUM_LEVEL[voice] : (VOICE_LEVEL[voice] ?? 1));
    let end = at + buffer.duration;
    const g = level.gain;
    if (isHit) {
      g.value = size;
      if (voice === "tom")
        source.playbackRate.value = hz(note.midi) / hz(TOM_MIDI);
    } else {
      const rate = hz(note.midi) / hz(rootOf(note.midi));
      const speed = source.playbackRate;
      const bend = note.slide ? 2 ** (note.slide / 12) : 1;
      if (note.isShaken && seconds > 0.25) {
        speed.setValueCurveAtTime(
          shaken(rate, bend, seconds),
          at,
          seconds * 0.98
        );
      } else if (note.slide) {
        speed.setValueAtTime(rate * bend, at);
        speed.exponentialRampToValueAtTime(rate, at + 0.07);
      } else speed.value = rate;
      const isPicked = !HELD.has(voice);
      const release = isPicked ? 0.045 : 0.05;
      g.setValueAtTime(size, at);
      const off = Math.min(end, at + seconds * (isPicked ? 1 : 0.94));
      g.setTargetAtTime(0, off, release);
      end = Math.min(end, off + release * 7);
    }
    source.connect(level);
    const nodes: AudioNode[] = [source, level];
    if (note.pan) {
      const place = panner(ctx, note.pan);
      level.connect(place).connect(out);
      nodes.push(place);
    } else level.connect(out);
    source.start(at);
    source.stop(end);
    disconnectOnEnd(source, nodes);
  };

  const cut = (time: number, fade: number) => {
    const old = take;
    take = open();
    for (const part of Object.keys(old) as Part[]) {
      const g = old[part].gain;
      g.setValueAtTime(LEVEL[part], time);
      g.linearRampToValueAtTime(0, time + fade);
    }
    const later = (time + fade - ctx.currentTime + 3) * 1000;
    setTimeout(() => {
      for (const part of Object.keys(old) as Part[]) old[part].disconnect();
    }, later);
  };

  const conductor = createConductor();
  const perform = (cue: Cue, now: number) => {
    if (cue.type === "cut") cut(Math.max(now, cue.time), cue.fade);
    else sound(cue.note, Math.max(now, cue.time), cue.seconds);
  };

  let work: (readonly [Voice | DrumName, number])[] = [];
  return {
    ctx,
    conductor,
    tick(now) {
      for (const cue of conductor.take(now, now + AHEAD_S)) perform(cue, now);
      const next = work.shift();
      if (next) bufferFor(...next);
    },
    prepare(seaId) {
      work = soundsOf(seaId).filter(
        ([voice, midi]) => !buffers.has(isDrum(voice) ? voice : voice + midi)
      );
    },
    fade: (level, tau) =>
      fader.gain.setTargetAtTime(level, ctx.currentTime, tau),
    dip: (isTalking) =>
      under.gain.setTargetAtTime(
        isTalking ? UNDER_VOICE : 1,
        ctx.currentTime,
        isTalking ? 0.08 : 0.4
      ),
    close() {
      for (const node of made) node.disconnect();
      for (const node of Object.values(take)) node.disconnect();
    },
  };
}

/** Voices that hold as long as they are asked to. */
const HELD: ReadonlySet<Note["voice"]> = new Set([
  "sax",
  "organ",
  "trumpet",
  "theremin",
]);

function noiseAt(ctx: BaseAudioContext, buffer: AudioBuffer, at: number) {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.start(at, Math.random() * 2);
  return source;
}

/** The whammy bar: into the note, then a shake that comes in late. */
function shaken(rate: number, bend: number, seconds: number): Float32Array {
  const points = Math.max(12, Math.round(seconds * 48));
  const curve = new Float32Array(points);
  for (let n = 0; n < points; n += 1) {
    const t = (n / (points - 1)) * seconds;
    const into = 1 + (bend - 1) * Math.max(0, 1 - t / 0.08);
    const depth = 0.013 * Math.min(1, Math.max(0, (t - 0.12) / 0.3));
    curve[n] = rate * into * (1 + depth * Math.sin(2 * Math.PI * 5.4 * t));
  }
  return curve;
}

const wanted = new Map<
  SeaId,
  readonly (readonly [Voice | DrumName, number])[]
>();

/** Every sample a sea's music asks for, those it needs first at the front. */
export function soundsOf(sea: SeaId) {
  let list = wanted.get(sea);
  if (!list) {
    const seen = new Map<string, readonly [Voice | DrumName, number]>();
    const look = (notes: readonly Note[]) => {
      for (const { voice, midi } of notes) {
        if (voice === "swell" || voice === "riser") continue;
        const root = isDrum(voice) ? 0 : rootOf(midi);
        seen.set(voice + root, [voice, root]);
      }
    };
    const songs: [Song, number][] = [
      ["title", 12],
      ["drain", 8],
      ["free", 32],
      ["job", songBars(sea)],
      ["hurry", songBars(sea)],
      ["garage", 20],
    ];
    for (const [song, bars] of songs)
      for (let bar = 0; bar < bars; bar += 1) look(barNotes(sea, song, bar));
    for (const kind of ["win", "nearly"] as Tag[])
      for (const bar of tagBars(sea, kind)) look(bar);
    list = [...seen.values()];
    wanted.set(sea, list);
  }
  return list;
}
