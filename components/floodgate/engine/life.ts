import { Group, Matrix4, Vector3 } from "three";
import { HALF, indexAt, isOnMap } from "@/lib/floodgate/grid";
import { heightAt, levelAt, waterAt } from "@/lib/floodgate/sim";
import { KINDS } from "@/lib/floodgate/things";
import type {
  Goal,
  Session,
  SessionEvent,
  ValleyId,
} from "@/lib/floodgate/types";
import { Beasts, type Pose } from "./beasts";
import type { Shared } from "./glsl";
import { butterfly, KIN, type Kin } from "./models/animals";
import { homeLight, lay } from "./things";
import { Blots, Smoke, type Blot } from "./wisps";

/**
 * Who lives in the valley. A small herd dozes while it is dry; as each place
 * wakes some of them get up, walk there and drink. Birds come down on the
 * water, fish show in it, butterflies in the flowers. A flood is no worry to
 * any of them: they trot uphill, or float along looking as if they meant to.
 * Only a picture: the rules know nothing of it.
 */

/** The top of a house's chimney, in the house's own measure. */
const CHIMNEY = new Vector3(-1.01, 4, -0.43);
const M = new Matrix4();
const V = new Vector3();

interface Folk {
  readonly herd: Kin;
  readonly bird: Kin;
  readonly size: number;
  readonly n: number;
  readonly speed: number;
}
const FOLK: Record<ValleyId, Folk> = {
  creek: { herd: "sheep", bird: "mallard", size: 2.5, n: 11, speed: 1.5 },
  canyon: { herd: "goat", bird: "mallard", size: 2.5, n: 9, speed: 1.9 },
  volcano: { herd: "pig", bird: "gull", size: 2.4, n: 8, speed: 1.6 },
  beach: { herd: "crab", bird: "gull", size: 2, n: 13, speed: 2.1 },
};
const MOST_HERD = 14;
const MOST_BIRDS = 14;
const FISH = 12;
const FLIES = 16;
/** Deeper than this and it swims (times its size). */
const SWIMS = 0.24;
const FLY_TINTS = [
  [0.95, 0.55, 0.1],
  [0.98, 0.9, 0.55],
  [0.4, 0.55, 0.95],
  [0.96, 0.94, 0.9],
] as const;

const roll = (a: number, b: number) => a + (b - a) * Math.random();
/** The short way round from one heading to another. */
const turnTo = (from: number, to: number) => {
  const d = (to - from) % (Math.PI * 2);
  return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d;
};

interface Animal extends Pose {
  doing: "doze" | "go" | "graze" | "drink" | "look" | "flee" | "float";
  tx: number;
  tz: number;
  /** Seconds left of what it is doing. */
  left: number;
  /** The goal it belongs to by now, or null while it sleeps. */
  home: Goal | null;
  lowTo: number;
}
interface Bird extends Pose {
  doing: "in" | "swim" | "stand" | "round" | "off";
  home: Goal;
  tx: number;
  tz: number;
  left: number;
  /** Where on its way in or out it is. */
  t: number;
  fx: number;
  fz: number;
}

/** Flown off, and gone. */
const isAway = (b: Bird): boolean => b.doing === "off" && b.t >= 1;

const pose = (x: number, z: number, size: number): Pose => ({
  x,
  y: 0,
  z,
  yaw: roll(0, 6.28),
  stride: roll(0, 6),
  walk: 0,
  low: 0,
  lie: 0,
  size,
  wings: 0,
  lean: 0,
  look: 0,
});

export class Life {
  readonly group = new Group();
  private readonly blots: Blots;
  private readonly smoke: Smoke;
  private readonly flies: Beasts;
  private readonly kin = new Map<Kin, Beasts>();
  private folk: Folk = FOLK.creek;
  private herd: Animal[] = [];
  private birds: Bird[] = [];
  private fish: (Blot & { tx: number; tz: number; on: number })[] = [];
  private flying: (Pose & { ax: number; az: number; luck: number })[] = [];
  private shades: Blot[] = [];
  private awake = new Set<string>();
  private much = 1;
  private tick = 0;
  private t = 0;

