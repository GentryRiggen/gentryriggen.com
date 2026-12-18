import {
  disconnectOnEnd,
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import {
  createConductor,
  type Layer,
  type Performance,
  type ScoreSetting,
} from "./conductor";
import type { ScoreNote } from "./score";
import { onScoreCue } from "./scoreCues";

export type { ScoreSetting } from "./conductor";

/** How far ahead notes are handed to the audio clock. */
const AHEAD_S = 0.3;
const TICK_MS = 60;
/** A gap this long between ticks means the page was away. */
const AWAY_MS = 1500;

/** How far the score dips under a commander's voice (0.45.0). */
export const UNDER_VOICE = 0.55;
/** And the voice's own band carved out of it, in dB (0.64.0). */
export const VOICE_CARVE_DB = -7;
/** Quick to make room, slow to come back. */
const DIP_S = 0.07;
const RETURN_S = 0.45;
/** Their turn: the top of the music closes to here. */
export const DARK_HZ = 3400;
const OPEN_HZ = 18000;

/** The buses an instrument can play into. */
interface Inputs {
  /** Straight to the mix: drums. */
  dry: GainNode;
  /** Through the echo and the hall, and it ducks under the kick. */
  wet: GainNode;
  /** Ducked, driven, with a little hall: the bass. */
  low: GainNode;
  /** Mostly hall: far off (the anvil, the Quiet). */
  far: GainNode;
  /** The organ's breathing filter, then wet. */
  pad: GainNode;
  /** Driven hard, then wet: the Rattlers. */
  grit: GainNode;
}

/** A note still ringing, that a landing can let go of. */
interface Ringing {
  release: GainNode;
  end: number;
}

/** The score's own mixing desk. */
export interface ScoreDesk {
  ctx: BaseAudioContext;
  layers: Record<Layer, Inputs>;
  /** The whole score: up from nothing on a start, down on a stop. */
  fader: GainNode;
  /** Makes room for a voice, or takes it back (now, or at `t`). */
  dip: (isTalking: boolean, t?: number) => void;
  /** Pushes the wet and low buses down for a moment: the pump. */
  pump: (t: number) => void;
  /** Their turn (dark) or yours. */
  darken: (isDark: boolean, t: number) => void;
  setLevel: (layer: Layer, value: number, t: number, tau: number) => void;
  /** Lets go of everything still ringing at `t`, over `fade` seconds. */
  release: (t: number, fade: number) => void;
  ringing: Ringing[];
  noise: { white: AudioBuffer; brown: AudioBuffer };
  disconnect: () => void;
}

/**
 * A hall, as fading noise (made once per desk): a short gap, a few early
 * walls, then a tail that gets duller as it dies, like stone. Each side
 * its own, so it is wide.
 */
function hall(ctx: BaseAudioContext): AudioBuffer {
  const seconds = 2.6;
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const buffer = ctx.createBuffer(2, length, rate);
  const gap = Math.floor(rate * 0.018);
  for (let c = 0; c < 2; c += 1) {
    const data = buffer.getChannelData(c);
    let soft = 0;
    for (let n = gap; n < length; n += 1) {
      const age = (n - gap) / (length - gap);
      // Duller as it dies.
      const dull = 0.55 - 0.45 * age;
      soft += (Math.random() * 2 - 1 - soft) * dull;
      data[n] = soft * (1 - age) ** 2.6;
    }
    for (const [ms, size] of [
      [11 + c * 6, 0.7],
      [23 - c * 4, 0.5],
      [37 + c * 9, 0.4],
    ] as const) {
      const at = gap + Math.floor((rate * ms) / 1000);
      data[at] += size * (c ? -1 : 1);
    }
  }
  return buffer;
}

/** Warm, then rough: pushes what goes through it, rounding the peaks. */
function drive(ctx: BaseAudioContext, amount: number): WaveShaperNode {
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

/** Left to right; a plain pass-through where panning isn't there. */
function panner(ctx: BaseAudioContext, pan: number): AudioNode {
  if (typeof ctx.createStereoPanner !== "function") return ctx.createGain();
  const node = ctx.createStereoPanner();
  node.pan.value = Math.max(-1, Math.min(1, pan));
  return node;
}

/** Builds the desk on an engine's bus. */
export function createDesk(engine: VoiceEngine): ScoreDesk {
  const { ctx, bus } = engine;
  const made: AudioNode[] = [];
  const keep = <T extends AudioNode>(node: T): T => {
    made.push(node);
    return node;
  };
  const gain = (value = 1) => {
    const node = keep(ctx.createGain());
    node.gain.value = value;
    return node;
  };

  // The end of the chain: shaped, then held together, then the faders.
  const glue = keep(ctx.createDynamicsCompressor());
  glue.threshold.value = -16;
  glue.ratio.value = 3;
  glue.attack.value = 0.006;
  glue.release.value = 0.2;
  // No rumble, less mud where the voices sit, a softer top for long
  // sessions.
  const rumble = keep(filter(ctx, "highpass", 32));
  const mud = keep(filter(ctx, "peaking", 300, 0.9, -3));
  const air = keep(filter(ctx, "highshelf", 6500, 0.7, -3));
  const turn = keep(filter(ctx, "lowpass", OPEN_HZ, 0.5));
  const carve = keep(filter(ctx, "peaking", 1900, 0.8, 0));
  const limit = keep(ctx.createDynamicsCompressor());
  limit.threshold.value = -4;
  limit.knee.value = 0;
  limit.ratio.value = 20;
  limit.attack.value = 0.002;
  limit.release.value = 0.12;
  const fader = gain(0.0001);
  const under = gain(1);
  glue.connect(rumble);
  rumble.connect(mud).connect(air).connect(turn).connect(carve);
  carve.connect(limit).connect(fader).connect(under).connect(bus);

  // The shared rooms.
  const pumped = gain();
  const lowPumped = gain();
  pumped.connect(glue);
  const growl = keep(drive(ctx, 2.6));
  const growlOut = gain(0.55);
  lowPumped.connect(growl).connect(growlOut).connect(glue);

  const echo = keep(ctx.createDelay(1));
  echo.delayTime.value = (60 / 80 / 4) * 3;
  const again = gain(0.34);
  const echoOut = gain(0.26);
  const dull = keep(filter(ctx, "lowpass", 2200));
  const echoIn = gain();
  echoIn.connect(echo).connect(dull).connect(again).connect(echo);
  dull.connect(echoOut).connect(glue);
  pumped.connect(echoIn);

  const room = keep(ctx.createConvolver());
  room.buffer = hall(ctx);
  const roomOut = gain(0.5);
  room.connect(roomOut).connect(glue);
  const roomSend = gain(1);
  pumped.connect(roomSend).connect(room);
  const lowRoom = gain(0.12);
  lowPumped.connect(lowRoom).connect(room);

  const dryBus = gain();
  const punch = keep(drive(ctx, 1.9));
  dryBus.connect(punch).connect(glue);

  // Far off: a little direct, the rest in the hall.
  const farBus = gain();
  const farDirect = gain(0.35);
  const farSend = gain(1.3);
  farBus.connect(farDirect).connect(glue);
  farBus.connect(farSend).connect(room);

  // The organ breathes: one slow filter for every pipe.
  const padBus = gain();
  const breath = keep(filter(ctx, "lowpass", 800, 0.6));
  const lfo = keep(ctx.createOscillator());
  lfo.frequency.value = 0.07;
  const lfoDepth = gain(300);
  lfo.connect(lfoDepth).connect(breath.frequency);
  lfo.start();
  padBus.connect(breath).connect(pumped);

  const gritBus = gain();
  const grit = keep(drive(ctx, 4));
  const gritOut = gain(0.4);
  gritBus.connect(grit).connect(gritOut).connect(pumped);

  const layer = (): Inputs => {
    const inputs: Inputs = {
      dry: gain(),
      wet: gain(),
      low: gain(),
      far: gain(),
      pad: gain(),
      grit: gain(),
    };
    inputs.dry.connect(dryBus);
    inputs.wet.connect(pumped);
    inputs.low.connect(lowPumped);
    inputs.far.connect(farBus);
    inputs.pad.connect(padBus);
    inputs.grit.connect(gritBus);
    return inputs;
  };
  const layers: Record<Layer, Inputs> = { bed: layer(), cue: layer() };

  const ringing: Ringing[] = [];
  const desk: ScoreDesk = {
    ctx,
    layers,
    fader,
    ringing,
    noise: { white: engine.white, brown: engine.brown },
    dip: (isTalking, now = ctx.currentTime) => {
      const tau = isTalking ? DIP_S : RETURN_S;
      under.gain.setTargetAtTime(isTalking ? UNDER_VOICE : 1, now, tau);
      carve.gain.setTargetAtTime(isTalking ? VOICE_CARVE_DB : 0, now, tau);
    },
    pump: (t) => {
      for (const [node, depth] of [
        [pumped, 0.45],
        [lowPumped, 0.3],
      ] as const) {
        // Two smooth moves, each from wherever the last left it: a step
        // here would click on every kick.
        node.gain.setTargetAtTime(depth, t, 0.003);
        node.gain.setTargetAtTime(1, t + 0.015, 0.12);
      }
    },
    darken: (isDark, t) =>
      turn.frequency.setTargetAtTime(isDark ? DARK_HZ : OPEN_HZ, t, 0.3),
    setLevel: (which, value, t, tau) => {
      for (const node of Object.values(layers[which]) as GainNode[]) {
        node.gain.cancelScheduledValues(t);
        node.gain.setTargetAtTime(value, t, tau);
      }
    },
    release: (t, fade) => {
      for (const note of ringing)
        if (note.end > t) {
          note.release.gain.setValueAtTime(1, t);
          note.release.gain.linearRampToValueAtTime(0, t + fade);
          note.end = t + fade;
        }
    },
    disconnect: () => {
      lfo.stop();
      for (const node of made) node.disconnect();
    },
  };
  return desk;
}

interface VoiceOptions {
  start: number;
  /** How long it holds before letting go. */
  duration: number;
  attack: number;
  release: number;
  /** Peak level. */
  gain: number;
  /** Falls to this share of `gain` over `decay` seconds (1: an organ). */
  sustain?: number;
  decay?: number;
  pan?: number;
  /** Cents of vibrato, coming in slowly: a string, a horn. */
  vibrato?: number;
}

/**
 * One held note's shape: the oscillators `make` builds go through an
 * envelope, a release a landing can pull, and a place left to right.
 * Returns the oscillators' input (to connect sources to).
 */
function voice(
  desk: ScoreDesk,
  out: AudioNode,
  o: VoiceOptions,
  make: (into: AudioNode, end: number) => AudioScheduledSourceNode[]
) {
  const { ctx } = desk;
  const env = ctx.createGain();
  const release = ctx.createGain();
  const place = panner(ctx, o.pan ?? 0);
  // Let go no sooner than the attack is done; each stage starts from
  // wherever the last one left it, so nothing clicks.
  const end = Math.max(o.start + o.duration, o.start + o.attack);
  const stop = end + o.release + 0.05;
  const g = env.gain;
  g.setValueAtTime(0, o.start);
  g.linearRampToValueAtTime(o.gain, o.start + o.attack);
  if (o.sustain !== undefined && o.sustain < 1 && end > o.start + o.attack)
    g.setTargetAtTime(
      o.gain * o.sustain,
      o.start + o.attack,
      (o.decay ?? 0.3) / 3
    );
  g.setTargetAtTime(0, end, o.release / 4);
  env.connect(release).connect(place).connect(out);
  const nodes: AudioNode[] = [env, release, place];
  const sources = make(env, stop);
  if (o.vibrato) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.2;
    const depth = ctx.createGain();
    depth.gain.setValueAtTime(0, o.start);
    depth.gain.linearRampToValueAtTime(0, o.start + 0.25);
    depth.gain.linearRampToValueAtTime(o.vibrato, o.start + 0.9);
    lfo.connect(depth);
    for (const source of sources)
      if ("detune" in source) depth.connect((source as OscillatorNode).detune);
    lfo.start(o.start);
    lfo.stop(stop);
    sources.push(lfo);
    nodes.push(depth);
  }
  const last = sources[sources.length - 1];
  disconnectOnEnd(last, [...nodes, ...sources]);
  desk.ringing.push({ release, end: stop });
}

/** Oscillators for `voice`, each with its own type, pitch and level. */
function oscillators(
  desk: ScoreDesk,
  start: number,
  parts: readonly (readonly [OscillatorType, number, number, number])[],
  through?: (into: AudioNode) => AudioNode
) {
  return (into: AudioNode, stop: number) => {
    const { ctx } = desk;
    const head = through ? through(into) : into;
    const made = parts.map(([type, freq, detune, level]) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      osc.detune.value = detune;
      const g = ctx.createGain();
      g.gain.value = level;
      osc.connect(g).connect(head);
      osc.start(start);
      osc.stop(stop);
      osc.addEventListener("ended", () => g.disconnect());
      return osc;
    });
    if (head !== into)
      made[made.length - 1].addEventListener("ended", () => head.disconnect());
    return made;
  };
}

