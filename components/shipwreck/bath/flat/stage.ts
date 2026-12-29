import { filamentOf } from "@/lib/shipwreck/bath/filaments";
import {
  flatten,
  floaty,
  Ripples,
  rollFrame,
  stepFloaty,
  toPart,
  type FlatPose,
  type Floaty,
} from "@/lib/shipwreck/bath/flat";
import { COMING_S, type BathState } from "@/lib/shipwreck/bath/game";
import type { Goo } from "@/lib/shipwreck/bath/goo";
import { keepInTub, onTheFloor } from "@/lib/shipwreck/bath/pace";
import { POKE_RADIUS_SHARE } from "@/lib/shipwreck/bath/run";
import type { SurpriseId } from "@/lib/shipwreck/bath/surprises";
import { TUB } from "@/lib/shipwreck/bath/tub";
import {
  createFrame,
  sampleTrackInto,
  type BodyPose,
} from "@/lib/shipwreck/sim/track";
import type { BathSound } from "../bathSounds";
import {
  drawFloaters,
  drawTub,
  drawWall,
  insideHalf,
  RIM,
  WALL,
} from "./backdrop";
import { ROLLS, type ShipSprites, type Sprite, type ToyId } from "./bake";

/**
 * The 2D bath (1.95): the same game and the same sinkings as the 3D one,
 * played side on in chunky pixels. The water is a row of springs to stir,
 * the ship and the duck can be picked up and thrown, and as she fills the
 * water shows inside her. Centimetres, y up from the full bath's top.
 */

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const toward = (from: number, to: number, rate: number, dt: number) =>
  to + (from - to) * Math.exp(-rate * dt);

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  color: string;
}
const MOST_BITS = 420;
const MOST_BUBBLES = 160;

/** What a finger has hold of. */
type Grip = { on: "ship" | "duck"; dx: number; dy: number } | { on: "water" };

export interface StageLink {
  sound: (sound: BathSound, level?: number) => void;
  surprise: (id: SurpriseId) => void;
}

export interface StageView {
  /** Its size in chunky pixels, and the panel's height over its bottom. */
  w: number;
  h: number;
  panel: number;
  /** Chunky pixels to the cm. */
  px: number;
}

export class FlatStage {
  readonly water = new Ripples();
  ship: ShipSprites | null = null;
  toys: Record<ToyId, Sprite[]> | null = null;
  hasHat = false;
  isCalm = false;
  goo: Goo;
  view: StageView = { w: 320, h: 200, panel: 0, px: 5 };
  /** Her middle on the stage (cm). */
  readonly centre = { x: 0, y: 0 };
  /** Pictures drawn of her so far. */
  drawn = 0;

  private wall: HTMLCanvasElement | null = null;
  private tub: HTMLCanvasElement | null = null;
  private floaters: HTMLCanvasElement[] = [];
  private readonly part = document.createElement("canvas");
  private readonly cam = { x: 0, y: 4 };
  private shake = 0;
  private readonly hull: Floaty = floaty(0, 30);
  private readonly duck: Floaty = floaty(24, 0);
  private duckYaw = 0;
  private grip: Grip | null = null;
  private readonly bits: Bit[] = [];
  private readonly bubbles: Bit[] = [];
  private fizz = 0;
  private air = 0;
  private readonly frame = createFrame();
  private readonly poses: BodyPose[] = [];
  private flat: FlatPose[] = [];
  /** The rooms' water now, 0..1 (her cutaway). */
  private rooms: readonly number[] = [];
  private lastWater = 0;
  private pow = { x: 0, y: 0, s: 0 };
  private readonly shark = { along: 1.2, leap: 0, x: 0, y: -15, facing: 1 };
  private readonly toyS = { cat: 0, stroke: 0, chest: 0, diver: 0, next: 7 };
  private plug = 0;
  private time = 0;

  constructor(
    private readonly link: StageLink,
    goo: Goo
  ) {
    this.goo = goo;
    this.setGoo(goo);
  }

  /** The pictures behind, for this many pixels to the cm. */
  setView(view: StageView): void {
    const isNew = view.px !== this.view.px || !this.wall;
    this.view = view;
    if (!isNew) return;
    this.wall = drawWall(view.px);
    this.tub = drawTub(view.px);
    this.floaters = drawFloaters(this.goo, view.px);
  }

  setGoo(goo: Goo): void {
    this.goo = goo;
    this.water.damp = goo.damp;
    this.water.speed = goo.speed;
    this.floaters = drawFloaters(goo, this.view.px);
  }

  /** A new tubful: a wobble and a burp. */
  pour(goo: Goo): void {
    this.setGoo(goo);
    for (const x of [-30, 0, 30]) this.water.push(x, 60, 6);
    for (let i = 0; i < 40; i += 1)
      this.bubble((Math.random() - 0.5) * 90, -28 * Math.random() - 1, 1);
  }

  /** She is held high over the bath, about to be let go. */
  drop(): void {
    Object.assign(this.hull, floaty(0, 26));
    this.hull.tilt = 0.08;
  }

  // ---------------------------------------------------------- fingers

  private get isLoose(): boolean {
    return this.phase === "float";
  }
  private phase: BathState["phase"] = "float";

  /** Chunky pixels to cm. */
  private place(px: number, py: number): { x: number; y: number } {
    const { w, h, panel, px: s } = this.view;
    return {
      x: (px - w / 2) / s + this.cam.x,
      y: ((h - panel) / 2 - py) / s + this.cam.y,
    };
  }

  private hits(s: Sprite, dx: number, dy: number, reach: number): boolean {
    const w = s.canvas.width;
    const h = s.canvas.height;
    for (let r = 0; r <= reach; r += 1)
      for (let a = 0; a < (r ? 8 : 1); a += 1) {
        const x = Math.round(s.ox + dx + r * Math.cos((a * Math.PI) / 4));
        const y = Math.round(s.oy + dy + r * Math.sin((a * Math.PI) / 4));
        if (x >= 0 && y >= 0 && x < w && y < h && s.data[(y * w + x) * 4 + 3])
          return true;
      }
    return false;
  }

