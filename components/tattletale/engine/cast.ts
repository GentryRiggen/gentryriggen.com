import { Group, Mesh, type BufferGeometry, type ShaderMaterial } from "three";
import { KINDS } from "@/lib/tattletale/kinds";
import { FOLD, seatNow } from "@/lib/tattletale/kid";
import type { House, KindId, Round, SpotKind } from "@/lib/tattletale/types";
import { ball, Craft, felt, knit, paint, ring, rod } from "../craft/mesh";
import { egg, melt, press, sculpt } from "../craft/sculpt";
import type { Model } from "../models/things";
import { Bits, PROPS } from "../models/bits";
import {
  granAct,
  kidAct,
  type Act,
  type PropId,
  type Target3,
} from "../puppets/acts";
import { DogPuppet } from "../puppets/dog";
import { GranPuppet, standing, type GranPose } from "../puppets/gran";
import { KidPuppet, waiting, type KidPose } from "../puppets/kid";
import { dome, settle, type Maker } from "../puppets/rig";
import { bodyPoint, kidPoint, thingPoint, type Vec } from "./layout";

/** Everybody in the picture, moved a pose at a time. */

/** Poses a second: on twos. */
export const TWOS = 12;

type Stuffed = Mesh<BufferGeometry, ShaderMaterial>;

/** Your eyes, in whatever you are: open when her back is turned. */
class Eyes {
  readonly group = new Group();
  private readonly balls: Mesh[] = [];
  private readonly pupils: Mesh[] = [];
  private readonly lids: Stuffed[] = [];
  private open = 0;
  private gap = 0.06;

  constructor(make: Maker) {
    for (let i = 0; i < 2; i += 1) {
      const b = make(
        new Craft().add(
          ball(0.042, 14),
          "#fbf6ea",
          { ...paint, rough: 0.1 },
          { glow: 0.22 }
        )
      );
      const p = make(
        new Craft()
          .add(
            ball(0.023, 10),
            "#22130d",
            { ...paint, rough: 0.05 },
            { size: [1, 1.1, 0.5] }
          )
          .add(ball(0.0075, 6), "#ffffff", paint, {
            at: [0.008, 0.01, 0.011],
            glow: 1,
          })
      );
      const l = make(new Craft().add(dome(0.0462), "#ffffff", felt));
      this.balls.push(b);
      this.pupils.push(p);
      this.lids.push(l);
      this.group.add(b, p, l);
    }
  }

  wear(m: Omit<Model, "craft">): void {
    const [y, z, gap] = m.eyes;
    this.gap = gap;
    this.group.position.set(0, y, z - 0.012);
    for (const l of this.lids) {
      l.material.uniforms.uMix.value.set(m.lid);
      l.material.uniforms.uMixAmount.value = 1;
    }
  }

  step(isOpen: number, lx: number, ly: number): void {
    this.open += (isOpen - this.open) * 0.6;
    const k = this.open;
    this.group.visible = k > 0.05;
    for (let i = 0; i < 2; i += 1) {
      const x = (i ? -1 : 1) * this.gap;
      const s = Math.min(1, 0.55 + k * 0.5);
      this.balls[i].position.set(x, 0, 0);
      this.balls[i].scale.set(s, s, 0.85 * s);
      this.pupils[i].position.set(x + lx * 0.018, ly * 0.018, 0.034);
      this.pupils[i].visible = k > 0.4;
      this.lids[i].position.set(x, 0, 0);
      this.lids[i].scale.setScalar(s);
      this.lids[i].rotation.x = 1.5 - Math.min(1, k) * 1.95;
    }
  }
}

export interface Shop {
  make: Maker;
  thing(kind: KindId): Stuffed;
  model(kind: KindId): { model: Omit<Model, "craft"> };
  things: Map<number, Stuffed>;
  bits: Bits;
}

/** Behind something low you duck, and come up again: ducked, and up. */
const LOW: Partial<Record<SpotKind, readonly [number, number]>> = {
  sofa: [-0.28, 0.05],
  armchair: [-0.3, 0.08],
  sacks: [-0.3, 0.04],
  den: [-0.34, -0.2],
  theatre: [-0.42, 0.02],
  counter: [-0.3, 0.04],
};