  constructor(private readonly u: Shared) {
    this.blots = new Blots(u, MOST_HERD + MOST_BIRDS + FISH);
    this.smoke = new Smoke(u, 9);
    this.flies = new Beasts(u, butterfly(), FLIES);
    for (let i = 0; i < FLIES; i += 1) {
      const [r, g, b] = FLY_TINTS[i % FLY_TINTS.length];
      this.flies.tint(i, r, g, b);
    }
    this.group.add(this.blots.mesh, this.smoke.points, this.flies.mesh);
  }

  private beasts(kin: Kin, most: number): Beasts {
    let b = this.kin.get(kin);
    if (!b) {
      b = new Beasts(this.u, KIN[kin](), most);
      this.kin.set(kin, b);
      this.group.add(b.mesh);
    }
    return b;
  }

  /** Fewer of everything on a device that can't keep up. */
  thin(much: number): void {
    this.much = much;
  }

  open(s: Session): void {
    this.folk = FOLK[s.valley.id];
    this.kin.forEach((b) => (b.mesh.visible = false));
    this.awake = new Set();
    this.birds = [];
    this.fish = [];
    this.flying = [];
    this.herd = [];
    const { n, size } = this.folk;
    for (let i = 0; i < n; i += 1) {
      const at = this.dryPlace(s, i);
      if (!at) continue;
      this.herd.push({
        ...pose(at.x, at.z, size * roll(0.85, 1.12)),
        y: heightAt(s.field, at.x, at.z),
        lie: 1,
        low: 0.25,
        lowTo: 0.25,
        doing: "doze",
        tx: at.x,
        tz: at.z,
        left: 1e9,
        home: null,
      });
    }
    // Woken before today: they are where they'd be by now.
    for (const g of s.goals) if (g.isDone) this.wake(s, g.goal, true);
  }

  /** Somewhere to doze: two or three together, on level ground, off the rock. */
  private dryPlace(s: Session, i: number): { x: number; z: number } | null {
    const near = this.herd[i - 1];
    for (let k = 0; k < 90; k += 1) {
      const isWith = near && i % 3 !== 0 && k < 40;
      const x = isWith ? near.x + roll(-4, 4) : roll(-50, 50);
      const z = isWith ? near.z + roll(-4, 4) : roll(-22, 54);
      if (this.isGood(s, x, z) && !this.isTaken(s, x, z, 1.2)) return { x, z };
    }
    return null;
  }

  private isGood(s: Session, x: number, z: number): boolean {
    if (Math.abs(x) > HALF - 5 || Math.abs(z) > HALF - 5) return false;
    const { field: f } = s;
    if (f.lava[indexAt(x, z)] > 0.01) return false;
    if (waterAt(f, x, z) > 0.12) return false;
    const h = heightAt(f, x, z);
    const e = 1.4;
    const steep = Math.max(
      Math.abs(heightAt(f, x + e, z) - h),
      Math.abs(heightAt(f, x, z + e) - h),
      Math.abs(heightAt(f, x - e, z) - h),
      Math.abs(heightAt(f, x, z - e) - h)
    );
    return steep < 1.1;
  }

  private isTaken(s: Session, x: number, z: number, room: number): boolean {
    for (const t of s.things)
      if (
        t.state === "fixed" &&
        Math.hypot(t.x - x, t.z - z) < KINDS[t.kind].r * t.size * 0.85 + room
      )
        return true;
    return false;
  }

  /** Something happened: those near it look up, or trot off. */
  hear(events: readonly SessionEvent[]): void {
    for (const e of events) {
      if (e.kind !== "boom" && e.kind !== "burst" && e.kind !== "surge")
        continue;
      for (const a of this.herd) {
        if (a.doing === "float" || a.doing === "flee") continue;
        const far = e.kind === "surge" ? 20 : Math.hypot(a.x - e.x, a.z - e.z);
        if (far > 26) continue;
        a.doing = far < 11 && e.kind !== "surge" ? "flee" : "look";
        a.left = roll(1.6, 3.2);
        if (e.kind === "surge") continue;
        const k = 14 / Math.max(1, far);
        a.tx = a.x + (a.x - e.x) * k;
        a.tz = a.z + (a.z - e.z) * k;
      }
    }
  }

