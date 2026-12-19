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
  sameSetting,
} from "./conductor";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { type DrumName, DRUMS, renderKit, TOM_HZ } from "./kit";
import { isDrum, type ScoreNote, STEPS } from "./score";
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
/** The pads' filter at each heat: the hangar, a fight, burning, desperate. */
const HEAT_HZ = [700, 1100, 2200, 4200] as const;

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
  /** The pads' breathing filter, opening with the heat, then wet. */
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
  /** How hot the music is (0 to 3): the pads' filter opens. */
  heat: (value: number, t: number, tau: number) => void;
  /** The echo follows the tempo: a dotted eighth (`step` a sixteenth). */
  tempo: (step: number, t: number) => void;
  /** A faction's drums, worked out once and kept. */
  kit: (faction: FactionId) => Record<DrumName, AudioBuffer>;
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
  // Nothing a phone can't play eats the headroom: the low end stops at 45.
  const rumble = keep(filter(ctx, "highpass", 45, 0.8));
  // And the deep end sits back: weight for headphones, room for the thump.
  const deep = keep(filter(ctx, "lowshelf", 90, 0.7, -6));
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
  rumble.connect(deep).connect(mud).connect(air).connect(turn).connect(carve);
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
  const punch = keep(drive(ctx, 1.3));
  dryBus.connect(punch).connect(glue);

  // Far off: a little direct, the rest in the hall.
  const farBus = gain();
  const farDirect = gain(0.35);
  const farSend = gain(1.3);
  farBus.connect(farDirect).connect(glue);
  farBus.connect(farSend).connect(room);

  // The pads breathe: one slow filter for them all, opening as it heats.
  const padBus = gain();
  const breath = keep(filter(ctx, "lowpass", HEAT_HZ[1], 0.9));
  const lfo = keep(ctx.createOscillator());
  lfo.frequency.value = 0.07;
  const lfoDepth = gain(HEAT_HZ[1] * 0.3);
  lfo.connect(lfoDepth).connect(breath.frequency);
  lfo.start();
  padBus.connect(breath).connect(pumped);

  const gritBus = gain();
  const grit = keep(drive(ctx, 4));
  const gritOut = gain(0.4);
  // The amp's tone opens with the heat too.
  const gritTone = keep(filter(ctx, "lowpass", HEAT_HZ[1] * 2, 0.7));
  gritBus.connect(grit).connect(gritTone).connect(gritOut).connect(pumped);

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
  const kits = new Map<FactionId, Record<DrumName, AudioBuffer>>();
  let echoStep = 0;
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
    heat: (value, t, tau) => {
      const low = Math.floor(Math.max(0, Math.min(3, value)));
      const high = Math.min(3, low + 1);
      const hz = HEAT_HZ[low] * (HEAT_HZ[high] / HEAT_HZ[low]) ** (value - low);
      breath.frequency.setTargetAtTime(hz, t, tau);
      gritTone.frequency.setTargetAtTime(hz * 2, t, tau);
      lfoDepth.gain.setTargetAtTime(hz * 0.3, t, tau);
    },
    tempo: (step, t) => {
      if (Math.abs(step - echoStep) < 1e-4) return;
      echoStep = step;
      echo.delayTime.setTargetAtTime(Math.min(0.95, step * 3), t, 0.05);
    },
    kit: (faction) => {
      let kit = kits.get(faction);
      if (!kit) {
        const samples = renderKit(faction, ctx.sampleRate);
        const made = {} as Record<DrumName, AudioBuffer>;
        for (const name of DRUMS) {
          const data = samples[name];
          const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
          const into = buffer.getChannelData(0);
          into.set(data.subarray(0, into.length));
          made[name] = buffer;
        }
        kit = made;
        kits.set(faction, kit);
      }
      return kit;
    },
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
  // Panned only when it is off the middle: one node fewer per note.
  const place = o.pan ? panner(ctx, o.pan) : null;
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
  if (place) env.connect(release).connect(place).connect(out);
  else env.connect(release).connect(out);
  const nodes: AudioNode[] = place ? [env, release, place] : [env, release];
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

/**
 * Everything with a pitch, against the drums: the themes and the tune must
 * carry over the beat.
 */
const TONAL = 1.9;
/** And the tunes a little more: the part you hum sits on top. */
const MELODY = new Set(["lead", "horn", "rattle", "glass", "signal", "cello"]);
const MELODY_LIFT = 1.35;

