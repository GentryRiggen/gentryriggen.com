import type { Moment } from "./music/arrange";
import { Conductor, type Played } from "./music/conductor";
import { loadKit, Player } from "./music/player";
import type { Cue } from "./music/stings";

/**
 * The band in the next room: plucked bass, snaps, brushes, a vibraphone, a
 * clarinet and a trumpet with its mute in. What they play is music/tune.ts and
 * music/arrange.ts, who keeps them together is music/conductor.ts, and the
 * recordings they are made of are music/player.ts's business.
 */

/** Kept from when the moods were one list; "near" is the heat's work now. */
export type Mood = Moment;

/** How far ahead notes are handed over: a slow picture mustn't drop a beat. */
const AHEAD = 0.22;
const TRY_AGAIN_MS = 6000;

export class Band {
  readonly conductor: Conductor;
  private player: Player | null = null;
  private ctx: BaseAudioContext | null = null;
  private nextTry = 0;

  constructor(
    seed: number,
    /** The tall clock is the house's: it ticks there, on the beat. */
    private readonly onClock: (t: number, isTock: boolean, loud: number) => void
  ) {
    this.conductor = new Conductor(seed);
  }

  /** Where to play: again, if iOS took the last one away. */
  sit(ctx: BaseAudioContext, to: AudioNode): void {
    this.ctx = ctx;
    this.nextTry = 0;
    this.player = new Player(ctx, to);
    this.conductor.reseat(ctx.currentTime);
    this.load();
  }
  /** Asked again after a while if it didn't come. */
  private load(): void {
    const { ctx, player } = this;
    if (!ctx || !player || Date.now() < this.nextTry) return;
    this.nextTry = Date.now() + TRY_AGAIN_MS;
    loadKit(() => ctx).then(
      (buffer) => player.ready(buffer),
      () => undefined
    );
  }

  /** There is something to hear: instruments, and somewhere to play them. */
  get isPlaying(): boolean {
    return Boolean(this.player?.isReady) && this.conductor.now !== "off";
  }

  play(moment: Moment): void {
    if (moment === this.conductor.now) return;
    this.conductor.play(moment, this.ctx?.currentTime ?? 0);
    this.flush();
  }
  cue(cue: Cue, secs?: number): void {
    if (!this.ctx || !this.player?.isReady) return;
    this.conductor.cue(cue, this.ctx.currentTime, secs);
    this.flush();
  }

  private flush(): void {
    const { cut } = this.conductor;
    if (cut === null) return;
    this.conductor.cut = null;
    this.player?.stop(cut);
  }

  /** Every 60 ms or so: what comes next, a little ahead of the clock. */
  tick(): void {
    const { ctx, player } = this;
    if (!ctx || !player) return;
    if (!player.isReady) {
      this.load();
      return;
    }
    const now = ctx.currentTime;
    for (const played of this.conductor.next(now, now + AHEAD))
      this.give(played, player);
  }

  private give(played: Played, player: Player): void {
    const { note, t } = played;
    if (note.voice === "clock") this.onClock(t, note.midi === 1, note.loud);
    else player.play(played);
  }

  /** The music is switched off. */
  rest(): void {
    if (this.ctx) this.player?.stop(this.ctx.currentTime);
  }
}
