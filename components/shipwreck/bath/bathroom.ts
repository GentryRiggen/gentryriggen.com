import {
  CylinderGeometry,
  Group,
  Mesh,
  Vector3,
  type Ray,
  type Raycaster,
} from "three";
import { filamentOf } from "@/lib/shipwreck/bath/filaments";
import type { SurpriseId } from "@/lib/shipwreck/bath/surprises";
import { TUB } from "@/lib/shipwreck/bath/tub";
import { BathCat } from "./bathCat";
import { BathPrinter } from "./bathPrinter";
import {
  createCord,
  createRoom,
  createStars,
  createToilet,
  createWindow,
} from "./room";
import type { BathSound } from "./bathSounds";
import {
  BathChest,
  BathDiver,
  BathShark,
  SoapBubbles,
  streamMaterial,
} from "./bathToys";
import type { WaterUniforms } from "./look";
import { hitBox } from "./paint";
import { createDuck } from "./props";

/** What the bathroom can do to the bath, and what it needs to know. */
export interface BathroomLink {
  sound(s: BathSound, level?: number): void;
  splash(x: number, y: number, z: number, n: number, speed: number): void;
  bubble(at: Vector3, spread: number): void;
  ring(x: number, z: number, height: number): void;
  /** One falling drop of the shower. */
  drop(at: Vector3, v: Vector3): void;
}

export interface BathroomNow {
  time: number;
  /** The water's height (cm; 0 full). */
  level: number;
  isFilling: boolean;
  /** She is going down, or something is about to make her. */
  isBusy: boolean;
  filament: string;
  ship: Vector3;
  duck: Vector3;
  /** 0 dark to 1 light. */
  day: number;
}

const AT_BACK = new Set<string>([
  "cat",
  "printer",
  "window",
  "bottles",
  "lights",
] satisfies SurpriseId[]);
const HEAD = new Vector3(-49, 82, 0);
const SPOUT = new Vector3(-61.5, 19, 0);
const at = new Vector3();
const v = new Vector3();

/** The bathroom and everything in it that moves or can be tapped. */
export class Bathroom {
  readonly root = new Group();
  /** The lamp's cord was pulled: on, off, or as the plastic wants it. */
  lamp: "on" | "off" | null = null;
  /** Along the back wall: hidden from behind it. */
  readonly back: Group;
  /** The door, the same. */
  readonly right: Group;
  private readonly cat = new BathCat();
  private readonly printer = new BathPrinter();
  private readonly shark: BathShark;
  private readonly chest: BathChest;
  private readonly diver: BathDiver;
  private readonly soap: SoapBubbles;
  private readonly window: ReturnType<typeof createWindow>;
  private readonly toilet = createToilet();
  private readonly cord = createCord();
  private readonly stars = createStars();
  private readonly stream: Mesh;
  /** The duck in the toilet. */
  private readonly guest: Group;
  private readonly hits = new Group();
  private readonly boxes = new Map<SurpriseId, Mesh>();
  private filament = "";
  private rainS = 0;
  private runS = 0;
  private flushS = 0;
  private toot = 0;
  private pull = 0;
  private wasBusy = false;

  constructor(water: WaterUniforms) {
    this.root.name = "bathroom";
    this.shark = new BathShark(water);
    this.chest = new BathChest(water);
    this.diver = new BathDiver(water);
    this.soap = new SoapBubbles(water);
    this.window = createWindow(water);
    this.cat.root.position.set(-13, TUB.rim + 1.2, -40);
    this.printer.root.position.set(-40, 14.2, -38.4);
    this.stream = new Mesh(
      new CylinderGeometry(1.5, 1.15, 1, 18, 1, true),
      streamMaterial()
    );
    this.stream.visible = false;
    this.stream.renderOrder = 6;
    this.guest = createDuck(water);
    this.guest.scale.setScalar(1.25);
    this.guest.rotation.y = -Math.PI / 2;
    this.guest.visible = false;
    this.toilet.root.add(this.guest);
    const room = createRoom();
    this.back = room.back;
    this.right = room.right;
    this.back.add(
      this.window.root,
      this.cord,
      this.cat.root,
      this.printer.root
    );
    this.root.add(
      room.root,
      this.toilet.root,
      this.stars.mesh,
      this.shark.root,
      this.chest.root,
      this.diver.root,
      this.stream,
      this.soap.mesh,
      this.hits
    );
    const box = (id: SurpriseId, m: Mesh) => {
      m.name = id;
      this.boxes.set(id, m);
      this.hits.add(m);
    };
    box("cat", hitBox(12, 22, 9, [-13, 19, -39]));
    box("printer", hitBox(26, 32, 15, [-40, 29, -38]));
    box("window", hitBox(36, 36, 5, [-40, 62, -44]));
    box("bottles", hitBox(58, 23, 9, [40, 32, -41]));
    box("shower", hitBox(26, 20, 20, [-54, 85, 0]));
    box("taps", hitBox(18, 16, 30, [-68, 24, 0]));
    box("shark", hitBox(14, 7, 7, [0, 0, 0]));
    box("chest", hitBox(10, 9, 8, [-22, -TUB.depth + 4, -14]));
    box("diver", hitBox(7, 12, 6, [40, -TUB.depth + 6, -11]));
    box("toilet", hitBox(30, 60, 40, [96, -18, -26]));
    box("lights", hitBox(12, 34, 8, [76, 50, -40]));
  }