  /** For the ear: how many are at the water, and how many are in it. */
  count(): { drink: number; float: number } {
    const of = (doing: Animal["doing"]) =>
      this.herd.filter((a) => a.doing === doing).length;
    return { drink: of("drink"), float: of("float") };
  }

  private wake(s: Session, goal: Goal, isNow: boolean): void {
    this.awake.add(goal.id);
    // The nearest of those still asleep.
    const share = Math.ceil(this.herd.length / Math.max(1, s.goals.length));
    const idle = this.herd
      .filter((a) => !a.home)
      .sort(
        (a, b) =>
          Math.hypot(a.x - goal.x, a.z - goal.z) -
          Math.hypot(b.x - goal.x, b.z - goal.z)
      );
    const isLast = this.awake.size >= s.goals.length;
    for (const a of isLast ? idle : idle.slice(0, share)) {
      a.home = goal;
      a.doing = "look";
      a.left = roll(0.6, 2.4);
      if (!isNow) continue;
      const at = this.near(s, goal, goal.r + 1, goal.r + 9);
      if (at) Object.assign(a, { x: at.x, z: at.z, lie: 0 });
    }
    const isWet =
      goal.drawn === "pond" ||
      goal.drawn === "oasis" ||
      goal.drawn === "moat" ||
      goal.drawn === "rockpool";
    const n = isWet ? 3 : this.folk.bird === "gull" ? 2 : 1;
    for (let i = 0; i < n && this.birds.length < MOST_BIRDS; i += 1) {
      const a = roll(0, 6.28);
      this.birds.push({
        ...pose(0, 0, 1.75 * roll(0.9, 1.1)),
        home: goal,
        doing: "in",
        tx: goal.x + roll(-0.5, 0.5) * goal.r,
        tz: goal.z + roll(-0.5, 0.5) * goal.r,
        t: isNow ? 0.98 : -0.12 * i - 0.1,
        left: 0,
        fx: goal.x + Math.sin(a) * 80,
        fz: goal.z + Math.cos(a) * 80,
      });
    }
  }

  private near(
    s: Session,
    at: { x: number; z: number },
    from: number,
    to: number
  ): { x: number; z: number } | null {
    for (let k = 0; k < 24; k += 1) {
      const a = roll(0, 6.28);
      const r = roll(from, to);
      const [x, z] = [at.x + Math.sin(a) * r, at.z + Math.cos(a) * r];
      if (this.isGood(s, x, z) && !this.isTaken(s, x, z, 0.8)) return { x, z };
    }
    return null;
  }

  update(s: Session, dt: number, isCalm: boolean, dawn: number): void {
    this.t += dt;
    this.tick += 1;
    for (const g of s.goals)
      if (g.isDone && !this.awake.has(g.goal.id)) this.wake(s, g.goal, false);
    // Put back as it was: all asleep again.
    let done = 0;
    for (const g of s.goals) if (g.isDone) done += 1;
    if (this.awake.size > done) this.open(s);

    this.shades.length = 0;
    for (const a of this.herd) this.live(s, a, dt);
    for (const b of this.birds) this.fly(s, b, dt);
    if (this.birds.some(isAway))
      this.birds = this.birds.filter((b) => !isAway(b));
    this.swim(s, dt);
    this.flutter(s, dt, isCalm);

    const few = (n: number) => Math.ceil(n * this.much);
    const { herd, bird } = this.folk;
    this.beasts(herd, MOST_HERD).show(this.herd, few(this.herd.length));
    this.beasts(bird, MOST_BIRDS).show(this.birds, few(this.birds.length));
    this.flies.show(this.flying, this.much < 0.7 ? 0 : this.flying.length);
    this.blots.show(this.shades);
    if (this.tick % 6 === 1) this.puff(s, dawn);
  }

  // ---- The herd

