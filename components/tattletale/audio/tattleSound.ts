import type { VoiceEngine } from "@/components/game-audio/primitives";
import type { Cue } from "@/lib/tattletale/voice/script";
import { Band, type Mood } from "./band";
import { type NoiseId, recipeOf } from "./noises";
import { createSpeaker, type Place2 } from "./speaker";

/** The mixing desk: the house, the band, and two voices. */

const EFFECTS = 0.8;
const MUSIC = 0.5;
const VOICE = 0.95;
/** The band steps back while somebody talks. */
const UNDER_VOICE = 0.45;
const MOST = 26;

interface Rig {
  engine: VoiceEngine;
  effects: GainNode;
  muffle: BiquadFilterNode;
  music: GainNode;
  voice: GainNode;
  band: Band;
  steam: GainNode;
}

export class TattleSound {
  private rig: Rig | null = null;
  private mood: Mood = "off";
  private isMusicOn = true;
  private isEffectsOn = true;
  private isVoiceOn = true;
  private isTalking = false;
  private muffled = 0;
  private atOnce = 0;
  /** Where Gran is, to the ear. */
  gran: Place2 = { pan: 0, gain: VOICE };
  private readonly speaker = createSpeaker(
    () => {
      const rig = this.isVoiceOn ? this.now() : null;
      return rig && { ...rig.engine, bus: rig.voice };
    },
    (who) => (who === "gran" ? this.gran : { pan: 0, gain: VOICE }),
    (isTalking) => {
      this.isTalking = isTalking;
      this.mix();
    }
  );

  constructor(private readonly engineNow: () => VoiceEngine | null) {}

  /** What everything goes through; made again if iOS took the last one. */
  private now(): Rig | null {
    const engine = this.engineNow();
    if (!engine) return null;
    if (this.rig?.engine === engine) return this.rig;
    const { ctx } = engine;
    const gain = (v: number, to: AudioNode) => {
      const g = ctx.createGain();
      g.gain.value = v;
      g.connect(to);
      return g;
    };
    const muffle = ctx.createBiquadFilter();
    muffle.type = "lowpass";
    muffle.frequency.value = 18000;
    muffle.connect(engine.bus);
    const effects = gain(EFFECTS, muffle);
    const music = gain(0, engine.bus);
    const voice = gain(1, engine.bus);
    const steam = gain(0, effects);
    const hiss = ctx.createBufferSource();
    hiss.buffer = engine.white;
    hiss.loop = true;
    const high = ctx.createBiquadFilter();
    high.type = "bandpass";
    high.frequency.value = 4200;
    hiss.connect(high).connect(steam);
    hiss.start();
    this.rig = {
      engine,
      effects,
      muffle,
      music,
      voice,
      steam,
      band: new Band(engine, music),
    };
    this.rig.band.play(this.mood);
    this.mix();
    return this.rig;
  }

  private mix(): void {
    const { rig } = this;
    if (!rig) return;
    const t = rig.engine.ctx.currentTime;
    rig.music.gain.setTargetAtTime(
      this.isMusicOn ? MUSIC * (this.isTalking ? UNDER_VOICE : 1) : 0,
      t,
      0.12
    );
    rig.effects.gain.setTargetAtTime(this.isEffectsOn ? EFFECTS : 0, t, 0.05);
  }

  setMusicOn(isOn: boolean): void {
    this.isMusicOn = isOn;
    this.mix();
  }
  setEffectsOn(isOn: boolean): void {
    this.isEffectsOn = isOn;
    this.mix();
  }
  setVoiceOn(isOn: boolean): void {
    if (this.isVoiceOn && !isOn) this.speaker.hush();
    this.isVoiceOn = isOn;
  }

  play(mood: Mood): void {
    this.mood = mood;
    this.now()?.band.play(mood);
  }

  /** One sound, from over there. */
  noise(id: NoiseId, pan = 0, gain = 1, after = 0): void {
    const rig = this.isEffectsOn ? this.now() : null;
    if (!rig || this.atOnce >= MOST || gain < 0.02) return;
    const { ctx } = rig.engine;
    const out = ctx.createGain();
    out.gain.value = gain;
    let last: AudioNode = out;
    if (pan !== 0 && typeof ctx.createStereoPanner === "function") {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-0.9, Math.min(0.9, pan));
      out.connect(p);
      last = p;
    }
    last.connect(rig.effects);
    recipeOf(id)({ ...rig.engine, bus: out }, ctx.currentTime + 0.005 + after);
    this.atOnce += 1;
    window.setTimeout(
      () => {
        this.atOnce -= 1;
        out.disconnect();
        last.disconnect();
      },
      3600 + after * 1000
    );
  }

  /** Inside a teapot everything is further off. */
  muffle(much: number): void {
    if (Math.abs(much - this.muffled) < 0.01) return;
    this.muffled = much;
    const rig = this.now();
    rig?.muffle.frequency.setTargetAtTime(
      18000 * Math.pow(0.1, much),
      rig.engine.ctx.currentTime,
      0.1
    );
  }

  /** The kettle, 0 to 1. */
  steam(much: number): void {
    const { rig } = this;
    rig?.steam.gain.setTargetAtTime(
      much * 0.05,
      rig.engine.ctx.currentTime,
      0.3
    );
  }

  say(cue: Cue, isBig?: boolean): void {
    this.speaker.say(cue, isBig);
  }
  count(n: number): void {
    this.speaker.count(n);
  }
  get isSpeaking(): boolean {
    return this.speaker.isBusy;
  }
  hush(): void {
    this.speaker.hush();
  }

  tick(): void {
    const rig = this.now();
    if (!rig) return;
    this.speaker.loadAll();
    if (this.isMusicOn) rig.band.tick();
  }
}
