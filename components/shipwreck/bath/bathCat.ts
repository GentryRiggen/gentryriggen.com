import {
  CapsuleGeometry,
  ConeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import { Painter, painted } from "./paint";

const ORANGE = 0xf2963c;
const STRIPE = 0xc9661c;
const CREAM = 0xfff1dc;
const TAIL = 46;

const ball = () => new SphereGeometry(1, 24, 16);
const toward = (a: number, b: number, rate: number, dt: number) =>
  b + (a - b) * Math.exp(-rate * dt);
const m4 = new Matrix4();
const gaze = new Vector3();

/**
 * The ship's cat: sits on the ledge behind the tub, watches whatever is
 * most interesting and jumps at a bang. About 20 cm tall, her paws at the
 * origin, looking along +z.
 */
export class BathCat {
  readonly root = new Group();
  private readonly head = new Group();
  private readonly eyes: ReturnType<Painter["mesh"]>;
  private readonly paw: ReturnType<Painter["mesh"]>;
  private readonly tail: InstancedMesh;
  private time = 0;
  private blink = 3;
  private hop = 0;
  private happy = 0;
  private swat = 0;

  constructor() {
    this.root.name = "bath-cat";
    const fur = painted(0.85);
    const body = new Painter()
      .add(ball(), ORANGE, [0, 5.6, -0.6], [4.7, 5.9, 4.4])
      .add(ball(), ORANGE, [0, 9.6, 0.2], [3.5, 3.9, 3.2])
      .add(ball(), CREAM, [0, 7.4, 2], [2.9, 4.6, 2.5])
      // Her haunches and back paws.
      .add(ball(), ORANGE, [-3.7, 3, 0.6], [2.3, 3, 3.3])
      .add(ball(), ORANGE, [3.7, 3, 0.6], [2.3, 3, 3.3])
      .add(ball(), CREAM, [-3.9, 0.8, 3.3], [1.3, 0.8, 1.9])
      .add(ball(), CREAM, [3.9, 0.8, 3.3], [1.3, 0.8, 1.9])
      .add(new CapsuleGeometry(1.05, 5, 5, 12), ORANGE, [-1.4, 3.6, 3.1])
      .add(ball(), CREAM, [-1.4, 0.8, 3.9], [1.25, 0.85, 1.6]);
    for (const [y, w] of [
      [4, 4.72],
      [6.4, 4.7],
      [8.8, 4],
    ])
      for (const s of [-1, 1])
        body.add(
          ball(),
          STRIPE,
          [s * w * 0.72, y, -1.6],
          [1.5, 0.42, 2.6],
          [0, 0, s * 0.35]
        );
    // A red collar with a bell.
    body.add(
      new TorusGeometry(2.5, 0.42, 8, 26),
      0xe23b3b,
      [0, 12.1, 0.7],
      [1.05, 1, 1],
      [Math.PI / 2 + 0.12, 0, 0]
    );
    body.add(ball(), 0xffcf3a, [0, 11.2, 3.3], [0.75, 0.75, 0.75]);
    this.root.add(body.mesh(fur));

    const face = new Painter()
      .add(ball(), ORANGE, [0, 0, 0], [4.1, 3.5, 3.5])
      .add(ball(), CREAM, [-0.95, -1.15, 2.7], [1.35, 1, 1.05])
      .add(ball(), CREAM, [0.95, -1.15, 2.7], [1.35, 1, 1.05])
      .add(ball(), CREAM, [0, -2, 2.2], [1.1, 0.8, 1])
      .add(ball(), 0xf08a94, [0, -0.45, 3.6], [0.52, 0.36, 0.32]);
    for (const s of [-1, 1]) {
      face
        .add(
          new ConeGeometry(1.55, 3.2, 4, 1),
          ORANGE,
          [s * 2.4, 3.5, -0.2],
          [1, 1, 0.6],
          [0, 0, s * -0.28]
        )
        .add(
          new ConeGeometry(0.95, 2.1, 4, 1),
          0xf6b3a8,
          [s * 2.35, 3.25, 0.42],
          [1, 1, 0.45],
          [0, 0, s * -0.28]
        );
      for (const [y, tilt] of [
        [-0.7, 0.12],
        [-1.25, -0.08],
      ])
        face.add(
          new CapsuleGeometry(0.06, 3.4, 3, 5),
          0xffffff,
          [s * 3.2, y, 2.7],
          [1, 1, 1],
          [0, 0, s * (Math.PI / 2 + tilt)]
        );
    }
    for (const x of [-1.1, 0, 1.1])
      face.add(
        ball(),
        STRIPE,
        [x, 2.55 - Math.abs(x) * 0.12, 1.9],
        [0.3, 0.9, 1],
        [-0.5, 0, 0]
      );
    this.head.add(face.mesh(fur));
    const eyes = new Painter();
    for (const s of [-1, 1])
      eyes
        .add(ball(), 0xb8e04a, [s * 1.62, 0.1, 0], [0.92, 1, 0.6])
        .add(ball(), 0x10140c, [s * 1.62, 0.1, 0.4], [0.42, 0.82, 0.34])
        .add(ball(), 0xffffff, [s * 1.62 + 0.28, 0.5, 0.68], [0.2, 0.22, 0.12]);
    this.eyes = eyes.mesh(painted(0.12));
    this.eyes.castShadow = false;
    this.eyes.position.set(0, 0.45, 2.85);
    this.head.add(this.eyes);
    this.head.position.set(0, 14.9, 1);
    this.root.add(this.head);

    this.paw = new Painter()
      .add(new CapsuleGeometry(1.05, 5, 5, 12), ORANGE, [0, -2.9, 0])
      .add(ball(), CREAM, [0, -5.7, 0.8], [1.25, 0.85, 1.6])
      .mesh(fur);
    this.paw.position.set(1.4, 6.5, 3.1);
    this.root.add(this.paw);

    this.tail = new InstancedMesh(
      new SphereGeometry(1, 12, 8),
      new MeshStandardMaterial({ color: ORANGE, roughness: 0.85 }),
      TAIL
    );
    this.tail.castShadow = true;
    this.tail.frustumCulled = false;
    this.root.add(this.tail);
  }

  /** A bang: up she jumps. */
  startle(): void {
    if (this.hop <= 0) this.hop = 0.6;
  }

  /** Stroked: eyes shut, head tilted. */
  stroke(): void {
    this.happy = 2.2;
  }

  /** A quick bat of the paw at something going by. */
  bat(): void {
    if (this.swat <= 0) this.swat = 0.7;
  }

  /** `at`: what she looks at, in the bathroom (cm). */
  step(dt: number, at: Vector3): void {
    this.time += dt;
    const t = this.time;
    this.hop = Math.max(0, this.hop - dt);
    this.happy = Math.max(0, this.happy - dt);
    this.swat = Math.max(0, this.swat - dt);
    const up =
      Math.sin((1 - this.hop / 0.6) * Math.PI) * (this.hop > 0 ? 1 : 0);
    const { head, root } = this;
    gaze.copy(at).sub(root.position);
    gaze.y -= 15;
    const yaw = Math.max(-1.1, Math.min(1.1, Math.atan2(gaze.x, gaze.z)));
    const pitch = Math.max(
      -0.4,
      Math.min(0.75, Math.atan2(-gaze.y, Math.hypot(gaze.x, gaze.z)))
    );
    const isHappy = this.happy > 0;
    head.rotation.y = toward(head.rotation.y, isHappy ? 0 : yaw, 5, dt);
    head.rotation.x = toward(head.rotation.x, isHappy ? -0.2 : pitch, 5, dt);
    head.rotation.z = toward(
      head.rotation.z,
      isHappy ? 0.3 * Math.sin(t * 5) : 0.06 * Math.sin(t * 0.7),
      6,
      dt
    );
    head.position.y = 14.9 + 0.12 * Math.sin(t * 2.2) + up * 0.8;
    this.blink -= dt;
    if (this.blink < -0.16) this.blink = 2 + Math.random() * 4;
    const isShut = isHappy || this.blink < 0;
    this.eyes.scale.y = toward(this.eyes.scale.y, isShut ? 0.08 : 1, 30, dt);
    const wide = up > 0 ? 1.3 : 1;
    this.eyes.scale.x = toward(this.eyes.scale.x, wide, 12, dt);
    this.paw.rotation.x =
      this.swat > 0 ? -1.5 * Math.sin((1 - this.swat / 0.7) * Math.PI) : 0;
    root.children[0].position.y = up * 3;
    this.paw.position.y = 6.5 + up * 3;
    head.position.y += up * 3;
    // Her tail: round from behind and over the ledge, its tip never still.
    const puff = up > 0 ? 1.7 : 1;
    for (let i = 0; i < TAIL; i += 1) {
      const u = i / (TAIL - 1);
      const flick = Math.sin(t * 1.9 - u * 2.4) * u * u * 3.2;
      const r = (1.25 - 0.45 * u) * puff;
      m4.makeScale(r, r, r).setPosition(
        3 + 5.6 * Math.sin(u * 2.1) + flick * 0.4,
        // Out over the tub's rim first, then down.
        1.5 + up * 3 - 8.5 * Math.max(0, (u - 0.55) / 0.45) ** 2,
        -2 + 10.4 * Math.min(1, u / 0.62)
      );
      this.tail.setMatrixAt(i, m4);
    }
    this.tail.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.tail.dispose();
  }
}