  /** Pops a soap bubble nearer than `far`. */
  popSoap(ray: Ray, far: number, link: BathroomLink): boolean {
    const p = this.soap.pop(ray, far);
    if (!p) return false;
    link.splash(p.x, p.y, p.z, 5, 7);
    link.sound("pop", 0.6);
    return true;
  }

  /** What a tap lands on, if it is nearer than `far` (cm). */
  under(ray: Raycaster, far: number): SurpriseId | null {
    const hit = ray
      .intersectObjects(this.hits.children, false)
      .find((h) => this.back.visible || !AT_BACK.has(h.object.name));
    return hit && hit.distance < far ? (hit.object.name as SurpriseId) : null;
  }

  /** Where `id` is, for the tests' taps. */
  where(id: string): Vector3 | null {
    return this.boxes.get(id as SurpriseId)?.position ?? null;
  }

  tap(id: SurpriseId, now: BathroomNow, link: BathroomLink): void {
    const { sound } = link;
    switch (id) {
      case "cat":
        this.cat.stroke();
        sound("meow");
        break;
      case "printer":
        this.printer.hurry();
        sound("whirr");
        break;
      case "window":
        this.toot = 6;
        sound("toot");
        break;
      case "bottles":
        this.soap.blow(26);
        sound("squirt");
        break;
      case "shower":
        this.rainS = this.rainS > 0 ? 0 : 7;
        if (this.rainS > 0) sound("rain");
        break;
      case "taps":
        this.runS = this.runS > 0 ? 0 : 5;
        if (this.runS > 0) sound("run");
        break;
      case "shark":
        if (this.shark.leap <= 0 && now.level > -TUB.depth + 5) {
          this.shark.leap = 1.1;
        }
        sound("chomp");
        break;
      case "chest":
        this.chest.open = 4;
        sound("treasure");
        break;
      case "diver":
        this.diver.wave = 3;
        sound("gulp");
        break;
      case "toilet":
        if (this.flushS <= 0) {
          this.flushS = 4.6;
          sound("flush");
        }
        break;
      case "lights":
        this.lamp = now.day > 0.5 ? "off" : "on";
        this.pull = 0.5;
        sound("click");
        break;
      case "duck":
        break;
    }
  }

  private splashAtShark(link: BathroomLink): void {
    const { x, z } = this.shark.root.position;
    link.splash(x, 0, z, 22, 24);
    link.ring(x, z, 1.7);
  }

