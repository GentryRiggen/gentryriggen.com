import {
  Euler,
  Group,
  Matrix4,
  Mesh,
  Quaternion,
  Vector3,
  type ShaderMaterial,
} from "three";
import { wrap } from "@/lib/tattletale/inside/place";
import { beatBy } from "@/lib/tattletale/inside/places/armoury/beats";
import {
  MEASURES,
  SALUTES,
} from "@/lib/tattletale/inside/places/armoury/clank";
import { tallOfRank } from "@/lib/tattletale/inside/places/armoury/tall";
import type { Gaze } from "@/lib/tattletale/inside/types";
import type { Look } from "../../engine/look";
import type { Doing, SeekerBody } from "../types";
import { Plates } from "./pieces";
import { Plume } from "./plume";

/**
 * Sir Clank: an empty suit of armour that takes itself very seriously. Only
 * what his head does says what he is up to (MEASURES, SALUTES), so he is the
 * same to look at whether the game has him or a friend does.
 */

/** From the floor: numbers as in scripts/.../armoury/clank.py. */
const ANKLE = 0.085;
const SHIN = 0.41;
const THIGH = 0.42;
const HIP = ANKLE + SHIN + THIGH;
const WAIST = 0.045;
const UPPER = 0.27;
const FORE = 0.24;
const EYES = 1.6;