  private live(s: Session, a: Animal, dt: number): void {
    const f = s.field;
    const cell = indexAt(a.x, a.z);
    const deep = waterAt(f, a.x, a.z);
    const swims = SWIMS * a.size;
    a.left -= dt;

    if (f.lava[cell] > 0.01 || (deep > 0.1 && deep < swims)) {
      if (a.doing !== "flee" || a.left < 0) {
        a.doing = "flee";
        a.left = roll(1.2, 2);
        this.uphill(s, a);
      }
    } else if (deep >= swims && a.doing !== "float") {
      a.doing = "float";
      a.left = 0;
    }

    let speed = 0;
    switch (a.doing) {
      case "doze":
        break;
      case "float": {
        // The river has it. It does not seem to mind.
        a.x += f.vx[cell] * 0.75 * dt;
        a.z += f.vz[cell] * 0.75 * dt;
        a.yaw += Math.sin(this.t * 0.7 + a.size * 9) * 0.35 * dt;
        a.lowTo = -0.25;
        if (deep < swims * 0.75) {
          a.doing = "flee";
          a.left = roll(1.4, 2.4);
          this.uphill(s, a);
        }
        break;
      }
      case "flee":
        speed = this.folk.speed * 2.4;
        if (a.left < 0) this.rest(a, "look");
        break;
      case "go":
        speed = this.folk.speed;
        if (Math.hypot(a.tx - a.x, a.tz - a.z) < 0.5 || a.left < 0)
          this.arrive(s, a);
        break;
      default:
        if (a.left < 0) this.next(s, a);
    }

    if (speed > 0) {
      const want = Math.atan2(a.tx - a.x, a.tz - a.z);
      a.yaw += turnTo(a.yaw, want) * Math.min(1, dt * (speed > 2.5 ? 7 : 3));
      const isCrab = this.folk.herd === "crab";
      const step = speed * dt * Math.max(0.15, Math.cos(turnTo(a.yaw, want)));
      const [nx, nz] = [
        a.x + Math.sin(a.yaw) * step,
        a.z + Math.cos(a.yaw) * step,
      ];
      const isHeld =
        a.doing === "go" &&
        (waterAt(f, nx + Math.sin(a.yaw), nz + Math.cos(a.yaw)) > 0.14 ||
          Math.abs(heightAt(f, nx, nz) - heightAt(f, a.x, a.z)) > step * 2.4);
      if (isHeld) this.arrive(s, a);
      else {
        a.x = nx;
        a.z = nz;
      }
      a.stride += (step / (0.2 * a.size)) * (isCrab ? 2 : 1);
      this.roundThings(s, a);
    }
    const edge = HALF - 2.5;
    a.x = Math.min(edge, Math.max(-edge, a.x));
    a.z = Math.min(edge, Math.max(-edge, a.z));

    const ease = (k: number) => 1 - Math.exp(-dt * k);
    const isAfloat = a.doing === "float";
    a.walk += ((speed > 0 ? 1 : isAfloat ? 0.35 : 0) - a.walk) * ease(8);
    if (isAfloat) a.stride += dt * 3.2;
    a.lie += ((a.doing === "doze" ? 1 : 0) - a.lie) * ease(2.2);
    const nibble =
      a.doing === "graze" || a.doing === "drink"
        ? Math.sin(this.t * 5 + a.size * 40) * 0.06
        : 0;
    a.low += (a.lowTo + nibble - a.low) * ease(3.4);
    const to =
      a.doing === "look" ? Math.sin(this.t * 0.9 + a.size * 30) * 0.7 : 0;
    a.look += (to - a.look) * ease(2);

    const h = heightAt(f, a.x, a.z);
    const y = isAfloat
      ? levelAt(f, a.x, a.z) -
        0.21 * a.size +
        Math.sin(this.t * 2 + a.size * 20) * 0.06
      : h + f.lava[cell];
    a.y += (y - a.y) * ease(isAfloat ? 5 : 14);
    const e = 0.3 * a.size;
    const [sx, sz] = [Math.sin(a.yaw) * e, Math.cos(a.yaw) * e];
    const slope = isAfloat
      ? -0.12
      : Math.atan2(
          heightAt(f, a.x - sx, a.z - sz) - heightAt(f, a.x + sx, a.z + sz),
          2 * e
        );
    a.lean += (Math.min(0.7, Math.max(-0.7, slope)) - a.lean) * ease(7);
    if (!isAfloat) this.shade(a, 1.15, 0.72, 0.4);
  }