  step(dt: number, now: BathroomNow, link: BathroomLink): void {
    const { time, level } = now;
    if (now.filament !== this.filament) {
      this.filament = now.filament;
      this.printer.setFilament(filamentOf(now.filament));
      this.lamp = null;
    }
    // The cat looks at the most interesting thing there is.
    if (this.flushS > 0) at.set(96, 0, -20);
    else if (now.isBusy) at.copy(now.ship);
    else if (Math.sin(time * 0.23) > 0.55) at.copy(this.shark.root.position);
    else if (Math.sin(time * 0.31) > 0.7) at.copy(now.duck);
    else at.copy(now.ship);
    this.cat.step(dt, at);
    const { duck } = now;
    if (Math.hypot(duck.x + 8, duck.z + 32) < 14) this.cat.bat();
    if (now.isBusy && !this.wasBusy) this.cat.bat();
    this.wasBusy = now.isBusy;

    if (this.printer.step(dt)) link.sound("ding");

    if (this.shark.step(dt, time, level, now.isBusy, duck).splashed)
      this.splashAtShark(link);
    const shark = this.boxes.get("shark");
    if (shark) {
      shark.position.copy(this.shark.root.position);
      shark.rotation.y = this.shark.root.rotation.y;
    }

    const isWet = level > -TUB.depth + 6;
    if (this.chest.step(dt) && isWet && Math.random() < dt * 30) {
      at.copy(this.chest.root.position).setY(-TUB.depth + 5);
      link.bubble(at, 2);
    }
    if (this.diver.step(dt, time) && isWet && Math.random() < dt * 14)
      link.bubble(this.diver.hat(at), 0.5);
    this.soap.step(dt, time, isWet);

    // The shower: over the bath, so mostly over her.
    if (this.rainS > 0) {
      this.rainS -= dt;
      for (let n = dt * 110; n > Math.random(); n -= 1) {
        at.copy(HEAD);
        const a = Math.random() * 6.283;
        const r = Math.sqrt(Math.random()) * 7;
        at.x += Math.cos(a) * r;
        at.z += Math.sin(a) * r;
        v.set(22 + Math.random() * 62, -46, (Math.random() - 0.5) * 46);
        link.drop(at, v);
      }
      if (Math.random() < dt * 9)
        link.ring(-22 + Math.random() * 56, (Math.random() - 0.5) * 44, 0.35);
    }

    // The taps: when asked, and to fill the bath.
    this.runS = Math.max(0, this.runS - dt);
    const isRunning = this.runS > 0 || now.isFilling;
    this.stream.visible = isRunning;
    if (isRunning) {
      const tall = SPOUT.y - level;
      this.stream.scale.set(1, tall, 1);
      this.stream.position.set(SPOUT.x + 1.6, level + tall / 2, 0);
      this.stream.scale.x = 1 + 0.08 * Math.sin(time * 31);
      if (Math.random() < dt * 26) {
        at.set(SPOUT.x + 3.5, level - 3, 0);
        link.bubble(at, 2.4);
      }
      if (Math.random() < dt * 5) {
        link.ring(SPOUT.x + 4, 0, 0.8);
        link.splash(SPOUT.x + 3, level, 0, 2, 9);
      }
    }

    // The toilet: the lid bangs, the water spins, and out he comes.
    const { lid } = this.toilet;
    if (this.flushS > 0) {
      const was = 4.6 - this.flushS;
      this.flushS = Math.max(0, this.flushS - dt);
      const t = 4.6 - this.flushS;
      const isUp = t > 1.1 && t < 3.9;
      const aim = isUp
        ? -1.75
        : t < 1.1
          ? -0.16 * Math.abs(Math.sin(t * 17))
          : 0;
      lid.rotation.x += (aim - lid.rotation.x) * Math.min(1, dt * 16);
      const u = Math.max(0, Math.min(1, (t - 1.15) / 2.6));
      this.guest.visible = u > 0 && u < 1;
      const pop = Math.min(1, Math.sin(u * Math.PI) * 1.9);
      this.guest.position.set(0, 12 + 22 * pop, 1);
      this.guest.rotation.y = -Math.PI / 2 + 0.5 * Math.sin(t * 7);
      if (was < 1.2 && t >= 1.2) {
        const { x, y, z } = this.toilet.root.position;
        link.splash(x, y + 32, z, 26, 26);
        link.sound("squeak");
        this.cat.startle();
      }
    } else {
      lid.rotation.x *= Math.exp(-dt * 9);
      this.guest.visible = false;
    }

    // A steamer goes by; hooted at, she hurries.
    this.toot = Math.max(0, this.toot - dt);
    const { steamer } = this.window;
    steamer.value += dt * (this.toot > 0 ? 0.24 : 0.022);
    if (steamer.value > 1) steamer.value = -1;

    this.pull = Math.max(0, this.pull - dt);
    this.cord.position.y = 45 - 5 * Math.sin((this.pull / 0.5) * Math.PI);
    this.cord.rotation.z = 0.02 * Math.sin(time * 1.1);
    this.stars.glow.opacity = 0.95 * Math.max(0, 1 - now.day * 1.6);
    this.stars.mesh.visible = this.stars.glow.opacity > 0.01;
  }

  /** A big noise in the bath. */
  startle(): void {
    this.cat.startle();
  }

  dispose(): void {
    this.cat.dispose();
    this.soap.dispose();
    this.stars.mesh.dispose();
  }
}