/** A filter whose cutoff rises at the start of a note and settles. */
function sweep(
  desk: ScoreDesk,
  start: number,
  [from, peak, settle]: readonly [number, number, number],
  rise: number,
  q = 0.8
) {
  return (into: AudioNode) => {
    const f = desk.ctx.createBiquadFilter();
    f.type = "lowpass";
    f.Q.value = q;
    f.frequency.setValueAtTime(from, start);
    f.frequency.exponentialRampToValueAtTime(peak, start + rise);
    f.frequency.setTargetAtTime(settle, start + rise, 0.25);
    f.connect(into);
    return f;
  };
}

/** Sounds one note, starting at audio time `at`; a sixteenth lasts `step`. */
export function playNote(
  desk: ScoreDesk,
  note: ScoreNote,
  at: number,
  step: number,
  layer: Layer = "bed"
) {
  // On a whole sample: between two, a burst of noise starts with a click.
  const rate = desk.ctx.sampleRate;
  const t = (Math.ceil(at * rate) + 0.01) / rate;
  const duration = note.length * step;
  const { freq, level, pan = 0 } = note;
  const bus = desk.layers[layer];
  const engine = (into: GainNode): VoiceEngine =>
    ({
      ctx: desk.ctx,
      bus: into,
      white: desk.noise.white,
      brown: desk.noise.brown,
    }) as VoiceEngine;
  switch (note.instrument) {
    // A pipe organ, two ranks a touch apart, left and right; it breathes.
    case "organ":
      for (const [side, detune] of [
        [-0.6, -7],
        [0.6, 7],
      ] as const)
        voice(
          desk,
          bus.pad,
          {
            start: t,
            duration,
            attack: 0.7,
            release: 1,
            gain: 0.03 * level,
            pan: side,
          },
          oscillators(desk, t, [
            ["sawtooth", freq, detune, 1],
            ["triangle", freq * 2, -detune / 2, 0.45],
          ])
        );
      return;
    // A low string, bowed slowly: the part you hum. It sings once it's
    // held.
    case "cello":
      voice(
        desk,
        bus.wet,
        {
          start: t,
          duration: duration * 0.96,
          attack: 0.22,
          release: 0.55,
          gain: 0.06 * level,
          vibrato: 9,
        },
        oscillators(
          desk,
          t,
          [
            ["sawtooth", freq, -5, 1],
            ["sawtooth", freq, 5, 1],
            ["sawtooth", freq * 2, 0, 0.2],
          ],
          sweep(desk, t, [500, 1300, 800], 0.3, 0.7)
        )
      );
      return;
    // Two saws growling against each other, over a clean octave below.
    case "bass":
      voice(
        desk,
        bus.low,
        {
          start: t,
          duration: duration * 0.8,
          attack: 0.004,
          release: 0.05,
          gain: 0.075 * level,
        },
        oscillators(
          desk,
          t,
          [
            ["sawtooth", freq * 2, -11, 1],
            ["sawtooth", freq * 2, 11, 1],
            ["triangle", freq, 0, 1.75],
          ],
          sweep(desk, t, [170, 420 + 500 * level, 200], 0.02, 1.4)
        )
      );
      return;
    // A music box in the dark: struck, and left to ring.
    case "bell":
      voice(
        desk,
        bus.wet,
        {
          start: t,
          duration: 0.01,
          attack: 0.004,
          release: duration * 1.6,
          gain: 0.075 * level,
          pan,
        },
        oscillators(desk, t, [
          ["sine", freq, 0, 1],
          ["sine", freq * 2.01, 0, 0.36],
          ["sine", freq * 3.02, 0, 0.1],
        ])
      );
      return;
    // Brass Legion: a horn, brassy as it speaks, then warm.
    case "horn":
      voice(
        desk,
        bus.wet,
        {
          start: t,
          duration: duration * 0.92,
          attack: 0.05,
          release: 0.3,
          gain: 0.05 * level,
          sustain: 0.8,
          decay: 0.3,
          pan,
          vibrato: 6,
        },
        oscillators(
          desk,
          t,
          [
            ["sawtooth", freq, -8, 1],
            ["sawtooth", freq, 0, 1],
            ["sawtooth", freq, 8, 1],
          ],
          sweep(desk, t, [300, 900 + 1100 * level, 1000], 0.07, 1.2)
        )
      );
      return;
    // Red Rattlers: a plucked wire through a cheap amp.
    case "rattle":
      voice(
        desk,
        bus.grit,
        {
          start: t,
          duration: Math.min(duration, 0.35),
          attack: 0.003,
          release: 0.12,
          gain: 0.07 * level,
          sustain: 0.3,
          decay: 0.25,
          pan,
        },
        oscillators(
          desk,
          t,
          [
            ["square", freq, -6, 1],
            ["sawtooth", freq, 6, 1],
          ],
          (into) => {
            const f = desk.ctx.createBiquadFilter();
            f.type = "lowpass";
            f.Q.value = 3;
            f.frequency.setValueAtTime(2800, t);
            f.frequency.exponentialRampToValueAtTime(450, t + 0.28);
            f.connect(into);
            return f;
          }
        )
      );
      return;
    // The Quiet: glass, rubbed, a long way off.
    case "glass":
      voice(
        desk,
        bus.far,
        {
          start: t,
          duration,
          attack: 0.12,
          release: 1.4,
          gain: 0.05 * level,
          pan,
        },
        oscillators(desk, t, [
          ["sine", freq, -4, 1],
          ["sine", freq, 4, 0.8],
          ["sine", freq * 2.76, 0, 0.08],
        ])
      );
      return;
    // Overwatch: a clean beep, and its echo.
    case "signal":
      voice(
        desk,
        bus.wet,
        {
          start: t,
          duration: Math.min(duration, 0.2),
          attack: 0.004,
          release: 0.08,
          gain: 0.04 * level,
          sustain: 0.5,
          decay: 0.08,
          pan,
        },
        oscillators(
          desk,
          t,
          [
            ["triangle", freq, 0, 1],
            ["square", freq * 2, 0, 0.18],
          ],
          (into) => {
            const f = desk.ctx.createBiquadFilter();
            f.type = "lowpass";
            f.frequency.value = 2400;
            f.connect(into);
            return f;
          }
        )
      );
      return;
    case "arp":
      tone(engine(bus.wet), {
        type: "square",
        start: t,
        duration: 0.17,
        freq,
        gain: 0.045 * level,
        attack: 0.02,
        filter: { type: "lowpass", freq: 1100, freqEnd: 300, q: 1.5 },
      });
      return;
    // Something gathering: air rushing up, until Fight (or a landing)
    // lets go of it.
    case "riser":
      voice(
        desk,
        bus.wet,
        {
          start: t,
          duration,
          attack: duration,
          release: 0.05,
          gain: 0.05 * level,
        },
        (into, stop) => {
          const { ctx } = desk;
          const source = ctx.createBufferSource();
          source.buffer = desk.noise.white;
          source.loop = true;
          const f = ctx.createBiquadFilter();
          f.type = "bandpass";
          f.Q.value = 2;
          f.frequency.setValueAtTime(300, t);
          f.frequency.exponentialRampToValueAtTime(3200, t + duration);
          source.connect(f).connect(into);
          source.start(t);
          source.stop(stop);
          source.addEventListener("ended", () => f.disconnect());
          return [source];
        }
      );
      return;
    // A thump that falls into the floor, with a beater's click on it.
    case "kick":
      tone(engine(bus.dry), {
        type: "sine",
        start: t,
        duration: 0.34,
        freq: 215,
        freqEnd: 43,
        gain: 0.52 * level,
        attack: 0.002,
      });
      noise(engine(bus.dry), {
        buffer: desk.noise.white,
        start: t,
        duration: 0.018,
        filter: "highpass",
        freq: 2800,
        gain: 0.05 * level,
        attack: 0.001,
      });
      desk.pump(t);
      return;
    // A heart, under it all: lub-dub.
    case "heart":
      tone(engine(bus.dry), {
        type: "sine",
        start: t,
        duration: 0.2,
        freq: 70,
        freqEnd: 42,
        gain: 0.22 * level,
        attack: 0.006,
      });
      return;
    // The big gated snare of every 80s film.
    case "snare":
      noise(engine(bus.dry), {
        buffer: desk.noise.white,
        start: t,
        duration: 0.26,
        filter: "bandpass",
        freq: 850,
        q: 0.5,
        gain: 0.34 * level,
        attack: 0.002,
      });
      tone(engine(bus.dry), {
        type: "triangle",
        start: t,
        duration: 0.15,
        freq: 250,
        freqEnd: 165,
        gain: 0.26 * level,
        attack: 0.002,
      });
      noise(engine(bus.wet), {
        buffer: desk.noise.white,
        start: t,
        duration: 0.12,
        filter: "bandpass",
        freq: 1500,
        q: 0.6,
        gain: 0.14 * level,
        attack: 0.002,
      });
      return;
    case "tom":
      tone(engine(bus.dry), {
        type: "sine",
        start: t,
        duration: 0.26,
        freq: freq * 1.9,
        freqEnd: freq * 0.95,
        gain: 0.17 * level,
        attack: 0.002,
      });
      return;
    // Tuned to the chord: a skin the size of a door.
    case "timpani":
      for (const [times, gain, length] of [
        [1, 0.3, 1.4],
        [1.5, 0.09, 0.7],
        [1.98, 0.05, 0.5],
      ] as const)
        tone(engine(bus.wet), {
          type: "sine",
          start: t,
          duration: length,
          freq: freq * times * 1.04,
          freqEnd: freq * times,
          gain: gain * level,
          attack: 0.003,
        });
      noise(engine(bus.dry), {
        buffer: desk.noise.brown,
        start: t,
        duration: 0.18,
        filter: "lowpass",
        freq: 600,
        gain: 0.2 * level,
        attack: 0.002,
      });
      return;
    case "hat":
      noise(engine(bus.dry), {
        buffer: desk.noise.white,
        start: t,
        duration: 0.045,
        filter: "highpass",
        freq: 5200,
        gain: 0.045 * level,
        attack: 0.001,
      });
      return;
    // A hammer on plate, two hangars away.
    case "anvil":
      for (const [times, gain] of [
        [1, 0.03],
        [2.76, 0.022],
        [5.4, 0.01],
      ] as const)
        tone(engine(bus.far), {
          type: "sine",
          start: t,
          duration: 0.9 / times ** 0.4,
          freq: freq * times,
          gain: gain * level,
          attack: 0.002,
        });
      noise(engine(bus.far), {
        buffer: desk.noise.white,
        start: t,
        duration: 0.05,
        filter: "bandpass",
        freq: 1300,
        q: 1.2,
        gain: 0.08 * level,
        attack: 0.001,
      });
      return;
    case "boom":
      tone(engine(bus.wet), {
        type: "sine",
        start: t,
        duration: 1.5,
        freq: 95,
        freqEnd: 38,
        gain: 0.24 * level,
        attack: 0.004,
      });
      noise(engine(bus.wet), {
        buffer: desk.noise.brown,
        start: t,
        duration: 0.9,
        filter: "lowpass",
        freq: 420,
        freqEnd: 90,
        gain: 0.22 * level,
        attack: 0.004,
      });
  }
}