/** How loud each drum sits in the kit. */
const DRUM_GAIN: Record<DrumName, number> = {
  kick: 0.52,
  snare: 0.325,
  clap: 0.26,
  hat: 0.78,
  open: 0.488,
  shaker: 0.39,
  rim: 0.247,
  tom: 0.293,
  taiko: 0.28,
  crash: 0.195,
  boom: 0.42,
  heart: 0.358,
};
/** Drums with some of the room on them. */
const ROOMY: Partial<Record<DrumName, number>> = {
  snare: 0.35,
  clap: 0.5,
  tom: 0.3,
  taiko: 0.5,
  crash: 0.4,
  boom: 0.3,
  rim: 0.3,
};
/** Long enough that a landing should be able to cut it. */
const LONG: Partial<Record<DrumName, true>> = { crash: true, boom: true };

/** One drum hit: a kept buffer through one gain (a tom tuned by speed). */
function hit(
  desk: ScoreDesk,
  bus: Inputs,
  note: ScoreNote,
  name: DrumName,
  t: number
) {
  const { ctx } = desk;
  const source = ctx.createBufferSource();
  source.buffer = desk.kit(note.kit ?? "brass")[name];
  if (name === "tom" && note.freq > 0)
    source.playbackRate.value = note.freq / TOM_HZ;
  const g = ctx.createGain();
  g.gain.value = DRUM_GAIN[name] * note.level;
  source.connect(g);
  const nodes: AudioNode[] = [source, g];
  let head: AudioNode = g;
  if (note.pan) {
    head = panner(ctx, note.pan);
    g.connect(head);
    nodes.push(head);
  }
  if (LONG[name]) {
    const release = ctx.createGain();
    head.connect(release);
    head = release;
    nodes.push(release);
    desk.ringing.push({
      release,
      end: t + (source.buffer?.duration ?? 1),
    });
  }
  head.connect(bus.dry);
  const room = ROOMY[name];
  if (room) {
    const send = ctx.createGain();
    send.gain.value = room;
    head.connect(send).connect(bus.wet);
    nodes.push(send);
  }
  source.start(t);
  disconnectOnEnd(source, nodes);
  if (name === "kick" || name === "boom") desk.pump(t);
}

type Kit = FactionId;

/** A chord tone: each faction's own pad. */
function pad(
  desk: ScoreDesk,
  bus: Inputs,
  kit: Kit,
  t: number,
  duration: number,
  freq: number,
  level: number,
  isStab: boolean
) {
  const attack = isStab ? 0.012 : kit === "quiet" ? 0.6 : 0.25;
  const base = {
    start: t,
    duration: isStab ? Math.min(duration, 0.22) : duration,
    attack,
    release: isStab ? 0.18 : 0.8,
  };
  switch (kit) {
    // Brass: a section of horns, brassy as it speaks.
    case "brass":
      voice(
        desk,
        bus.pad,
        {
          ...base,
          gain: 0.048 * level,
          sustain: isStab ? 0.5 : 0.85,
          decay: 0.2,
        },
        oscillators(
          desk,
          t,
          [
            ["sawtooth", freq, -7, 1],
            ["sawtooth", freq, 7, 1],
          ],
          sweep(
            desk,
            t,
            [400, isStab ? 2600 : 1500, 900],
            isStab ? 0.04 : 0.3,
            1
          )
        )
      );
      return;
    // Rattlers: an amp with the gain all the way up.
    case "rattlers":
      voice(
        desk,
        bus.grit,
        { ...base, gain: 0.08 * level, sustain: 0.7, decay: 0.3 },
        oscillators(desk, t, [
          ["square", freq, -9, 1],
          ["sawtooth", freq, 9, 1],
        ])
      );
      return;
    // The Quiet: two cold tones, a long way off.
    case "quiet":
      voice(
        desk,
        bus.far,
        { ...base, gain: 0.051 * level },
        oscillators(desk, t, [
          ["triangle", freq, -5, 1],
          ["sine", freq * 2, 5, 0.4],
        ])
      );
      return;
    // Overwatch: a wide synth through the breathing filter.
    case "overwatch":
      voice(
        desk,
        bus.pad,
        { ...base, gain: 0.048 * level },
        oscillators(desk, t, [
          ["sawtooth", freq, -12, 1],
          ["sawtooth", freq, 12, 1],
        ])
      );
  }
}

