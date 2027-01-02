import type { VoiceEngine } from "@/components/game-audio/primitives";
import type { Cue } from "@/lib/tattletale/voice/script";
import { Band, type Mood } from "./band";
import type { Cue as BandCue } from "./music/stings";
import { type Noise, recipeOf } from "./noises";
import { createSpeaker, type Place2, throughWall } from "./speaker";

/** The mixing desk: the house, the band, and two voices. */

const EFFECTS = 0.8;
const MUSIC = 0.8;
const VOICE = 0.95;
/** The band steps back while somebody talks. */
const UNDER_VOICE = 0.45;
/** And while the menu is open, in the middle of a round. */
const UNDER_MENU = 0.4;
/** No word from the round for this long: it has been paused. */
const PAUSED_MS = 400;
const MOST = 26;
/** How long a noise may take, at most; a tick of the clock is over at once. */
const LONGEST_MS = 3600;
const TICK_MS = 400;
/** What of a noise comes through a wall: only what is lower than this. */

interface Rig {
  engine: VoiceEngine;
  effects: GainNode;
  muffle: BiquadFilterNode;
  music: GainNode;
  /** The band, making room for a footstep. */
  dip: GainNode;
  voice: GainNode;
  steam: GainNode;
}

export class TattleSound {
  private rig: Rig | null = null;
  private readonly band: Band;
  private isMusicOn = true;
  private isEffectsOn = true;
  private isVoiceOn = true;
  private isTalking = false;
  private heardAt = 0;
  private isWaiting = false;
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

  /** Where the tall clock is, to the ear. */
  clock: Place2 = { pan: 0, gain: 0.5 };

  constructor(
    private readonly engineNow: () => VoiceEngine | null,
    seed = Math.floor(Math.random() * 2 ** 31)
  ) {
    this.band = new Band(seed, (t, isTock, loud) => {
      const { pan, gain, wall } = this.clock;
      const wait = t - (this.rig?.engine.ctx.currentTime ?? t);
      const after = Math.max(0, wait);
      this.noise(isTock ? "tock" : "tick", pan, gain * loud, after, wall);
    });
  }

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
    const dip = gain(1, engine.bus);
    const music = gain(0, dip);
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
      dip,
      voice,
      steam,
    };
    this.band.sit(ctx, music);
    this.mix();
    return this.rig;
  }

  private mix(): void {
    const { rig } = this;
    if (!rig) return;
    const t = rig.engine.ctx.currentTime;
    rig.music.gain.setTargetAtTime(
      this.isMusicOn
        ? MUSIC *
            (this.isTalking ? UNDER_VOICE : 1) *
            (this.isWaiting ? UNDER_MENU : 1)
        : 0,
      t,
      0.12
    );
    rig.effects.gain.setTargetAtTime(this.isEffectsOn ? EFFECTS : 0, t, 0.05);
  }

  setMusicOn(isOn: boolean): void {
    if (this.isMusicOn && !isOn) this.band.rest();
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
    this.now();
    this.band.play(mood);
  }
  /** What just happened, for the band. */
  cue(cue: BandCue, secs?: number): void {
    if (this.isMusicOn) this.band.cue(cue, secs);
  }
  /** How hot it is; while she counts, how near the end, and is it hurried. */
  heat(heat: number, climb: number, isHurried = false): void {
    this.heardAt = Date.now();
    this.band.conductor.feel(heat);
    this.band.conductor.rise(climb, isHurried);
  }
  /** What the band is doing, for the tests. */
  get playing(): { moment: Mood; heat: number; isHeard: boolean } {
    const { now, heat } = this.band.conductor;
    return { moment: now, heat, isHeard: this.hasBeat };
  }
  /** A sound you need to hear, this near: the band leans out of its way. */
  makeRoom(near: number): void {
    const { rig } = this;
    if (!rig || near < 0.35) return;
    const { currentTime: t } = rig.engine.ctx;
    rig.dip.gain.cancelScheduledValues(t);
    rig.dip.gain.setTargetAtTime(1 - near * 0.45, t, 0.008);
    rig.dip.gain.setTargetAtTime(1, t + 0.1, 0.07);
  }
  /** The band is keeping time, and the tall clock with it. */
  get hasBeat(): boolean {
    return this.isMusicOn && this.rig !== null && this.band.isPlaying;
  }

  /** One sound, from over there; `wall` is how much of one is between. */
  noise(
    id: Noise,
    pan = 0,
    gain = 1,
    after = 0,
    behind: number | boolean = 0
  ): void {
    const wall = Number(behind);
    const rig = this.isEffectsOn ? this.now() : null;
    // The clock goes fast when she is near: it mustn't take a footstep's place.
    const isClock = id === "tick" || id === "tock";
    if (!rig || gain < 0.02 || (!isClock && this.atOnce >= MOST)) return;
    const { ctx } = rig.engine;
    const out = ctx.createGain();
    out.gain.value = gain;
    let last: AudioNode = out;
    if (wall > 0.02) {
      const low = ctx.createBiquadFilter();
      low.type = "lowpass";
      low.frequency.value = throughWall(wall);
      out.connect(low);
      last = low;
    }
    const filtered = last;
    if (pan !== 0 && typeof ctx.createStereoPanner === "function") {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-0.9, Math.min(0.9, pan));
      last.connect(p);
      last = p;
    }
    last.connect(rig.effects);
    recipeOf(id)({ ...rig.engine, bus: out }, ctx.currentTime + 0.005 + after);
    if (!isClock) this.atOnce += 1;
    window.setTimeout(
      () => {
        if (!isClock) this.atOnce -= 1;
        out.disconnect();
        filtered.disconnect();
        last.disconnect();
      },
      (isClock ? TICK_MS : LONGEST_MS) + after * 1000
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

  /** `version`: one in particular, from 1. `speed`: quick is high, too. */
  say(cue: Cue, isBig?: boolean, version?: number, speed?: number): void {
    this.speaker.say(cue, isBig, version, speed);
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
    const { moment } = this.playing;
    const isWaiting =
      (moment === "hunt" || moment === "chase" || moment === "count") &&
      Date.now() - this.heardAt > PAUSED_MS;
    if (isWaiting !== this.isWaiting) {
      this.isWaiting = isWaiting;
      if (isWaiting) this.band.conductor.feel(0);
      this.mix();
    }
    if (this.isMusicOn) this.band.tick();
  }
}