  /** Where on her a point is (cm along her, and over her keel), or null. */
  private onShip(x: number, y: number, reach = 3): [number, number] | null {
    const { ship } = this;
    if (!ship) return null;
    const { px } = this.view;
    for (const p of this.flat) {
      const [along, up] = toPart(p, x, y);
      const s = ship.show(p.part, rollFrame(p.roll, ROLLS));
      if (this.hits(s, along * px, -up * px, reach)) return [along, up];
    }
    return null;
  }

  private onDuck(x: number, y: number): boolean {
    const { duck } = this;
    return ((x - duck.x) / 8) ** 2 + ((y - duck.y - 3.4) / 6.8) ** 2 < 1;
  }

  down(px: number, py: number, s: BathState): void {
    const { x, y } = this.place(px, py);
    this.grip = null;
    if (s.phase === "poke") {
      const hit = this.onShip(x, y, 5);
      const { ship } = this;
      if (!hit || !ship) return;
      const k = ship.spec.loa / 30;
      s.poke({
        x: hit[0] * k,
        y: -ship.spec.beam / 2,
        z: Math.max(0, hit[1] * k),
      });
      this.link.sound("pop");
      this.hull.vy -= 9;
      for (let i = 0; i < 9; i += 1) this.chip(x, y, "#ffffff");
      return;
    }
    if (this.onDuck(x, y)) {
      const isFree =
        s.phase !== "coming" &&
        (s.phase !== "sinking" || s.trouble === "ice" || s.trouble === "holes");
      this.link.sound("squeak");
      this.link.surprise("duck");
      if (isFree) {
        this.duck.isHeld = true;
        this.grip = {
          on: "duck",
          dx: this.duck.x - x,
          dy: this.duck.y - y,
        };
      }
      return;
    }
    if (this.onShip(x, y)) {
      if (this.isLoose) {
        this.hull.isHeld = true;
        this.grip = {
          on: "ship",
          dx: this.hull.x - x,
          dy: this.hull.y - y,
        };
      }
      this.link.sound("tock");
      this.hull.tiltV += (x - this.centre.x) * 0.06;
      return;
    }
    if (this.toyAt(x, y)) return;
    const half = insideHalf(y);
    if (Math.abs(x) < half && y < s.level + 2 && s.phase !== "empty") {
      this.grip = { on: "water" };
      this.lastY = y;
      const top = s.level + this.water.heightAt(x);
      this.water.push(x, -70, 2.4);
      this.spray(x, top, 9, 40);
      for (let i = 0; i < 5; i += 1) this.bubble(x, y, 1.2);
      this.link.sound("plip");
    }
  }

  move(px: number, py: number, dt: number, s: BathState): void {
    const { grip } = this;
    if (!grip) return;
    const { x, y } = this.place(px, py);
    if (grip.on === "water") {
      const top = s.level + this.water.heightAt(x);
      const near = Math.exp(-(((y - top) / 9) ** 2));
      this.water.push(x, clamp((y - this.lastY) / dt, -260, 260) * near, 3);
      if (Math.random() < 0.3) this.bubble(x, y, 1);
      this.lastY = y;
      return;
    }
    const f = grip.on === "ship" ? this.hull : this.duck;
    const wall = TUB.halfL - (grip.on === "ship" ? 16 : 8);
    const to = {
      x: clamp(x + grip.dx, -wall, wall),
      y: clamp(y + grip.dy, -20, 46),
    };
    const was = f.y - s.level;
    const share = Math.min(1, 0.5 + dt * 20);
    const nx = f.x + (to.x - f.x) * share;
    const ny = f.y + (to.y - f.y) * share;
    f.vx = toward(f.vx, clamp((nx - f.x) / dt, -240, 240), 14, dt);
    f.vy = toward(f.vy, clamp((ny - f.y) / dt, -240, 240), 14, dt);
    f.tiltV += clamp(f.vx, -120, 120) * 0.05 * dt * 8;
    f.x = nx;
    f.y = ny;
    const now = f.y - s.level;
    if (was > 1.5 !== now > 1.5) this.slap(f, Math.abs(f.vy), s.level);
    // Dripping, held up.
    if (now > 2 && Math.random() < dt * 26)
      this.bits.push({
        x: f.x + (Math.random() - 0.5) * (grip.on === "ship" ? 26 : 8),
        y: f.y + 0.5,
        vx: 0,
        vy: 0,
        life: 2,
        size: 1,
        color: this.goo.drop,
      });
  }
  private lastY = 0;

  up(): void {
    this.hull.isHeld = false;
    this.duck.isHeld = false;
    this.grip = null;
  }

  private toyAt(x: number, y: number): boolean {
    const { shark, toyS, link } = this;
    const near = (cx: number, cy: number, rx: number, ry: number) =>
      ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
    if (near(shark.x, shark.y, 9, 5)) {
      if (shark.leap <= 0) shark.leap = 1.3;
      link.sound("chomp");
      link.surprise("shark");
    } else if (near(CAT.x, RIM + 7, 7, 8)) {
      toyS.stroke = 2;
      link.sound("meow");
      link.surprise("cat");
    } else if (near(CHEST_X, -TUB.depth + 4, 6, 6)) {
      toyS.chest = 2.4;
      link.sound("treasure");
      link.surprise("chest");
      for (let i = 0; i < 16; i += 1)
        this.bits.push({
          x: CHEST_X,
          y: -TUB.depth + 5,
          vx: (Math.random() - 0.5) * 50,
          vy: 40 + Math.random() * 60,
          life: 1.1,
          size: 2,
          color: i % 3 ? "#ffd84d" : "#fff3b0",
        });
    } else if (near(DIVER_X, -TUB.depth + 5, 5, 7)) {
      toyS.diver = 2.4;
      link.sound("squirt");
      link.surprise("diver");
      for (let i = 0; i < 12; i += 1)
        this.bubble(DIVER_X, -TUB.depth + 10, 1.4);
    } else return false;
    return true;
  }

