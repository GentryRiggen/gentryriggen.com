import type { ShotLook, Weight } from "./looks";
import type { WreckId } from "./wrecks";

/**
 * The battle's light show (0.26.0): shots, sparks, shockwaves and wreckage
 * on one canvas over the board. It runs only while something is in the air,
 * and draws nothing that isn't also told by a number, a line or a word, so
 * reduced motion (and a browser with no canvas) can leave it out.
 */
export interface Point {
  x: number;
  y: number;
}

export interface Box extends Point {
  /** `x`, `y` are the middle. */
  width: number;
  height: number;
}

interface Base {
  age: number;
  /** Seconds until it starts. */
  wait: number;
  ttl: number;
  color: string;
}
interface Spark extends Base {
  kind: "spark";
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  drag: number;
  gravity: number;
}
interface Ring extends Base {
  kind: "ring";
  x: number;
  y: number;
  from: number;
  to: number;
  width: number;
}
interface Glow extends Base {
  kind: "glow";
  x: number;
  y: number;
  r: number;
}
interface Smoke extends Base {
  kind: "smoke";
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}
interface Shard extends Base {
  kind: "shard";
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  angle: number;
  size: number;
}
interface Bolt extends Base {
  kind: "bolt";
  a: Point;
  b: Point;
  /** Sideways bow of its path, in pixels. */
  bow: number;
  core: string;
  width: number;
  /** Tail length as a share of the path. */
  tail: number;
}
interface Beam extends Base {
  kind: "beam";
  a: Point;
  b: Point;
  core: string;
  width: number;
}
interface Arc extends Base {
  kind: "arc";
  x: number;
  y: number;
  r: number;
  seed: number;
}
type Particle = Spark | Ring | Glow | Smoke | Shard | Bolt | Beam | Arc;

/** Never more than this in the air (an old iPad draws them all). */
const MAX_PARTICLES = 420;
const TAU = Math.PI * 2;

const rand = (min: number, max: number) => min + Math.random() * (max - min);