  private shade(p: Pose, long: number, wide: number, dark: number): void {
    this.shades.push({
      x: p.x - this.u.uSun.value.x * 0.25 * p.size,
      z: p.z - this.u.uSun.value.z * 0.25 * p.size,
      long: long * p.size,
      yaw: p.yaw,
      dark,
      wide,
      isFish: false,
      stride: 0,
    });
  }

  private rest(a: Animal, doing: "graze" | "look" | "drink"): void {
    a.doing = doing;
    a.lowTo = doing === "look" ? -0.12 : doing === "drink" ? 1.05 : 0.95;
    a.left = doing === "look" ? roll(1.5, 3.5) : roll(3, 8);
  }

  private arrive(s: Session, a: Animal): void {
    const { home } = a;
    const isBy =
      home &&
      (waterAt(
        s.field,
        a.x + Math.sin(a.yaw) * 1.6,
        a.z + Math.cos(a.yaw) * 1.6
      ) > 0.05 ||
        Math.hypot(a.x - home.x, a.z - home.z) < home.r + 1.6);
    this.rest(a, isBy ? "drink" : "graze");
  }

  private next(s: Session, a: Animal): void {
    const { home } = a;
    if (!home) {
      a.doing = "doze";
      a.lowTo = 0.25;
      a.left = 1e9;
      return;
    }
    if (a.doing !== "look" && Math.random() < 0.4) return this.rest(a, "look");
    const isThirsty = Math.random() < 0.4;
    const at = isThirsty
      ? this.near(s, home, home.r + 0.9, home.r + 2)
      : Math.random() < 0.6
        ? this.near(s, a, 2, 9)
        : this.near(s, home, home.r + 2, home.r + 15);
    if (!at) return this.rest(a, "graze");
    a.doing = "go";
    a.lowTo = 0;
    a.tx = at.x;
    a.tz = at.z;
    a.left = 26;
  }

  /** The best way out of the wet: high, dry and not far. */
  private uphill(s: Session, a: Animal): void {
    const f = s.field;
    let best = -1e9;
    const from = heightAt(f, a.x, a.z);
    for (let i = 0; i < 16; i += 1) {
      const way = (i / 16) * Math.PI * 2;
      for (const r of [3, 7]) {
        const [x, z] = [a.x + Math.sin(way) * r, a.z + Math.cos(way) * r];
        if (!isOnMap(x, z)) continue;
        const good =
          Math.min(4, heightAt(f, x, z) - from) -
          Math.min(2, waterAt(f, x, z)) * 4 -
          (f.lava[indexAt(x, z)] > 0.01 ? 60 : 0) -
          r * 0.1;
        if (good <= best) continue;
        best = good;
        a.tx = a.x + Math.sin(way) * 9;
        a.tz = a.z + Math.cos(way) * 9;
      }
    }
  }

  /** Not through a house. */
  private roundThings(s: Session, a: Animal): void {
    for (const t of s.things) {
      if (t.state !== "fixed" || t.kind === "bridge" || t.kind === "bush")
        continue;
      const room = KINDS[t.kind].r * t.size * 0.8 + 0.3 * a.size;
      const dx = a.x - t.x;
      const dz = a.z - t.z;
      const d2 = dx * dx + dz * dz;
      if (d2 >= room * room || d2 < 1e-4) continue;
      const d = Math.sqrt(d2);
      a.x = t.x + (dx / d) * room;
      a.z = t.z + (dz / d) * room;
    }
  }

  // ---- Birds