  /** Where a surprise is on the canvas (chunky px), for the tests. */
  spotOf(id: string): [number, number] | null {
    const spots: Record<string, [number, number]> = {
      duck: [this.duck.x, this.duck.y + 3],
      cat: [CAT.x, RIM + 6],
      shark: [this.shark.x, this.shark.y],
      chest: [CHEST_X, -TUB.depth + 3],
      diver: [DIVER_X, -TUB.depth + 5],
    };
    return spots[id] ? this.toView(...spots[id]) : null;
  }

  toView(x: number, y: number): [number, number] {
    const { w, h, panel, px } = this.view;
    return [
      w / 2 + (x - this.cam.x) * px,
      (h - panel) / 2 - (y - this.cam.y) * px,
    ];
  }

  // ------------------------------------------------------- bits and bobs

  private bubble(x: number, y: number, spread: number): void {
    if (this.bubbles.length >= MOST_BUBBLES) this.bubbles.shift();
    this.bubbles.push({
      x: x + (Math.random() - 0.5) * 2 * spread,
      y: y + (Math.random() - 0.5) * spread,
      vx: 0,
      vy: 9 + Math.random() * 9,
      life: 9,
      size: Math.random() < 0.3 ? 3 : Math.random() < 0.5 ? 2 : 1,
      color: this.goo.line,
    });
  }

  private spray(x: number, y: number, n: number, speed: number): void {
    for (let i = 0; i < n; i += 1)
      this.bits.push({
        x: x + (Math.random() - 0.5) * 3,
        y,
        vx: (Math.random() - 0.5) * speed * 1.3,
        vy: speed * (0.5 + Math.random() * 0.9),
        life: 2.5,
        size: 1 + Math.floor(Math.random() * 2.4),
        color: Math.random() < 0.4 ? this.goo.line : this.goo.drop,
      });
    this.trim();
  }

  private chip(x: number, y: number, color: string, speed = 70): void {
    this.bits.push({
      x,
      y,
      vx: (Math.random() - 0.5) * speed * 1.4,
      vy: speed * (0.2 + Math.random()),
      life: 1.6,
      size: 1 + Math.floor(Math.random() * 3),
      color,
    });
    this.trim();
  }

  private trim(): void {
    if (this.bits.length > MOST_BITS)
      this.bits.splice(0, this.bits.length - MOST_BITS);
  }

  private bang(x: number, y: number): void {
    this.pow = { x, y, s: 0.45 };
    if (!this.isCalm) this.shake = 0.45;
    this.toyS.cat = 0.7;
  }

  /** Something hits the top at `speed` cm/s. */
  private slap(f: Floaty, speed: number, level: number): void {
    const isShip = f === this.hull;
    const wide = isShip ? 13 : 4;
    const hard = clamp(speed / 90, 0, 1.6);
    if (hard < 0.12) return;
    for (const s of [-1, 1]) {
      this.water.push(f.x + s * wide, 85 * hard, 3);
      this.spray(
        f.x + s * wide,
        level + 0.5,
        Math.round((isShip ? 26 : 10) * hard),
        55 + 45 * hard
      );
    }
    this.water.push(f.x, -70 * hard, wide * 0.7);
    this.link.sound("plop", clamp(0.4 + hard, 0.4, 1.3));
    if (isShip && hard > 0.9 && !this.isCalm) this.shake = 0.25;
  }

  // ------------------------------------------------------------- a step

  step(s: BathState, was: BathState, dt: number): void {
    this.time += dt;
    this.phase = s.phase;
    const { water, hull, link } = this;
    water.calm = this.isCalm ? 0.4 : 1;
    water.step(dt);
    if (s.phase !== was.phase) this.turn(s, was);
    for (let i = was.said; i < s.said; i += 1) {
      const kind = s.beats[i]?.sound;
      if (kind) link.sound(kind);
      if (kind === "snap") this.snap();
      if (kind === "clunk")
        for (let k = 0; k < 26; k += 1)
          this.bubble(this.centre.x, this.centre.y, 12);
    }
    if (s.phase === "sinking" && s.clock > 2 && Math.random() < dt * 0.7)
      link.sound("glug");

    // Picked up and thrown only while she just floats there.
    if (!this.isLoose && this.grip?.on === "ship") this.up();
    if (s.phase === "float" || s.phase === "poke" || s.phase === "coming") {
      const top = s.level;
      const slap = stepFloaty(hull, 0, top, dt);
      if (slap > 14) {
        this.slap(hull, slap, top);
        hull.tiltV += (Math.random() - 0.5) * 1.6;
      }
    } else {
      // The sinking has her now.
      hull.x = toward(hull.x, 0, 3, dt);
      hull.y = toward(hull.y, 0, 5, dt);
      hull.vx = 0;
      hull.vy = 0;
      hull.tiltV += (-46 * hull.tilt - 5 * hull.tiltV) * dt;
      hull.tilt += hull.tiltV * dt;
    }
    this.pose(s, dt);
    this.moveDuck(s, was, dt);
    this.moveToys(s, dt);
    this.moveBits(s, dt);
    this.plug = toward(
      this.plug,
      s.phase === "draining" || s.phase === "empty" ? 1 : 0,
      5,
      dt
    );
    this.shake = Math.max(0, this.shake - dt);
    this.pow.s = Math.max(0, this.pow.s - dt);
    this.follow(s, dt);
  }

