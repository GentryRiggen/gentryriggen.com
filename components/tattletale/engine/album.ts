import { loop, PENCIL } from "../inside/ui/Circled";

/**
 * Pictures of the moments that matter, as they were on the screen: you, with
 * Gran bent over you. One of them is how the round is remembered, with her
 * red pencil round you.
 */

/** As many dots as it is ever shown with; fewer if the screen has fewer. */
const MAX = 1440;
const SHAPE = 3 / 2;
/** How far up in it you are, of its height. */
const LOW = 0.7;
/** This much of the house is in one, top to bottom. */
const WORLD = 2.3;
/** No more than this: one more for each time she comes by. */
const MOST = 4;
/** One of no moment at all, this often, for when she never comes by. */
const SPARE = 9;
/** As far from the moment as a picture of it may be, in seconds. */
const NEAR = 8;
/** She may stand in front of you for as long as this, and then it is over. */
const STANDS = 7;

interface View {
  width: number;
  height: number;
  /** CSS pixels to a unit. */
  scale: number;
}

interface Picture {
  t: number;
  isCovered: boolean;
  sheet: HTMLCanvasElement;
}

export class Album {
  /** She stands right in front of you, just now. */
  isCovered = false;
  private asked: number[] = [];
  /** Taken with her in the way: one more of each, once she steps aside. */
  private late: number[] = [];
  private all: Picture[] = [];
  private spare: Picture | null = null;

  open(): void {
    this.asked = [];
    this.late = [];
    this.all = [];
    this.spare = null;
  }

  /** One, please, as soon as it is that late. */
  ask(t: number): void {
    this.asked.push(t);
  }

  /** Is there one to take, as late as it is now? */
  isDue(t: number): boolean {
    return (
      this.asked.some((at) => at <= t) ||
      (!this.isCovered && this.late.length > 0) ||
      (this.all.length === 0 && (!this.spare || t - this.spare.t > SPARE))
    );
  }

  /** What the camera has to see for it: that much of the house, and no more. */
  shot(x: number, y: number, aspect: number) {
    const tall = Math.max(WORLD, (WORLD * SHAPE) / aspect) * 1.02;
    return { x, y: y + (LOW - 0.5) * WORLD, tall };
  }

  /** Right after the canvas was drawn: later it is empty again. */
  take(
    from: HTMLCanvasElement,
    t: number,
    you: { x: number; y: number },
    view: View
  ): void {
    if (!this.isDue(t)) return;
    const asked = this.asked.filter((at) => at <= t);
    const isSpare = asked.length === 0 && this.late.length === 0;
    this.asked = this.asked.filter((at) => at > t);
    // With her in front of you it is taken, and once more when she isn't.
    this.late = this.isCovered
      ? [...this.late, ...asked].filter((at) => t - at < STANDS)
      : [];
    const k = from.width / view.width;
    const h = WORLD * view.scale;
    const w = h * SHAPE;
    const sheet =
      (isSpare && this.spare?.sheet) || document.createElement("canvas");
    const wide = Math.round(Math.min(MAX, w * k));
    const tall = Math.round(wide / SHAPE);
    sheet.width = wide;
    sheet.height = tall;
    const g = sheet.getContext("2d");
    if (!g) return;
    const x = Math.max(0, Math.min(view.width - w, you.x - w / 2));
    const y = Math.max(0, Math.min(view.height - h, you.y - h * LOW));
    g.drawImage(from, x * k, y * k, w * k, h * k, 0, 0, wide, tall);
    g.strokeStyle = PENCIL;
    g.lineWidth = wide / 137;
    g.lineCap = "round";
    g.lineJoin = "round";
    const r = 0.62 * (tall / WORLD);
    g.stroke(
      new Path2D(loop(((you.x - x) / w) * wide, ((you.y - y) / h) * tall, r, r))
    );
    const one = { t, sheet, isCovered: this.isCovered };
    if (isSpare) this.spare = one;
    else this.all.push(one);
    if (this.all.length > MOST) this.all.shift();
  }

  /**
   * The one taken nearest to then, with you in plain view if there is one; or
   * else the last one; or none at all.
   */
  near(t: number): string | null {
    const off = (p: Picture) => Math.abs(p.t - t);
    const [best] = this.all
      .filter((p) => off(p) < NEAR)
      .sort(
        (a, b) => Number(a.isCovered) - Number(b.isCovered) || off(a) - off(b)
      );
    const one = best ?? this.all[this.all.length - 1] ?? this.spare;
    return one?.sheet.toDataURL("image/jpeg", 0.85) ?? null;
  }
}
