import { buildNoise } from "@/components/game-audio/primitives";
import type { Moment } from "@/components/tattletale/audio/music/arrange";
import { Conductor } from "@/components/tattletale/audio/music/conductor";
import type { Voice } from "@/components/tattletale/audio/music/notes";
import { loadKit, Player } from "@/components/tattletale/audio/music/player";
import type { Cue } from "@/components/tattletale/audio/music/stings";
import { recipeOf } from "@/components/tattletale/audio/noises";

/** What happens in a scene, second by second. */
export interface Step {
  at: number;
  play?: Moment;
  heat?: number;
  climb?: number;
  cue?: Cue;
  secs?: number;
}
export interface Scene {
  secs: number;
  seed: number;
  steps: readonly Step[];
  only?: readonly Voice[];
  /** The last seconds go quiet. */
  fade?: number;
}

const RATE = 48000;
const EVERY = 0.05;
/** As the game has it: the music's own level, then the whole game's. */
const LEVEL = 0.8 * 0.8;

const text = (d: Float32Array): string => {
  const u = new Uint8Array(d.buffer);
  let s = "";
  for (let i = 0; i < u.length; i += 32768)
    s += String.fromCharCode(...u.subarray(i, i + 32768));
  return btoa(s);
};

/** Plays a scene through the game's own conductor and player, faster than life. */
export async function render(scene: Scene): Promise<string[]> {
  const ctx = new OfflineAudioContext(2, Math.round(RATE * scene.secs), RATE);
  const engine = {
    ctx: ctx as unknown as AudioContext,
    white: buildNoise(ctx as unknown as AudioContext, false),
    brown: buildNoise(ctx as unknown as AudioContext, true),
  };
  // The same limiter as every game goes through.
  const limiter = ctx.createDynamicsCompressor();
  limiter.connect(ctx.destination);
  const out = ctx.createGain();
  out.gain.value = LEVEL;
  out.connect(limiter);
  if (scene.fade) {
    out.gain.setValueAtTime(LEVEL, scene.secs - scene.fade);
    out.gain.linearRampToValueAtTime(0, scene.secs - 0.05);
  }
  const house = ctx.createGain();
  house.gain.value = 0.64 * 0.7;
  house.connect(limiter);
  const player = new Player(ctx, out);
  player.ready(await loadKit(() => ctx));
  const band = new Conductor(scene.seed);
  const steps = [...scene.steps];
  const go = () => {
    const now = ctx.currentTime;
    while (steps.length > 0 && steps[0].at <= now + 1e-6) {
      const s = steps.shift()!;
      if (s.cue) band.cue(s.cue, now, s.secs);
      if (s.play) band.play(s.play, now);
      if (s.heat !== undefined) band.feel(s.heat);
      if (s.climb !== undefined) band.rise(s.climb);
      if (band.cut !== null) {
        player.stop(band.cut);
        band.cut = null;
      }
    }
    for (const p of band.next(now, now + 0.22)) {
      if (scene.only && !scene.only.includes(p.note.voice)) continue;
      if (p.note.voice !== "clock") player.play(p);
      else {
        const g = ctx.createGain();
        g.gain.value = p.note.loud;
        g.connect(house);
        recipeOf(p.note.midi ? "tock" : "tick")({ ...engine, bus: g }, p.t);
      }
    }
  };
  go();
  for (let t = EVERY; t < scene.secs; t += EVERY)
    void ctx.suspend(t).then(() => {
      go();
      void ctx.resume();
    });
  const sound = await ctx.startRendering();
  return [0, 1].map((c) => text(sound.getChannelData(c)));
}