  private turn(s: BathState, was: BathState): void {
    const { link } = this;
    if (s.phase === "draining") {
      link.sound("plug");
      link.sound("drain");
    } else if (s.phase === "filling") link.sound("fill");
    else if (s.phase === "coming") {
      this.lastWater = 0;
      if (s.trouble === "duck" || s.trouble === "splash") link.sound("squeak");
    } else if (s.phase === "sinking") {
      const { hull, water } = this;
      const half = this.ship?.half ?? 15;
      if (s.trouble === "ice") {
        link.sound("scrape");
        for (let i = 0; i < 26; i += 1)
          this.chip(half - 4, 1, i % 2 ? "#ffffff" : "#bfeaff");
        this.bang(half - 3, 2);
        hull.tiltV += 0.5;
      } else if (s.trouble === "duck") {
        link.sound("bonk");
        this.bang(half + 1, 3);
        water.push(half, 170, 4);
        this.spray(half, 1, 30, 80);
        hull.tiltV -= 1.6;
      } else if (s.trouble === "splash") link.sound("crash");
      else {
        link.sound("hiss");
        this.toyS.cat = 0.5;
      }
    } else if (s.phase === "float" && was.phase !== "poke") this.drop();
  }

  /** She breaks: bits of her own paint fly. */
  private snap(): void {
    const { centre, ship } = this;
    this.bang(centre.x, Math.max(centre.y, 0));
    this.water.push(centre.x, 170, 5);
    this.spray(centre.x, 0, 40, 90);
    const s = ship?.show("whole", 0);
    if (!s) return;
    const w = s.canvas.width;
    for (let i = 0; i < 46; i += 1) {
      const x = Math.round(s.ox + (Math.random() - 0.5) * w * 0.3);
      const y = Math.floor(Math.random() * s.oy);
      const p = (y * w + x) * 4;
      if (!s.data[p + 3]) continue;
      this.chip(
        centre.x + (Math.random() - 0.5) * 6,
        centre.y + Math.random() * 4,
        `rgb(${s.data[p]},${s.data[p + 1]},${s.data[p + 2]})`,
        90
      );
    }
  }

  /** Where she is, from the sim and from whoever is playing with her. */
  private pose(s: BathState, dt: number): void {
    const { ship, water, hull, centre } = this;
    if (!ship) return;
    const { spec } = ship;
    const k = 30 / spec.loa;
    const { track, pace } = s;
    const isRun = track !== null && pace !== null && s.phase !== "coming";
    let rate = 0;
    if (track && pace && track.frames.length > 0 && isRun) {
      const f = sampleTrackInto(track, pace.simAt(s.clock), this.frame);
      const bodies = keepInTub(f.bodies, spec.loa, this.poses);
      onTheFloor(bodies, spec, track.breakX ?? 0, -spec.loa);
      this.flat = flatten(bodies, k, this.flat);
      this.rooms = f.water;
      const full = track.frames[track.frames.length - 1].waterAboardT;
      if (s.phase === "sinking" && dt > 0 && full > 0)
        rate = Math.max(0, f.waterAboardT - this.lastWater) / full / dt;
      this.lastWater = f.waterAboardT;
    } else {
      this.rooms = [];
      this.flat = [
        { part: "whole", x: 0, y: -spec.draught * k, pitch: 0, roll: 0 },
      ];
    }
    let low = 0;
    for (const p of this.flat) low = Math.min(low, p.y);
    low = Math.max(-TUB.depth, low);
    // As the bath empties she goes down with it, until she sits on it.
    const sunkBy = s.level < 0 ? Math.max(s.level, -TUB.depth - low) : 0;
    centre.x = 0;
    centre.y = 0;
    for (const p of this.flat) {
      const share = p.part === "whole" ? 0 : p.part === "bow" ? 7.5 : -7.5;
      const top = p.y - share * Math.sin(p.pitch) + (spec.depth * k) / 2;
      // How much of her still rides the top (1) or is under it (0).
      const afloat = 1 - smooth(1, 6, -top);
      const x = p.x + share + hull.x;
      p.x += hull.x;
      p.y += sunkBy + hull.y + water.heightAt(x) * 0.85 * afloat;
      p.pitch -= (Math.atan(water.slopeAt(x)) * 0.8 - hull.tilt * 0.5) * afloat;
      centre.x += x / this.flat.length;
      centre.y +=
        (p.y -
          share * Math.sin(p.pitch) +
          ((spec.depth * k) / 2) * Math.cos(p.roll)) /
        this.flat.length;
    }
    if (s.phase !== "sinking") return;
    // Air coming out of her as the water goes in.
    this.air += dt * (5 + Math.min(110, rate * 800));
    while (this.air > 1) {
      this.air -= 1;
      const p = this.flat[Math.floor(Math.random() * this.flat.length)];
      const lo = p.part === "bow" ? 1 : -14;
      const hi = p.part === "stern" ? -1 : 14;
      const along = lo + (hi - lo) * Math.random();
      const x = p.x + along * Math.cos(p.pitch);
      const y = p.y - along * Math.sin(p.pitch) + Math.random() * 3;
      if (y < s.level - 0.4) this.bubble(x, y, 0.6);
    }
  }

