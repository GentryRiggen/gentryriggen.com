import * as THREE from "three";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { type Paint, paintModel } from "../hangar/models/paint.js";
import { buildFigure } from "../hangar/models/people.js";
import { figureOfYou } from "../pilot";
import { bakeJoints, rigWalker, strike } from "../hangar/models/rig.js";
import { buildWho } from "../hangar/models/walkers.js";
import { EASY, type Pose } from "../matchup/wakePoses";
import { carved, carvedShadow, makeWounds, type Wounds } from "./carve";

/**
 * A Walker that can act (0.53.0): pose it, knock it off its feet, throw its
 * parts about, cut it in two. Built from the same models as every picture.
 */

const THIGH = 2.2;
const SHIN = 3.35;
const GRAVITY = 24;

export interface Stance {
  /** Where it stands, and how it has tipped: about its feet. */
  x: number;
  y: number;
  z: number;
  /** Forwards (towards +z), sideways, and round, in radians. */
  tip: number;
  side: number;
  spin: number;
  /** 0 standing, 1 on both knees. */
  kneel: number;
  /** Pressed flat: 1 is as built. */
  tall: number;
  /** Where along z it tips about: its toes, or its heels when negative. */
  pivot: number;
}

const STANDING: Stance = {
  x: 0,
  y: 0,
  z: 0,
  tip: 0,
  side: 0,
  spin: 0,
  kneel: 0,
  tall: 1,
  pivot: 0,
};

/** A part flying on its own. */
interface Loose {
  part: THREE.Object3D;
  /** The part about its own middle, as it was when it came off. */
  shape: THREE.Matrix4;
  at: THREE.Vector3;
  v: THREE.Vector3;
  turn: THREE.Quaternion;
  spin: THREE.Vector3;
  radius: number;
  gravity: number;
  bounce: number;
  onLand?: (at: THREE.Vector3, speed: number) => void;
  hasLanded: boolean;
}

export interface Throw {
  v?: readonly [number, number, number];
  spin?: readonly [number, number, number];
  gravity?: number;
  bounce?: number;
  onLand?: (at: THREE.Vector3, speed: number) => void;
}

export interface Walker {
  /** Add this to the scene. */
  root: THREE.Group;
  faction: string;
  neon: string;
  paint: Paint;
  parts: {
    head: THREE.Group;
    waist: THREE.Group;
    hips: THREE.Group;
    rightArm: THREE.Group;
    leftArm: THREE.Group;
    rightFore: THREE.Group;
    leftFore: THREE.Group;
    rightLeg: THREE.Group;
    leftLeg: THREE.Group;
    rightFoot: THREE.Group;
    leftFoot: THREE.Group;
  };
  /** Small pieces of the body, when built with `isBrittle`. */
  chunks: THREE.Group[];
  pose: (pose: Partial<Pose>, stance?: Partial<Stance>, t?: number) => void;
  /**
   * Walking, after `pose`: `steps` so far (a whole number is a footfall),
   * and how far each leg swings, in radians.
   */
  stride: (steps: number, swing: number) => void;
  toss: (part: THREE.Object3D, how: Throw) => void;
  isLoose: (part: THREE.Object3D) => boolean;
  /** Moves what is loose. Call it after `pose`. */
  step: (dt: number) => void;
  /** Where a part is now. */
  where: (part: THREE.Object3D, y?: number) => THREE.Vector3;
  /** Lets `wounds` eat all of it. */
  wound: () => Wounds;
  /** A second body on the spot, exactly as it stands, with its own wounds. */
  twin: () => { body: THREE.Group; wounds: Wounds };
  dispose: () => void;
}

type Side = 1 | -1;
/** What models/rig.js hands back, as far as a scene needs it. */
interface Rig {
  head?: THREE.Object3D;
  hips: THREE.Object3D;
  waist: THREE.Object3D;
  hipY?: number;
  arms: Partial<Record<Side, { arm: THREE.Group; fore: THREE.Group }>>;
  legs: Partial<
    Record<
      Side,
      { leg: THREE.Group; shin: THREE.Group; foot: THREE.Group; z: number }
    >
  >;
}

