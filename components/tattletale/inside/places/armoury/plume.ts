import {
  BufferAttribute,
  BufferGeometry,
  Sphere,
  Vector3,
  type Matrix4,
} from "three";

/**
 * The feathers on his helmet: three long ones that fall back over his neck.
 * They are all he has that isn't stiff, so they come along a little late.
 */

const LINKS = 7;
const BARBS = 34;
/** Along a barb, from the quill to its tip. */
const BITS = 4;
const SIDES = [-1, 1] as const;

/** Where each quill lies when nothing moves: back, up and across. */
const FEATHERS = [
  { back: 0.36, up: 0.2, side: 0, long: 0.115 },
  { back: 0.27, up: 0.165, side: 0.055, long: 0.1 },
  { back: 0.27, up: 0.165, side: -0.055, long: 0.1 },
] as const;
type Feather = (typeof FEATHERS)[number];

/** Up out of the socket, over, and down behind. */
function rest({ back, up, side }: Feather, t: number, to: Vector3): Vector3 {
  const a = t * Math.PI * 0.86;
  return to.set(
    side * Math.sin(t * 1.5),
    Math.sin(a) * up + Math.max(0, t - 0.72) * -0.34,
    -(1 - Math.cos(a)) * 0.5 * back
  );
}

const [p, v, q, along, across, over, tip, n] = Array.from(
  { length: 8 },
  () => new Vector3()
);

export class Plume {
  readonly geometry = new BufferGeometry();
  private readonly at: Vector3[][];
  private readonly go: Vector3[][];
  private readonly position: Float32Array;
  private readonly normal: Float32Array;
  private isNew = true;

  constructor() {
    const make = () =>
      FEATHERS.map(() => Array.from({ length: LINKS }, () => new Vector3()));
    this.at = make();
    this.go = make();
    const many = FEATHERS.length * BARBS * 2 * (BITS + 1) * 2;
    this.position = new Float32Array(many * 3);
    this.normal = new Float32Array(many * 3);
    const index: number[] = [];
    for (let b = 0; b < many / ((BITS + 1) * 2); b += 1)
      for (let i = 0; i < BITS; i += 1) {
        const k = b * (BITS + 1) * 2 + i * 2;
        index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    const g = this.geometry;
    g.setAttribute("position", new BufferAttribute(this.position, 3));
    g.setAttribute("normal", new BufferAttribute(this.normal, 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array(many * 2), 2));
    g.setIndex(index);
    g.boundingSphere = new Sphere(new Vector3(0, 1.8, 0), 0.8);
  }

  /**
   * `world` is where the socket is in the room, and `back` takes that to where
   * he stands: what trails behind him trails in the room.
   */
  put(world: Matrix4, back: Matrix4, dt: number): void {
    const most = Math.min(dt, 0.05);
    for (const [f, feather] of FEATHERS.entries())
      for (let i = 0; i < LINKS; i += 1) {
        const t = i / (LINKS - 1);
        const at = this.at[f][i];
        rest(feather, t, p).applyMatrix4(world);
        if (this.isNew || i === 0) {
          at.copy(p);
          this.go[f][i].set(0, 0, 0);
          continue;
        }
        // Stiff at the quill, loose at the end, and it swings once or twice.
        const w = 26 - 17 * t;
        for (let s = 0; s < 2; s += 1) {
          const h = most / 2;
          v.copy(p)
            .sub(at)
            .multiplyScalar(w * w);
          this.go[f][i].addScaledVector(v, h).multiplyScalar(1 - 0.8 * w * h);
          at.addScaledVector(this.go[f][i], h);
        }
        // Never longer than it is.
        q.copy(at).sub(p);
        const far = q.length();
        if (far > 0.16 * t) at.copy(p).addScaledVector(q, (0.16 * t) / far);
      }
    this.isNew = false;
    this.barbs(back);
  }

  private barbs(back: Matrix4): void {
    let k = 0;
    const here = new Vector3();
    const before = new Vector3();
    const points = LINKS - 1;
    for (const [f, { long }] of FEATHERS.entries()) {
      const at = this.at[f];
      for (let b = 0; b < BARBS; b += 1) {
        const t = 0.06 + (b / (BARBS - 1)) * 0.94;
        const i = Math.min(points - 1, Math.floor(t * points));
        const on = t * points - i;
        here.copy(at[i]).lerp(at[i + 1], on);
        along
          .copy(at[i + 1])
          .sub(at[i])
          .normalize();
        across.set(along.z, 0, -along.x).normalize();
        over.copy(across).cross(along).normalize();
        const isOver = over.y < 0;
        if (isOver) over.negate();
        const full = long * Math.pow(Math.sin(Math.PI * (0.1 + 0.8 * t)), 0.6);
        for (const side of SIDES) {
          // No two lie quite the same way.
          const odd = Math.sin(b * 12.9898 + side * 4.1 + f * 7.7);
          const wide = 0.0085 + 0.003 * odd;
          // Wound so that its front is the side its normal is on.
          const first = side > 0 === isOver ? -1 : 1;
          for (let j = 0; j <= BITS; j += 1) {
            const u = j / BITS;
            tip
              .copy(here)
              .addScaledVector(across, side * full * Math.sin(u * 1.35) * 0.8)
              .addScaledVector(along, full * (0.35 * u + 0.35 * u * u))
              .addScaledVector(over, full * (0.5 + 0.22 * odd) * u * (1.1 - u));
            // And the end of it curls over.
            tip.y -= full * 0.55 * u * u * u;
            // Square to it as it really lies, on the side it is wound for.
            if (j === 0) n.copy(across).multiplyScalar(side);
            else n.copy(tip).sub(before);
            n.cross(along).multiplyScalar(first).normalize();
            before.copy(tip);
            const thin = wide * (1 - u * u * 0.85);
            for (const e of [first, -first]) {
              v.copy(tip)
                .addScaledVector(along, e * thin)
                .applyMatrix4(back);
              q.copy(n).transformDirection(back);
              this.position.set([v.x, v.y, v.z], k);
              this.normal.set([q.x, q.y, q.z], k);
              k += 3;
            }
          }
        }
      }
    }
    this.geometry.getAttribute("position").needsUpdate = true;
    this.geometry.getAttribute("normal").needsUpdate = true;
  }
}