  /** The duck: bobbing about, thrown about, or up to something. */
  private moveDuck(s: BathState, was: BathState, dt: number): void {
    const { duck, water, view, ship } = this;
    const half = ship?.half ?? 15;
    // On the screen, however narrow it is.
    const home = clamp(view.w / view.px / 2 - 4, 13, 25);
    const isOn = (k: BathState["trouble"]) =>
      s.trouble === k && (s.phase === "coming" || s.phase === "sinking");
    const t = s.clock;
    const top =
      Math.max(s.level, -TUB.depth + 1) + water.heightAt(duck.x) * 0.9;
    if (isOn("duck") && t < 1.2) {
      // Off for a run-up, then straight at her bow.
      const from = half + 40;
      const reach = half + 6;
      const u = clamp((t + COMING_S.duck) / COMING_S.duck, 0, 1);
      const back = smooth(0, 0.5, u);
      const run = u < 0.6 ? 0 : ((u - 0.6) / 0.4) ** 2.2;
      const x0 = home + (Math.min(from, 52) - home) * back;
      duck.x = x0 + (reach - x0) * run;
      if (t > 0) duck.x = reach + 7 * (1 - Math.exp(-t * 4));
      duck.y = top;
      duck.vx = t > 0 ? 20 : 0;
      duck.tilt = -0.2 * run + (t > 0 ? 0.6 * Math.exp(-t * 3) : 0);
      this.duckYaw = u < 0.5 ? 1 : 0;
      if (run > 0 && t <= 0 && Math.random() < dt * 34) {
        this.spray(duck.x + 5, s.level, 2, 30);
        water.push(duck.x - 5, 9, 3);
      }
      return;
    }
    if (isOn("splash") && t < -0.42) {
      // A wiggle, then up off the screen and down like a cannonball.
      const land = half + 7;
      const leapS = 1.75;
      const v = clamp((t + 0.42 + leapS) / leapS, 0, 1);
      if (v <= 0) {
        duck.x = toward(duck.x, home, 4, dt);
        duck.y = top;
        duck.tilt = 0.16 * Math.sin(this.time * 24);
      } else {
        duck.x = home + (land - home) * v;
        duck.y = 4 * 40 * v * (1 - v);
        duck.tilt = v * v * Math.PI * 4;
      }
      duck.vx = 0;
      duck.vy = -190;
      this.duckYaw = 0;
      return;
    }
    if (isOn("splash") && t >= -0.42 && was.clock < -0.42) {
      const at = duck.x;
      this.bang(at, 2);
      water.push(at, -330, 5);
      water.push(at - 10, 400, 5);
      water.push(at + 9, 260, 4);
      this.spray(at, 1, 130, 120);
      this.link.sound("dive");
      duck.tilt = 0;
      duck.y = -4;
      duck.vy = -90;
    }
    const slap = stepFloaty(duck, home, top, dt, 1.2);
    if (slap > 16) this.slap(duck, slap, s.level);
    // Dropped on her deck: it bounces off.
    if (
      ship &&
      !duck.isHeld &&
      duck.vy < -30 &&
      Math.abs(duck.x - this.centre.x) < half &&
      this.isLoose &&
      this.onShip(duck.x, duck.y - 2, 2)
    ) {
      duck.vy = Math.abs(duck.vy) * 0.6;
      duck.vx += (duck.x < this.centre.x ? -1 : 1) * 46;
      this.hull.vy -= 34;
      this.hull.tiltV += (duck.x - this.centre.x) * 0.16;
      this.pow = { x: duck.x, y: duck.y, s: 0.35 };
      this.link.sound("bonk");
    }
    this.duckYaw = Math.abs(duck.vx) > 6 ? (duck.vx > 0 ? 1 : 0) : 0;
  }

  private moveToys(s: BathState, dt: number): void {
    const { shark, toyS } = this;
    toyS.cat = Math.max(0, toyS.cat - dt);
    toyS.stroke = Math.max(0, toyS.stroke - dt);
    toyS.diver = Math.max(0, toyS.diver - dt);
    toyS.next -= dt;
    if (toyS.next < 0) {
      toyS.next = 12;
      toyS.chest = Math.max(toyS.chest, 1.8);
    }
    if (toyS.chest > 0.4 && Math.random() < dt * 9 && s.level > -20)
      this.bubble(CHEST_X, -TUB.depth + 7, 2);
    toyS.chest = Math.max(0, toyS.chest - dt);
    const isDry = s.level < -TUB.depth + 5;
    const wasUp = shark.leap;
    shark.leap = Math.max(0, shark.leap - dt);
    if (!isDry) shark.along += dt * (shark.leap > 0 ? 0.7 : 0.3);
    const x = 48 * Math.sin(shark.along);
    if (Math.abs(x - shark.x) > 0.001) shark.facing = x > shark.x ? 1 : -1;
    shark.x = x;
    const deep = Math.max(
      -TUB.depth + 3,
      s.level - 19 + 3 * Math.sin(shark.along * 2.3)
    );
    const u = 1 - shark.leap / 1.3;
    const y =
      shark.leap > 0
        ? deep + (18 - deep) * Math.sin(u * Math.PI)
        : deep + Math.sin(this.time * 1.6) * 0.5;
    if (shark.leap > 0 && shark.y > s.level !== y > s.level) {
      this.water.push(x, y > s.level ? 150 : -150, 4);
      this.spray(x, s.level, 24, 70);
      this.link.sound("plop");
    }
    if (wasUp > 0 && shark.leap === 0) shark.y = deep;
    shark.y = y;
  }