export class Cast {
  readonly group = new Group();
  readonly gran: GranPuppet;
  readonly kid: KidPuppet;
  readonly dog: DogPuppet;
  private granPose: GranPose = standing();
  private kidPose: KidPose = waiting();
  private act: Act | null = null;
  private readonly props = new Map<PropId, Mesh>();
  /** You, when you are a thing. */
  readonly guise = new Group();
  private guiseMesh: Stuffed | null = null;
  private guiseKind: KindId | null = null;
  private readonly eyes: Eyes;
  private readonly socks: Mesh[] = [];
  private foldAt = -9;
  private cheerAt = -9;
  private walked = 0;
  private trot = 0;
  private wasKid = -99;
  private wasDog = 0;
  private readonly v: Vec = { x: 0, y: 0, z: 0 };
  private sprayed = 0;
  /** For telling what happened: nobody hides from the camera. */
  isTold = false;
  /** Nobody is counting yet. */
  isWaiting = false;

  constructor(
    private readonly house: House,
    private readonly shop: Shop
  ) {
    const { make } = shop;
    this.gran = new GranPuppet(make);
    this.kid = new KidPuppet(make);
    this.dog = new DogPuppet(make);
    this.eyes = new Eyes(make);
    this.guise.add(this.eyes.group);
    for (const i of [0, 1]) {
      const [a, b] = i ? ["#c4473a", "#ecdcba"] : ["#3f8f88", "#e5bd68"];
      const k = new Craft();
      k.add(
        sculpt(
          press(
            0.01,
            melt(
              0.03,
              egg(0, 0.032, 0.032, 0.043, 0.036, 0.075),
              egg(0, 0.05, -0.01, 0.039, 0.055, 0.042)
            ),
            (_x, y) => y - 0.004
          ),
          [-0.06, -0.01, -0.07, 0.06, 0.12, 0.13],
          0.0125,
          (_x, _y, z) => (z > 0.075 ? "#ffffff" : null)
        ),
        a,
        knit
      );
      k.add(ring(0.037, 0.0125), b, knit, {
        at: [0, 0.09, -0.01],
        turn: [Math.PI / 2, 0, 0],
      });
      k.add(rod(0.034, 0.034, 0.14, 9), "#3d5570", felt, {
        at: [0, 0.09, -0.01],
      });
      const m = make(k);
      this.socks.push(m);
      this.guise.add(m);
    }
    this.group.add(this.gran.root, this.kid.root, this.dog.root, this.guise);
  }

  open(r: Round): void {
    this.granPose = standing();
    this.kidPose = waiting();
    this.act = null;
    this.foldAt = -9;
    this.cheerAt = -9;
    this.wear(null);
    this.place(r, 1);
  }

  private wear(kind: KindId | null): void {
    if (kind === this.guiseKind) return;
    this.guiseKind = kind;
    this.guiseMesh?.material.dispose();
    if (this.guiseMesh) this.guise.remove(this.guiseMesh);
    this.guiseMesh = null;
    if (!kind) return;
    this.guiseMesh = this.shop.thing(kind);
    this.guise.add(this.guiseMesh);
    this.eyes.wear(this.shop.model(kind).model);
    this.guiseMesh.add(this.eyes.group);
  }

  /** You, as the thing you are. */
  get body(): Stuffed | null {
    return this.guiseMesh;
  }

  fold(time: number): void {
    this.foldAt = time;
  }

  /** She looked, and walked on. Phew! */
  cheer(time: number): void {
    this.cheerAt = time;
  }

  /** Where everybody is, each picture. */
  place(r: Round, k: number): void {
    const { v } = this;
    const go = (o: Group, x: number, y: number, z: number) => {
      if (
        Math.abs(o.position.x - x) + Math.abs(o.position.y - y) > 1.2 ||
        k >= 1
      )
        o.position.set(x, y, z);
      else {
        o.position.x += (x - o.position.x) * k;
        o.position.y += (y - o.position.y) * k;
        o.position.z += (z - o.position.z) * k;
      }
    };
    bodyPoint(this.house, r.gran.at, v);
    go(this.gran.root, v.x, v.y, v.z);
    if (r.kid.as) bodyPoint(this.house, r.kid.at, v);
    else kidPoint(r, v);
    go(this.kid.root, v.x, v.y, v.z);
    if (r.dog) {
      bodyPoint(this.house, r.dog.at, v);
      go(this.dog.root, v.x, v.y, v.z - (r.phase === "count" ? 0.94 : 0.12));
    }
    if (r.kid.as) {
      kidPoint(r, v);
      go(this.guise, v.x, v.y, v.z);
    }
  }

