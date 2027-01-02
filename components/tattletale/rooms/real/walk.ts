import type { PerspectiveCamera } from "three";

/** Places you can't stand: x0, x1, z0, z1. */
const SOLID: [number, number, number, number][] = [
  [0.95, 2.2, 0, 0.4], // left shelves
  [4.0, 5.3, 0, 0.4], // right shelves
  [2.15, 4.05, 0, 0.95], // chimney and hearth
  [0.2, 0.95, 0, 0.6], // tall clock
  [1.6, 4.3, 3.95, 5], // sofa
  [2.25, 3.25, 2.45, 2.98], // low table
  [4.5, 5.25, 0.8, 1.55], // round table
  [4.75, 5.65, 1.55, 2.45], // armchair
  [4.55, 5.45, 2.8, 3.6], // rocking chair
  [0, 0.6, 3.55, 4.65], // chest of drawers
  [5.2, 5.8, 4.3, 5], // floor lamp
  [4.5, 4.95, 4.4, 5], // side table
  [0.1, 1.0, 0.85, 1.8], // spinning wheel
  [5.4, 6, 0.1, 0.75], // plant
  [1.85, 2.27, 0.95, 1.4], // stool
];
const SIZE = 0.17;

function free(x: number, z: number): boolean {
  const inRoom =
    x > SIZE + 0.03 && x < 5.9 - SIZE && z > SIZE && z < 4.97 - SIZE;
  const inDoor = x > -0.6 && x < 0.5 && z > 2 + SIZE && z < 3.1 - SIZE;
  const inHall = x > -2.8 && x < -0.16 - SIZE && z > SIZE && z < 5 - SIZE;
  if (!inRoom && !inDoor && !inHall) return false;
  return !SOLID.some(
    ([a, b, c, d]) =>
      x > a - SIZE && x < b + SIZE && z > c - SIZE && z < d + SIZE
  );
}

/**
 * Walking about at a seeker's height: drag to look, the left thumb or WASD to
 * walk, pinch or the wheel to look closer.
 */
export class Walk {
  /** Walking, at a place made for looking at small things, or outside the house. */
  mode: "walk" | "close" | "outside" = "walk";
  /** From outside: metres to the middle of the room. */
  distance = 1;
  private middle: [number, number, number] = [0, 0, 0];
  /** The left thumb, -1..1 each way; the screen draws it. */
  stick: { x0: number; y0: number; x: number; y: number } | null = null;
  onStick: ((s: Walk["stick"]) => void) | null = null;
  private yaw = 0;
  private pitch = 0;
  private toYaw = 0;
  private toPitch = 0;
  private fov = 62;
  private toFov = 62;
  private vx = 0;
  private vz = 0;
  private bob = 0;
  private height = 1.45;
  private keys = new Set<string>();
  private fingers = new Map<
    number,
    { x: number; y: number; role: "look" | "walk" }
  >();
  private spread = 0;
  private off: (() => void)[] = [];

