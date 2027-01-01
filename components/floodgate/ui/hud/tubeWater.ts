/**
 * The water standing in the gate's glass: a surface that slops when the handle
 * moves, a few bubbles while it fills, and a rush of foam when it is let go.
 */
interface Bubble {
  x: number;
  y: number;
  r: number;
  v: number;
}

export class TubeWater {
  /** What is shown, on its way to what is so. */
  private level = 0;
  private slope = 0;
  private slopeV = 0;
  private stir = 0;
  private t = 0;
  private readonly bubbles: Bubble[] = [];
  private readonly drips: { y: number; v: number; wait: number }[] = [];
  /** What the drops have added. */
  private extra = 0;

  /** The handle went by: `v` in tube lengths a second. */
  push(v: number): void {
    this.slopeV += Math.max(-9, Math.min(9, v * 4));
    this.stir = Math.min(1, this.stir + Math.abs(v) * 0.05);
  }

  /** So many drops, one after another; none empties the glass of them. */
  drip(n: number): void {
    this.drips.length = 0;
    this.extra = 0;
    for (let i = 0; i < n; i += 1)
      this.drips.push({ y: 0, v: 0, wait: i * 0.32 });
  }

  /** `to` 0 to 1. `run` 0 to 1: how hard it is running out. */
  draw(
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    dt: number,
    to: number,
    run: number,
    isCalm: boolean
  ): void {
    const was = this.level;
    this.level +=
      (Math.min(1, to + this.extra) - this.level) * (1 - Math.exp(-dt * 7));
    const going = dt > 0 ? (this.level - was) / dt : 0;
    if (!isCalm) this.t += dt;
    this.stir +=
      (Math.max(run, Math.min(1, Math.abs(going))) - this.stir) *
      (1 - Math.exp(-dt * 2.2));
    // A pendulum, more or less.
    this.slopeV += (-this.slope * 90 - this.slopeV * 3.4) * Math.min(dt, 0.04);
    this.slope += this.slopeV * Math.min(dt, 0.04);

    c.clearRect(0, 0, w, h);
    // Never quite dry: a last finger's width stands at the bottom.
    const top = h - 9 - this.level * (h - 21);
    const { t } = this;
    const high = isCalm ? 0 : 0.7 + this.stir * 3.2;
    const surface = (x: number) =>
      top +
      (x / w - 0.5) * (isCalm ? 0 : 9 * Math.tanh(this.slope * 0.3)) +
      Math.sin(x * 0.3 + t * 3.1) * high +
      Math.sin(x * 0.17 - t * 4.3) * high * 0.7;

    const g = c.createLinearGradient(0, top, 0, h);
    g.addColorStop(0, "rgba(150,216,232,.96)");
    g.addColorStop(
      Math.min(1, 26 / Math.max(27, h - top)),
      "rgba(86,176,206,.95)"
    );
    g.addColorStop(1, "rgba(30,104,142,.96)");
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w; x += 2) c.lineTo(x, surface(x));
    c.lineTo(w, h);
    c.closePath();
    c.fillStyle = g;
    c.fill();

    // Light down one side, bent by the glass.
    c.save();
    c.clip();
    c.fillStyle = "rgba(255,255,255,.16)";
    c.fillRect(w * 0.2, top, w * 0.09, h);
    if (!isCalm) {
      this.air(c, w, h, top, dt, going, run);
      if (run > 0.02) this.rush(c, w, h, top, run);
    }
    c.restore();

    this.fall(c, w, top, dt);
    c.beginPath();
    for (let x = 0; x <= w; x += 2)
      if (x === 0) c.moveTo(x, surface(x));
      else c.lineTo(x, surface(x));
    c.strokeStyle = `rgba(240,250,250,${0.75 + run * 0.25})`;
    c.lineWidth = 1.6 + run * 3;
    c.stroke();
  }

  private fall(
    c: CanvasRenderingContext2D,
    w: number,
    top: number,
    dt: number
  ): void {
    for (let i = this.drips.length - 1; i >= 0; i -= 1) {
      const d = this.drips[i];
      d.wait -= dt;
      if (d.wait > 0) continue;
      d.v += 900 * dt;
      d.y += d.v * dt;
      if (d.y >= top) {
        this.drips.splice(i, 1);
        this.extra += 0.07;
        this.stir = 1;
        this.slopeV += i % 2 ? 7 : -7;
        continue;
      }
      const r = w * 0.24;
      c.fillStyle = "#a5dfee";
      c.beginPath();
      c.moveTo(w / 2, d.y - r * 2.1);
      c.quadraticCurveTo(w / 2 + r, d.y - r * 0.6, w / 2 + r, d.y);
      c.arc(w / 2, d.y, r, 0, Math.PI);
      c.quadraticCurveTo(w / 2 - r, d.y - r * 0.6, w / 2, d.y - r * 2.1);
      c.fill();
    }
  }

  private air(
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    top: number,
    dt: number,
    going: number,
    run: number
  ): void {
    const { bubbles } = this;
    const many = going > 0.005 ? 7 : run > 0.05 ? 16 : 0;
    if (bubbles.length < many && Math.random() < dt * (run > 0.05 ? 40 : 5))
      bubbles.push({
        x: w * (0.25 + Math.random() * 0.5),
        y: h - 6,
        r: 0.8 + Math.random() * 1.5,
        v: 34 + Math.random() * 40,
      });
    c.fillStyle = "rgba(235,250,252,.6)";
    for (let i = bubbles.length - 1; i >= 0; i -= 1) {
      const b = bubbles[i];
      b.y -= b.v * dt;
      if (b.y < top + 4) {
        bubbles.splice(i, 1);
        continue;
      }
      c.beginPath();
      c.arc(b.x + Math.sin(b.y * 0.09) * 2, b.y, b.r, 0, 7);
      c.fill();
    }
  }

  /** Long pale streaks, all going down. */
  private rush(
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    top: number,
    run: number
  ): void {
    c.lineCap = "round";
    for (let i = 0; i < 7; i += 1) {
      const long = 26 + ((i * 37) % 40);
      const way = h - top + long * 2;
      const y = top - long + ((this.t * (260 + i * 43) + i * 97) % way);
      c.strokeStyle = `rgba(236,250,252,${0.32 * Math.min(1, run * 1.6)})`;
      c.lineWidth = 1.4 + (i % 3);
      c.beginPath();
      c.moveTo(w * (0.14 + ((i * 0.123) % 0.76)), y);
      c.lineTo(w * (0.14 + ((i * 0.123) % 0.76)), y + long);
      c.stroke();
    }
  }
}