interface WalkerOptions {
  who: string;
  stage?: WalkerStageId;
  trophy?: string | null;
  /** Which way it faces at rest. */
  yaw?: number;
  /** Cut the body into pieces that can fly apart. */
  isBrittle?: boolean;
}

const isGroup = (k: unknown): k is THREE.Group => k instanceof THREE.Group;

/** Sorts a joint's own parts into up to eight pieces by where they are. */
function shatter(joint: THREE.Object3D): THREE.Group[] {
  const meshes = joint.children.filter(
    (k): k is THREE.Mesh => k instanceof THREE.Mesh
  );
  const box = new THREE.Box3();
  const middles = meshes.map((k) => {
    k.updateMatrix();
    k.geometry.computeBoundingBox();
    const b = k.geometry.boundingBox?.clone().applyMatrix4(k.matrix);
    const mid = b?.getCenter(new THREE.Vector3()) ?? new THREE.Vector3();
    if (Number.isFinite(mid.length())) box.expandByPoint(mid);
    return mid;
  });
  const mid = box.getCenter(new THREE.Vector3());
  const pieces = new Map<string, THREE.Group>();
  meshes.forEach((k, i) => {
    const m = middles[i];
    const key = `${m.x > mid.x}${m.y > mid.y}${m.z > mid.z}`;
    let piece = pieces.get(key);
    if (!piece) {
      piece = new THREE.Group();
      piece.name = "chunk";
      pieces.set(key, piece);
    }
    piece.add(k);
  });
  const made = [...pieces.values()];
  made.forEach((piece) => joint.add(piece));
  return made;
}