/** A soft round light in one colour, drawn once and stamped after. */
function glowSprite(color: string): HTMLCanvasElement | null {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.16, color);
  g.addColorStop(0.47, `${color}55`);
  g.addColorStop(1, `${color}00`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

export class ImpactStage {
  private ctx: CanvasRenderingContext2D;
  private particles: Particle[] = [];
  private frame = 0;
  private last = 0;
  private width = 0;
  private height = 0;
  private scale = 1;
  private speed = 1;
  private sprites = new Map<string, HTMLCanvasElement | null>();

  constructor(
    private canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D
  ) {
    this.ctx = ctx;
  }

  resize(width: number, height: number): void {
    this.scale = Math.min(2, window.devicePixelRatio || 1);
    this.width = width;
    this.height = height;
    this.canvas.width = Math.round(width * this.scale);
    this.canvas.height = Math.round(height * this.scale);
  }

  /** 1 is normal; the last blow of a battle runs slower. */
  setSpeed(speed: number): void {
    this.speed = speed;
  }

  clear(): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.particles = [];
    this.speed = 1;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /** A shot from `a` to `b` that arrives after `flight` milliseconds. */
  shot(a: Point, b: Point, look: ShotLook, flight: number, w: Weight): void {
    const s = flight / 1000;
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const { color, core } = look;
    const bolt = (wait: number, part: Partial<Bolt> = {}) =>
      this.add({
        kind: "bolt",
        a,
        b,
        bow: 0,
        core,
        color,
        width: 3,
        tail: 0.35,
        age: 0,
        wait,
        ttl: s - wait,
        ...part,
      });
    switch (look.kind) {
      case "shell":
        this.muzzle(a, angle, look, 1.5);
        bolt(0, { width: 6 + w * 1.5, tail: 0.28 });
        for (let i = 0; i < 4; i += 1) {
          this.smoke(a.x, a.y, Math.cos(angle) * 30, Math.sin(angle) * 30, 18);
        }
        return;
      case "burst":
        for (let i = 0; i < 3; i += 1) {
          const off = (i - 1) * 7;
          const side = { x: -Math.sin(angle) * off, y: Math.cos(angle) * off };
          const from = { x: a.x + side.x, y: a.y + side.y };
          bolt(i * s * 0.22, {
            a: from,
            b: { x: b.x + side.x, y: b.y + side.y },
            width: 2.5 + w * 0.5,
            tail: 0.22,
          });
        }
        this.muzzle(a, angle, look, 1);
        return;
      case "needle":
        // Hardly there: no flash to give the shooter away.
        this.add({
          kind: "beam",
          a,
          b,
          core,
          color,
          width: 1.2,
          age: 0,
          wait: s * 0.55,
          ttl: 0.34,
        });
        return;
      case "rail":
        this.glow(a, 34, color, s);
        this.add({
          kind: "beam",
          a,
          b,
          core,
          color,
          width: 3 + w,
          age: 0,
          wait: s * 0.7,
          ttl: 0.42,
        });
        for (const at of [0.3, 0.55, 0.8]) {
          this.ring(
            { x: a.x + (b.x - a.x) * at, y: a.y + (b.y - a.y) * at },
            3,
            16 + w * 4,
            color,
            0.34,
            1.5,
            s * 0.7 + at * 0.06
          );
        }
        return;
      case "drones":
        for (let i = 0; i < 6; i += 1) {
          bolt(i * 0.022, {
            bow: rand(-70, 70),
            width: 3,
            tail: 0.16,
            b: { x: b.x + rand(-16, 16), y: b.y + rand(-14, 14) },
          });
        }
        return;
    }
  }

  /** Something solid was hit, by a shot travelling along `angle`. */
  impact(at: Point, angle: number, look: ShotLook, w: Weight): void {
    const isSoft = look.kind === "needle";
    this.glow(at, 46 + w * 26, look.color, 0.22 + w * 0.06);
    this.glow(at, 20 + w * 10, "#ffffff", 0.12);
    if (!isSoft || w > 1) this.ring(at, 6, 34 + w * 24, look.color, 0.4, w + 1);
    const count = [0, 12, 22, 38][w];
    for (let i = 0; i < count; i += 1) {
      // Back off the armour, in a cone toward the shooter.
      const a = angle + Math.PI + rand(-1.15, 1.15);
      const v = rand(90, 240 + w * 110);
      this.spark(at, a, v, look.color, rand(1, 1.6 + w * 0.5), rand(0.2, 0.5));
    }
    if (w === 3) {
      for (let i = 0; i < 5; i += 1) {
        this.smoke(at.x, at.y, rand(-30, 30), rand(-40, 10), 24);
      }
    }
  }

  /** A card coming apart, lit to match how it goes (0.56.0). */
  wreck(box: Box, look: ShotLook, w: Weight, how: WreckId): void {
    const { width, height } = box;
    const all = (n: number, part: (i: number) => void) => {
      for (let i = 0; i < n; i += 1) part(i);
    };
    switch (how) {
      case "slice": {
        // One hair of light along the cut, and a few sparks off it.
        const a = { x: box.x - width * 0.75, y: box.y + height * 0.33 };
        const b = { x: box.x + width * 0.75, y: box.y - height * 0.33 };
        this.add({
          kind: "beam",
          a,
          b,
          core: "#ffffff",
          color: look.color,
          width: 2,
          age: 0,
          wait: 0,
          ttl: 0.5,
        });
        all(18, () => {
          const at = rand(0, 1);
          this.spark(
            { x: a.x + (b.x - a.x) * at, y: a.y + (b.y - a.y) * at },
            rand(-0.9, 0.2),
            rand(60, 260),
            "#ffffff",
            1.2,
            rand(0.2, 0.5)
          );
        });
        return;
      }
      case "ash":
        this.glow(box, width * 0.7, look.color, 0.5);
        all(46, () =>
          this.add({
            kind: "spark",
            x: box.x + rand(-0.5, 0.5) * width,
            y: box.y + rand(-0.5, 0.5) * height,
            vx: rand(-26, 26),
            vy: rand(-70, -10),
            width: rand(1, 2.2),
            drag: 0.6,
            gravity: -90,
            color: Math.random() < 0.3 ? "#ffffff" : look.color,
            age: 0,
            wait: rand(0, 0.45),
            ttl: rand(0.4, 0.9),
          })
        );
        return;
      case "crush": {
        const foot = { x: box.x, y: box.y + height * 0.45 };
        this.glow(foot, width * 0.9, look.color, 0.4);
        this.ring(foot, width * 0.3, width * 1.15, look.color, 0.45, 3, 0.08);
        all(34, (i) =>
          this.add({
            kind: "spark",
            x: foot.x + (i % 2 ? 1 : -1) * width * 0.4,
            y: foot.y,
            vx: (i % 2 ? 1 : -1) * rand(120, 480),
            vy: rand(-110, 10),
            width: rand(1, 2.6),
            drag: 4,
            gravity: 220,
            color: i % 3 ? look.color : "#ffffff",
            age: 0,
            wait: 0.08,
            ttl: rand(0.3, 0.6),
          })
        );
        return;
      }
      case "implode":
        // Everything goes in, then a wink of light.
        all(34, () => {
          const a = rand(0, TAU);
          const far = width * rand(0.6, 1.1);
          this.add({
            kind: "spark",
            x: box.x + Math.cos(a) * far,
            y: box.y + Math.sin(a) * far,
            vx: -Math.cos(a) * far * 2.6,
            vy: -Math.sin(a) * far * 2.6,
            width: 1.5,
            drag: 0.2,
            gravity: 0,
            color: look.color,
            age: 0,
            wait: rand(0, 0.14),
            ttl: 0.36,
          });
        });
        this.ring(box, width * 1.05, 4, look.color, 0.5, 2.5);
        this.add({
          kind: "glow",
          x: box.x,
          y: box.y,
          r: width * 0.75,
          color: "#ffffff",
          age: 0,
          wait: 0.5,
          ttl: 0.24,
        });
        return;
      case "flare":
        this.glow(box, width * 1.1, look.color, 0.75);
        this.ring(box, 8, width * 1.2, look.color, 0.5, 3, 0.42);
        all(26, () =>
          this.add({
            kind: "spark",
            x: box.x,
            y: box.y,
            vx: rand(-320, 320),
            vy: rand(-320, 320),
            width: rand(1, 2.2),
            drag: 3,
            gravity: 60,
            color: look.color,
            age: 0,
            wait: 0.45,
            ttl: rand(0.25, 0.5),
          })
        );
        return;
      case "tumble":
        // Only what it was knocked off with: the card goes elsewhere.
        this.glow(box, width * 0.8, look.color, 0.3);
        this.ring(box, 10, width * 0.9, look.color, 0.4, 3);
        all(20, () =>
          this.spark(
            box,
            rand(0, TAU),
            rand(90, 340),
            look.color,
            rand(1, 2.4),
            rand(0.2, 0.5)
          )
        );
        return;
      case "pop":
        this.explode(box, look, w, 0.28);
        return;
      default:
        this.explode(box, look, w, 0);
    }
  }

  /** Fire, smoke and scrap, after `wait` seconds. */
  private explode(box: Box, look: ShotLook, w: Weight, wait: number): void {
    if (wait > 0) {
      const { speed } = this;
      window.setTimeout(
        () => this.explode(box, look, w, 0),
        (wait * 1000) / speed
      );
      return;
    }
    this.glow(box, Math.max(box.width, 70) * (0.9 + w * 0.2), "#ff7a1f", 0.4);
    this.glow(box, box.width * 0.5, "#ffffff", 0.16);
    this.ring(box, 10, box.width * (0.8 + w * 0.22), look.color, 0.5, 3);
    for (let i = 0; i < 16 + w * 4; i += 1) {
      const a = rand(0, TAU);
      const v = rand(70, 260 + w * 60);
      this.add({
        kind: "shard",
        x: box.x + rand(-0.35, 0.35) * box.width,
        y: box.y + rand(-0.35, 0.35) * box.height,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 90,
        spin: rand(-12, 12),
        angle: rand(0, TAU),
        size: rand(4, 11),
        color: look.color,
        age: 0,
        wait: 0,
        ttl: rand(0.5, 0.95),
      });
    }
    for (let i = 0; i < 26; i += 1) {
      this.spark(
        box,
        rand(0, TAU),
        rand(120, 420),
        i % 3 === 0 ? "#ffffff" : "#ff9a3d",
        rand(1, 2.4),
        rand(0.25, 0.6)
      );
    }
    for (let i = 0; i < 7; i += 1) {
      this.smoke(
        box.x + rand(-0.3, 0.3) * box.width,
        box.y + rand(-0.3, 0.3) * box.height,
        rand(-24, 24),
        rand(-60, -14),
        rand(22, 38)
      );
    }
  }

  /** A card slammed down: dust and light thrown out from its edges. */
  slam(box: Box, color: string, isHeavy: boolean): void {
    const w = box.width / 2;
    const h = box.height / 2;
    const count = isHeavy ? 30 : 18;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * TAU + rand(-0.1, 0.1);
      const at = { x: box.x + Math.cos(a) * w, y: box.y + Math.sin(a) * h };
      this.spark(at, a, rand(60, isHeavy ? 250 : 170), color, 1.5, 0.32);
    }
    this.ring(box, w * 0.9, w * (isHeavy ? 2.1 : 1.6), color, 0.36, 2);
    for (const side of [-1, 1]) {
      this.smoke(box.x + side * w, box.y + h, side * 50, -8, isHeavy ? 26 : 17);
    }
  }

  /** A bomb dropped on a place from above. */
  shell(at: Point, flight: number, look: ShotLook): void {
    this.add({
      kind: "bolt",
      a: { x: at.x + 34, y: at.y - Math.max(220, this.height * 0.4) },
      b: at,
      bow: 0,
      core: look.core,
      color: look.color,
      width: 6,
      tail: 0.3,
      age: 0,
      wait: 0,
      ttl: flight / 1000,
    });
  }

  /** Orbital Lance: a column of light from off the screen. */
  lance(at: Point, look: ShotLook): void {
    const top = { x: at.x, y: -60 };
    for (const [width, ttl] of [
      [46, 0.5],
      [16, 0.75],
    ]) {
      this.add({
        kind: "beam",
        a: top,
        b: at,
        core: look.core,
        color: look.color,
        width,
        age: 0,
        wait: 0,
        ttl,
      });
    }
    this.glow(at, 130, look.color, 0.6);
    this.ring(at, 10, 150, look.color, 0.6, 4);
  }

  /** Power failing: lightning crawling over a place. */
  jam(box: Box, color: string): void {
    for (let i = 0; i < 5; i += 1) {
      this.add({
        kind: "arc",
        x: box.x + rand(-0.2, 0.2) * box.width,
        y: box.y + rand(-0.2, 0.2) * box.height,
        r: box.width * rand(0.35, 0.6),
        seed: rand(0, 1000),
        color,
        age: 0,
        wait: i * 0.07,
        ttl: 0.22,
      });
    }
    this.ring(box, 8, box.width * 0.8, color, 0.4, 2);
  }

  /** A chain paid off: a burst that grows with it. */
  link(at: Point, color: string, count: number): void {
    const n = Math.min(5, count);
    this.ring(at, 20, 60 + n * 28, color, 0.5, 1 + n * 0.6);
    for (let i = 0; i < 8 + n * 7; i += 1) {
      this.spark(at, rand(0, TAU), rand(140, 220 + n * 70), color, 2, 0.5);
    }
  }

  private muzzle(a: Point, angle: number, look: ShotLook, size: number): void {
    this.glow(a, 34 * size, look.color, 0.14);
    for (let i = 0; i < 7 * size; i += 1) {
      this.spark(
        a,
        angle + rand(-0.45, 0.45),
        rand(120, 330),
        look.color,
        1.6,
        0.16
      );
    }
  }

  private spark(
    at: Point,
    angle: number,
    v: number,
    color: string,
    width: number,
    ttl: number
  ): void {
    this.add({
      kind: "spark",
      x: at.x,
      y: at.y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      width,
      drag: 3.2,
      gravity: 260,
      color,
      age: 0,
      wait: 0,
      ttl,
    });
  }

  private glow(at: Point, r: number, color: string, ttl: number): void {
    this.add({
      kind: "glow",
      x: at.x,
      y: at.y,
      r,
      color,
      age: 0,
      wait: 0,
      ttl,
    });
  }

  private ring(
    at: Point,
    from: number,
    to: number,
    color: string,
    ttl: number,
    width: number,
    wait = 0
  ): void {
    this.add({
      kind: "ring",
      x: at.x,
      y: at.y,
      from,
      to,
      width,
      color,
      age: 0,
      wait,
      ttl,
    });
  }

  private smoke(x: number, y: number, vx: number, vy: number, r: number): void {
    this.add({
      kind: "smoke",
      x,
      y,
      vx,
      vy,
      r,
      color: "#0a0d12",
      age: 0,
      wait: 0,
      ttl: rand(0.5, 0.9),
    });
  }

  private add(p: Particle): void {
    if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
    this.particles.push(p);
    if (this.frame === 0) {
      this.last = performance.now();
      this.frame = requestAnimationFrame(this.tick);
    }
  }

  private tick = (now: number): void => {
    // A long gap (a hidden tab) must not skip a whole explosion.
    const dt = Math.min(0.05, (now - this.last) / 1000) * this.speed;
    this.last = now;
    const { ctx } = this;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    const alive: Particle[] = [];
    for (const p of this.particles) {
      if (p.wait > 0) {
        p.wait -= dt;
        alive.push(p);
        continue;
      }
      p.age += dt;
      if (p.age >= p.ttl) continue;
      alive.push(p);
    }
    this.particles = alive;
    // Smoke and shards are solid; everything else is light, added up.
    ctx.globalCompositeOperation = "source-over";
    for (const p of alive) if (p.wait <= 0) this.drawSolid(p, dt);
    ctx.globalCompositeOperation = "lighter";
    for (const p of alive) if (p.wait <= 0) this.drawLight(p, dt);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    if (alive.length > 0) {
      this.frame = requestAnimationFrame(this.tick);
    } else {
      this.frame = 0;
      ctx.clearRect(0, 0, this.width, this.height);
    }
  };

  private drawSolid(p: Particle, dt: number): void {
    const { ctx } = this;
    const k = p.age / p.ttl;
    if (p.kind === "smoke") {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = 0.42 * (1 - k);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.5 + k), 0, TAU);
      ctx.fill();
    } else if (p.kind === "shard") {
      p.vy += 620 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = Math.min(1, (1 - k) * 2);
      ctx.beginPath();
      ctx.moveTo(-p.size, -p.size * 0.5);
      ctx.lineTo(p.size * 0.9, -p.size * 0.3);
      ctx.lineTo(p.size * 0.2, p.size * 0.8);
      ctx.closePath();
      ctx.fillStyle = "#12161d";
      ctx.fill();
      // A lit edge: the only colour on it.
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawLight(p: Particle, dt: number): void {
    const { ctx } = this;
    const k = p.age / p.ttl;
    const fade = 1 - k;
    switch (p.kind) {
      case "spark": {
        const slow = Math.max(0, 1 - p.drag * dt);
        p.vx *= slow;
        p.vy = p.vy * slow + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.globalAlpha = fade;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.width;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
        ctx.stroke();
        return;
      }
      case "glow": {
        const sprite = this.sprite(p.color);
        if (!sprite) return;
        const r = p.r * (0.7 + 0.3 * k);
        ctx.globalAlpha = fade * fade;
        ctx.drawImage(sprite, p.x - r, p.y - r, r * 2, r * 2);
        return;
      }
      case "ring": {
        const out = 1 - Math.pow(1 - k, 3);
        ctx.globalAlpha = fade;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(0.5, p.width * fade);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.from + (p.to - p.from) * out, 0, TAU);
        ctx.stroke();
        return;
      }
      case "bolt": {
        const at = (t: number): Point => {
          const dx = p.b.x - p.a.x;
          const dy = p.b.y - p.a.y;
          const len = Math.hypot(dx, dy) || 1;
          const bow = Math.sin(t * Math.PI) * p.bow;
          return {
            x: p.a.x + dx * t - (dy / len) * bow,
            y: p.a.y + dy * t + (dx / len) * bow,
          };
        };
        const head = at(k);
        const steps = p.bow === 0 ? 1 : 4;
        for (const [color, width, alpha] of [
          [p.color, p.width * 2.6, 0.4],
          [p.color, p.width, 0.9],
          [p.core, p.width * 0.45, 1],
        ] as const) {
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(head.x, head.y);
          for (let i = 1; i <= steps; i += 1) {
            const q = at(Math.max(0, k - (p.tail * i) / steps));
            ctx.lineTo(q.x, q.y);
          }
          ctx.stroke();
        }
        return;
      }
      case "beam": {
        for (const [color, width, alpha] of [
          // Layers, so the glow falls off instead of ending in an edge.
          [p.color, p.width * 4.6, 0.05],
          [p.color, p.width * 3.8, 0.07],
          [p.color, p.width * 3, 0.1],
          [p.color, p.width * 2.3, 0.18],
          [p.color, p.width * 1.6, 0.6],
          [p.core, p.width * 0.8, 1],
        ] as const) {
          ctx.globalAlpha = alpha * fade;
          ctx.strokeStyle = color;
          ctx.lineWidth = width * (0.4 + 0.6 * fade);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p.a.x, p.a.y);
          ctx.lineTo(p.b.x, p.b.y);
          ctx.stroke();
        }
        return;
      }
      case "arc": {
        ctx.globalAlpha = k < 0.5 ? 1 : fade * 2;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        // A new jagged path every few frames: it crawls.
        const step = Math.floor(p.age * 30) + p.seed;
        const dir = (p.seed % TAU) + 0;
        for (let i = 0; i <= 7; i += 1) {
          const t = i / 7 - 0.5;
          const off = Math.sin(step * 12.9898 + i * 78.233) * p.r * 0.22;
          const x = p.x + Math.cos(dir) * t * p.r * 2 - Math.sin(dir) * off;
          const y = p.y + Math.sin(dir) * t * p.r * 2 + Math.cos(dir) * off;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        return;
      }
      default:
        return;
    }
  }

  private sprite(color: string): HTMLCanvasElement | null {
    const known = this.sprites.get(color);
    if (known !== undefined) return known;
    const made = glowSprite(color);
    this.sprites.set(color, made);
    return made;
  }
}

/** A stage on `canvas`, or null where there is no 2D canvas (jsdom). */
export function createStage(canvas: HTMLCanvasElement): ImpactStage | null {
  try {
    const ctx = canvas.getContext("2d");
    return ctx ? new ImpactStage(canvas, ctx) : null;
  } catch {
    return null;
  }
}
