/**
 * Can the device keep up? Says when to draw less, a rung at a time, and never
 * the way back: a picture that keeps changing its mind is worse than a plain
 * one.
 */

/** Seconds that are looked at together. */
const LOOK = 1;
/** Late by this much of a frame on average, and it is time. */
const LATE = 1.2;
const VERY_LATE = 1.9;
/** Seconds to let a new valley, or a rung, settle first. */
const ARRIVES = 2.5;
const SETTLES = 0.5;
/** Longer than this was no frame: a sheet, a load, another app. */
const PAUSE = 0.09;
/** Frames with nothing drawn, to see how often the screen asks at all. */
const PROBE = 5;

export class Pace {
  /** Seconds between two pictures when nothing is in the way. */
  private beat = 1 / 60;
  private n = 0;
  private sum = 0;
  private rest = ARRIVES;
  /** -1: not done yet. */
  private probe = -1;
  private least = 1;

  /** Another valley: the first moments say nothing. */
  open(): void {
    this.n = 0;
    this.sum = 0;
    this.rest = Math.max(this.rest, ARRIVES);
  }

  /**
   * A phone that saves its battery gives only thirty pictures a second,
   * however little is drawn. So before anything is taken away, a few frames
   * go undrawn, once, to find out.
   */
  get isProbing(): boolean {
    return this.probe > 0;
  }

  /** After each frame: how many rungs to go down now. */
  frame(dt: number): 0 | 1 | 2 {
    if (this.probe > 0) {
      // The first still has the last picture's work in it.
      if (this.probe < PROBE) this.least = Math.min(this.least, dt);
      this.probe -= 1;
      if (this.probe === 0 && this.least > 1 / 40)
        this.beat = Math.min(1 / 20, this.least);
      return 0;
    }
    if (dt > PAUSE) return 0;
    if (this.rest > 0) {
      this.rest -= dt;
      return 0;
    }
    this.n += 1;
    this.sum += dt;
    if (this.sum < LOOK) return 0;
    const late = this.sum / this.n / this.beat;
    this.n = 0;
    this.sum = 0;
    if (late < LATE) return 0;
    this.rest = SETTLES;
    if (this.probe < 0) {
      this.probe = PROBE;
      this.rest = 0;
      return 0;
    }
    return late > VERY_LATE ? 2 : 1;
  }
}