export function makeWalker({
  who: shownWho,
  stage,
  trophy = null,
  yaw = 0,
  isBrittle = false,
}: WalkerOptions): Walker {
  const who = shownWho.replace("them-", "you-");
  const { faction, neon, walker } = buildWho(who, stage, trophy);
  const root = new THREE.Group();
  walker.updateMatrixWorld(true);
  const rig: Rig = rigWalker(walker);
  walker.userData.yaw = yaw;
  const paint = paintModel(walker, { faction, neon, kind: "walker" });
  const arm = (s: Side) => rig.arms[s];
  const leg = (s: Side) => rig.legs[s];
  const joints = [
    rig.head,
    rig.waist,
    rig.hips,
    ...[-1, 1].flatMap((s) => {
      const a = arm(s as Side);
      const l = leg(s as Side);
      return [a?.arm, a?.fore, l?.leg, l?.shin];
    }),
  ].filter(isGroup);
  // What it wears (a trophy, its guns) comes off whole.
  const worn = joints.flatMap((joint) =>
    joint.children.filter(
      (k): k is THREE.Group => isGroup(k) && !joints.includes(k)
    )
  );
  const chunks = isBrittle
    ? [
        ...joints.flatMap(shatter),
        ...worn.filter((k) => k !== leg(1)?.foot && k !== leg(-1)?.foot),
      ]
    : [];
  const baked = bakeJoints(walker);
  root.add(walker);
  const baseScale = walker.scale.clone();

  const meshes: THREE.Mesh[] = [];
  walker.traverse((k: THREE.Object3D) => {
    if (k instanceof THREE.Mesh) meshes.push(k);
  });
  const extra: { dispose: () => void }[] = [];
  const loose: Loose[] = [];
  const m = new THREE.Matrix4();
  const inv = new THREE.Matrix4();
  const one = new THREE.Vector3(1, 1, 1);
  const q = new THREE.Quaternion();

  /** Every paint once, eaten by the same wounds. */
  const eat = (wounds: Wounds) => {
    const made = new Map<THREE.Material, THREE.Material>();
    const shadow = carvedShadow(wounds);
    extra.push(shadow);
    return {
      shadow,
      of(old: THREE.Material) {
        let next = made.get(old);
        if (!next) {
          next = carved(old, wounds);
          made.set(old, next);
          extra.push(next);
        }
        return next;
      },
    };
  };

  const any = (g: unknown): THREE.Group => (isGroup(g) ? g : new THREE.Group());

  const api: Walker = {
    root,
    faction,
    neon,
    paint,
    parts: {
      head: any(rig.head),
      waist: any(rig.waist),
      hips: any(rig.hips),
      rightArm: any(arm(-1)?.arm),
      leftArm: any(arm(1)?.arm),
      rightFore: any(arm(-1)?.fore),
      leftFore: any(arm(1)?.fore),
      rightLeg: any(leg(-1)?.leg),
      leftLeg: any(leg(1)?.leg),
      rightFoot: any(leg(-1)?.foot),
      leftFoot: any(leg(1)?.foot),
    },
    chunks,
    pose(given, where = {}, t = 0) {
      const p = { ...EASY, ...given };
      const s = { ...STANDING, ...where };
      strike(rig, p, t);
      if (s.kneel > 0) {
        // Thighs forward, then down on the knees, shins flat behind.
        const k = Math.min(1, s.kneel);
        const thigh = 0.08 * k + Math.sin(Math.PI * k) * 0.75;
        const knee = k * 1.78;
        const ankle = THIGH * Math.cos(thigh) + SHIN * Math.cos(knee - thigh);
        const high = Math.max(ankle, THIGH * Math.cos(thigh) - 0.3);
        rig.hips.position.y = (rig.hipY ?? 6.4) - (THIGH + SHIN - high);
        for (const l of [leg(1), leg(-1)]) {
          if (!l) continue;
          l.leg.rotation.set(-thigh, 0, l.z);
          l.shin.rotation.x = knee;
          l.foot.rotation.set((thigh - knee) * (1 - k) + 0.5 * k, 0, 0);
        }
      }
      walker.scale.set(
        baseScale.x * (1 + (1 - s.tall) * 0.42),
        baseScale.y * s.tall,
        baseScale.z * (1 + (1 - s.tall) * 0.42)
      );
      // Tips about its toes or its heels, not its middle.
      root.rotation.set(s.tip, s.spin, s.side, "YXZ");
      const p0 = new THREE.Vector3(0, 0, s.pivot);
      const moved = p0.clone().applyEuler(root.rotation);
      root.position.set(s.x, s.y, s.z).add(p0).sub(moved);
      root.updateMatrixWorld(true);
    },
    stride(steps, swing) {
      let high = 0;
      for (const side of [1, -1] as const) {
        const l = leg(side);
        if (!l) continue;
        const turn = Math.PI * (steps + (side > 0 ? 0 : 1));
        const lift = Math.max(0, Math.sin(turn));
        const knee = 0.12 * swing + lift * swing * 2;
        const thigh = -Math.cos(turn) * swing + knee * 0.45;
        l.leg.rotation.set(-thigh, 0, l.z);
        l.shin.rotation.x = knee;
        l.foot.rotation.set(thigh - knee + lift * 0.2, 0, 0);
        high = Math.max(
          high,
          THIGH * Math.cos(thigh) + SHIN * Math.cos(knee - thigh)
        );
      }
      rig.hips.position.y -= THIGH + SHIN - high;
      root.updateMatrixWorld(true);
    },
    toss(part, how) {
      if (api.isLoose(part)) return;
      root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(part);
      if (box.isEmpty() || !Number.isFinite(box.min.x + box.max.x)) return;
      const at = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      loose.push({
        part,
        shape: new THREE.Matrix4()
          .makeTranslation(-at.x, -at.y, -at.z)
          .multiply(part.matrixWorld),
        at,
        v: new THREE.Vector3(...(how.v ?? [0, 0, 0])),
        turn: new THREE.Quaternion(),
        spin: new THREE.Vector3(...(how.spin ?? [0, 0, 0])),
        radius: Math.min(size.x, size.y, size.z) * 0.42,
        gravity: how.gravity ?? GRAVITY,
        bounce: how.bounce ?? 0.28,
        onLand: how.onLand,
        hasLanded: false,
      });
      part.matrixAutoUpdate = false;
    },
    isLoose: (part) => loose.some((l) => l.part === part),
    step(dt) {
      for (const l of loose) {
        l.v.y -= l.gravity * dt;
        l.at.addScaledVector(l.v, dt);
        if (l.at.y < l.radius && l.v.y < 0) {
          const speed = -l.v.y;
          l.at.y = l.radius;
          l.v.y = speed > 2 ? speed * l.bounce : 0;
          l.v.x *= 0.6;
          l.v.z *= 0.6;
          l.spin.multiplyScalar(speed > 2 ? 0.55 : 0.8);
          if (!l.hasLanded) {
            l.hasLanded = true;
            l.onLand?.(l.at, speed);
          }
        }
        const turn = l.spin.length() * dt;
        if (turn > 1e-5)
          l.turn.premultiply(
            q.setFromAxisAngle(l.spin.clone().normalize(), turn)
          );
        m.compose(l.at, l.turn, one).multiply(l.shape);
        const parent = l.part.parent;
        if (!parent) continue;
        inv.copy(parent.matrixWorld).invert();
        l.part.matrix.multiplyMatrices(inv, m);
        l.part.updateMatrixWorld(true);
      }
    },
    where(part, y = 0) {
      return new THREE.Vector3(0, y, 0).applyMatrix4(part.matrixWorld);
    },
    wound() {
      const wounds = makeWounds(neon);
      const eaten = eat(wounds);
      for (const k of meshes) {
        if (Array.isArray(k.material)) continue;
        k.material = eaten.of(k.material);
        k.customDepthMaterial = eaten.shadow;
      }
      return wounds;
    },
    twin() {
      const wounds = makeWounds(neon);
      const eaten = eat(wounds);
      const body = new THREE.Group();
      root.updateMatrixWorld(true);
      for (const k of meshes) {
        if (Array.isArray(k.material)) continue;
        const copy = new THREE.Mesh(k.geometry, eaten.of(k.material));
        copy.castShadow = copy.receiveShadow = true;
        copy.customDepthMaterial = eaten.shadow;
        copy.matrixAutoUpdate = false;
        copy.matrix.copy(k.matrixWorld);
        body.add(copy);
      }
      return { body, wounds };
    },
    dispose() {
      baked.dispose();
      paint.materials.forEach((material) => material.dispose());
      extra.forEach((k) => k.dispose());
    },
  };
  return api;
}