  constructor(
    private camera: PerspectiveCamera,
    private el: HTMLElement
  ) {
    const on = <K extends keyof HTMLElementEventMap>(
      t: HTMLElement | Window,
      k: K,
      f: (e: HTMLElementEventMap[K]) => void
    ) => {
      t.addEventListener(k, f as EventListener, { passive: false });
      this.off.push(() => t.removeEventListener(k, f as EventListener));
    };
    on(el, "pointerdown", (e) => this.down(e));
    on(window, "pointermove", (e) => this.move(e));
    on(window, "pointerup", (e) => this.up(e));
    on(window, "pointercancel", (e) => this.up(e));
    on(el, "wheel", (e) => {
      e.preventDefault();
      this.zoom(Math.exp(e.deltaY * 0.0012));
    });
    on(window, "keydown", (e) => this.keys.add(e.key.toLowerCase()));
    on(window, "keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    const blur = () => this.keys.clear();
    window.addEventListener("blur", blur);
    this.off.push(() => window.removeEventListener("blur", blur));
  }

  place(
    at: [number, number, number],
    to: [number, number, number],
    fov: number,
    mode: Walk["mode"]
  ) {
    const d = at.map((v, i) => to[i] - v);
    this.camera.position.set(...at);
    this.yaw = this.toYaw = Math.atan2(-d[0], -d[2]);
    this.pitch = this.toPitch = Math.atan2(d[1], Math.hypot(d[0], d[2]));
    this.fov = this.toFov = fov;
    this.height = at[1];
    this.mode = mode;
    this.middle = to;
    this.distance = Math.hypot(...d);
    this.vx = this.vz = 0;
    this.aim();
  }

  private down(e: PointerEvent) {
    e.preventDefault();
    const touch = e.pointerType !== "mouse";
    const box = this.el.getBoundingClientRect();
    const isLeft = e.clientX - box.left < box.width * 0.38;
    const isLow = e.clientY - box.top > box.height * 0.35;
    const taken = [...this.fingers.values()].some((f) => f.role === "walk");
    const role = touch && isLeft && isLow && !taken ? "walk" : "look";
    this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, role });
    if (role === "walk") {
      this.stick = { x0: e.clientX, y0: e.clientY, x: 0, y: 0 };
      this.onStick?.(this.stick);
    }
    this.spread = this.gap();
  }

  private gap(): number {
    const l = [...this.fingers.values()].filter((f) => f.role === "look");
    return l.length === 2 ? Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y) : 0;
  }

  private move(e: PointerEvent) {
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    const dx = e.clientX - f.x,
      dy = e.clientY - f.y;
    f.x = e.clientX;
    f.y = e.clientY;
    if (f.role === "walk" && this.stick) {
      const s = this.stick;
      const x = (f.x - s.x0) / 56,
        y = (f.y - s.y0) / 56;
      const l = Math.max(1, Math.hypot(x, y));
      this.stick = { ...s, x: x / l, y: y / l };
      this.onStick?.(this.stick);
      return;
    }
    const g = this.gap();
    if (g) {
      if (this.spread) this.zoom(this.spread / g);
      this.spread = g;
      return;
    }
    if (this.mode === "outside") {
      // Turns the whole house, never so far that you look at its back.
      this.toYaw = Math.max(-0.62, Math.min(0.62, this.toYaw - dx * 0.004));
      this.toPitch = Math.max(
        -1.2,
        Math.min(-0.16, this.toPitch - dy * 0.0032)
      );
      return;
    }
    const k = (this.toFov / 62) * 0.0042;
    this.toYaw += dx * k;
    this.toPitch = Math.max(-1.35, Math.min(1.25, this.toPitch + dy * k));
  }

  private up(e: PointerEvent) {
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    this.fingers.delete(e.pointerId);
    if (f.role === "walk") {
      this.stick = null;
      this.onStick?.(null);
    }
    this.spread = this.gap();
  }

  private zoom(k: number) {
    const most = this.mode === "outside" ? 40 : 74;
    const least = this.mode === "outside" ? 9 : 16;
    this.toFov = Math.max(least, Math.min(most, this.toFov * k));
  }

  step(dt: number) {
    const k = this.keys;
    let x = this.stick?.x ?? 0,
      y = this.stick?.y ?? 0;
    if (k.has("a") || k.has("arrowleft")) x -= 1;
    if (k.has("d") || k.has("arrowright")) x += 1;
    if (k.has("w") || k.has("arrowup")) y -= 1;
    if (k.has("s") || k.has("arrowdown")) y += 1;
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    if (l > 0.05 && this.mode === "close") this.mode = "walk";
    const ease = 1 - Math.exp(-dt * 16);
    this.yaw += (this.toYaw - this.yaw) * ease;
    this.pitch += (this.toPitch - this.pitch) * ease;
    if (Math.abs(this.toFov - this.fov) > 0.01) {
      this.fov += (this.toFov - this.fov) * ease;
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw);
    if (this.mode === "outside") {
      const r = this.distance * Math.cos(this.pitch);
      this.camera.position.set(
        this.middle[0] + s * r,
        this.middle[1] - Math.sin(this.pitch) * this.distance,
        this.middle[2] + c * r
      );
      this.aim();
      return;
    }
    const go = 1 - Math.exp(-dt * 9);
    this.vx += ((x * c + y * s) * 1.5 - this.vx) * go;
    this.vz += ((y * c - x * s) * 1.5 - this.vz) * go;
    const p = this.camera.position;
    const nx = p.x + this.vx * dt,
      nz = p.z + this.vz * dt;
    const stuck = !free(p.x, p.z);
    if (stuck || free(nx, p.z)) p.x = nx;
    if (stuck || free(p.x, nz)) p.z = nz;
    const speed = Math.hypot(this.vx, this.vz);
    this.bob += dt * speed * 5.2;
    if (this.mode === "walk") this.height += (1.45 - this.height) * go * 0.5;
    p.y = this.height + Math.sin(this.bob) * 0.012 * Math.min(1, speed);
    this.aim();
  }

  private aim() {
    this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
    if (this.camera.fov !== this.fov) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }
  }

  dispose() {
    this.off.forEach((f) => f());
  }
}
