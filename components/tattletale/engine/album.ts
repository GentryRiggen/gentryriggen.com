import { loop, PENCIL } from "../inside/ui/Circled";

/**
 * Pictures of the moments that matter, as they were on the screen: you, with
 * Gran bent over you. One of them is how the round is remembered, with her
 * red pencil round you.
 */

const WIDE = 960;
const TALL = 640;
/** This much of the house is in one, top to bottom. */
const WORLD = 2.3;
/** No more than this: one more for each time she comes by. */
const MOST = 6;
/** One of no moment at all, this often, for when she never comes by. */
const SPARE = 9;
/** As far from the moment as a picture of it may be, in seconds. */
const NEAR = 6;

interface View {
  width: number;
  height: number;
  /** CSS pixels to a unit. */
  scale: number;
}

interface Picture {
  t: number;
  sheet: HTMLCanvasElement;
}

export class Album {
  private asked: number[] = [];
  private all: Picture[] = [];
  private spare: Picture | null = null;

  open(): void {
    this.asked = [];
    this.all = [];
    this.spare = null;
  }

  /** One, please, as soon as it is that late. */
  ask(t: number): void {
    this.asked.push(t);
  }

  /** Right after the canvas was drawn: later it is empty again. */
  take(
    from: HTMLCanvasElement,
    t: number,
    you: { x: number; y: number },
    view: View
  ): void {
    const isAsked = this.asked.some((at) => at <= t);
    const isSpare =
      !isAsked &&
      this.all.length === 0 &&
      (!this.spare || t - this.spare.t > SPARE);
    if (!isAsked && !isSpare) return;
    this.asked = this.asked.filter((at) => at > t);
    const sheet =
      (isSpare && this.spare?.sheet) || document.createElement("canvas");
    sheet.width = WIDE;
    sheet.height = TALL;
    const g = sheet.getContext("2d");
    if (!g) return;
    const k = from.width / view.width;
    const h = WORLD * view.scale;
    const w = (h * WIDE) / TALL;
    const x = Math.max(0, Math.min(view.width - w, you.x - w / 2));
    const y = Math.max(0, Math.min(view.height - h, you.y - h * 0.62));
    g.drawImage(from, x * k, y * k, w * k, h * k, 0, 0, WIDE, TALL);
    g.strokeStyle = PENCIL;
    g.lineWidth = 7;
    g.lineCap = "round";
    g.lineJoin = "round";
    const r = 0.62 * (TALL / WORLD);
    g.stroke(
      new Path2D(loop(((you.x - x) / w) * WIDE, ((you.y - y) / h) * TALL, r, r))
    );
    if (isSpare) this.spare = { t, sheet };
    else this.all.push({ t, sheet });
    if (this.all.length > MOST) this.all.shift();
  }

  /** The one taken nearest to then; or else the last one; or none at all. */
  near(t: number): string | null {
    const [best] = [...this.all].sort(
      (a, b) => Math.abs(a.t - t) - Math.abs(b.t - t)
    );
    const isNear = best && Math.abs(best.t - t) < NEAR;
    const one = isNear ? best : (this.all[this.all.length - 1] ?? this.spare);
    return one?.sheet.toDataURL("image/jpeg", 0.85) ?? null;
  }
}