type Mode = "run" | "walk" | "stand" | "leap" | "seat" | "hang";

export interface Person {
  root: THREE.Group;
  joints: Record<string, THREE.Object3D> & {
    lA: Record<"clavicle" | "a" | "b" | "c", THREE.Object3D>;
    rA: Record<"clavicle" | "a" | "b" | "c", THREE.Object3D>;
  };
  pose: (phase: number | null, mode?: Mode) => void;
  dispose: () => void;
}

/** The pilot, at the Walker's own scale. */
export function makePilot(who: string, faction: string, neon: string): Person {
  const isYou = !who.match(/^[a-z]+$/);
  const model = buildFigure(
    !isYou ? who : who.startsWith("you-") ? figureOfYou() : "you",
    null,
    isYou ? { neon, rim: neon } : undefined,
    2.5
  );
  const paint = paintModel(model, { faction, neon, kind: "figure" });
  const root = new THREE.Group();
  root.add(model);
  root.scale.setScalar(0.44);
  return {
    root,
    joints: model.userData.joints,
    pose: (phase, mode) => model.userData.pose(phase, mode),
    dispose() {
      model.traverse((part: THREE.Object3D) => {
        if (part instanceof THREE.SkinnedMesh) part.skeleton.dispose();
      });
      paint.materials.forEach((material) => material.dispose());
    },
  };
}