  private fly(s: Session, b: Bird, dt: number): void {
    const f = s.field;
    const { home } = b;
    if (b.doing === "in" || b.doing === "off") {
      b.t += dt / 5.2;
      const t = Math.min(1, Math.max(0, b.t));
      const k = b.doing === "in" ? t : 1 - t;
      const u = k * k * (3 - 2 * k);
      const [x, z] = [b.fx + (b.tx - b.fx) * u, b.fz + (b.tz - b.fz) * u];
      const bow = Math.sin(k * Math.PI) * 14;
      const nx = x + ((b.tz - b.fz) / 80) * bow;
      const nz = z - ((b.tx - b.fx) / 80) * bow;
      if (Math.hypot(nx - b.x, nz - b.z) > 0.001)
        b.yaw = Math.atan2(nx - b.x, nz - b.z);
      b.x = nx;
      b.z = nz;
      const floor = isOnMap(nx, nz) ? this.sits(s, b) : 6;
      b.y = floor + (1 - k) * 34 + Math.sin(k * Math.PI) * 5;
      b.wings = Math.min(1, (1 - k) * 14);
      b.stride += dt * (k > 0.8 ? 20 : 13);
      b.lean = k > 0.86 && k < 1 ? -0.5 : 0;
      if (b.t < 0) b.size = 0.001;
      else b.size = Math.max(b.size, Math.min(1.75, b.t * 14));
      if (b.doing === "in" && b.t >= 1) {
        b.doing = "swim";
        b.left = roll(1, 4);
        b.wings = 0;
        b.lean = 0;
      }
      return;
    }
    const cell = indexAt(b.x, b.z);
    const deep = waterAt(f, b.x, b.z);
    const isWet = deep > 0.16;
    b.left -= dt;
    if (f.lava[cell] > 0.01) {
      Object.assign(b, { doing: "off", t: 0 });
      return;
    }
    if (b.left < 0) {
      b.left = roll(2.5, 7);
      const a = roll(0, 6.28);
      const r = Math.sqrt(Math.random()) * (home.r * 0.7 + (isWet ? 0 : 2));
      b.tx = home.x + Math.sin(a) * r;
      b.tz = home.z + Math.cos(a) * r;
    }
    const [dx, dz] = [b.tx - b.x, b.tz - b.z];
    const far = Math.hypot(dx, dz);
    const speed = far > 0.4 ? Math.min(1.5, far * 0.7) * (isWet ? 1 : 0.7) : 0;
    if (speed) {
      b.yaw += turnTo(b.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 2.4);
      b.x += Math.sin(b.yaw) * speed * dt;
      b.z += Math.cos(b.yaw) * speed * dt;
    }
    if (isWet) {
      // It lets the current take it a little, and paddles back.
      b.x += f.vx[cell] * 0.35 * dt;
      b.z += f.vz[cell] * 0.35 * dt;
    }
    b.x = Math.min(HALF - 2, Math.max(2 - HALF, b.x));
    b.z = Math.min(HALF - 2, Math.max(2 - HALF, b.z));
    b.walk += ((speed && !isWet ? 1 : 0) - b.walk) * Math.min(1, dt * 7);
    b.stride += speed * dt * 6;
    // Now and then it dips its head right under.
    const dip = Math.sin(this.t * 0.5 + b.size * 50);
    const isDipping = dip > 0.86;
    b.low += ((isDipping ? 1.5 : 0) - b.low) * Math.min(1, dt * 4);
    b.lean += ((isDipping && isWet ? 0.55 : 0) - b.lean) * Math.min(1, dt * 4);
    b.look = Math.sin(this.t * 0.8 + b.size * 33) * 0.5;
    b.y += (this.sits(s, b) - b.y) * Math.min(1, dt * 9);
    if (!isWet) this.shade(b, 0.8, 0.6, 0.34);
  }

  /** How high it is on the water, or on its feet. */
  private sits(s: Session, b: Bird): number {
    const deep = waterAt(s.field, b.x, b.z);
    const level = levelAt(s.field, b.x, b.z);
    return deep > 0.16
      ? level - 0.17 * 1.75 + Math.sin(this.t * 1.9 + b.fx) * 0.035
      : level;
  }

  // ---- Fish

