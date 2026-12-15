import {
  disconnectOnEnd,
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import {
  barOf,
  type ScoreMood,
  type ScoreNote,
  STEP_SECONDS,
  STEPS,
} from "./score";

/** How far ahead notes are handed to the audio clock. */
const AHEAD_S = 0.35;
const TICK_MS = 110;
const FADE_S = 0.5;

/** The score's loudness under the battle's own sounds. */
export const LEVEL: Record<ScoreMood, number> = {
  menu: 0.8,
  battle: 0.62,
  burning: 0.6,
  desperate: 0.6,
};

/** The score's own mixing desk. */
export interface ScoreDesk {
  ctx: BaseAudioContext;
  /** Straight to the mix: drums and bass. */
  dry: VoiceEngine;
  /** Through the echo and the hall, and it ducks under the kick. */
  wet: VoiceEngine;
  /** Ducked, with only a little hall: the bass. */
  low: VoiceEngine;
  /** The whole score's fader. */
  fader: GainNode;
  /** Pushes `wet` and `low` down for a moment: the pump. */
  pump: (t: number) => void;
  disconnect: () => void;
}

/** A hall, as fading noise (made once per desk). */
function hall(ctx: BaseAudioContext): AudioBuffer {
  const seconds = 2.2;
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let c = 0; c < 2; c += 1) {
    const data = buffer.getChannelData(c);
    let soft = 0;
    for (let n = 0; n < length; n += 1) {
      // Duller as it dies, like stone.
      soft += (Math.random() * 2 - 1 - soft) * 0.35;
      data[n] = soft * (1 - n / length) ** 3;
    }
  }
  return buffer;
}

/** Builds the desk on an engine's bus. */
export function createDesk(engine: VoiceEngine): ScoreDesk {
  const { ctx, bus } = engine;
  const fader = ctx.createGain();
  fader.gain.value = 0.0001;
  // Holds the peaks together when every layer plays.
  const glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -16;
  glue.ratio.value = 4;
  glue.attack.value = 0.004;
  glue.release.value = 0.16;
  glue.connect(fader).connect(bus);

  const duck = ctx.createGain();
  const lowDuck = ctx.createGain();
  duck.connect(glue);
  lowDuck.connect(glue);

  const echo = ctx.createDelay(1);
  echo.delayTime.value = STEP_SECONDS * 3;
  const again = ctx.createGain();
  again.gain.value = 0.36;
  const echoOut = ctx.createGain();
  echoOut.gain.value = 0.3;
  const dull = ctx.createBiquadFilter();
  dull.type = "lowpass";
  dull.frequency.value = 2200;
  duck.connect(echo).connect(dull).connect(again).connect(echo);
  dull.connect(echoOut).connect(glue);

  const room = ctx.createConvolver();
  room.buffer = hall(ctx);
  const roomOut = ctx.createGain();
  roomOut.gain.value = 0.55;
  duck.connect(room).connect(roomOut).connect(glue);

  const nodes = [
    fader,
    glue,
    duck,
    lowDuck,
    echo,
    again,
    echoOut,
    dull,
    room,
    roomOut,
  ];
  const dryBus = ctx.createGain();
  dryBus.connect(glue);
  return {
    ctx,
    dry: { ...engine, bus: dryBus },
    wet: { ...engine, bus: duck },
    low: { ...engine, bus: lowDuck },
    fader,
    pump: (t) => {
      for (const [node, depth] of [
        [duck, 0.4],
        [lowDuck, 0.3],
      ] as const) {
        node.gain.setValueAtTime(depth, t);
        node.gain.linearRampToValueAtTime(1, t + STEP_SECONDS * 2.6);
      }
    },
    disconnect: () => {
      for (const node of [...nodes, dryBus]) node.disconnect();
    },
  };
}

interface HeldOptions {
  type: OscillatorType;
  start: number;
  duration: number;
  freq: number;
  detune?: number;
  gain: number;
  attack: number;
  release: number;
  /** The lowpass opens here, and settles to `settle` over the note. */
  open: number;
  settle: number;
  q?: number;
}

/** A note that holds its level until it is let go, as an organ's does. */
function held({ ctx, bus }: VoiceEngine, o: HeldOptions) {
  const osc = ctx.createOscillator();
  osc.type = o.type;
  osc.frequency.value = o.freq;
  osc.detune.value = o.detune ?? 0;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.value = o.q ?? 0.8;
  filter.frequency.setValueAtTime(o.open, o.start);
  filter.frequency.exponentialRampToValueAtTime(o.settle, o.start + o.duration);
  const gain = ctx.createGain();
  const end = o.start + o.duration;
  gain.gain.setValueAtTime(0, o.start);
  gain.gain.linearRampToValueAtTime(o.gain, o.start + o.attack);
  gain.gain.setValueAtTime(o.gain, Math.max(end, o.start + o.attack));
  gain.gain.linearRampToValueAtTime(0, end + o.release);
  osc.connect(filter).connect(gain).connect(bus);
  osc.start(o.start);
  osc.stop(end + o.release + 0.02);
  disconnectOnEnd(osc, [osc, filter, gain]);
}