/** Hands the conductor's decisions to the desk. */
export function perform(desk: ScoreDesk, done: readonly Performance[]) {
  for (const p of done)
    switch (p.type) {
      case "note":
        playNote(desk, p.note, p.time, p.step, p.layer);
        break;
      case "level":
        desk.setLevel(p.layer, p.value, p.time, p.tau);
        break;
      case "release":
        desk.release(p.time, p.fade);
        break;
      case "dark":
        desk.darken(p.isDark, p.time);
    }
}

/** Forgets notes that have finished. */
function prune(desk: ScoreDesk, now: number) {
  let kept = 0;
  for (const note of desk.ringing)
    if (note.end > now) desk.ringing[kept++] = note;
  desk.ringing.length = kept;
}

const same = (a: ScoreSetting, b: ScoreSetting) =>
  a.mood === b.mood &&
  a.faction === b.faction &&
  a.own === b.own &&
  !!a.isArrival === !!b.isArrival &&
  (a.outcome ?? null) === (b.outcome ?? null) &&
  (a.edge ?? null) === (b.edge ?? null);

/**
 * Plays the score through whatever engine the game's audio has now. It asks
 * every tick, because there is none before the first tap or while the page
 * is hidden, and iOS can replace it; a new one, or the page coming back,
 * picks up from the top of the phrase and fades in. It dips while
 * `isTalking`, and answers the game's cues (`cueScore`).
 * Returns the function that stops it.
 */