  private moveBits(s: BathState, dt: number): void {
    const { water, goo } = this;
    for (const b of this.bits) {
      b.life -= dt;
      b.vy -= 190 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.vy < 0 && b.y < s.level + water.heightAt(b.x)) {
        if (Math.abs(b.x) < TUB.halfL) b.life = 0;
      }
    }
    const live = this.bits.filter((b) => b.life > 0 && b.y > -44);
    this.bits.length = 0;
    this.bits.push(...live);
    if (s.level > -TUB.depth + 4) this.fizz += dt * goo.fizz;
    while (this.fizz > 1) {
      this.fizz -= 1;
      this.bubble((Math.random() - 0.5) * 100, -TUB.depth + 0.5, 1);
    }
    for (const b of this.bubbles) {
      b.life -= dt;
      b.x += Math.sin(this.time * 5 + b.vy) * 1.8 * dt;
      b.y += b.vy * dt * (goo.id === "water" ? 1 : 0.6);
      if (b.y > s.level + water.heightAt(b.x)) {
        b.life = 0;
        if (b.size > 2) {
          water.push(b.x, 4, 1);
          if (goo.id !== "water") this.spray(b.x, s.level, 2, 22);
        }
      }
    }
    const up = this.bubbles.filter((b) => b.life > 0);
    this.bubbles.length = 0;
    this.bubbles.push(...up);
  }

  private follow(s: BathState, dt: number): void {
    const { cam, view, ship, centre } = this;
    const high = (view.h - view.panel) / view.px;
    // Room over the water for her masts while she floats.
    const up = Math.max(2, Math.min(7, (ship?.tall ?? 8) * 0.4 - 1));
    const isUp = s.phase === "float" || s.phase === "poke";
    let y = isUp
      ? s.level + up + clamp(this.hull.y - s.level, 0, 40) * 0.45
      : centre.y + 2;
    if (s.trouble === "splash" && s.phase === "coming") y += 4;
    // No lower than shows the tub's floor with a little under it.
    y = Math.max(y, -TUB.depth - 5 + high / 2);
    if (high > 58) y = Math.max(y, 2 - high * 0.08);
    const wide = view.w / view.px / 2;
    const far = Math.max(0, TUB.halfL + 5 - wide);
    cam.x = toward(cam.x, clamp(centre.x * 0.7, -far, far), 2.6, dt);
    cam.y = toward(cam.y, y, 2.6, dt);
  }

  // ------------------------------------------------------------ the draw

  draw(g: CanvasRenderingContext2D, s: BathState): void {
    const { view, cam, wall, tub, water, ship, toys } = this;
    const { w, h, panel, px } = view;
    if (!wall || !tub) return;
    const jolt = this.shake > 0 ? this.shake * 7 : 0;
    const X = Math.round(w / 2 - cam.x * px + Math.sin(this.time * 71) * jolt);
    const Y = Math.round(
      (h - panel) / 2 + cam.y * px + Math.cos(this.time * 83) * jolt
    );
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    g.globalAlpha = 1;
    g.fillStyle = "#8fd0d6";
    g.fillRect(0, 0, w, h);
    // The wall is farther off: it slides half as far.
    const wx = Math.round(X + cam.x * px * 0.45 + WALL.left * px);
    const wy = Math.round(Y - (cam.y - 4) * px * 0.35 - WALL.top * px);
    g.drawImage(wall, wx, wy);
    g.drawImage(
      tub,
      X + Math.round(WALL.left * px),
      Y - Math.round(WALL.top * px)
    );
    const isNight = filamentOf(s.filament).look === "glow";
    const cat = toys?.cat;
    if (cat) {
      const i =
        this.toyS.cat > 0
          ? 7
          : this.toyS.stroke > 0
            ? 8
            : Math.floor(this.time * 5) % 7;
      const hop = this.toyS.cat > 0 ? Math.sin(this.toyS.cat * 4.4) * 3 : 0;
      this.stamp(g, cat[i], X + CAT.x * px, Y - (RIM + 1.2 + hop) * px);
    }
    if (isNight) {
      g.fillStyle = "#0b1440";
      g.globalAlpha = 0.66;
      g.fillRect(0, 0, w, h);
      g.globalAlpha = 1;
    }

    this.liquid(g, s, X, Y, true, isNight);
    const isWet = s.level > -TUB.depth + 0.5;
    // The plug on its chain.
    const plugY = -TUB.depth + this.plug * 13;
    g.fillStyle = "#22304e";
    g.fillRect(X - 38 * px, Y - (plugY + 1.6) * px, 6 * px, 2 * px);
    for (let i = 0; i < 9; i += 1)
      g.fillRect(
        Math.round(X - 35 * px + Math.sin(this.time + i * 0.6) * 1.5),
        Math.round(Y - (plugY + 2.4 + i) * px),
        1,
        Math.max(1, Math.round(px * 0.5))
      );
    if (toys) {
      const lid = this.toyS.chest > 0.3 ? 4 : this.toyS.chest > 0 ? 2 : 0;
      this.stamp(g, toys.chest[lid], X + CHEST_X * px, Y + TUB.depth * px);
      const wave =
        this.toyS.diver > 0 ? 1 + (Math.floor(this.time * 9) % 3) : 0;
      this.stamp(g, toys.diver[wave], X + DIVER_X * px, Y + TUB.depth * px);
      this.drawShark(g, X, Y);
    }
    const isIn = isWet || s.phase === "empty";
    // The duck keeps behind her unless it is thrown or up to something.
    const isFront =
      this.duck.isHeld ||
      this.duck.y > s.level + 3 ||
      (s.trouble !== null && s.trouble !== "holes" && s.phase === "coming");
    if (!isFront) this.drawDuck(g, X, Y);
    this.dots(g, this.bubbles, X, Y, true);
    if (ship && isIn && s.phase !== "filling") {
      for (const p of this.flat) this.drawPart(g, ship, p, s, X, Y);
      this.drawn += 1;
    }
    if (toys && s.trouble === "ice" && s.phase !== "float") {
      const past = Math.max(0, s.clock);
      const u = smooth(-COMING_S.ice, 0, s.clock);
      const half = ship?.half ?? 15;
      const x =
        half +
        44 -
        (44 - 1) * u -
        (half * 2 + 13) * (1 - Math.exp(-past * 0.42));
      const y = Math.max(-TUB.depth + 2.6, s.level + water.heightAt(x) - 0.4);
      this.stamp(
        g,
        toys.ice[0],
        X + x * px,
        Y - y * px,
        0.1 * Math.sin(this.time * 1.7) - past * 0.12
      );
    }
    if (isFront) this.drawDuck(g, X, Y);
    if (isWet) this.liquid(g, s, X, Y, false, isNight);
    this.dots(g, this.bits, X, Y, false);
    if (this.pow.s > 0) this.drawPow(g, X, Y);
  }

  private stamp(
    g: CanvasRenderingContext2D,
    s: Sprite | undefined,
    x: number,
    y: number,
    turn = 0,
    isFlipped = false
  ): void {
    if (!s) return;
    if (!turn && !isFlipped) {
      g.drawImage(s.canvas, Math.round(x) - s.ox, Math.round(y) - s.oy);
      return;
    }
    g.save();
    g.translate(Math.round(x), Math.round(y));
    if (turn) g.rotate(turn);
    if (isFlipped) g.scale(-1, 1);
    g.drawImage(s.canvas, -s.ox, -s.oy);
    g.restore();
  }

  private drawShark(g: CanvasRenderingContext2D, X: number, Y: number): void {
    const { shark, view, toys } = this;
    const u = 1 - shark.leap / 1.3;
    const turn =
      shark.leap > 0 ? -0.9 * Math.cos(u * Math.PI) * shark.facing : 0;
    this.stamp(
      g,
      toys!.shark[Math.floor(this.time * 8) % 6],
      X + shark.x * view.px,
      Y - shark.y * view.px,
      turn,
      shark.facing < 0
    );
  }

  private drawDuck(g: CanvasRenderingContext2D, X: number, Y: number): void {
    const { duck, toys, view } = this;
    if (!toys) return;
    const s = this.hasHat ? toys.hat[0] : toys.duck[0];
    // Turned about its middle, not its waterline.
    const up = 3;
    this.stamp(
      g,
      s,
      X + (duck.x - up * Math.sin(duck.tilt)) * view.px,
      Y - (duck.y + up - up * Math.cos(duck.tilt)) * view.px,
      -duck.tilt,
      this.duckYaw === 0
    );
  }

  /** One part of her: her picture, the water in her rooms and her holes,
   *  then all of it tipped as she is. */
  private drawPart(
    g: CanvasRenderingContext2D,
    ship: ShipSprites,
    p: FlatPose,
    s: BathState,
    X: number,
    Y: number
  ): void {
    const { px } = this.view;
    const { spec } = ship;
    const sprite = ship.show(p.part, rollFrame(p.roll, ROLLS));
    const { part } = this;
    const { width: w, height: h } = sprite.canvas;
    if (part.width !== w || part.height !== h) {
      part.width = w;
      part.height = h;
    }
    const c = part.getContext("2d")!;
    c.globalCompositeOperation = "source-over";
    c.clearRect(0, 0, w, h);
    c.drawImage(sprite.canvas, 0, 0);
    c.globalCompositeOperation = "source-atop";
    const k = (30 / spec.loa) * px;
    const upright = Math.cos(p.roll);
    const isShown = s.phase === "sinking" || s.phase === "done";
    if (isShown && this.rooms.length > 0 && Math.abs(upright) > 0.3) {
      const at = s.track?.breakX ?? 0;
      spec.compartments.forEach((room, i) => {
        const fill = this.rooms[i] ?? 0;
        if (fill < 0.015 || (room.span && room.span.side === "port")) return;
        const middle = (room.fromX + room.toX) / 2;
        if (p.part === "bow" && middle < at) return;
        if (p.part === "stern" && middle > at) return;
        const x0 = Math.round(sprite.ox + room.fromX * k);
        const x1 = Math.round(sprite.ox + room.toX * k);
        const tall = spec.sheerZ(middle) * k;
        const high = Math.max(1, Math.round(tall * fill * Math.abs(upright)));
        // Upside down the water lies on her deck's side of the rooms.
        const bottom =
          sprite.oy + (upright > 0 ? 0 : Math.round(tall * -upright));
        c.globalAlpha = 0.5;
        c.fillStyle = this.goo.back[1];
        c.fillRect(x0, bottom - high, x1 - x0 - 1, high);
        c.globalAlpha = 1;
        c.fillStyle = this.goo.line;
        if (fill < 0.97) c.fillRect(x0, bottom - high, x1 - x0 - 1, 1);
        // The walls between her rooms.
        c.globalAlpha = 0.75;
        c.fillStyle = "#16203a";
        c.fillRect(x1 - 1, bottom - Math.round(tall * Math.abs(upright)), 1, h);
        c.globalAlpha = 1;
      });
    }
    // Her holes, on the side looking at you.
    if (upright > 0.12) {
      const r = Math.max(1.6, spec.loa * POKE_RADIUS_SHARE * k * 0.9);
      const at = s.track?.breakX ?? 0;
      for (const o of s.pokes) {
        if (p.part === "bow" && o.x < at) continue;
        if (p.part === "stern" && o.x > at) continue;
        const x = Math.round(sprite.ox + o.x * k);
        const y = Math.round(
          sprite.oy - (o.z * upright + o.y * Math.sin(p.roll)) * k
        );
        for (const [size, color] of [
          [r + 1, "#ffffff"],
          [r, "#0b1013"],
        ] as const) {
          c.fillStyle = color;
          for (let d = -Math.ceil(size); d <= size; d += 1) {
            const half = Math.sqrt(Math.max(0, size * size - d * d));
            if (half > 0)
              c.fillRect(
                Math.round(x - half),
                y + Math.round(d * upright),
                Math.max(1, Math.round(half * 2)),
                1
              );
          }
        }
      }
    }
    g.save();
    g.translate(Math.round(X + p.x * px), Math.round(Y - p.y * px));
    g.rotate(p.pitch);
    g.drawImage(part, -sprite.ox, -sprite.oy);
    g.restore();
  }

  /** The bath's water (or worse): behind everything in it, then a thin
   *  wash and the bright top in front. */
  private liquid(
    g: CanvasRenderingContext2D,
    s: BathState,
    X: number,
    Y: number,
    isBack: boolean,
    isNight: boolean
  ): void {
    const { goo, water, view } = this;
    const { w, px } = view;
    if (s.level <= -TUB.depth + 0.4) return;
    const top = (sx: number) => {
      const x = (sx + 0.5 - X) / px;
      return Math.round(Y - (s.level + water.heightAt(x)) * px);
    };
    const floor = Y + Math.round(TUB.depth * px);
    const from = Math.max(0, X - Math.round((TUB.halfL - 0.4) * px));
    const to = Math.min(w, X + Math.round((TUB.halfL - 0.4) * px));
    const isHot = goo.id === "lava";
    const dim = isNight && !isHot ? 0.5 : 1;
    if (isBack) {
      g.save();
      // Kept inside the tub's round corners.
      g.beginPath();
      g.moveTo(from, Y - 60 * px);
      g.lineTo(to, Y - 60 * px);
      for (let y = 0; y >= -TUB.depth; y -= 1)
        g.lineTo(X + (insideHalf(y) - 0.4) * px, Y - y * px);
      for (let y = -TUB.depth; y <= 0; y += 1)
        g.lineTo(X - (insideHalf(y) - 0.4) * px, Y - y * px);
      g.closePath();
      g.clip();
      const band = [0, 5, 13, 22];
      goo.back.forEach((color, i) => {
        g.fillStyle = color;
        g.globalAlpha = i === 0 ? 0.94 * dim : dim;
        for (let x = from; x < to; x += 1) {
          // Each band's edge wavers, and is checked where two meet.
          const y0 =
            i === 0
              ? top(x)
              : Math.round(
                  Y -
                    (s.level - band[i] + 0.7 * Math.sin(x * 0.05 + i * 2)) * px
                ) + ((x + i) % 2 ? 0 : 2);
          if (y0 < floor) g.fillRect(x, y0, 1, floor - y0);
        }
      });
      // Light coming down through it.
      if (!isNight) {
        g.fillStyle = goo.line;
        g.globalAlpha = 0.13;
        for (let i = 0; i < 7; i += 1) {
          const x = -54 + i * 17 + 3 * Math.sin(this.time * 0.35 + i * 1.9);
          const wide = 3.2 + 1.4 * Math.sin(this.time * 0.5 + i);
          g.beginPath();
          g.moveTo(X + x * px, Y - s.level * px);
          g.lineTo(X + (x + wide) * px, Y - s.level * px);
          g.lineTo(X + (x + wide * 1.9 - 9) * px, floor);
          g.lineTo(X + (x - 9) * px, floor);
          g.closePath();
          g.fill();
        }
      }
      g.restore();
      g.globalAlpha = 1;
      return;
    }
    g.fillStyle = goo.front;
    g.globalAlpha = goo.frontAlpha * (isNight ? 0.6 : 1);
    for (let x = from; x < to; x += 1) {
      const y = top(x);
      const cm = Math.abs((x - X) / px);
      // Out to the round corners, no farther.
      const deep =
        cm > TUB.halfL - 12 ? this.cornerAt(cm) * px : TUB.depth * px;
      const end = Y + Math.round(deep);
      if (y < end) g.fillRect(x, y, 1, end - y);
    }
    g.globalAlpha = 1;
    for (let x = from; x < to; x += 1) {
      const y = top(x);
      g.fillStyle = goo.line;
      g.fillRect(x, y, 1, 2);
      g.fillStyle = goo.back[0];
      g.fillRect(x, y + 2, 1, 1);
    }
    // Things afloat on it.
    this.floaters.forEach((f, i) => {
      for (const at of SUDS[i % SUDS.length]) {
        const x = X + at * px;
        if (x < -20 || x > w + 20) continue;
        const y = top(x) - f.height * 0.62;
        g.globalAlpha = isNight ? 0.6 : 1;
        g.drawImage(f, Math.round(x - f.width / 2), Math.round(y));
      }
    });
    g.globalAlpha = 1;
  }

  /** How deep the tub is `cm` from its middle, near its round ends. */
  private cornerAt(cm: number): number {
    let y = -TUB.depth;
    while (y < 0 && insideHalf(y) - 0.4 < cm) y += 0.5;
    return -y;
  }

  private dots(
    g: CanvasRenderingContext2D,
    list: readonly Bit[],
    X: number,
    Y: number,
    isRound: boolean
  ): void {
    const { px } = this.view;
    for (const b of list) {
      const x = Math.round(X + b.x * px);
      const y = Math.round(Y - b.y * px);
      g.fillStyle = b.color;
      if (isRound && b.size > 2) {
        // A ring with a glint.
        g.fillRect(x + 1, y, 2, 1);
        g.fillRect(x + 1, y + 3, 2, 1);
        g.fillRect(x, y + 1, 1, 2);
        g.fillRect(x + 3, y + 1, 1, 2);
      } else g.fillRect(x, y, b.size, b.size);
    }
  }

  /** A comic-book burst where something hit. */
  private drawPow(g: CanvasRenderingContext2D, X: number, Y: number): void {
    const { px } = this.view;
    const u = this.pow.s / 0.45;
    const r = (3 + 6 * (1 - u) ** 0.5) * px;
    const x = X + this.pow.x * px;
    const y = Y - this.pow.y * px;
    for (const [size, color] of [
      [1.2, "#22304e"],
      [1.08, "#ff7a14"],
      [0.72, "#ffe23d"],
      [0.4, "#ffffff"],
    ] as const) {
      g.fillStyle = color;
      g.beginPath();
      for (let i = 0; i < 20; i += 1) {
        const a = (i / 20) * Math.PI * 2 + 0.2;
        const d = r * size * (i % 2 ? 0.55 : 1) * (0.5 + 0.5 * u);
        g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
      }
      g.closePath();
      g.fill();
    }
  }
}

const CAT = { x: -17 } as const;
const CHEST_X = -9;
const DIVER_X = 11;
const SUDS: readonly (readonly number[])[] = [
  [-56, -47, -27, 33, 44, 55],
  [-52, -24, 30, 41, 58],
  [-59, -49, -30, 36, 48],
];
