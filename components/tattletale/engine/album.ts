/**
 * Pictures of the moments that matter, as they were on the screen: you, with
 * Gran bent over you. One of them is shown with how it went.
 */

const WIDE = 300;
const TALL = 200;
/** This much of the house is in one, top to bottom. */
const WORLD = 2.3;
/** No more than this: one more for each time she comes by. */
const MOST = 6;
const INK = "#ffcf7a";

interface View {
  width: number;
  height: number;
  /** CSS pixels to a unit. */
  scale: number;
}

export class Album {
  private asked: number[] = [];
  private all: { t: number; url: string }[] = [];

  open(): void {
    this.asked = [];
    this.all = [];
  }

  /** One, please, as soon as it is that late. */
  ask(t: number): void {
    this.asked.push(t);
  }

  /** Is there one to take, as late as it is now? */
  isDue(t: number): boolean {
    return this.asked.some((at) => at <= t);
  }

  /** Right after the canvas was drawn: later it is empty again. */
  take(
    from: HTMLCanvasElement,
    t: number,
    you: { x: number; y: number },
    view: View
  ): void {
    if (!this.isDue(t)) return;
    this.asked = this.asked.filter((at) => at > t);
    const to = document.createElement("canvas");
    to.width = WIDE;
    to.height = TALL;
    const g = to.getContext("2d");
    if (!g) return;
    const k = from.width / view.width;
    const h = WORLD * view.scale;
    const w = (h * WIDE) / TALL;
    const x = Math.max(0, Math.min(view.width - w, you.x - w / 2));
    const y = Math.max(0, Math.min(view.height - h, you.y - h * 0.62));
    g.drawImage(from, x * k, y * k, w * k, h * k, 0, 0, WIDE, TALL);
    // Round you, by hand.
    g.translate(((you.x - x) / w) * WIDE, ((you.y - y) / h) * TALL);
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.lineCap = "round";
    g.beginPath();
    for (let a = -0.3; a < 6.5; a += 0.15) {
      const r = (0.62 + a * 0.008) * (TALL / WORLD);
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.stroke();
    this.all.push({ t, url: to.toDataURL("image/jpeg", 0.85) });
    if (this.all.length > MOST) this.all.shift();
  }

  /** The one taken nearest to then, if there is one. */
  near(t: number): string | null {
    const [best] = [...this.all].sort(
      (a, b) => Math.abs(a.t - t) - Math.abs(b.t - t)
    );
    return best && Math.abs(best.t - t) < 6 ? best.url : null;
  }
}