/** The bass, locked to the kick: each faction's own. */
function bass(
  desk: ScoreDesk,
  bus: Inputs,
  kit: Kit,
  t: number,
  duration: number,
  freq: number,
  level: number
) {
  const shape = {
    start: t,
    duration: duration * 0.85,
    attack: 0.004,
    release: 0.05,
  };
  switch (kit) {
    // Low brass and a string section's basses, dug in.
    case "brass":
      voice(
        desk,
        bus.low,
        { ...shape, gain: 0.08 * level },
        oscillators(
          desk,
          t,
          [
            ["sawtooth", freq, -6, 1],
            ["sawtooth", freq * 2, 6, 0.5],
            ["triangle", freq, 0, 0.5],
          ],
          sweep(desk, t, [180, 650 + 400 * level, 280], 0.03, 1.2)
        )
      );
      return;
    // A growl: two saws fighting, filter snapping open.
    case "rattlers":
      voice(
        desk,
        bus.low,
        { ...shape, gain: 0.085 * level, sustain: 0.75, decay: 0.2 },
        oscillators(
          desk,
          t,
          [
            ["sawtooth", freq, -16, 1],
            ["sawtooth", freq, 16, 1],
            ["triangle", freq, 0, 0.6],
          ],
          sweep(desk, t, [250, 1400 + 400 * level, 520], 0.03, 2.2)
        )
      );
      return;
    // A short dark pulse in the floor.
    case "quiet":
      voice(
        desk,
        bus.low,
        { ...shape, gain: 0.16 * level, sustain: 0.5, decay: 0.12 },
        oscillators(
          desk,
          t,
          [
            ["square", freq, 0, 0.7],
            ["sawtooth", freq * 2, 0, 0.4],
            ["sine", freq, 0, 0.4],
          ],
          sweep(desk, t, [200, 900 + 300 * level, 260], 0.015, 3)
        )
      );
      return;
    // The galloping synth bass, plucked.
    case "overwatch":
      voice(
        desk,
        bus.low,
        { ...shape, gain: 0.085 * level, sustain: 0.5, decay: 0.15 },
        oscillators(
          desk,
          t,
          [
            ["sawtooth", freq, -5, 1],
            ["sawtooth", freq, 5, 1],
            ["triangle", freq, 0, 0.6],
          ],
          sweep(desk, t, [260, 1700 + 500 * level, 380], 0.012, 1.6)
        )
      );
  }
}

/** The figure under it all. */
function ostinato(
  desk: ScoreDesk,
  bus: Inputs,
  kit: Kit,
  t: number,
  duration: number,
  freq: number,
  level: number,
  pan: number
) {
  switch (kit) {
    // Low strings sawing away, as in every war film.
    case "brass":
      voice(
        desk,
        bus.wet,
        {
          start: t,
          duration: Math.min(duration, 0.1),
          attack: 0.004,
          release: 0.07,
          gain: 0.072 * level,
          pan,
        },
        oscillators(
          desk,
          t,
          [
            ["sawtooth", freq, -6, 1],
            ["sawtooth", freq, 6, 1],
          ],
          sweep(desk, t, [700, 2400, 1000], 0.02, 0.9)
        )
      );
      return;
    // Palm-muted chugs through the same amp.
    case "rattlers":
      voice(
        desk,
        bus.grit,
        {
          start: t,
          duration: Math.min(duration, 0.07),
          attack: 0.002,
          release: 0.04,
          gain: 0.135 * level,
          pan,
        },
        oscillators(
          desk,
          t,
          [
            ["square", freq, -8, 1],
            ["sawtooth", freq * 1.5, 8, 0.7],
          ],
          sweep(desk, t, [500, 1500, 700], 0.01, 1.5)
        )
      );
      return;
    // One cold pulse, a resonant filter falling.
    case "quiet":
      voice(
        desk,
        bus.wet,
        {
          start: t,
          duration: Math.min(duration, 0.16),
          attack: 0.003,
          release: 0.12,
          gain: 0.085 * level,
          pan,
        },
        oscillators(desk, t, [["square", freq, 0, 1]], (into) => {
          const f = desk.ctx.createBiquadFilter();
          f.type = "lowpass";
          f.Q.value = 7;
          f.frequency.setValueAtTime(2000, t);
          f.frequency.exponentialRampToValueAtTime(320, t + 0.18);
          f.connect(into);
          return f;
        })
      );
      return;
    // The arpeggio, plucked and echoing.
    case "overwatch":
      voice(
        desk,
        bus.wet,
        {
          start: t,
          duration: Math.min(duration, 0.12),
          attack: 0.003,
          release: 0.09,
          gain: 0.061 * level,
          pan,
        },
        oscillators(
          desk,
          t,
          [
            ["sawtooth", freq, -4, 1],
            ["square", freq, 4, 0.6],
          ],
          (into) => {
            const f = desk.ctx.createBiquadFilter();
            f.type = "lowpass";
            f.Q.value = 3;
            f.frequency.setValueAtTime(3600, t);
            f.frequency.exponentialRampToValueAtTime(600, t + 0.2);
            f.connect(into);
            return f;
          }
        )
      );
  }
}

