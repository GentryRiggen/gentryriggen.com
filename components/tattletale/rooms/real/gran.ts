import * as THREE from "three";
import type { GranPose, Mouth } from "../../puppets/gran";
import type { P3 } from "../../puppets/rig";
import { SEE_THROUGH } from "../../inside/engine/look";

/**
 * Gran, for the real room: made in scripts/tattletale-rooms/real/gran.py, and
 * bent here. She takes the same poses as the puppet (`GranPose`), in the same
 * measures, so whoever moves one moves the other.
 *
 * She is one skin, bent on the processor each time she changes pose (about
 * 12 times a second, 15,000 points): then the one material of this room will
 * do for her, and she throws her shadow like anything else.
 */

const BONES = [
  "hips",
  "chest",
  "head",
  "upperL",
  "upperR",
  "lowerL",
  "lowerR",
  "handL",
  "handR",
  "footL",
  "footR",
  "eyeL",
  "eyeR",
  "browL",
  "browR",
  "lidL",
  "lidR",
  "mouth",
  "gripR",
  "pointR",
  "glassR",
] as const;
type Bone = (typeof BONES)[number];

// As in gran.py, in metres, standing with her arms down.
const HEAD = new THREE.Vector3(0, 1.408, 0.034);
const NECK = new THREE.Vector3(0, 1.285, 0.005);
const HIPS = new THREE.Vector3(0, 0.9, 0);
const WAIST = new THREE.Vector3(0, 0.98, 0);
const SHOULDER = new THREE.Vector3(0.158, 1.195, -0.012);
const UPPER = 0.235;
const LOWER = 0.215;
const EYE = new THREE.Vector3(0.0365, 0.004, 0.0745);
const MOUTH = new THREE.Vector3(0, -0.066, 0.1005);
const FOOT = 0.085;
/** From her wrist to the end of her pointing finger. */
const FINGER = 0.15;
/** How high the puppet's eyes are: all its poses are in that measure. */
const PUPPET_EYES = 1.155;
const K = (HEAD.y + EYE.y) / PUPPET_EYES;
const DOWN = new THREE.Vector3(0, -1, 0);

/** Corners up or down, lips drawn in, jaw down; and how the open mouth lies. */
interface Face {
  corners: number;
  pucker: number;
  jaw: number;
  open: readonly [wide: number, high: number, bend: number] | null;
}
const FACES: Record<Mouth, Face> = {
  calm: { corners: -0.0015, pucker: 0, jaw: 0, open: null },
  smile: { corners: 0.0035, pucker: -0.06, jaw: 0, open: null },
  grim: { corners: -0.0095, pucker: 0.08, jaw: 0, open: null },
  o: { corners: -0.002, pucker: 0.5, jaw: 0.008, open: [0.62, 0.95, 0] },
  talk: { corners: 0.001, pucker: 0.22, jaw: 0.005, open: [1, 0.6, 3] },
  grin: { corners: 0.005, pucker: -0.08, jaw: 0.006, open: [1.6, 0.72, 9] },
};

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const V = () => new THREE.Vector3();
const M = () => new THREE.Matrix4();

/** What of the picture never changes, shared by every Gran there is. */
export interface GranShape {
  skin: THREE.BufferGeometry;
  lens: THREE.BufferGeometry;
}

/** One of her meshes: as it was made, and as it is bent. */
class Skin {
  readonly geometry = new THREE.BufferGeometry();
  private rest = new Float32Array(0);
  private restN = new Float32Array(0);
  private bones = new Uint8Array(0);
  private share = new Float32Array(0);
  /** Points near her mouth, and where each is from the middle of her head. */
  private near: number[] = [];
  private face = new Float32Array(0);
  private isMouth: number[] = [];

