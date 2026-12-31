import {
  disconnectOnEnd,
  loopingNoise,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import type { SeaId } from "@/lib/tides-out/ids";
import { type Band, createBand } from "./band";
import { GAP, GAP_S, playEffect } from "./effects";
import { type Key, kitOf } from "./kit";
import { createMotor, type Motor } from "./motor";
import { createNarrator } from "./narrator";
import { THEMES } from "./tunes";
import type { Mood, SoundId, TideSound } from "./types";
import { wonkEffect, wonkGap } from "./wonk";

/** How loud the effects are, beside the band. */
const EFFECTS_LEVEL = 0.8;
const MOTOR_LEVEL = 0.5;
/** A game that stops telling us about the motor has stopped it. */
const MOTOR_SILENT_S = 0.7;
/** A device that never says a line has ended gets its music back anyway. */
const lineMs = (text: string) => Math.min(9000, 1200 + 80 * text.length);

/** Everything built on one audio context; iOS may throw it away. */
interface Rig {
  engine: VoiceEngine;
  effects: GainNode;
  band: Band | null;
  motor: Motor | null;
  motorOut: GainNode;
  /** When the motor was last heard from. */
  motorAt: number;
  sea: {
    level: GainNode;
    filter: BiquadFilterNode;
    source: AudioScheduledSourceNode;
  } | null;
}

export interface TideEngine extends TideSound {
  setMusicOn: (isOn: boolean) => void;
  setEffectsOn: (isOn: boolean) => void;
  setVoiceOn: (isOn: boolean) => void;
  /** Keeps the band ahead of the clock: every 60 ms or so. */
  tick: () => void;
  close: () => void;
}

/** The game's sound without React: it asks for the engine at every call. */
export function createTideSound(
  engineNow: () => VoiceEngine | null
): TideEngine {
  let rig: Rig | null = null;
  let isMusicOn = true;
  let isEffectsOn = true;
  let isVoiceOn = true;
  let wish: { mood: Mood; sea: SeaId } = { mood: "off", sea: "coral" };
  let roar = 0;
  let isTalking = false;
  let lineTimer: ReturnType<typeof setTimeout> | undefined;
  const playedAt = new Map<string, number>();
  const narrator = createNarrator(engineNow);

  function own(): Rig | null {
    const engine = engineNow();
    if (!engine) return null;
    if (rig?.engine === engine) return rig;
    const { ctx } = engine;
    const effects = ctx.createGain();
    effects.gain.value = EFFECTS_LEVEL;
    effects.connect(engine.bus);
    const motorOut = ctx.createGain();
    motorOut.gain.value = MOTOR_LEVEL;
    motorOut.connect(effects);
    rig = {
      engine,
      effects,
      band: null,
      motor: null,
      motorOut,
      motorAt: 0,
      sea: null,
    };
    playedAt.clear();
    return rig;
  }

  function startBand(r: Rig): Band {
    if (r.band) return r.band;
    const band = createBand(r.engine);
    band.fade(1, 0.15);
    if (isTalking) band.dip(true);
    band.prepare(wish.sea);
    r.band = band;
    return band;
  }

  function stopBand() {
    const band = rig?.band;
    if (!rig || !band) return;
    rig.band = null;
    band.fade(0, 0.08);
    setTimeout(band.close, 700);
  }

  function key(): Key {
    const { tonic, isMinor } = THEMES[wish.sea];
    return { tonic: tonic + (wish.mood === "hurry" ? 2 : 0), isMinor };
  }

  function talking(isIt: boolean) {
    clearTimeout(lineTimer);
    isTalking = isIt;
    rig?.band?.dip(isIt);
  }

  function silence() {
    narrator.hush();
    if (isTalking) talking(false);
  }

  function setRoar(r: Rig) {
    const { ctx, brown } = r.engine;
    if (!r.sea) {
      if (roar < 0.01) return;
      const source = loopingNoise(ctx, brown);
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 300;
      filter.Q.value = 0.45;
      const level = ctx.createGain();
      level.gain.value = 0;
      source.connect(filter).connect(level).connect(r.effects);
      r.sea = { level, filter, source };
    }
    const now = ctx.currentTime;
    r.sea.level.gain.setTargetAtTime(0.75 * roar, now, 0.25);
    r.sea.filter.frequency.setTargetAtTime(280 + 560 * roar, now, 0.3);
    if (roar >= 0.01) return;
    disconnectOnEnd(r.sea.source, [r.sea.source, r.sea.filter, r.sea.level]);
    r.sea.source.stop(now + 1.5);
    r.sea = null;
  }

  function stopMotor(r: Rig) {
    r.motor?.stop(r.engine.ctx.currentTime);
    r.motor = null;
  }

  return {
    play(id, n = 0) {
      if (!isEffectsOn) return;
      const r = own();
      if (!r) return;
      const now = r.engine.ctx.currentTime;
      const last = playedAt.get(id);
      if (last !== undefined && now - last < (GAP[id] ?? GAP_S)) return;
      playedAt.set(id, now);
      playEffect({ ...r.engine, bus: r.effects }, id, n, key());
    },
    wonk(id, what, hard = 1) {
      const effect = isEffectsOn ? wonkEffect(id, what) : undefined;
      const r = effect ? own() : null;
      if (!r || !effect) return;
      const now = r.engine.ctx.currentTime;
      const key2 = `${id}-${what}`;
      const last = playedAt.get(key2);
      if (last !== undefined && now - last < wonkGap(id, what)) return;
      playedAt.set(key2, now);
      effect(kitOf({ ...r.engine, bus: r.effects }, 1.4), hard, key());
    },
    motor(state) {
      if (!isEffectsOn) return;
      const r = state ? own() : rig;
      if (!r || (!state && !r.motor)) return;
      const now = r.engine.ctx.currentTime;
      r.motorAt = now;
      r.motor ??= createMotor(r.engine, r.motorOut);
      if (state) r.motor.set(state, now);
      else stopMotor(r);
    },
    sea(loud) {
      roar = Math.min(1, Math.max(0, loud));
      const r = isEffectsOn ? own() : null;
      if (r) setRoar(r);
    },
    music(mood, sea) {
      if (sea !== wish.sea) rig?.band?.prepare(sea);
      wish = { mood, sea };
      const band = isMusicOn ? rig?.band : null;
      band?.conductor.music(mood, sea, band.ctx.currentTime);
    },
    tag(kind) {
      const band = isMusicOn ? rig?.band : null;
      band?.conductor.tag(kind, wish.sea, band.ctx.currentTime);
      // A new context, or the music switched on, stays at rest too.
      wish = { mood: "off", sea: wish.sea };
    },
    say(text) {
      if (!isVoiceOn || !text) return;
      if (!narrator.say(text, () => talking(false))) return talking(false);
      talking(true);
      lineTimer = setTimeout(() => talking(false), lineMs(text));
    },
    isTalking: () => isTalking,
    loadVoice() {
      if (isVoiceOn) narrator.loadAll();
    },
    hush: silence,
    setMusicOn(isOn) {
      isMusicOn = isOn;
      if (!isOn) stopBand();
    },
    setEffectsOn(isOn) {
      isEffectsOn = isOn;
      if (!rig) return;
      const now = rig.engine.ctx.currentTime;
      rig.effects.gain.setTargetAtTime(isOn ? EFFECTS_LEVEL : 0, now, 0.04);
      if (!isOn) stopMotor(rig);
      else setRoar(rig);
    },
    setVoiceOn(isOn) {
      isVoiceOn = isOn;
      if (!isOn) silence();
    },
    tick() {
      const r = own();
      if (!r) return;
      const now = r.engine.ctx.currentTime;
      if (r.motor && now - r.motorAt > MOTOR_SILENT_S) stopMotor(r);
      if (isEffectsOn && roar >= 0.01 && !r.sea) setRoar(r);
      if (!isMusicOn || (wish.mood === "off" && !r.band)) return;
      if (!r.band)
        startBand(r).conductor.music(
          wish.mood,
          wish.sea,
          r.engine.ctx.currentTime
        );
      r.band?.tick(now);
    },
    close() {
      stopBand();
      silence();
      if (rig) stopMotor(rig);
      rig = null;
    },
  };
}