/** Sounds one note, starting at audio time `t`. */
export function playNote(desk: ScoreDesk, note: ScoreNote, at: number) {
  // On a whole sample: between two, a burst of noise starts with a click.
  const rate = desk.ctx.sampleRate;
  const t = (Math.ceil(at * rate) + 0.01) / rate;
  const duration = note.length * STEP_SECONDS;
  const { freq, level } = note;
  switch (note.instrument) {
    // A pipe organ: the note, its octave and a twelfth, slightly apart.
    case "organ":
      for (const [times, gain, detune] of [
        [1, 0.026, -7],
        [1, 0.026, 7],
        [2, 0.013, 3],
        [3, 0.006, -4],
      ] as const)
        held(desk.wet, {
          type: times === 1 ? "sawtooth" : "triangle",
          start: t,
          duration,
          freq: freq * times,
          detune,
          gain: gain * level,
          attack: 0.18,
          release: 0.5,
          open: 1500,
          settle: 650,
        });
      return;
    case "bell":
      for (const [times, gain] of [
        [1, 0.075],
        [2.01, 0.028],
        [3.02, 0.008],
      ] as const)
        tone(desk.wet, {
          type: "sine",
          start: t,
          duration: duration * 1.6,
          freq: freq * times,
          gain: gain * level,
          attack: 0.004,
        });
      return;
    // Two saws growling against each other, over a clean octave below.
    case "bass":
      for (const detune of [-11, 11])
        held(desk.low, {
          type: "sawtooth",
          start: t,
          duration: duration * 0.8,
          freq: freq * 2,
          detune,
          gain: 0.075 * level,
          attack: 0.004,
          release: 0.04,
          open: 900 + 1900 * level,
          settle: 260,
          q: 5,
        });
      held(desk.low, {
        type: "triangle",
        start: t,
        duration: duration * 0.8,
        freq,
        gain: 0.13 * level,
        attack: 0.004,
        release: 0.04,
        open: 900,
        settle: 300,
      });
      return;
    case "arp":
      tone(desk.wet, {
        type: "square",
        start: t,
        duration: 0.17,
        freq,
        gain: 0.07 * level,
        attack: 0.003,
        filter: { type: "lowpass", freq: 3200, freqEnd: 500, q: 4 },
      });
      return;
    case "lead":
      for (const [times, detune, gain] of [
        [1, -9, 0.05],
        [1, 9, 0.05],
        [0.5, 0, 0.03],
      ] as const)
        held(desk.wet, {
          type: "sawtooth",
          start: t,
          duration: duration * 0.94,
          freq: freq * times,
          detune,
          gain: gain * level,
          attack: 0.03,
          release: 0.16,
          open: 3600,
          settle: 1700,
          q: 1.4,
        });
      return;
    case "kick":
      tone(desk.dry, {
        type: "sine",
        start: t,
        duration: 0.26,
        freq: 165,
        freqEnd: 44,
        gain: 0.3 * level,
        attack: 0.002,
      });
      noise(desk.dry, {
        buffer: desk.dry.white,
        start: t,
        duration: 0.02,
        filter: "highpass",
        freq: 2500,
        gain: 0.07 * level,
        attack: 0.001,
      });
      desk.pump(t);
      return;
    // The big gated snare of every 80s film.
    case "snare":
      noise(desk.dry, {
        buffer: desk.dry.white,
        start: t,
        duration: 0.24,
        filter: "bandpass",
        freq: 1700,
        q: 0.5,
        gain: 0.26 * level,
        attack: 0.002,
      });
      tone(desk.wet, {
        type: "triangle",
        start: t,
        duration: 0.13,
        freq: 230,
        freqEnd: 150,
        gain: 0.12 * level,
        attack: 0.002,
      });
      return;
    case "hat":
      noise(desk.dry, {
        buffer: desk.dry.white,
        start: t,
        duration: 0.05,
        filter: "highpass",
        freq: 7800,
        gain: 0.05 * level,
        attack: 0.001,
      });
      return;
    case "boom":
      tone(desk.wet, {
        type: "sine",
        start: t,
        duration: 1.5,
        freq: 95,
        freqEnd: 38,
        gain: 0.24 * level,
        attack: 0.004,
      });
      noise(desk.wet, {
        buffer: desk.wet.brown,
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

export interface ScoreSetting {
  mood: ScoreMood;
  faction: FactionId;
}

/**
 * Plays the score through whatever engine the game's audio has now. It asks
 * every tick, because there is none before the first tap or while the page
 * is hidden, and iOS can replace it; a new one starts the loop again.
 * Returns the function that stops it.
 */
export function startScore(
  engineNow: () => VoiceEngine | null,
  settingNow: () => ScoreSetting
): () => void {
  let desk: ScoreDesk | null = null;
  let nextAt = 0;
  let step = 0;
  let heard: ScoreSetting | null = null;
  let notes: ScoreNote[] = [];

  const tick = () => {
    const engine = engineNow();
    if (!engine) return;
    const { ctx } = engine;
    if (desk?.ctx !== ctx) {
      desk = createDesk(engine);
      nextAt = 0;
      step = 0;
      heard = null;
    }
    const setting = settingNow();
    if (heard?.mood !== setting.mood || heard.faction !== setting.faction) {
      desk.fader.gain.setTargetAtTime(
        LEVEL[setting.mood],
        ctx.currentTime,
        FADE_S
      );
      notes = barOf(Math.floor(step / STEPS), setting.mood, setting.faction);
      heard = setting;
    }
    // Late (it was paused, or the page was busy): carry on from here.
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
    while (nextAt < ctx.currentTime + AHEAD_S) {
      const at = step % STEPS;
      if (at === 0)
        notes = barOf(Math.floor(step / STEPS), setting.mood, setting.faction);
      for (const note of notes)
        if (note.at === at) playNote(desk, note, nextAt);
      nextAt += STEP_SECONDS;
      step += 1;
    }
  };

  const timer = window.setInterval(tick, TICK_MS);
  tick();
  return () => {
    window.clearInterval(timer);
    if (!desk) return;
    const last = desk;
    const now = last.ctx.currentTime;
    last.fader.gain.cancelScheduledValues(now);
    last.fader.gain.setTargetAtTime(0.0001, now, 0.15);
    window.setTimeout(last.disconnect, 1200);
  };
}