/** The tune, on your faction's lead. */
function lead(
  desk: ScoreDesk,
  bus: Inputs,
  kit: Kit,
  t: number,
  duration: number,
  freq: number,
  level: number
) {
  const shape = {
    start: t,
    duration: duration * 0.94,
    attack: 0.06,
    release: 0.4,
    vibrato: 8,
  };
  switch (kit) {
    // Strings, high and bowed hard.
    case "brass":
      voice(
        desk,
        bus.wet,
        { ...shape, attack: 0.18, gain: 0.063 * level },
        oscillators(
          desk,
          t,
          [
            ["sawtooth", freq, -6, 1],
            ["sawtooth", freq, 6, 1],
            ["sawtooth", freq / 2, 0, 0.5],
          ],
          sweep(desk, t, [600, 2000, 1400], 0.3, 0.7)
        )
      );
      return;
    // A screaming guitar, more or less.
    case "rattlers":
      voice(
        desk,
        bus.grit,
        {
          ...shape,
          attack: 0.01,
          gain: 0.075 * level,
          sustain: 0.8,
          decay: 0.3,
        },
        oscillators(desk, t, [
          ["sawtooth", freq, -10, 1],
          ["square", freq, 10, 0.8],
        ])
      );
      return;
    // Glass and breath, in the hall.
    case "quiet":
      voice(
        desk,
        bus.far,
        { ...shape, attack: 0.15, gain: 0.09 * level },
        oscillators(desk, t, [
          ["triangle", freq, -4, 1],
          ["sine", freq * 2, 4, 0.3],
          ["sawtooth", freq, 0, 0.15],
        ])
      );
      return;
    // The big synth lead.
    case "overwatch":
      voice(
        desk,
        bus.wet,
        { ...shape, attack: 0.02, gain: 0.051 * level },
        oscillators(
          desk,
          t,
          [
            ["sawtooth", freq, -14, 1],
            ["sawtooth", freq, 0, 1],
            ["sawtooth", freq, 14, 1],
          ],
          sweep(desk, t, [900, 3800, 2200], 0.06, 1.1)
        )
      );
  }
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
  const { freq, pan = 0, kit = "brass" } = note;
  const level =
    note.level * TONAL * (MELODY.has(note.instrument) ? MELODY_LIFT : 1);
  const bus = desk.layers[layer];
  const engine = (into: GainNode): VoiceEngine =>
    ({
      ctx: desk.ctx,
      bus: into,
      white: desk.noise.white,
      brown: desk.noise.brown,
    }) as VoiceEngine;
  if (isDrum(note.instrument)) {
    hit(desk, bus, note, note.instrument, t);
    return;
  }
  switch (note.instrument) {
    case "pad":
      pad(desk, bus, kit, t, duration, freq, level, note.length < STEPS / 2);
      return;
    case "bass":
      bass(desk, bus, kit, t, duration, freq, level);
      return;
    case "ostinato":
      ostinato(desk, bus, kit, t, duration, freq, level, pan);
      return;
    case "lead":
      lead(desk, bus, kit, t, duration, freq, level);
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
  }
}

/** Hands the conductor's decisions to the desk. */
export function perform(desk: ScoreDesk, done: readonly Performance[]) {
  for (const p of done)
    switch (p.type) {
      case "note":
        desk.tempo(p.step, p.time);
        playNote(desk, p.note, p.time, p.step, p.layer);
        break;
      case "heat":
        desk.heat(p.value, p.time, p.tau);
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
    if (!sameSetting(setting, heard)) {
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