type V = readonly [number, number, number];
/** Where his hands are and what they do, and how he holds himself. */
interface Pose {
  /** His left: where it is, and which way the sword in it points. */
  left: V;
  blade: V;
  /** His right, and where that one finger points. */
  right: V;
  finger: V;
  lean: number;
  twist: number;
  sink: number;
  nod: number;
  tip: number;
  /** His elbows, out to the side: 0 is down, 1 is right out. */
  wing: number;
}
const W = HIP + WAIST;
/** At attention: the sword straight up at his shoulder. */
const STANDS: Pose = {
  left: [0.25, W + 0.07, 0.22],
  blade: [0.06, 1, -0.05],
  right: [-0.27, W - 0.13, 0.03],
  finger: [0, -1, 0.06],
  lean: -0.03,
  twist: 0,
  sink: 0,
  nod: 0,
  tip: 0,
  wing: 0.18,
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const [d1, d2, d3, mid, pole, bx, by, bz] = Array.from(
  { length: 8 },
  () => new Vector3()
);
const q = new Quaternion();
const e = new Euler();
const m = new Matrix4();
const ONE = new Vector3(1, 1, 1);

/** Round a joint, `-y` along `to`, and its hinge along `side`. */
function along(at: Vector3, to: Vector3, side: Vector3, out: Matrix4): void {
  by.copy(to).normalize().negate();
  bz.copy(side).cross(by).normalize();
  bx.copy(by).cross(bz);
  out.makeBasis(bx, by, bz).setPosition(at);
}

/** Two stiff bones from `a` to as near `b` as they go; the joint to `out`. */
function bend(
  a: Vector3,
  b: Vector3,
  one: number,
  two: number,
  way: Vector3,
  out: Vector3
): void {
  d1.copy(b).sub(a);
  const far = clamp(d1.length(), Math.abs(one - two) + 0.02, one + two - 0.002);
  d1.normalize();
  b.copy(a).addScaledVector(d1, far);
  const cos = (one * one + far * far - two * two) / (2 * one * far);
  d2.copy(way).addScaledVector(d1, -way.dot(d1)).normalize();
  out
    .copy(a)
    .addScaledVector(d1, one * cos)
    .addScaledVector(d2, one * Math.sqrt(Math.max(0, 1 - cos * cos)));
}

/** Something that goes to where it is told, and gets there with a clank. */
class Spring {
  private go = 0;
  constructor(
    public at: number,
    private readonly fast: number,
    private readonly tight = 0.8
  ) {}
  to(want: number, dt: number): number {
    const { fast: w } = this;
    const h = Math.min(dt, 0.04) / 2;
    for (let i = 0; i < 2; i += 1) {
      this.go += ((want - this.at) * w * w - 2 * this.tight * w * this.go) * h;
      this.at += this.go * h;
    }
    return this.at;
  }
}
const KEYS = ["lean", "twist", "sink", "nod", "tip", "wing"] as const;
const HANDS = ["left", "blade", "right", "finger"] as const;

/** What this look has beside what any has: its own files and stuffs. */
type Steel = Look & {
  extra(name: string): Group | null;
  material(name: string): ShaderMaterial;
};

/** So far on one pair of steps, and how high his knees go. */
const STRIDE = 0.86;
const SIDESTEP = 0.3;

export class SirClank implements SeekerBody {
  readonly root = new Group();
  private readonly body = new Group();
  private plates: Plates | null = null;
  private readonly plume = new Plume();
  private readonly steel: Mesh;
  private readonly feathers: Mesh;
  private readonly springs = new Map<string, Spring>();
  private was: Gaze | null = null;
  /** How far he has gone, ahead and to the side; how long he has stood. */
  private gone = 0;
  private aside = 0;
  private still = 0;
  private poked = 0;
  private held = 0;
  /** How much he is marching, shuffling, and turning on his heel: 0 to 1. */
  private march = 0;
  private shuffle = 0;
  private heel = 0;
  private rattle = 0;
  private n = 0;

  constructor(
    private readonly look: Look,
    private readonly tall: number,
    shade: Mesh
  ) {
    const { material } = look as Steel;
    const make = (name: string) => material.call(look, name);
    this.steel = new Mesh(this.plume.geometry, make("clank"));
    this.feathers = new Mesh(this.plume.geometry, make("plume"));
    for (const o of [this.steel, this.feathers]) {
      o.frustumCulled = false;
      this.body.add(o);
    }
    this.body.scale.setScalar(tall / EYES);
    this.root.add(this.body, shade);
  }

  /** His plates are in a file of their own, and that comes later. */
  private arrive(): boolean {
    if (this.plates) return true;
    const from = (this.look as Steel).extra("clank");
    if (!from) return false;
    this.plates = new Plates(from);
    this.steel.geometry = this.plates.geometry;
    return true;
  }

  update(dt: number, eye: Gaze, doing: Doing): boolean {
    if (!this.arrive()) return false;
    const { root, was } = this;
    const k = was ? 1 - Math.exp(-dt * 18) : 1;
    const [dx, dz] = was ? [eye.x - was.x, eye.z - was.z] : [0, 0];
    const spun = was ? wrap(eye.turn - was.turn) : 0;
    this.was = { ...eye };
    const [sin, cos] = [Math.sin(eye.turn), Math.cos(eye.turn)];
    const ahead = dx * sin + dz * cos;
    const side = dx * cos - dz * sin;
    const far = Math.hypot(dx, dz);
    this.gone += Math.abs(ahead) > Math.abs(side) ? far * Math.sign(ahead) : 0;
    this.aside += Math.abs(side) > Math.abs(ahead) ? side : 0;
    const isOff = far > 0.0004;
    if (isOff) this.still = 0;
    else {
      // All of him goes on for a moment after his feet have stopped.
      if (this.still === 0 && this.march > 0.5) this.rattle = 1;
      this.still += dt;
    }
    this.rattle *= Math.exp(-dt * 5);
    this.poked = doing.poke ? this.poked + dt : 0;
    const ease = (now: number, to: number, fast: number) =>
      now + (to - now) * (1 - Math.exp(-dt * fast));
    const isMoving = this.still < 0.09;
    const isSide = Math.abs(side) > Math.abs(ahead);
    this.march = ease(this.march, isMoving && !isSide ? 1 : 0, 12);
    this.shuffle = ease(this.shuffle, isMoving && isSide ? 1 : 0, 12);
    this.heel = ease(
      this.heel,
      !isMoving && Math.abs(spun) > 0.3 * dt ? 1 : 0,
      10
    );
    this.held = eye.tilt > SALUTES * 0.5 ? this.held + dt : 0;
    root.position.x += (eye.x - root.position.x) * k;
    root.position.z += (eye.z - root.position.z) * k;
    root.rotation.y = wrap(
      root.rotation.y + wrap(eye.turn - root.rotation.y) * k
    );
    const pose = this.pose(eye, doing);
    this.stand(pose, was ? dt : 1);
    return true;
  }

  /** Where his hands go, and how he stands. */
  private pose(eye: Gaze, doing: Doing): Pose {
    const size = this.tall / EYES;
    const swing = Math.sin((this.gone / STRIDE) * Math.PI * 2);
    const p: Pose = { ...STANDS, nod: clamp(-eye.tilt * 0.7, -0.35, 0.5) };
    if (this.march > 0.05) {
      const s = swing * this.march;
      // The arm that isn't carrying anything swings like a gate.
      p.right = [-0.27, W - 0.12 + Math.abs(s) * 0.07, 0.03 - s * 0.24];
      p.finger = [0, -1, -s * 0.9];
      p.twist = s * 0.07;
      p.lean = -0.06;
      p.tip = s * 0.02;
    }
    if (doing.isCounting) {
      // A hand over his visor, though there is nobody in there to peek.
      p.right = [-0.03, W + 0.6, 0.27];
      p.finger = [0.75, 0.65, 0.05];
      p.nod = 0.3;
      p.wing = 0.75;
      return p;
    }
    if (doing.poke) return this.taps(p, eye, doing.poke, size);
    if (this.held > 0) {
      // Heels together, chin up, hand to the brim: it quivers, he is so proud.
      const set = Math.min(1, this.held * 5);
      const proud = Math.sin(this.held * 34) * 0.004 * set;
      p.right = [-0.15, W + 0.7 + proud, 0.2];
      p.finger = [0.78, 0.62, 0.02];
      p.lean = -0.1;
      p.nod = -0.16;
      p.wing = 1;
      return p;
    }
    if (!doing.isStaring && eye.tilt < MEASURES * 0.75) {
      const beat = beatBy(eye);
      if (beat) return this.measures(p, eye, beat.ranks[0], size);
    }
    if (doing.isStaring) {
      // A finger to his chin. His head goes one way, and then the other.
      const look = Math.floor(this.still * 1.5) % 2 ? 1 : -1;
      p.right = [-0.07, W + 0.46, 0.2];
      p.finger = [0.3, 0.92, -0.1];
      p.tip = look * 0.13;
      p.lean = 0.26;
      p.sink = 0.03;
      p.wing = 0.4;
    }
    return p;
  }

  /** The sword flat along the row, like a ruler, and his eye along that. */
  private measures(
    p: Pose,
    eye: Gaze,
    r: Parameters<typeof tallOfRank>[0],
    size: number
  ): Pose {
    const { tall, deep } = tallOfRank(r);
    const off = r.out[0] * eye.x + r.out[1] * eye.z - r.line;
    const z = clamp((off - deep - 0.05) / size, 0.34, 0.74);
    const y = clamp((r.y + tall * 0.62) / size, 0.62, 1.42);
    const low = clamp((1.15 - y) / 0.5, 0, 1);
    p.left = [0.37, y + 0.085, z];
    p.blade = [-1, 0, 0];
    p.right = [-0.3, y - 0.02, z - 0.06];
    p.finger = [0.15, 0.1, 1];
    p.lean = 0.22 + low * 0.42 + clamp(z - 0.5, 0, 0.3) * 0.6;
    p.sink = low * 0.13;
    p.nod = 0.12;
    p.tip = Math.sin(this.aside * 7) * 0.07;
    p.wing = 0.55;
    return p;
  }

  /** One finger, as far as it goes: once, and again to be sure. */
  private taps(
    p: Pose,
    eye: Gaze,
    at: { x: number; y: number; z: number },
    size: number
  ): Pose {
    const gap = Math.hypot(at.x - eye.x, at.z - eye.z) / size;
    const y = at.y / size;
    const jab = Math.max(0, Math.sin(this.poked * 10.5)) * 0.09;
    const low = clamp((1.2 - y) / 0.9, 0, 1);
    p.lean = clamp(0.1 + low * 0.5 + (gap - 0.7) * 0.9, 0, 0.72);
    p.sink = low * 0.16;
    p.twist = 0.3;
    // His wrist stops short: the rest is finger.
    const z = gap - 0.36 + jab;
    p.right = [-0.09, y + 0.06, z];
    p.finger = [0.1, -0.12, 1];
    p.nod = 0.1;
    p.wing = 0.45;
    return p;
  }

  private eased(name: string, want: number, dt: number, fast: number): number {
    let s = this.springs.get(name);
    if (!s) {
      s = new Spring(want, fast, name === "tip" || name === "nod" ? 0.55 : 0.8);
      this.springs.set(name, s);
    }
    return s.to(want, dt);
  }

  private hand(name: (typeof HANDS)[number], p: Pose, dt: number): Vector3 {
    const fast = this.march > 0.5 && name === "right" ? 24 : 12;
    return new Vector3(
      this.eased(`${name}0`, p[name][0], dt, fast),
      this.eased(`${name}1`, p[name][1], dt, fast),
      this.eased(`${name}2`, p[name][2], dt, fast)
    );
  }

  private stand(want: Pose, dt: number): void {
    const plates = this.plates!;
    const { at } = plates;
    const now = Object.fromEntries(
      KEYS.map((k) => [k, this.eased(k, want[k], dt, 13)])
    ) as Record<(typeof KEYS)[number], number>;
    const left = this.hand("left", want, dt);
    const right = this.hand("right", want, dt);
    const blade = this.hand("blade", want, dt).normalize();
    const finger = this.hand("finger", want, dt).normalize();
    const shake = Math.sin(this.rattle * 34) * this.rattle;

    // ---- His legs: stiff, and up with the knee.
    const phase = (this.gone / STRIDE) * Math.PI * 2;
    const step = (this.aside / SIDESTEP) * Math.PI;
    const feet = [1, -1].map((s) => {
      const a = phase + (s > 0 ? 0 : Math.PI);
      const up = Math.max(0, Math.cos(a)) * this.march;
      const hop =
        Math.max(0, Math.sin(step + (s > 0 ? 0 : Math.PI))) * this.shuffle;
      const turning = s > 0 ? this.heel : 0;
      return {
        s,
        at: new Vector3(
          s * (0.1 + 0.035 * this.shuffle * Math.cos(step)),
          ANKLE + up * 0.17 + hop * 0.05 + turning * 0.03,
          Math.sin(a) * 0.25 * this.march + up * 0.05
        ),
        // Toes up as it comes down, and up on them as it goes.
        pitch:
          -Math.sin(a) * 0.3 * this.march * (up > 0 ? 1.2 : 0.5) -
          turning * 0.35,
      };
    });
    const dip = Math.abs(Math.sin(phase)) * 0.035 * this.march;
    const hip = HIP - 0.012 - now.sink - dip;
    // Bent over, he keeps his feet under him: the rest of him goes back.
    const back = -now.lean * 0.13;
    for (const { s, at: to, pitch } of feet) {
      const side = s > 0 ? "L" : "R";
      const from = new Vector3(s * 0.09, hip, back);
      pole.set(s * 0.12, 0, 1);
      bend(from, to, THIGH, SHIN, pole, mid);
      d3.set(1, 0, 0);
      along(from, d1.copy(mid).sub(from), d3, at[`thigh${side}`]);
      along(mid, d1.copy(to).sub(mid), d3, at[`shin${side}`]);
      at[`foot${side}`].makeRotationX(pitch).setPosition(to);
    }

    // ---- From the waist up.
    const waist = new Vector3(0, hip + WAIST, back);
    at.skirt
      .makeRotationFromEuler(e.set(now.lean * 0.55, now.twist * -0.4, 0))
      .setPosition(waist);
    const { chest } = at;
    chest
      .makeRotationFromEuler(
        e.set(now.lean + shake * 0.02, now.twist, now.tip * 0.25)
      )
      .setPosition(waist);
    at.helm
      .makeRotationFromEuler(
        e.set(
          now.nod - now.lean * 0.45,
          -now.twist * 0.8,
          now.tip + shake * 0.07
        )
      )
      .setPosition(0, 0.49, 0)
      .premultiply(chest);

    // ---- His arms, to wherever his hands are.
    for (const s of [1, -1] as const) {
      const side = s > 0 ? "L" : "R";
      const from = new Vector3(s * 0.225, 0.34, 0).applyMatrix4(chest);
      const to = s > 0 ? left : right;
      pole
        .set(s * (0.25 + now.wing * 1.4), -1, -0.35)
        .transformDirection(chest);
      bend(from, to, UPPER, FORE, pole, mid);
      const one = d1.copy(mid).sub(from).clone();
      const two = d2.copy(to).sub(mid).clone();
      // The hinge of his elbow.
      const hinge = one.clone().cross(two);
      if (hinge.lengthSq() < 1e-6) hinge.set(-1, 0, 0);
      hinge.normalize().negate();
      if (hinge.x < 0 && Math.abs(hinge.x) > 0.5) hinge.negate();
      along(from, one, hinge, at[`arm${side}`]);
      along(mid, two, hinge, at[`fore${side}`]);
      // The plate over his shoulder goes some of the way with his arm.
      q.setFromRotationMatrix(at[`arm${side}`]);
      const half = new Quaternion().setFromRotationMatrix(chest).slerp(q, 0.4);
      at[`pauldron${side}`].compose(
        d3.set(s * 0.2, 0.355, 0).applyMatrix4(chest),
        half,
        ONE
      );
      const hand = at[`hand${side}`];
      if (s > 0) {
        // Shut round the sword, its back away from him.
        bz.copy(blade);
        by.copy(two).normalize().negate();
        by.addScaledVector(bz, -by.dot(bz)).normalize();
        bx.copy(by).cross(bz);
        hand.makeBasis(bx, by, bz).setPosition(to);
        at.sword.copy(hand).multiply(m.makeTranslation(-0.01, -0.09, 0));
      } else {
        by.copy(finger).negate();
        bz.copy(two).normalize();
        // Flat to the brim, or the back of it up: never round the wrong way.
        bz.set(0, finger.y < -0.5 ? 0 : 1, finger.y < -0.5 ? 1 : 0);
        bz.addScaledVector(by, -by.dot(bz)).normalize();
        bx.copy(by).cross(bz);
        hand.makeBasis(bx, by, bz).setPosition(to);
      }
    }
    plates.put();

    // ---- And his feathers, late.
    this.root.updateMatrixWorld(true);
    const world = this.steel.matrixWorld;
    m.copy(at.helm).premultiply(world);
    socket.copy(m).multiply(PLUG);
    this.plume.put(socket, inverse.copy(world).invert(), dt);
    this.n += 1;
    this.steel.userData.pose = this.n;
    this.feathers.userData.pose = this.n;
  }

  dispose(): void {
    this.plates?.geometry.dispose();
    this.plume.geometry.dispose();
    for (const o of [this.steel, this.feathers])
      (o.material as ShaderMaterial).dispose();
  }
}
const socket = new Matrix4();
const inverse = new Matrix4();
/** Where the plume goes in, on top of his helmet and a little back. */
const PLUG = new Matrix4().makeTranslation(0, 0.4, -0.055);