  /** The next pose. */
  step(r: Round, time: number): void {
    const { kid, gran } = r;
    const { v } = this;
    // How far everybody has gone: feet go with the floor, not with the clock.
    const kx = kid.at.x + (kid.at.link ? kid.at.t * 2 : 0);
    const moved = Math.abs(kx - this.wasKid);
    this.walked += moved < 1 ? Math.min(0.5, moved) : 0;
    this.wasKid = kx;

    // Gran, and what she is busy with.
    const d = gran.doing;
    const key =
      d.do === "use" || d.do === "eye"
        ? d.key
        : d.do === "poke" || d.do === "lean" || d.do === "oops"
          ? d.target
          : null;
    const isKid = key === r.things.length;
    let target: Target3 | null = null;
    let mesh: Group | Stuffed | null = null;
    if (typeof key === "number" && key >= 0) {
      const t = isKid
        ? kid.as
          ? { kind: kid.as, ...seatNow(r) }
          : null
        : (r.things.find((o) => o.key === key) ?? null);
      if (t) {
        const kind = KINDS[t.kind];
        thingPoint(this.house, t, v);
        const g = this.gran.root.position;
        target = {
          x: v.x - g.x,
          y: v.y - g.y,
          z: v.z - g.z,
          tall: kind.tall,
          half: kind.half,
        };
        mesh = isKid ? this.guise : (this.shop.things.get(key) ?? null);
      }
    }
    const act = granAct(r, time, target, isKid, this.isWaiting);
    this.act = act;
    const quick =
      d.do === "gasp" || d.do === "poke" || d.do === "chase"
        ? 0.8
        : d.do === "go"
          ? 0.72
          : 0.55;
    settle(this.granPose, { ...act.pose, leftAt: null, rightAt: null }, quick);
    this.granPose.leftAt = act.pose.leftAt;
    this.granPose.rightAt = act.pose.rightAt;
    this.gran.pose(this.granPose);
    for (const [id, m] of this.props) m.visible = id === act.prop;
    if (act.prop && !this.props.has(act.prop)) {
      const m = this.shop.make(PROPS[act.prop]());
      this.props.set(act.prop, m);
      this.gran.hold.add(m);
    }
    this.hold(act.prop, act.propAt);

    // What she does to it.
    for (const t of r.things) {
      const m = this.shop.things.get(t.key)!;
      m.rotation.set(0, t.turn ?? 0, 0);
      m.scale.setScalar(1);
    }
    this.guise.rotation.set(0, kid.turn, 0);
    this.guise.scale.setScalar(1);
    if (mesh && act.thing) {
      const t = act.thing;
      mesh.position.set(v.x + t.at[0], v.y + t.at[1], v.z + t.at[2]);
      const [x, y, z] = t.turn;
      mesh.rotation.set(x, y + mesh.rotation.y, z);
      mesh.scale.set(...t.size);
    }
    if (
      act.spray &&
      time - this.sprayed > (act.spray.is === "notes" ? 0.32 : 0.08)
    ) {
      this.sprayed = time;
      const g = this.gran.root.position;
      const [x, y, z] = act.spray.at;
      this.shop.bits.send(
        act.spray.is,
        [g.x + x, g.y + y, g.z + z],
        act.spray.is === "drops" ? 2 : 1,
        0.35,
        time,
        act.spray.is === "notes" ? 1.5 : 0.7
      );
    }

    this.you(r, time);
    this.biscuit(r, time);
  }