  private swim(s: Session, dt: number): void {
    const f = s.field;
    const most = Math.floor(FISH * this.much);
    // One look a frame for somewhere deep and quiet.
    if (this.fish.length < most) {
      const [x, z] = [roll(-60, 60), roll(-60, 60)];
      const cell = indexAt(x, z);
      if (waterAt(f, x, z) > 1.05 && Math.hypot(f.vx[cell], f.vz[cell]) < 2.2)
        this.fish.push({
          x,
          z,
          tx: x,
          tz: z,
          long: roll(1.1, 2.3),
          yaw: roll(0, 6.28),
          dark: 0,
          wide: 0.34,
          isFish: true,
          stride: 0,
          on: 0,
        });
    }
    this.fish = this.fish.filter((q) => {
      const deep = waterAt(f, q.x, q.z);
      const isFine = deep > 0.8;
      q.on = Math.min(1, Math.max(0, q.on + (isFine ? dt * 0.7 : -dt * 1.6)));
      q.dark = q.on * 0.62;
      const [dx, dz] = [q.tx - q.x, q.tz - q.z];
      if (Math.hypot(dx, dz) < 0.6) {
        for (let i = 0; i < 4; i += 1) {
          const [x, z] = [q.x + roll(-8, 8), q.z + roll(-8, 8)];
          if (!isOnMap(x, z) || waterAt(f, x, z) < 1) continue;
          q.tx = x;
          q.tz = z;
          break;
        }
      }
      q.yaw += turnTo(q.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 1.6);
      const speed = 0.8 + 0.5 * Math.sin(this.t * 0.9 + q.long * 20);
      q.x += Math.sin(q.yaw) * speed * dt;
      q.z += Math.cos(q.yaw) * speed * dt;
      q.stride += dt * (4 + speed * 4);
      this.shades.push(q);
      return q.on > 0 || isFine;
    });
  }

  // ---- Butterflies

  private flutter(s: Session, dt: number, isCalm: boolean): void {
    const f = s.field;
    if (this.flying.length < FLIES) {
      const [x, z] = [roll(-58, 58), roll(-58, 58)];
      if (f.green[indexAt(x, z)] > 0.6 && waterAt(f, x, z) < 0.05)
        this.flying.push({
          ...pose(x, z, 0.62 * roll(0.8, 1.2)),
          wings: 1,
          ax: x,
          az: z,
          luck: roll(0, 100),
        });
    }
    const t = this.t * (isCalm ? 0.4 : 1);
    for (const b of this.flying) {
      const x =
        b.ax +
        Math.sin(t * 0.43 + b.luck) * 3.4 +
        Math.sin(t * 1.1 + b.luck * 3) * 0.9;
      const z =
        b.az +
        Math.cos(t * 0.37 + b.luck * 2) * 3.4 +
        Math.cos(t * 1.3 + b.luck) * 0.9;
      b.yaw = Math.atan2(x - b.x, z - b.z);
      b.x = x;
      b.z = z;
      if (!isOnMap(x, z)) continue;
      // Down to a flower now and then.
      const up = 0.9 + 1.1 * (0.5 + 0.5 * Math.sin(t * 0.6 + b.luck * 5));
      b.y = levelAt(f, x, z) + up + Math.sin(t * 7 + b.luck) * 0.16;
      b.stride += dt * (isCalm ? 8 : 24);
    }
  }

  // ---- Smoke

  private puff(s: Session, dawn: number): void {
    const list = [];
    let n = 0;
    for (const t of s.things) {
      if (t.kind !== "house" || t.state === "gone") continue;
      const on = t.state === "fixed" ? homeLight(n, dawn) : 0;
      n += 1;
      if (on <= 0 || this.much < 0.3) continue;
      V.copy(CHIMNEY).applyMatrix4(lay(t, M));
      list.push({ x: V.x, y: V.y, z: V.z, on });
    }
    this.smoke.show(list);
  }

  dispose(): void {
    this.kin.forEach((b) => b.dispose());
    this.flies.dispose();
    this.blots.dispose();
    this.smoke.dispose();
  }
}