export function startScore(
  engineNow: () => VoiceEngine | null,
  settingNow: () => ScoreSetting,
  isTalking: () => boolean = () => false
): () => void {
  let desk: ScoreDesk | null = null;
  let heard = settingNow();
  const conductor = createConductor(heard);
  let isDipped = false;
  let lastTick = 0;

  const tick = () => {
    const engine = engineNow();
    if (!engine) return;
    const { ctx } = engine;
    const now = ctx.currentTime;
    const wall = Date.now();
    if (desk?.ctx !== ctx) {
      desk?.disconnect();
      desk = createDesk(engine);
      desk.fader.gain.setTargetAtTime(1, now, 0.4);
      isDipped = false;
      // From the top of the phrase, faded in.
      conductor.restart(now);
    } else if (wall - lastTick > AWAY_MS) {
      // Back from away: not mid-note, from the top of the phrase.
      conductor.restart(now);
    }
    lastTick = wall;
    if (isTalking() !== isDipped) {
      isDipped = !isDipped;
      desk.dip(isDipped);
    }
    const setting = settingNow();
    if (!same(setting, heard)) {
      heard = setting;
      conductor.set(setting, now);
    }
    perform(desk, conductor.play(now, now + AHEAD_S));
    prune(desk, now);
  };

  const stopCues = onScoreCue((cue) => {
    const engine = engineNow();
    if (!desk || !engine || desk.ctx !== engine.ctx) return;
    const now = engine.ctx.currentTime;
    conductor.cue(cue, now);
    perform(desk, conductor.play(now, now + AHEAD_S));
  });
  const timer = window.setInterval(tick, TICK_MS);
  tick();
  return () => {
    window.clearInterval(timer);
    stopCues();
    if (!desk) return;
    const last = desk;
    const now = last.ctx.currentTime;
    last.fader.gain.cancelScheduledValues(now);
    last.fader.gain.setTargetAtTime(0.0001, now, 0.25);
    window.setTimeout(last.disconnect, 1800);
  };
}