  /** How a prop sits in her hand. */
  private hold(
    id: PropId | null,
    at: readonly [number, number, number] | null
  ): void {
    const m = id ? this.props.get(id) : null;
    const { hold } = this.gran;
    if (!m) return;
    if (at) {
      this.gran.root.add(m);
      m.position.set(...at);
      return;
    }
    hold.add(m);
    hold.position.set(0, -0.05, 0.02);
    // The hand follows the arm; these stay upright in the room.
    this.gran.root.updateWorldMatrix(true, true);
    hold.parent!.getWorldQuaternion(hold.quaternion).invert();
    const face = Math.sign(this.granPose.yaw) || 1;
    if (id === "bow") m.rotation.set(0, face * 0.25, face * -0.1);
    else if (id === "can") {
      m.scale.setScalar(0.8);
      m.position.set(0, -0.36, 0);
      m.rotation.set(0, face > 0 ? 0 : Math.PI, face * -0.45);
    } else if (id === "duster") m.rotation.set(0, 0, face * 1.9);
    else if (id === "book") {
      m.position.set(face * 0.08, 0.02, 0.08);
      m.rotation.set(0.75, face * 0.3, 0);
    } else if (id === "hat") m.position.set(0, -0.06, 0);
  }

  private you(r: Round, time: number): void {
    const { kid, gran } = r;
    const since = time - this.foldAt;
    const isNear =
      gran.at.f === kid.at.f &&
      Math.abs(gran.at.x - kid.at.x) < 7 &&
      !gran.at.link;
    const isWatched =
      isNear &&
      Math.sign(kid.at.x - gran.at.x || 1) === gran.at.face &&
      r.phase !== "count" &&
      !r.ending;
    this.wear(kid.as);
    this.guise.visible = Boolean(kid.as);
    this.kid.root.visible = !kid.as;
    if (kid.as && this.guiseMesh) {
      const lx = Math.max(-1, Math.min(1, (gran.at.x - kid.at.x) / 3));
      const ly = Math.max(-1, Math.min(1, gran.at.f - kid.at.f));
      const isSat =
        gran.doing.do === "use" && gran.doing.key === r.things.length;
      const blink = Math.sin(time * 1.9) > 0.988 ? 0 : 1;
      const [ex, ey, ez] = isSat ? (SAT_ON[kid.as] ?? [0, 0, 0]) : [0, 0, 0];
      const e = this.shop.model(kid.as).model.eyes;
      this.eyes.group.position.set(ex, e[0] + ey, e[1] - 0.012 + ez);
      // Both eyes wide open, the moment her back is turned.
      const phew = time - this.cheerAt;
      const isPhew = phew > 0.1 && phew < 1.6;
      this.eyes.step(
        isSat || isPhew ? 1 : isWatched && !this.isTold ? 0 : blink,
        isSat ? Math.sin(time * 5) * 0.8 : lx,
        isSat ? 0.8 : ly
      );
      // Up on your own two feet to shuffle along.
      const isOff = kid.isMoving ? 1 : 0;
      const a = this.walked * 17;
      const s = Math.sin(a);
      const small = KINDS[kid.as].half < 0.24 ? 0.6 : 1;
      this.socks.forEach((m, i) => {
        const side = i ? -1 : 1;
        m.visible = isOff > 0;
        m.position.set(
          side * Math.min(0.12, KINDS[kid.as!].half * 0.5),
          Math.max(0, side * s) * 0.05,
          0.02
        );
        m.rotation.y = kid.at.face * 1.1;
        m.scale.setScalar(small);
      });
      const g = this.guiseMesh;
      g.position.y = isOff * (0.13 * small + Math.abs(s) * 0.03);
      const tickle = kid.giggle;
      const shiver =
        Math.sin(time * 71) * (tickle > 0.3 ? (tickle - 0.3) * 0.05 : 0);
      g.rotation.z = isOff * s * 0.09 + shiver;
      g.position.x = shiver * 0.3;
      // New shapes land with a bounce.
      const k = Math.min(1, since / 0.42);
      const hop = Math.max(0, Math.min(1, (phew - 0.15) / 0.5));
      const pop =
        k < 1
          ? 1 + Math.sin(k * 9) * 0.3 * (1 - k)
          : 1 + Math.sin(hop * 12) * 0.16 * (1 - hop) * (hop > 0 ? 1 : 0);
      g.scale.set(
        (2 - pop) * (k < 0.15 ? 0.4 : 1),
        pop * (k < 0.15 ? 0.5 : 1),
        2 - pop
      );
      const puff = kid.quiet && kid.touch.isDown ? 0.07 : 0;
      g.scale.x *= 1 + puff;
      g.scale.y *= 1 - puff * 0.4;
      g.material.uniforms.uGlowUp.value = KINDS[kid.as].isLight
        ? 0.08 +
          Math.max(0, this.act?.thing && isSat ? this.act.thing.glow : 0) * 0.9
        : 1;
    }
    const p = kidAct(r, time, this.walked);
    if (kid.spot && !kid.as) this.peek(p, r, time, isWatched && !this.isTold);
    settle(this.kidPose, p, kid.isMoving ? 0.85 : 0.6);
    const pop =
      since < FOLD && !kid.as
        ? 1 + Math.sin((since / FOLD) * Math.PI) * 0.16
        : 1;
    this.kid.root.scale.set(2 - pop, pop, 2 - pop);
    this.kid.pose(this.kidPose);
  }

