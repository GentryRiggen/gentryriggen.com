/** A weight on a spring, for what a finger lets go of. */
const STIFF = 340;
/** A little under what would stop it dead: it goes just past, once. */
const DAMP = 25;
const STEP = 1 / 240;

export class Spring {
  at = 0;
  v = 0;
  private to = 0;
  private isCalm = false;

  /** Reduced motion: it is simply there. */
  calm(is: boolean): void {
    this.isCalm = is;
  }
  /** Let go: this is where it belongs. */
  go(to: number): void {
    this.to = to;
  }
  /** At once, between two pictures. */
  put(at: number): void {
    this.at = at;
  }

  /** Held: it is where the finger is, and remembers how fast that went. */
  hold(at: number, dt: number): void {
    if (dt > 0) this.v += ((at - this.at) / dt - this.v) * 0.35;
    this.at = at;
    this.to = at;
  }

  /** Moves it on; true while it still has somewhere to go. */
  step(dt: number): boolean {
    if (this.isCalm) {
      this.at = this.to;
      this.v = 0;
      return false;
    }
    for (let left = Math.min(dt, 0.05); left > 0; left -= STEP) {
      const h = Math.min(STEP, left);
      this.v += ((this.to - this.at) * STIFF - this.v * DAMP) * h;
      this.at += this.v * h;
    }
    if (Math.abs(this.to - this.at) > 0.001 || Math.abs(this.v) > 0.01)
      return true;
    this.at = this.to;
    this.v = 0;
    return false;
  }
}