  constructor() {
    // Something to hold on to until it has come.
    this.geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(9), 3)
    );
    this.geometry.boundingSphere = new THREE.Sphere(
      new THREE.Vector3(0, 0.85, 0.05),
      1.05
    );
  }

  get isIn(): boolean {
    return this.rest.length > 0;
  }

  fill(from: THREE.BufferGeometry): void {
    const g = this.geometry;
    const [p, n, uv, b] = ["position", "normal", "uv", "_bone"].map(
      (name) => from.getAttribute(name) as THREE.BufferAttribute
    );
    const count = p.count;
    this.rest = new Float32Array(count * 3);
    this.restN = new Float32Array(count * 3);
    this.bones = new Uint8Array(count * 2);
    this.share = new Float32Array(count);
    const matter = new Float32Array(count);
    const mouth = BONES.indexOf("mouth");
    const head = BONES.indexOf("head");
    for (let i = 0; i < count; i += 1) {
      for (let c = 0; c < 3; c += 1) {
        this.rest[i * 3 + c] = p.getComponent(i, c);
        this.restN[i * 3 + c] = n.getComponent(i, c);
      }
      this.bones[i * 2] = Math.round(b.getX(i));
      this.bones[i * 2 + 1] = Math.round(b.getY(i));
      this.share[i] = b.getZ(i);
      matter[i] = b.getW(i);
      const y = this.rest[i * 3 + 1] - HEAD.y;
      const z = this.rest[i * 3 + 2] - HEAD.z;
      if (this.bones[i * 2] === mouth) this.isMouth.push(i);
      else if (
        this.bones[i * 2] === head &&
        matter[i] > 0.5 &&
        z > 0.045 &&
        y < -0.02 &&
        y > -0.13
      )
        this.near.push(i);
    }
    this.face = new Float32Array(this.rest);
    const moving = (size: number) => {
      const a = new THREE.BufferAttribute(new Float32Array(size), 3);
      a.setUsage(THREE.DynamicDrawUsage);
      return a;
    };
    g.setIndex(from.index);
    g.setAttribute("position", moving(count * 3));
    g.setAttribute("normal", moving(count * 3));
    g.setAttribute("uv", uv);
    g.setAttribute("matter", new THREE.BufferAttribute(matter, 1));
  }

  /** Puts a look on her face: small pushes, before the bones. */
  express({ corners, pucker, jaw, open }: Face): void {
    const { rest, face } = this;
    for (const i of this.near) {
      const x = rest[i * 3];
      const y = rest[i * 3 + 1] - HEAD.y;
      const a = Math.abs(x);
      const corner = Math.exp(
        -(((a - 0.034) / 0.019) ** 2) - ((y + 0.062) / 0.024) ** 2
      );
      const ring = Math.exp(-((a / 0.045) ** 2) - ((y + 0.066) / 0.022) ** 2);
      const low = y < -0.066 ? 1 - Math.exp(-(((y + 0.066) / 0.004) ** 2)) : 0;
      const chin = low * Math.exp(-((a / 0.04) ** 2));
      face[i * 3] = x * (1 - pucker * ring);
      face[i * 3 + 1] = rest[i * 3 + 1] + corners * corner - jaw * chin;
      face[i * 3 + 2] = rest[i * 3 + 2] + pucker * 0.006 * ring;
    }
    const bend = open?.[2] ?? 0;
    for (const i of this.isMouth)
      face[i * 3 + 1] = rest[i * 3 + 1] + bend * rest[i * 3] ** 2;
  }

  bend(bones: readonly THREE.Matrix4[]): void {
    const { face, restN, bones: own, share, geometry } = this;
    const at = geometry.getAttribute("position") as THREE.BufferAttribute;
    const way = geometry.getAttribute("normal") as THREE.BufferAttribute;
    const p = at.array as Float32Array;
    const n = way.array as Float32Array;
    const m = blend;
    for (let i = 0, j = 0; i < share.length; i += 1, j += 3) {
      const a = bones[own[i * 2]].elements;
      const k = share[i];
      let e: ArrayLike<number> = a;
      if (k > 0.001) {
        const b = bones[own[i * 2 + 1]].elements;
        for (let c = 0; c < 15; c += 1) m[c] = a[c] + (b[c] - a[c]) * k;
        e = m;
      }
      const x = face[j];
      const y = face[j + 1];
      const z = face[j + 2];
      p[j] = e[0] * x + e[4] * y + e[8] * z + e[12];
      p[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      p[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const u = restN[j];
      const v = restN[j + 1];
      const w = restN[j + 2];
      n[j] = e[0] * u + e[4] * v + e[8] * w;
      n[j + 1] = e[1] * u + e[5] * v + e[9] * w;
      n[j + 2] = e[2] * u + e[6] * v + e[10] * w;
    }
    at.needsUpdate = true;
    way.needsUpdate = true;
  }
}
const blend = new Float32Array(16);

export class RealGran {
  readonly root = new THREE.Group();
  private readonly inner = new THREE.Group();
  private readonly skin = new Skin();
  private readonly lens = new Skin();
  private readonly bones = BONES.map(() => M());
  private last: GranPose | null = null;

  constructor(
    private readonly stuff: THREE.Material,
    private readonly glass: THREE.Material
  ) {
    const mesh = new THREE.Mesh(this.skin.geometry, stuff);
    const shine = new THREE.Mesh(this.lens.geometry, glass);
    shine.userData[SEE_THROUGH] = true;
    shine.renderOrder = 2;
    this.inner.add(mesh, shine);
    this.inner.scale.setScalar(1 / K);
    this.root.add(this.inner);
  }

  fill(shape: GranShape): void {
    this.skin.fill(shape.skin);
    this.lens.fill(shape.lens);
    if (this.last) this.pose(this.last);
  }

  private bone(name: Bone): THREE.Matrix4 {
    return this.bones[BONES.indexOf(name)];
  }

  /** Turned about a place of her own. */
  private about(
    to: THREE.Matrix4,
    from: THREE.Matrix4,
    at: THREE.Vector3,
    turn: THREE.Quaternion,
    size = ONE
  ): THREE.Matrix4 {
    part.compose(at, turn, size);
    part.multiply(shift.makeTranslation(-at.x, -at.y, -at.z));
    return to.multiplyMatrices(from, part);
  }

  /** From where she stands to where that is with her chest as it was made. */
  private within(p: P3): THREE.Vector3 {
    const v = new THREE.Vector3(...p).multiplyScalar(K);
    v.applyMatrix4(back.copy(whole).invert());
    return v.applyMatrix4(back.copy(this.bone("chest")).invert());
  }

  private arm(s: 1 | -1, to: THREE.Vector3): void {
    const side = s > 0 ? "L" : "R";
    const from = a0.copy(SHOULDER);
    from.x *= s;
    const way = a1.subVectors(to, from);
    const most = (UPPER + LOWER) * 0.995;
    const far = Math.min(Math.max(way.length(), 0.06), most * 1.14);
    way.normalize();
    const stretch = Math.max(1, far / most);
    const l1 = UPPER * stretch;
    const l2 = LOWER * stretch;
    const x = (l1 * l1 - l2 * l2 + far * far) / (2 * far);
    const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    // Her elbows go out, down and a little behind.
    const pole = a2.set(0.7 * s, -0.5, -0.5);
    pole.addScaledVector(way, -way.dot(pole)).normalize();
    const elbow = a3
      .copy(from)
      .addScaledVector(pole, h)
      .addScaledVector(way, x);
    const end = a4.copy(from).addScaledVector(way, far);
    const chest = this.bone("chest");
    const long = size.set(1, stretch, 1);
    const set = (
      name: Bone,
      at: THREE.Vector3,
      rest: number,
      q: THREE.Quaternion,
      by: THREE.Vector3
    ) => {
      part.compose(at, q, by);
      part.multiply(shift.makeTranslation(-from.x, -from.y + rest, -from.z));
      this.bone(name).multiplyMatrices(chest, part);
    };
    const upper = a5.subVectors(elbow, from).normalize();
    set(`upper${side}`, from, 0, turn.setFromUnitVectors(DOWN, upper), long);
    const fore = a5.subVectors(end, elbow).normalize();
    set(
      `lower${side}`,
      elbow,
      UPPER,
      turn.setFromUnitVectors(DOWN, fore),
      long
    );
    // Her thumb is in front when her arm hangs, on top when she holds it out,
    // and outside when her hand is up before her face.
    const thumb = a6.set(
      s * Math.max(0, fore.y),
      Math.max(0, fore.z) + Math.abs(fore.x) * 0.8,
      Math.max(0, -fore.y) + 0.15
    );
    thumb.addScaledVector(fore, -fore.dot(thumb)).normalize();
    const up = a7.copy(fore).negate();
    const out = a8.crossVectors(up, thumb);
    turn.setFromRotationMatrix(shift.makeBasis(out, up, thumb));
    set(`hand${side}`, end, UPPER + LOWER, turn, ONE);
  }

  pose(p: GranPose): void {
    this.last = p;
    if (!this.skin.isIn) return;
    const { bones } = this;
    const nothing = M();
    whole.makeRotationY(p.yaw).setPosition(p.dx * K, 0, p.dz * K);

    const hips = this.about(
      this.bone("hips"),
      shift2.makeTranslation(0, p.sink * K, 0),
      HIPS,
      turned(p.lean * 0.35, 0, p.tip * 0.5)
    );
    const chest = this.about(
      this.bone("chest"),
      hips,
      WAIST,
      turned(p.lean * 0.8, 0, p.tip * 0.6)
    );
    const head = this.about(
      this.bone("head"),
      chest,
      NECK,
      turned(p.headPitch - p.lean * 0.55, p.headYaw, p.headTip)
    );

    const isHiding = p.lids < 0.05 && p.left[1] > 0 && p.right[1] > 0;
    for (const s of [1, -1] as const) {
      const isLeft = s > 0;
      const at = isLeft ? p.leftAt : p.rightAt;
      const hand = isLeft ? p.left : p.right;
      const to = goal;
      if (at) {
        // Her finger gets there, not her wrist.
        to.copy(this.within(at));
        const from = a0.copy(SHOULDER);
        from.x *= s;
        const way = a1.subVectors(to, from);
        const far = way.length();
        to.copy(from).addScaledVector(
          way,
          Math.max(0.1, far - (isLeft ? 0.09 : FINGER)) / far
        );
      } else if (isHiding) {
        // No peeking.
        to.set(s * 0.075, 1.325, 0.2);
        to.applyMatrix4(back.copy(head)).applyMatrix4(
          back.copy(chest).invert()
        );
      } else
        to.set(
          hand[0] * K * 0.92,
          SHOULDER.y + (hand[1] + 0.02) * K,
          SHOULDER.z + hand[2] * K
        );
      this.arm(s, to);
      const f = isLeft ? p.footL : p.footR;
      const foot = this.bone(isLeft ? "footL" : "footR");
      place.set(s * FOOT, 0, 0);
      turned(Math.min(0.9, f[1] * 2.2) * (f[2] < 0 ? 1 : -0.6), 0, 0);
      foot.compose(goal.set(f[0] * K, f[1] * K, f[2] * K), turn, ONE);
      foot.multiply(shift.makeTranslation(-place.x, 0, 0));
    }

    const [lx, ly] = p.look;
    for (const s of [1, -1] as const) {
      const side = s > 0 ? "L" : "R";
      place.copy(EYE);
      place.x *= s;
      place.add(HEAD);
      this.about(
        this.bone(`eye${side}`),
        head,
        place,
        turned(-ly * 0.35, lx * 0.45, 0)
      );
      this.about(
        this.bone(`lid${side}`),
        head,
        place,
        turned(mix(0.52, -0.72, Math.min(1, p.lids)), 0, 0)
      );
      place.set(s * 0.038, 0.038, 0.09).add(HEAD);
      const cross = Math.min(0, p.brow);
      const wonder = Math.max(0, p.brow);
      this.about(
        this.bone(`brow${side}`),
        shift2
          .copy(head)
          .multiply(
            shift.makeTranslation(0, wonder * 0.011 + cross * 0.0035, 0)
          ),
        place,
        turned(0, 0, s * (cross * -0.3 - 0.1 * wonder))
      );
    }

    const face = FACES[p.mouth];
    const mouth = this.bone("mouth");
    if (face.open) {
      place.copy(MOUTH).add(HEAD);
      size.set(face.open[0], face.open[1], 1);
      this.about(
        mouth,
        shift2.copy(head).multiply(shift.makeTranslation(0, -0.002, 0.005)),
        place,
        turned(0.05, 0, 0),
        size
      );
    } else mouth.copy(head).multiply(nothing.makeScale(0, 0, 0));
    // What her right hand is doing, and only that.
    const right = this.bone("handR");
    const isPointing = !!p.rightAt;
    const none = nothing.makeScale(0, 0, 0).setPosition(0, 0.9, 0);
    this.bone("pointR").copy(isPointing ? right : none);
    this.bone("gripR").copy(isPointing ? none : right);
    this.bone("glassR").copy(p.hasGlass && !isPointing ? right : none);

    for (const b of bones) b.premultiply(whole);
    this.skin.express(face);
    this.skin.bend(bones);
    this.lens.express(FACES.calm);
    this.lens.bend(bones);
  }

  dispose(): void {
    this.skin.geometry.dispose();
    this.lens.geometry.dispose();
    this.stuff.dispose();
    this.glass.dispose();
  }
}

const ONE = new THREE.Vector3(1, 1, 1);
const whole = M();
const back = M();
const part = M();
const shift = M();
const shift2 = M();
const place = V();
const goal = V();
const size = V();
const turn = new THREE.Quaternion();
const euler = new THREE.Euler();
const turned = (x: number, y: number, z: number): THREE.Quaternion =>
  turn.setFromEuler(euler.set(x, y, z, "YXZ"));
const [a0, a1, a2, a3, a4, a5, a6, a7, a8] = Array.from({ length: 9 }, V);
