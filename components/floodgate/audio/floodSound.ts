import {
  disconnectOnEnd,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import { type Band, createBand, FIRST_TONES } from "./band";
import { RATE, type Slowly } from "./dsp";
import {
  isNoise,
  makeNoise,
  type Noise,
  NOISES,
  RECIPES,
  renderNoise,
} from "./effects";
import {
  bufferFor,
  createHall,
  isKept,
  kept,
  keyOfSound,
  panned,
  sound,
} from "./ensemble";
import { callerIn, callsAfter, NATURE_VERSIONS, renderCall } from "./nature";
import type { Force } from "./score";
import { createSpeaker } from "./speaker";
import { MADE_AT, TUNED } from "./smallNoises";
import { homeOf, isSting, type Sting, STINGS } from "./stings";
import type { PieceId } from "./tunes";
import type { FloodSound, Mood, SoundId, World } from "./types";
import { type Bed, BEDS, bedsAt, brightAt, paceAt, renderBed } from "./water";

/** Beside the band and the narrator. */
const EFFECTS_LEVEL = 0.75;
const WATER_LEVEL = 0.24;
const STING_LEVEL = 0.27;
/** The river makes a little room for the narrator, the band makes more. */
const WATER_UNDER_VOICE = 0.55;
/** How much is worked out at each tick, so a frame is never missed. */
const WORK_MS = 5;
/** More than this at once is a mess, and an old iPad's limit. */
const MOST_AT_ONCE = 12;
/** A game that stops telling us how the river runs has stopped it. */
const FORGOTTEN_S = 1.5;
const STING_GAP_S = 0.35;
const STING_S: Record<Sting, number> = {
  goal: 1.1,
  awake: 3.2,
  find: 2.2,
  held: 1.6,
  over: 2,
  best: 3.2,
  won: 1.8,
  lost: 0.9,
  rank: 2.6,
  granted: 1.3,
};
/** The milestones, hamlet to full house. */
const RANKS = 5;
/** The band keeps out of the way for this long when a tank is let go. */
const SURGE_S = [2.5, 6] as const;
/** Before the front of it arrives, the whole valley holds its breath. */
const BREATH_S = 1.45;
const UNDER_BREATH = 0.25;
/** A tank that rises no more isn't news for long: it creaks on, but seldom. */
const CALMS_S = 10;
/** Always heard, however much is going on. */
const BIG: ReadonlySet<Noise> = new Set(["burst", "boom", "surge"]);

const FORCE: Record<Exclude<Mood, "off">, Force> = {
  title: 1,
  calm: 0,
  river: 1,
  flood: 2,
  build: 1,
};

const STILL: World = {
  rush: 0,
  gate: 0,
  mood: "off",
  valley: "creek",
  lava: 0,
  tank: 0,
  surge: 0,
  green: 0,
};
const share = (v: number): number => Math.min(1, Math.max(0, v || 0));

const pieceOf = ({ mood, valley }: World): PieceId | null =>
  mood === "off" ? null : mood === "title" || mood === "build" ? mood : valley;

interface Running {
  source: AudioBufferSourceNode;
  level: GainNode;
}

/** Everything built on one audio context; iOS may throw it away. */
interface Rig {
  engine: VoiceEngine;
  effects: GainNode;
  water: GainNode;
  bright: BiquadFilterNode;
  hall: ConvolverNode;
  beds: Partial<Record<Bed, Running>>;
  band: Band | null;
  atOnce: number;
  natureAt: number;
  creakAt: number;
  /** Where each fader was last sent. */
  told: Record<string, number>;
}

export interface FloodEngine extends FloodSound {
  setMusicOn: (isOn: boolean) => void;
  setEffectsOn: (isOn: boolean) => void;
  setVoiceOn: (isOn: boolean) => void;
  /** Keeps the band ahead of the clock: every 60 ms or so. */
  tick: () => void;
  close: () => void;
}

/** Runs faster as the water does. */
const FLOWS: ReadonlySet<Bed> = new Set(["trickle", "babble", "rush", "roar"]);

/** Something to work out ahead of time, at once or a little at a time. */
type Job = () => Generator | void;

const bedKey = (bed: Bed) => `bed:${bed}`;
const noiseKey = (id: Noise, version: number) => `noise:${id}${version}`;

function* oneSided(id: Noise, version: number): Slowly<Float32Array[]> {
  return [yield* makeNoise(id, version)];
}

function* keepLater(
  ctx: BaseAudioContext,
  key: string,
  work: Slowly<Float32Array[]>
) {
  const data = yield* work;
  kept(ctx, key, () => ({ data, rate: RATE }));
}

/** The game's sound without React: it asks for the engine at every call. */
export function createFloodSound(
  engineNow: () => VoiceEngine | null
): FloodEngine {
  let rig: Rig | null = null;
  let isMusicOn = true;
  let isEffectsOn = true;
  let isVoiceOn = true;
  let isTalking = false;
  let now_: World = STILL;
  let toldAt = -Infinity;
  let stingUntil = 0;
  let surgeUntil = 0;
  let breathUntil = 0;
  /** How far the tank last rose, and when. */
  let rose = { to: 0, at: 0 };
  let work: Job[] = [];
  /** The one that was put down at the last tick. */
  let unfinished: Generator | null = null;
  let workFor: PieceId | null | undefined;
  const playedAt = new Map<SoundId | Noise, number>();
  const last = new Map<string, number>();

  const speaker = createSpeaker(
    () => (isVoiceOn ? engineNow() : null),
    (isIt) => {
      if (isIt === isTalking) return;
      isTalking = isIt;
      if (!rig) return;
      rig.band?.dip("voice", isIt);
      setWaterLevel(rig);
    }
  );

  /** Moves a fader, unless it is on its way there already. */
  const toward = (
    r: Rig,
    name: string,
    param: AudioParam,
    to: number,
    tau: number
  ) => {
    const had = r.told[name];
    if (had !== undefined && Math.abs(had - to) <= 0.015 * Math.abs(had))
      return;
    r.told[name] = to;
    param.setTargetAtTime(to, r.engine.ctx.currentTime, tau);
  };

  /** Another version than last time. */
  const another = (name: string, versions: number): number => {
    const had = last.get(name);
    let pick = Math.floor(
      Math.random() * (had === undefined ? versions : versions - 1)
    );
    if (had !== undefined && pick >= had) pick += 1;
    pick = Math.min(pick, versions - 1);
    last.set(name, pick);
    return pick;
  };

  /** Another version than last time, of those that are ready if any is. */
  const noiseBuffer = (ctx: BaseAudioContext, id: Noise): AudioBuffer => {
    const { versions } = RECIPES[id];
    let version = another(id, versions);
    for (let i = 0; i < versions && !isKept(noiseKey(id, version)); i += 1)
      version = (version + 1) % versions;
    last.set(id, version);
    return kept(ctx, noiseKey(id, version), () => ({
      data: [renderNoise(id, version)],
      rate: RATE,
    }));
  };

  function setWaterLevel(r: Rig) {
    const level =
      (isEffectsOn ? WATER_LEVEL : 0) * (isTalking ? WATER_UNDER_VOICE : 1);
    r.water.gain.setTargetAtTime(
      level,
      r.engine.ctx.currentTime,
      isTalking ? 0.1 : 0.35
    );
  }

  function own(): Rig | null {
    const engine = engineNow();
    if (!engine) return null;
    if (rig?.engine === engine) return rig;
    const { ctx, bus } = engine;
    const effects = ctx.createGain();
    effects.gain.value = isEffectsOn ? EFFECTS_LEVEL : 0;
    effects.connect(bus);
    const bright = ctx.createBiquadFilter();
    bright.type = "lowpass";
    bright.frequency.value = brightAt(0);
    bright.Q.value = 0.2;
    const water = ctx.createGain();
    water.gain.value = isEffectsOn ? WATER_LEVEL : 0;
    bright.connect(water).connect(bus);
    const hall = createHall(engine);
    hall.connect(bus);
    rig = {
      engine,
      effects,
      water,
      bright,
      hall,
      beds: {},
      band: null,
      atOnce: 0,
      natureAt: ctx.currentTime + 4,
      creakAt: 0,
      told: {},
    };
    playedAt.clear();
    stingUntil = 0;
    surgeUntil = 0;
    breathUntil = 0;
    rose = { to: 0, at: 0 };
    workFor = undefined;
    if (isVoiceOn) speaker.loadAll();
    return rig;
  }

  function planWork(r: Rig) {
    const piece = pieceOf(now_);
    if (workFor === piece) return;
    workFor = piece;
    const { ctx } = r.engine;
    const tones = (piece && r.band?.wants(piece)) ?? [];
    const tone =
      ([voice, midi]: (typeof tones)[number]): Job =>
      () => {
        if (!isKept(keyOfSound(voice, midi))) bufferFor(ctx, voice, midi);
      };
    const noise =
      (id: Noise, version: number): Job =>
      () =>
        isKept(noiseKey(id, version))
          ? undefined
          : keepLater(ctx, noiseKey(id, version), oneSided(id, version));
    const bed =
      (id: Bed): Job =>
      () =>
        isKept(bedKey(id))
          ? undefined
          : keepLater(ctx, bedKey(id), renderBed(id));
    // The valley's own first, then what a tap may want, then all the rest.
    const own = now_.valley === "volcano" ? "lava" : "surf";
    const isOwn = (id: Bed) =>
      id === own && (id === "lava" || now_.valley === "beach");
    const soon: Noise[] = ["tap", "stop", "gate-up", "dig", "creak", "surge"];
    const later = NOISES.filter((id) => !soon.includes(id));
    work = [
      ...tones.slice(0, FIRST_TONES).map(tone),
      ...soon.map((id) => noise(id, 0)),
      ...BEDS.filter(isOwn).map(bed),
      ...(["trickle", "babble"] as const).map(bed),
      ...tones.slice(FIRST_TONES).map(tone),
      ...(["press", "rush", "roar", "wind", "leaves"] as const).map(bed),
      ...later.map((id) => noise(id, 0)),
      ...NOISES.flatMap((id) =>
        Array.from({ length: RECIPES[id].versions }, (_, v) => noise(id, v))
      ),
    ];
  }

  function doWork() {
    const from = Date.now();
    while (Date.now() - from < WORK_MS) {
      if (unfinished) {
        if (unfinished.next().done) unfinished = null;
        continue;
      }
      const job = work.shift();
      if (!job) return;
      unfinished = job() ?? null;
    }
  }

  function runWater(r: Rig) {
    const { ctx } = r.engine;
    const now = ctx.currentTime;
    const isIdle = Date.now() - toldAt > FORGOTTEN_S * 1000;
    const { rush, valley, mood } = now_;
    const isOff = isIdle || mood === "off";
    const levels = bedsAt({
      ...(isOff ? STILL : now_),
      isBeach: !isOff && valley === "beach",
    });
    if (isOff || mood === "title" || mood === "build") levels.wind = 0;
    const isBreath = now < breathUntil;
    if (isBreath) {
      for (const bed of FLOWS) levels[bed] *= UNDER_BREATH;
      levels.press = 0;
    }
    // It calms down once there is nothing new to say.
    if (now - rose.at > CALMS_S) levels.press *= 0.4;
    toward(r, "bright", r.bright.frequency, brightAt(rush), 0.4);
    for (const bed of BEDS) {
      const level = levels[bed];
      const running = r.beds[bed];
      if (running) {
        toward(
          r,
          bed,
          running.level.gain,
          level,
          isBreath ? 0.12 : level ? 0.3 : 0.7
        );
        if (bed === "press")
          toward(
            r,
            "press pace",
            running.source.playbackRate,
            0.8 + 0.38 * now_.tank,
            0.4
          );
        else if (FLOWS.has(bed))
          toward(
            r,
            `${bed} pace`,
            running.source.playbackRate,
            paceAt(rush),
            0.5
          );
        continue;
      }
      if (level < 0.01 || !isEffectsOn || !isKept(bedKey(bed))) continue;
      const source = ctx.createBufferSource();
      source.buffer = kept(ctx, bedKey(bed), () => ({ data: [], rate: RATE }));
      source.loop = true;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(level, now, 0.3);
      source.connect(gain).connect(r.bright);
      source.start(0, Math.random() * (source.buffer.duration - 0.1));
      r.beds[bed] = { source, level: gain };
    }
  }

  function playBuffer(
    r: Rig,
    buffer: AudioBuffer,
    level: number,
    speed: number,
    pan: number
  ) {
    const { ctx } = r.engine;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = speed;
    const gain = ctx.createGain();
    gain.gain.value = level;
    const place = panned(ctx, pan);
    source.connect(gain).connect(place).connect(r.effects);
    source.start(ctx.currentTime + 0.005);
    r.atOnce += 1;
    disconnectOnEnd(source, [source, gain, place]);
    const clear = source.onended as (() => void) | null;
    source.onended = () => {
      r.atOnce -= 1;
      clear?.();
    };
  }

  function runNature(r: Rig, now: number) {
    if (now < r.natureAt || !isEffectsOn) return;
    const { mood, valley, rush, green, tank } = now_;
    r.natureAt = now + callsAfter(green, Math.random);
    const isQuiet = rush < 0.4 && tank < 0.7;
    if (!isQuiet || (mood !== "calm" && mood !== "river")) return;
    const who = callerIn(valley, green, Math.random);
    if (!who) return;
    if ("noise" in who) return playNoise(r, who.noise, Math.random(), 1.2);
    const version = another("nature", NATURE_VERSIONS);
    const buffer = kept(r.engine.ctx, `nature:${who.call}${version}`, () => ({
      data: [renderCall(who.call, version)],
      rate: RATE,
    }));
    playBuffer(
      r,
      buffer,
      who.level * (0.5 + 0.5 * Math.random()),
      0.94 + 0.12 * Math.random(),
      1.2 * Math.random() - 0.6
    );
  }

  /** The gate creaks more and more often, and groans when it is near full. */
  function runTank(r: Rig, now: number) {
    const { tank, mood } = now_;
    if (tank < rose.to - 0.02 || tank > rose.to + 0.01)
      rose = { to: tank, at: now };
    if (tank < 0.12 || mood === "off" || Date.now() - toldAt > 1000) {
      r.creakAt = Math.max(r.creakAt, now + 0.6);
      return;
    }
    if (now < r.creakAt || !isEffectsOn) return;
    const isOld = now - rose.at > CALMS_S;
    const wait = isOld ? 16 : 4.6 - 3 * tank;
    r.creakAt = now + wait * (0.65 + 0.7 * Math.random());
    // A narrator, or a tune, has the floor.
    if (isTalking || stingUntil) return;
    const isGroan = tank > 0.78 && Math.random() < 0.5;
    const size = isOld ? 0 : isGroan ? (tank - 0.78) / 0.22 : tank;
    playNoise(r, isGroan ? "groan" : "creak", size, 0.5);
  }

  function playNoise(r: Rig, id: Noise, size: number, wide = 0.36) {
    const { level, speed } = RECIPES[id];
    const step = TUNED[id];
    // In the key of the band, or nearly where it was last time.
    const pace =
      step === undefined
        ? speed[0] *
          (speed[1] / speed[0]) ** size *
          (0.96 + 0.08 * Math.random())
        : 2 ** ((homeOf(pieceOf(now_) ?? "title") + step - MADE_AT) / 12);
    playBuffer(
      r,
      noiseBuffer(r.engine.ctx, id),
      (level[0] + (level[1] - level[0]) * size) * (0.9 + 0.2 * Math.random()),
      pace,
      wide * (Math.random() - 0.5)
    );
  }

  function playSting(r: Rig, id: Sting, size: number) {
    const { ctx } = r.engine;
    const writes = STINGS[id];
    const home = homeOf(pieceOf(now_) ?? "title");
    const out = ctx.createGain();
    out.gain.value = STING_LEVEL;
    const wet = ctx.createGain();
    wet.gain.value = 0.3;
    out.connect(r.effects);
    out.connect(wet).connect(r.hall);
    const at = ctx.currentTime + 0.02;
    // A rank has its own, by how far up it is; of the others any will do.
    const which =
      id === "rank"
        ? Math.max(0, Math.min(RANKS, Math.round(size * RANKS)) - 1)
        : another(id, writes.length);
    for (const note of writes[which](home))
      sound(ctx, out, note, at + note.at, note.long);
    setTimeout(() => {
      out.disconnect();
      wet.disconnect();
    }, 6500);
    stingUntil = Math.max(stingUntil, at + STING_S[id]);
    r.band?.dip("sting", true);
  }

  return {
    play(id, n = 0.5) {
      if (!isEffectsOn) return;
      const r = own();
      if (!r) return;
      const { ctx } = r.engine;
      const now = ctx.currentTime;
      // A small charge goes on below what any real boom is.
      const least = id === "boom" ? -1 : 0;
      const size = Math.min(1, Math.max(least, Number.isFinite(n) ? n : 0.5));
      const gap = isNoise(id) ? RECIPES[id].gap : STING_GAP_S;
      if (now - (playedAt.get(id) ?? -Infinity) < gap) return;
      playedAt.set(id, now);
      if (isSting(id)) playSting(r, id, size);
      // The friendly flop has a real one under it.
      const noise = id === "over" ? "splash" : id;
      if (!isNoise(noise)) return;
      const isBig = BIG.has(noise);
      if (r.atOnce >= MOST_AT_ONCE && !isBig) return;
      playNoise(r, noise, size, isBig ? 0 : 0.36);
      if (id !== "surge") return;
      breathUntil = now + BREATH_S;
      surgeUntil = now + SURGE_S[0] + (SURGE_S[1] - SURGE_S[0]) * size;
      r.band?.dip("surge", true);
    },
    world(w) {
      now_ = {
        ...w,
        rush: share(w.rush),
        lava: share(w.lava),
        tank: share(w.tank),
        surge: share(w.surge),
        green: share(w.green),
      };
      toldAt = Date.now();
    },
    say: speaker.say,
    hush: speaker.hush,
    setMusicOn(isOn) {
      isMusicOn = isOn;
      const band = rig?.band;
      if (isOn || !rig || !band) return;
      rig.band = null;
      workFor = undefined;
      band.fade(0, 0.08);
      setTimeout(band.close, 700);
    },
    setEffectsOn(isOn) {
      isEffectsOn = isOn;
      if (!rig) return;
      rig.effects.gain.setTargetAtTime(
        isOn ? EFFECTS_LEVEL : 0,
        rig.engine.ctx.currentTime,
        0.04
      );
      setWaterLevel(rig);
    },
    setVoiceOn(isOn) {
      isVoiceOn = isOn;
      if (!isOn) speaker.hush();
      else if (rig) speaker.loadAll();
    },
    tick() {
      const r = own();
      if (!r) return;
      const now = r.engine.ctx.currentTime;
      const piece = pieceOf(now_);
      if (isMusicOn && piece && !r.band) {
        r.band = createBand(r.engine, r.hall);
        r.band.fade(1, 0.15);
        if (isTalking) r.band.dip("voice", true);
        workFor = undefined;
      }
      planWork(r);
      doWork();
      if (stingUntil && now > stingUntil) {
        stingUntil = 0;
        r.band?.dip("sting", false);
      }
      if (surgeUntil && now > surgeUntil) {
        surgeUntil = 0;
        r.band?.dip("surge", false);
      }
      r.band?.play(
        piece,
        now_.mood === "off" ? 0 : FORCE[now_.mood],
        now_.rush
      );
      r.band?.tick(now);
      runWater(r);
      runNature(r, now);
      runTank(r, now);
    },
    close() {
      speaker.hush();
      rig?.band?.close();
      for (const bed of BEDS) rig?.beds[bed]?.source.stop();
      rig = null;
      workFor = undefined;
    },
  };
}
