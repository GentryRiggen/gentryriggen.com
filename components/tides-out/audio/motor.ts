import type { VoiceEngine } from "@/components/game-audio/primitives";
import { ENGINES, type Gearbox, type Running, start } from "./engines";
import type { MotorKind, MotorState } from "./types";

/**
 * The motor, heard more than anything else in the game: the driver's foot,
 * the gears and the tyres. What turns over is in `engines.ts`.
 */

/** The gear for a pace: up at the top of one, down well below it. */
export function gearFor(
  pace: number,
  gear: number,
  { gears }: Gearbox = ENGINES.petrol.box
): number {
  let next = Math.min(gear, gears.length - 1);
  while (next < gears.length - 1 && pace > gears[next]) next += 1;
  while (next > 0 && pace < gears[next - 1] * 0.82) next -= 1;
  return next;
}

/** Bangs a second: up through each gear, back a bit at the change. */
export function bangsFor(
  pace: number,
  gear: number,
  isAir: boolean,
  isTurbo: boolean,
  box: Gearbox = ENGINES.petrol.box
): number {
  if (pace < 0.03 && !isAir) return box.idle;
  const top = gear === box.gears.length - 1 ? 1.25 : box.gears[gear];
  let bangs = box.low + box.rise * Math.min(1.12, pace / top);
  if (isTurbo) bangs *= 1.09;
  // Nothing to push against: up she goes.
  if (isAir) bangs = bangs * 1.25 + box.air;
  return Math.min(box.redline, bangs);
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
  set: (state: MotorState, now: number) => void;
  stop: (now: number) => void;
}

export function createMotor(engine: VoiceEngine, out: AudioNode): Motor {
  const { ctx } = engine;
  const tyreLevel = ctx.createGain();
  tyreLevel.gain.value = 0;
  tyreLevel.connect(out);
  const tyre = ctx.createBiquadFilter();
  tyre.type = "bandpass";
  tyre.frequency.value = 900;
  tyre.Q.value = 0.6;
  tyre.connect(tyreLevel);
  const rubber = ctx.createBufferSource();
  rubber.buffer = engine.white;
  rubber.loop = true;
  rubber.connect(tyre);
  rubber.start(0, 1);

  let kind: MotorKind | null = null;
  let running: Running | null = null;
  let gear = 0;
  let lastPace = 0;
  let load = 0;
  let changedAt = -1;
  let idleSince = -1;

  return {
    set(state, now) {
      const to = (param: AudioParam, value: number, tau: number) =>
        param.setTargetAtTime(value, now, tau);
      const pace = Math.min(1.5, Math.max(0, state.pace));
      const part = Math.min(4, Math.max(0, state.engine)) / 4;
      const wanted = state.car ?? "petrol";
      if (!running || kind !== wanted) {
        // The old one fades out under the new one coming in.
        running?.leave(now);
        running = start(engine, wanted, out);
        kind = wanted;
        gear = gearFor(pace, 0, ENGINES[wanted].box);
        changedAt = -1;
      }
      const { box, level, rest } = ENGINES[wanted];
      const was = gear;
      gear = gearFor(pace, gear, box);
      if (gear > was) changedAt = now;
      const isChanging = changedAt >= 0 && now - changedAt < box.changeS;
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
      running.set(
        {
          now,
          pace,
          load,
          part,
          bangs: bangsFor(pace, gear, state.isAir, state.isTurbo, box) * wander,
          isAir: state.isAir,
          isTurbo: state.isTurbo,
        },
        to
      );
      // Ticking over for a while, she settles down and lets you listen.
      const isIdle = pace < 0.03 && !state.isAir;
      if (!isIdle) idleSince = -1;
      else if (idleSince < 0) idleSince = now;
      to(
        running.out.gain,
        level *
          (0.34 + 0.16 * Math.min(1, pace) + 0.24 * load) *
          (isChanging ? 0.5 : 1) *
          (state.isAir ? 0.85 : 1) *
          (isIdle ? rest * (now - idleSince > 4 ? 0.5 : 1) : 1),
        isChanging ? 0.03 : 0.09
      );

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
      running?.leave(now);
      tyreLevel.gain.setTargetAtTime(0, now, 0.05);
      rubber.stop(now + 0.4);
      rubber.onended = () => {
        for (const node of [rubber, tyre, tyreLevel]) node.disconnect();
      };
    },
  };
}