  /** In a hiding place: flat as a plate, and a look out when she's gone by. */
  private peek(p: KidPose, r: Round, time: number, isWatched: boolean): void {
    const kind = this.house.spots.find((o) => o.id === r.kid.spot)!.kind;
    const out = isWatched ? 0 : 1;
    p.yaw = 0;
    p.footL = [0.06, 0, 0];
    p.footR = [-0.06, 0, 0];
    p.left = [0.1, 0.02, 0.1];
    p.right = [-0.1, 0.02, 0.1];
    p.lids = isWatched ? 0.1 : 1.1;
    p.mouth = isWatched ? "calm" : "smile";
    p.look = [
      Math.sign(r.gran.at.x - r.kid.at.x) * 0.9,
      r.gran.at.f - r.kid.at.f,
    ];
    if (kind === "table" || kind === "bunk") {
      // On your hands and knees, more or less.
      p.sink = -0.47;
      p.headPitch = 0.1;
      return;
    }
    const way = kind === "bath" ? -1 : 1;
    p.tip = way * (-0.34 * out + Math.sin(time * 1.4) * 0.03 * out);
    p.headTip = way * 0.2 * out;
    const low = LOW[kind];
    if (low) {
      p.sink = low[out];
      p.tip = 0;
    }
  }

  private biscuit(r: Round, time: number): void {
    const { dog } = r;
    this.dog.root.visible = Boolean(dog);
    if (!dog) return;
    const gone = Math.abs(dog.at.x - this.wasDog);
    this.wasDog = dog.at.x;
    const isOff = gone > 0.01 && gone < 1;
    this.trot += isOff ? gone * 8.5 : 0;
    const isAsleep = r.phase === "count";
    const wag = dog.isWagging
      ? Math.sin(time * 24)
      : isOff
        ? Math.sin(time * 12) * 0.4
        : Math.sin(time * 3) * 0.1;
    this.dog.pose({
      yaw: dog.at.face * (isOff ? 1.35 : 0.95),
      step: this.trot * 2,
      stride: isOff ? 1 : 0,
      wag: isAsleep ? 0 : wag,
      headPitch: isAsleep
        ? 0.2
        : dog.isWagging
          ? -0.25
          : isOff
            ? 0.25 + Math.sin(time * 9) * 0.08
            : 0,
      headTip: dog.isWagging ? Math.sin(time * 5) * 0.25 : 0,
      ears: dog.isWagging
        ? 0.5 + Math.sin(time * 24) * 0.1
        : isOff
          ? Math.abs(Math.sin(this.trot)) * 0.4
          : 0,
      down: isAsleep ? 1 : 0,
      hop: dog.isWagging ? Math.abs(Math.sin(time * 9)) * 0.05 : 0,
    });
  }

  /** How dark each lamp is that she is fiddling with. */
  get flicker(): number {
    return this.act?.thing?.glow ?? 0;
  }
}

/** Where your eyes go when there is a Gran on top of you. */
const SAT_ON: Partial<Record<KindId, readonly [number, number, number]>> = {
  chair: [-0.17, 0.06, 0.02],
  stool: [0, -0.4, 0.02],
  horse: [0.1, 0.05, 0],
};
