import {
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type Ray,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { TUB } from "@/lib/shipwreck/bath/tub";
import type { WaterUniforms } from "./look";
import { Painter, painted } from "./paint";

/** The toys in the bath (1.71): the wind-up shark, the treasure chest, the
 *  diver; and the soap bubbles over it. */

const ball = () => new SphereGeometry(1, 24, 16);
const FLOOR = -TUB.depth;

/** 13 cm of shark, nose at +x, its middle at the origin, a key in its side. */
export class BathShark {
  readonly root = new Group();
  private readonly tail: Mesh;
  private readonly jaw: Mesh;
  private readonly key: Mesh;
  private along = 2.2;
  private deep = 0;
  leap = 0;

  constructor(water: WaterUniforms) {
    this.root.name = "bath-shark";
    const skin = painted(0.32, water);
    const GREY = 0x6f93a8;
    const body = new Painter()
      .add(ball(), GREY, [0, 0, 0], [6, 2, 1.9])
      .add(ball(), 0xf4f7f6, [0.6, -0.55, 0], [5, 1.65, 1.72])
      .add(
        new ConeGeometry(1.7, 3.4, 4, 1),
        GREY,
        [-0.3, 2.9, 0],
        [1, 1, 0.24],
        [0, 0, 0.42]
      );
    for (const s of [-1, 1])
      body
        .add(
          new ConeGeometry(1.2, 3.6, 4, 1),
          GREY,
          [0.8, -0.9, s * 2.5],
          [1, 1, 0.3],
          [s * 1.9, 0, 0.5]
        )
        .add(ball(), 0xffffff, [3.7, 0.95, s * 1.12], [0.78, 0.85, 0.6])
        .add(ball(), 0x11151a, [4.05, 0.95, s * 1.42], [0.42, 0.5, 0.36])
        .add(
          new CapsuleGeometry(0.17, 1.1, 3, 6),
          0x35505f,
          [3.7, 1.85, s * 1.05],
          [1, 1, 1],
          [0, 0, Math.PI / 2 - 0.4]
        );
    this.root.add(body.mesh(skin));
    this.tail = new Painter()
      .add(ball(), GREY, [-1.4, 0, 0], [2.2, 0.8, 0.7])
      .add(
        new ConeGeometry(1.1, 3.6, 4, 1),
        GREY,
        [-3.5, 1.4, 0],
        [1, 1, 0.24],
        [0, 0, 0.75]
      )
      .add(
        new ConeGeometry(0.9, 2.6, 4, 1),
        GREY,
        [-3.3, -0.9, 0],
        [1, 1, 0.24],
        [0, 0, 2.4]
      )
      .mesh(skin);
    this.tail.position.x = -4.9;
    const jaw = new Painter()
      .add(ball(), 0xd9596a, [0.8, 0, 0], [2.1, 0.3, 1.25])
      .add(ball(), 0xf4f7f6, [0.8, -0.35, 0], [2.3, 0.5, 1.4]);
    for (let i = 0; i < 9; i += 1) {
      const a = -1.35 + (i / 8) * 2.7;
      jaw.add(new ConeGeometry(0.26, 0.75, 4), 0xffffff, [
        0.8 + 1.95 * Math.cos(a),
        0.4,
        1.15 * Math.sin(a),
      ]);
    }
    this.jaw = jaw.mesh(skin);
    this.jaw.position.set(2.4, -1.05, 0);
    this.root.add(this.tail, this.jaw);
    this.key = new Painter()
      .add(new CylinderGeometry(0.18, 0.18, 1.6, 8), 0xffcf3a, [0, 0.6, 0])
      .add(new TorusGeometry(0.62, 0.2, 6, 14), 0xffcf3a, [-0.62, 1.6, 0])
      .add(new TorusGeometry(0.62, 0.2, 6, 14), 0xffcf3a, [0.62, 1.6, 0])
      .mesh(painted(0.3, water, 0.4));
    this.key.position.set(-2.6, 1.4, 0);
    this.root.add(this.key);
  }

  /** `isBusy`: something big is going on, so it keeps low and near. */
  step(
    dt: number,
    time: number,
    level: number,
    isBusy: boolean,
    duck: Vector3
  ): { splashed: boolean } {
    const { root } = this;
    const isDry = level < FLOOR + 5;
    const was = this.leap;
    this.leap = Math.max(0, this.leap - dt);
    const isUp = this.leap > 0;
    if (!isDry) this.along += dt * (isUp ? 0.75 : 0.32);
    const a = this.along;
    const x = 46 * Math.cos(a);
    const z = 24 * Math.sin(a);
    // Under the duck, never through it.
    const near = Math.exp(-((x - duck.x) ** 2 + (z - duck.z) ** 2) / 190);
    this.deep += ((isBusy ? 19 : 3.6 + 8 * near) - this.deep) * dt * 1.4;
    const u = 1 - this.leap / 1.1;
    const up = isUp ? 17 * Math.sin(u * Math.PI) : 0;
    root.position.set(
      x,
      Math.max(
        FLOOR + 1.9,
        level - this.deep + up + Math.sin(time * 1.6) * 0.4
      ),
      z
    );
    // Along its way round.
    root.rotation.set(
      isDry ? 0.9 : 0,
      Math.atan2(-24 * Math.cos(a), -46 * Math.sin(a)),
      isUp ? 0.95 * Math.cos(u * Math.PI) : 0,
      "YZX"
    );
    const beat = isDry ? 0 : isUp ? 16 : 6;
    this.tail.rotation.y = 0.42 * Math.sin(time * beat);
    this.jaw.rotation.z = isUp
      ? -0.65 * Math.abs(Math.sin(u * Math.PI * 3))
      : -0.12;
    this.key.rotation.y += dt * (isDry ? 0 : isUp ? 16 : 3.5);
    return { splashed: was > 0 && (this.leap === 0 || was === 1.1) };
  }
}

/** The treasure chest on the bottom: opens by itself now and then. */
export class BathChest {
  readonly root = new Group();
  private readonly lid: Mesh;
  private next = 6;
  open = 0;

  constructor(water: WaterUniforms) {
    this.root.name = "bath-chest";
    const wood = painted(0.6, water);
    const box = (w: number, h: number, d: number) =>
      new RoundedBoxGeometry(w, h, d, 2, 0.3);
    const WOOD = 0xa5602c;
    const GOLD = 0xffc62e;
    const p = new Painter()
      .add(box(8, 4, 5), WOOD, [0, 2, 0])
      .add(box(1, 4.3, 5.3), GOLD, [-2.8, 2.05, 0])
      .add(box(1, 4.3, 5.3), GOLD, [2.8, 2.05, 0])
      .add(ball(), GOLD, [0, 3.9, 0], [3.5, 1.1, 2.1]);
    // Coins and a jewel or two, heaped.
    for (let i = 0; i < 16; i += 1) {
      const a = i * 2.4;
      const r = 0.5 + (i % 5) * 0.55;
      p.add(
        new CylinderGeometry(0.75, 0.75, 0.22, 12),
        i % 3 ? 0xffd84d : 0xf2a91c,
        [Math.cos(a) * r * 1.3, 4.7 - r * 0.22, Math.sin(a) * r * 0.75],
        [1, 1, 1],
        [Math.sin(a) * 0.7, 0, Math.cos(a) * 0.7]
      );
    }
    p.add(ball(), 0xe6335a, [1.4, 4.9, 0.7], [0.6, 0.6, 0.6]);
    p.add(ball(), 0x31c2ff, [-1.5, 4.8, 0.9], [0.55, 0.55, 0.55]);
    this.root.add(p.mesh(wood));
    this.lid = new Painter()
      .add(
        new CylinderGeometry(2.55, 2.55, 8.1, 20, 1, false, 0, Math.PI),
        WOOD,
        [0, 0, 2.5],
        [1, 1, 1],
        [0, 0, Math.PI / 2]
      )
      .add(box(8.1, 0.4, 5.1), WOOD, [0, 0.1, 2.5])
      .add(box(1.6, 1.6, 0.6), GOLD, [0, 0, 5.1])
      .mesh(wood);
    this.lid.position.set(0, 4, -2.5);
    this.root.add(this.lid);
    this.root.position.set(-22, FLOOR + 0.1, -14);
    this.root.rotation.y = 0.35;
  }

  /** How open she is, and whether air is coming out. */
  step(dt: number): boolean {
    this.next -= dt;
    this.open = Math.max(0, this.open - dt);
    if (this.next <= 0) {
      this.next = 11;
      this.open = Math.max(this.open, 2.2);
    }
    const aim = this.open > 0.4 ? -1.15 : 0;
    this.lid.rotation.x += (aim - this.lid.rotation.x) * Math.min(1, dt * 7);
    return this.open > 0.5 && this.lid.rotation.x < -0.5;
  }
}

/** A brass-hatted diver standing on the bottom, who waves. */
export class BathDiver {
  readonly root = new Group();
  private readonly arm: Mesh;
  wave = 0;

  constructor(water: WaterUniforms) {
    this.root.name = "bath-diver";
    const suit = painted(0.45, water);
    const BRASS = 0xe0a040;
    const CLOTH = 0xd9cfae;
    const p = new Painter()
      .add(ball(), CLOTH, [0, 4.3, 0], [1.9, 2.4, 1.5])
      .add(
        new TorusGeometry(1.45, 0.4, 8, 22),
        BRASS,
        [0, 6.3, 0],
        [1, 1, 1],
        [Math.PI / 2, 0, 0]
      )
      .add(ball(), BRASS, [0, 8, 0], [2.05, 2.05, 2.05])
      .add(new TorusGeometry(1.05, 0.28, 8, 22), 0xffc766, [0, 8, 1.75])
      .add(ball(), 0x12333d, [0, 8, 1.45], [0.98, 0.98, 0.5])
      // Two eyes and a smile behind the glass.
      .add(ball(), 0xffffff, [-0.36, 8.2, 1.88], [0.2, 0.26, 0.12])
      .add(ball(), 0xffffff, [0.36, 8.2, 1.88], [0.2, 0.26, 0.12])
      .add(
        new TorusGeometry(0.36, 0.07, 5, 12, Math.PI),
        0xffffff,
        [0, 7.8, 1.94],
        [1, 1, 1],
        [0, 0, Math.PI]
      )
      .add(
        new CapsuleGeometry(0.62, 2.2, 4, 10),
        CLOTH,
        [-2.1, 4.3, 0.4],
        [1, 1, 1],
        [0.3, 0, -0.3]
      );
    for (const s of [-1, 1])
      p.add(
        new TorusGeometry(0.55, 0.2, 6, 14),
        0xffc766,
        [s * 1.95, 8, 0],
        [1, 1, 1],
        [0, Math.PI / 2, 0]
      )
        .add(new CapsuleGeometry(0.72, 1.6, 4, 10), CLOTH, [s * 0.85, 1.9, 0])
        .add(ball(), 0x53483c, [s * 0.9, 0.55, 0.45], [0.95, 0.6, 1.35]);
    this.root.add(p.mesh(suit));
    this.arm = new Painter()
      .add(new CapsuleGeometry(0.62, 2.2, 4, 10), CLOTH, [0, -1.4, 0])
      .add(ball(), 0xe06b3a, [0, -3.1, 0], [0.75, 0.75, 0.75])
      .mesh(suit);
    this.arm.position.set(1.8, 5.6, 0.2);
    this.root.add(this.arm);
    this.root.position.set(40, FLOOR + 0.1, -11);
    this.root.rotation.y = -0.25;
  }

  step(dt: number, time: number): boolean {
    this.wave = Math.max(0, this.wave - dt);
    const isUp = this.wave > 0;
    const aim = isUp ? 2.5 + 0.45 * Math.sin(time * 11) : 0.35;
    this.arm.rotation.z += (aim - this.arm.rotation.z) * Math.min(1, dt * 9);
    this.root.rotation.z = 0.05 * Math.sin(time * 0.9);
    return isUp || time % 4.5 < 0.35;
  }

  /** The top of its hat (cm). */
  hat(out: Vector3): Vector3 {
    return out.copy(this.root.position).setY(this.root.position.y + 10);
  }
}

const SOAP = 34;
interface Soap {
  p: Vector3;
  r: number;
  life: number;
  sway: number;
}
const m4 = new Matrix4();
const to = new Vector3();

/** Soap bubbles in the air: a few always, a crowd when asked. Tap to pop. */
export class SoapBubbles {
  readonly mesh: InstancedMesh;
  private readonly list: Soap[];
  private next = 0;
  private due = 1;
  private extra = 0;

  constructor(water: WaterUniforms) {
    const look = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uDay: water.uDay },
      vertexShader: /* glsl */ `
varying vec3 vN;
varying vec3 vV;
void main() {
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vN = normal;
  vV = normalize(cameraPosition - w.xyz);
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
      fragmentShader: /* glsl */ `
uniform float uDay;
varying vec3 vN;
varying vec3 vV;
void main() {
  vec3 n = normalize(vN);
  float f = 1.0 - clamp(dot(n, normalize(vV)), 0.0, 1.0);
  vec3 bow = 0.62 + 0.38 * cos(6.283 * (f * 1.6 + n.y * 0.35 + vec3(0.0, 0.33, 0.67)));
  float shine = smoothstep(0.955, 0.98, dot(n, normalize(vec3(-0.35, 0.7, 0.62))));
  float a = 0.07 + 0.8 * pow(f, 2.4) + shine;
  gl_FragColor = vec4(mix(bow, vec3(1.0), shine) * (0.25 + 0.75 * uDay), min(a, 0.95));
  #include <colorspace_fragment>
}`,
    });
    this.mesh = new InstancedMesh(new SphereGeometry(1, 24, 16), look, SOAP);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 8;
    this.list = Array.from({ length: SOAP }, () => ({
      p: new Vector3(),
      r: 0,
      life: 0,
      sway: 0,
    }));
  }

  /** `n` more, from the bottles or the suds. */
  blow(n: number): void {
    this.extra = Math.min(SOAP, this.extra + n);
  }

  private add(isFromShelf: boolean): void {
    const s = this.list[this.next];
    this.next = (this.next + 1) % SOAP;
    if (s.life > 0) return;
    s.life = 9 + Math.random() * 6;
    s.r = 0.7 + Math.random() * 1.7;
    s.sway = Math.random() * 6;
    if (isFromShelf)
      s.p.set(24 + Math.random() * 22, 34 + Math.random() * 4, -36);
    else
      s.p.set(
        -44 + Math.random() * 92,
        2 + Math.random() * 3,
        -24 - Math.random() * 6
      );
  }

  step(dt: number, time: number, isWet: boolean): void {
    this.due -= dt;
    if (this.extra > 0) {
      if (Math.random() < dt * 16) {
        this.extra -= 1;
        this.add(true);
      }
    } else if (this.due <= 0 && isWet) {
      this.due = 1.6 + Math.random() * 1.8;
      this.add(false);
    }
    this.list.forEach((s, i) => {
      if (s.life > 0) {
        s.life -= dt;
        s.p.y += (3.2 + s.sway * 0.25) * dt;
        s.p.x += Math.sin(time * 0.9 + s.sway) * 2.4 * dt;
        s.p.z += (0.9 + Math.cos(time * 0.7 + s.sway)) * 1.6 * dt;
      }
      const grow = Math.min(1, Math.max(0, s.life) * 6);
      const r = s.life > 0 ? s.r * grow : 0;
      m4.makeScale(r, r, r).setPosition(s.p);
      this.mesh.setMatrixAt(i, m4);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /** Pops the nearest one on `ray` closer than `far`; where it was. */
  pop(ray: Ray, far: number): Vector3 | null {
    let best: Soap | null = null;
    let at = far;
    for (const s of this.list) {
      if (s.life <= 0) continue;
      const along = to.copy(s.p).sub(ray.origin).dot(ray.direction);
      // A finger is wider than a small bubble.
      if (along > 0 && along < at && ray.distanceToPoint(s.p) < s.r + 0.7) {
        best = s;
        at = along;
      }
    }
    if (!best) return null;
    best.life = 0;
    return best.p;
  }

  dispose(): void {
    this.mesh.dispose();
  }
}

/** The captain's hat for a duck who has seen it all. */
export function createCaptainHat(water: WaterUniforms): Mesh {
  const hat = new Painter()
    .add(new CylinderGeometry(2, 1.75, 0.9, 26), 0x17243a, [0, 0.4, 0])
    .add(ball(), 0xffffff, [-0.1, 1.35, 0], [2.7, 0.85, 2.6])
    .add(ball(), 0x0d1420, [1.55, 0.05, 0], [1.25, 0.2, 1.5])
    .add(ball(), 0xffcf3a, [1.95, 0.75, 0], [0.25, 0.62, 0.62])
    .add(
      new TorusGeometry(1.92, 0.14, 6, 26),
      0xffcf3a,
      [0, 0.25, 0],
      [1, 1, 1],
      [Math.PI / 2, 0, 0]
    )
    .mesh(painted(0.4, water));
  hat.position.set(2.3, 8, 0);
  hat.rotation.z = -0.12;
  hat.visible = false;
  return hat;
}

/** Water running from the taps. */
export function streamMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: 0xd2f6fb,
    roughness: 0.05,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
}
