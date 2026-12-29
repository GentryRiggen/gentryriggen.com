import {
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
} from "three";
import { Painter, type At } from "../bath/paint";
import { duckGeometry } from "../scene/toys/toyGeometry";
import { ROCK, rockGeometry } from "./world";

/**
 * What hides on the bottom of the sea. Each is made facing +z, its foot at
 * y = 0, about 10 across (a big one about 26), and `move` runs every frame:
 * `t` the time, `awake` the seconds since it was found (−1: not yet).
 */
export interface Creature {
  root: Group;
  move?(t: number, awake: number): void;
}

const ball = (w = 22, h = 16) => new SphereGeometry(1, w, h);
const v = (p: At) => new Vector3(...p);

/** A tube along points, from `r0` thick to `r1`. */
function limb(
  points: At[],
  r0: number,
  r1: number,
  seg = 18,
  sides = 8
): BufferGeometry {
  const curve = new CatmullRomCurve3(points.map(v));
  const g = new TubeGeometry(curve, seg, 1, sides);
  const at = g.getAttribute("position");
  const c = new Vector3();
  for (let i = 0; i <= seg; i += 1) {
    curve.getPointAt(i / seg, c);
    const r = r0 + (r1 - r0) * (i / seg);
    for (let k = 0; k <= sides; k += 1) {
      const n = i * (sides + 1) + k;
      at.setXYZ(
        n,
        c.x + (at.getX(n) - c.x) * r,
        c.y + (at.getY(n) - c.y) * r,
        c.z + (at.getZ(n) - c.z) * r
      );
    }
  }
  g.computeVertexNormals();
  return g;
}

/** A heap of seaweed about 11 across, thick enough to hide in. */
export function weedHeap(): BufferGeometry {
  const p = new Painter();
  for (let i = 0; i < 64; i += 1) {
    const a = i * 2.4;
    const r = 5.2 * Math.sqrt(i / 64);
    const h = 3.7 * (1 - (r / 6.2) ** 2);
    const turn = a + 1.2 + 0.7 * Math.sin(i * 3.1);
    const [dx, dz] = [Math.cos(turn), Math.sin(turn)];
    const l = 2.6 + 1.5 * Math.abs(Math.sin(i * 1.7));
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const g = limb(
      [
        [x - dx * l, Math.max(0.15, h - 1.5), z - dz * l],
        [x - dx * l * 0.4, h + 0.45, z - dz * l * 0.4],
        [x + dx * l * 0.4, h + 0.25 * Math.sin(i), z + dz * l * 0.4],
        [x + dx * l, Math.max(0.1, h - 1.8), z + dz * l],
      ],
      0.62,
      0.2,
      9,
      5
    );
    p.add(g, [0x3a3d15, 0x4d4417, 0x2c3a18, 0x55301a, 0x5d5a22][i % 5]);
  }
  return p.geometry();
}

export class Zoo {
  private readonly bin = new Set<{ dispose(): void }>();
  private paint(roughness: number, metalness = 0): MeshStandardMaterial {
    const m = new MeshStandardMaterial({
      vertexColors: true,
      roughness,
      metalness,
    });
    this.bin.add(m);
    return m;
  }
  private readonly skin = this.paint(0.32);
  private readonly dull = this.paint(0.85);
  private readonly metal = this.paint(0.35, 0.75);
  constructor() {
    // An open lid is seen from inside.
    this.dull.side = DoubleSide;
  }

  private mesh(p: Painter, m: Material = this.skin): Mesh {
    const mesh = p.mesh(m);
    this.bin.add(mesh.geometry);
    return mesh;
  }
  private glow(color: number, r: number, at: At): Mesh {
    const m = new MeshBasicMaterial({ color });
    const g = ball(12, 8);
    this.bin.add(m);
    this.bin.add(g);
    const mesh = new Mesh(g, m);
    mesh.scale.setScalar(r);
    mesh.position.set(...at);
    return mesh;
  }
  /** An eye looking along +z. */
  private eye(p: Painter, at: At, r: number, white = 0xf6f0dc): Painter {
    return p
      .add(ball(16, 12), white, at, [r, r, r * 0.7])
      .add(
        ball(12, 10),
        0x0b0b0d,
        [at[0], at[1], at[2] + r * 0.42],
        [r * 0.56, r * 0.62, r * 0.4]
      )
      .add(
        ball(8, 6),
        0xffffff,
        [at[0] + r * 0.2, at[1] + r * 0.28, at[2] + r * 0.76],
        [r * 0.16, r * 0.16, r * 0.1]
      );
  }
  dispose(): void {
    for (const x of this.bin) x.dispose();
  }

  make(id: string): Creature {
    switch (id) {
      case "octopus":
        return this.octopus();
      case "whale":
        return this.whale();
      case "squid":
        return this.squid();
      case "submarine":
        return this.submarine();
      case "chest":
        return this.chest();
      case "smoker":
        return this.smoker();
      case "angler":
        return this.angler();
      case "crab":
        return this.crab();
      case "tooth":
        return this.tooth();
      case "cable":
        return this.cable();
      case "anchor":
        return this.anchor();
      case "clam":
        return this.clam();
      case "temple":
        return this.temple();
      case "bottle":
        return this.bottle();
      case "sock":
        return this.sock();
      case "soap":
        return this.soap();
      default:
        return this.golden();
    }
  }

  private octopus(): Creature {
    const root = new Group();
    // A rock, like every other rock, but for two eyes that blink.
    const rock = new Group();
    const stone = new MeshStandardMaterial({ color: ROCK, roughness: 0.85 });
    const rg = rockGeometry();
    this.bin.add(stone);
    this.bin.add(rg);
    const lump = new Mesh(rg, stone);
    lump.scale.setScalar(4.4);
    lump.position.y = 1.6;
    lump.castShadow = true;
    const peep = this.mesh(
      this.eye(
        this.eye(new Painter(), [-0.95, 0, 0], 0.72, 0xe8c24a),
        [0.95, 0, 0],
        0.72,
        0xe8c24a
      )
    );
    peep.position.set(0, 3.7, 2.6);
    rock.add(lump, peep);

    const self = new Group();
    const body = this.mesh(
      this.eye(
        this.eye(
          new Painter()
            .add(ball(28, 20), 0xd9552b, [0, 5.4, -0.6], [2.9, 3.7, 3])
            .add(ball(), 0xc84a26, [0, 2.4, 0.2], [2.5, 1.9, 2.3])
            .add(ball(), 0xe88a55, [-1.5, 6.9, 1.2], [0.5, 0.6, 0.4])
            .add(ball(), 0xe88a55, [1.2, 7.7, 0.8], [0.6, 0.5, 0.4])
            .add(ball(), 0xe88a55, [0.1, 6.2, 2.1], [0.4, 0.4, 0.3]),
          [-1.45, 3.8, 1.8],
          0.95
        ),
        [1.45, 3.8, 1.8],
        0.95
      )
    );
    self.add(body);
    const arms: Mesh[] = [];
    for (let i = 0; i < 8; i += 1) {
      const p = new Painter().add(
        limb(
          [
            [0, 1.7, 1],
            [0, 1, 3],
            [0, 0.5, 5],
            [0.5, 0.9, 6.8],
            [0.2, 2.1, 7.6],
            [-0.6, 2.2, 6.9],
          ],
          0.95,
          0.16,
          22
        ),
        0xc84a26
      );
      for (let k = 0; k < 6; k += 1)
        p.add(
          ball(8, 6),
          0xf0b08a,
          [0.35, 0.75 - k * 0.09, 2.4 + k * 0.62],
          [0.22, 0.2, 0.26]
        );
      const arm = this.mesh(p);
      arm.rotation.y = ((i + 0.5) / 8) * Math.PI * 2;
      arms.push(arm);
      self.add(arm);
    }
    root.add(rock, self);
    return {
      root,
      move(t, awake) {
        rock.visible = awake < 0;
        self.visible = awake >= 0;
        // A blink now and then: the only thing that gives it away.
        const b = t % 3.4;
        peep.scale.y = b < 0.16 ? 0.08 : 1;
        peep.position.x = 0.35 * Math.sin(t * 0.7);
        const wave = awake >= 0 ? 1 : 0;
        arms.forEach((a, i) => {
          a.rotation.x =
            wave *
            (-0.16 + 0.2 * Math.sin(t * 3.2 + i * 1.7) * (i % 2 ? 1 : 0.5));
        });
        body.scale.set(1, 1 + 0.035 * Math.sin(t * 2.6), 1);
      },
    };
  }

  private whale(): Creature {
    const root = new Group();
    const back = 0x2f3d4c;
    const g = ball(48, 32);
    const at = g.getAttribute("position");
    // Fat at the head, narrow at the tail; nose at +x.
    for (let k = 0; k < at.count; k += 1) {
      const x = at.getX(k);
      const f = x < 0.1 ? 0.12 + 0.88 * Math.cos(((x - 0.1) / 1.1) * 1.45) : 1;
      at.setXYZ(
        k,
        x,
        at.getY(k) * f + (x < 0 ? x * x * 0.22 : 0),
        at.getZ(k) * f
      );
    }
    g.computeVertexNormals();
    const belly = g.clone();
    const p = new Painter()
      .add(g, back, [0, 4.4, 0], [17, 5.2, 5.2])
      .add(belly, 0xcfd6d6, [1.2, 3.7, 0], [15.6, 4.7, 4.9])
      .add(
        new ConeGeometry(1.2, 2.4, 8),
        back,
        [-5, 9.3, 0],
        [1.6, 1, 0.4],
        [0, 0, 0.5]
      );
    // The grooves under the chin.
    for (let i = -4; i <= 4; i += 1)
      p.add(
        limb(
          [
            [16.4, 3.4, i * 0.5],
            [12, 1.7 + Math.abs(i) * 0.22, i * 1.02],
            [5, 1.1 + Math.abs(i) * 0.3, i * 1.08],
          ],
          0.13,
          0.1,
          10,
          5
        ),
        0x8f9a9e
      );
    for (const s of [-1, 1]) {
      p.add(
        ball(20, 10),
        back,
        [4.5, 2, s * 7.8],
        [1.7, 0.5, 5.2],
        [s * 0.32, s * -0.35, 0]
      );
      p.add(ball(12, 8), 0x0c0f12, [11.2, 4.3, s * 4.05], [0.5, 0.42, 0.3]);
      p.add(ball(8, 6), 0xffffff, [11.35, 4.5, s * 4.32], [0.13, 0.13, 0.08]);
      p.add(
        limb(
          [
            [16.8, 5, s * 0.6],
            [14, 3.9, s * 3.3],
            [10.4, 3.3, s * 4.5],
          ],
          0.12,
          0.12,
          10,
          5
        ),
        0x141b22
      );
    }
    for (let i = 0; i < 12; i += 1)
      p.add(
        ball(8, 6),
        0x55636f,
        [
          12.4 + (i % 4) * 0.9,
          7.2 - (i % 3) * 0.5 - (i % 4) * 0.35,
          ((i * 7) % 5) * 0.8 - 1.6,
        ],
        [0.24, 0.24, 0.24]
      );
    const body = this.mesh(p);
    const tail = new Group();
    const flukes = new Painter().add(
      ball(20, 12),
      back,
      [-1.6, 0.5, 0],
      [3.6, 1, 1.1]
    );
    for (const s of [-1, 1])
      flukes.add(
        ball(20, 10),
        back,
        [-5, 1.1, s * 3],
        [1.7, 0.36, 3.7],
        [0, s * 0.55, 0]
      );
    tail.add(this.mesh(flukes));
    tail.position.set(-14.6, 5.3, 0);
    // Her spout: a fountain of drops.
    const drops: Mesh[] = [];
    for (let i = 0; i < 22; i += 1) {
      const d = this.glow(0xe9fbff, 0.5, [9, 9, 0]);
      drops.push(d);
    }
    const all = new Group();
    all.add(body, tail, ...drops);
    // Side on, so the whole of her is there to see.
    all.rotation.y = 0.35;
    root.add(all);
    return {
      root,
      move(t, awake) {
        const lively = awake >= 0 ? 1 : 0.25;
        tail.rotation.z = lively * 0.38 * Math.sin(t * (awake >= 0 ? 4 : 1.4));
        body.position.y = 0.16 * Math.sin(t * 1.1);
        // Asleep she puffs a little every few seconds, so she can be found.
        const strong = awake >= 0 && awake < 5 ? 1 : t % 7 < 1.4 ? 0.3 : 0;
        drops.forEach((d, i) => {
          const u = (t * 0.75 + i / drops.length) % 1;
          const a = i * 2.4;
          const out = (1.2 + (i % 5) * 0.55) * strong;
          d.visible = strong > 0;
          d.position.set(
            9 + Math.cos(a) * out * u * 2.4,
            9.2 + strong * (30 * u - 25 * u * u) * (0.8 + (i % 3) * 0.12),
            Math.sin(a) * out * u * 2.4
          );
          d.scale.setScalar((0.35 + 0.5 * u) * (0.4 + 0.6 * strong));
        });
      },
    };
  }

  private squid(): Creature {
    const root = new Group();
    const red = 0xa83a3e;
    const p = new Painter()
      .add(
        new LatheGeometry(
          [
            [0, 13],
            [0.8, 12],
            [2, 9],
            [2.9, 5],
            [2.8, 1.5],
            [2.2, 0],
            [0, 0],
          ].map(([x, y]) => new Vector2(x, y)),
          26
        ),
        red,
        [0, 5, -1.5],
        [1, 1, 1],
        [-0.5, 0, 0]
      )
      .add(ball(), 0xc2595a, [0, 4, 0], [2.4, 2.1, 2.2]);
    for (const s of [-1, 1])
      p.add(
        ball(16, 8),
        0xb84649,
        [s * 2.8, 14.6, -6.4],
        [2.6, 3.4, 0.35],
        [-0.5, 0, s * -0.5]
      );
    this.eye(p, [-2, 4.4, 1.3], 1.25);
    this.eye(p, [2, 4.4, 1.3], 1.25);
    const body = this.mesh(p);
    root.add(body);
    const arms: Mesh[] = [];
    for (let i = 0; i < 10; i += 1) {
      const isLong = i === 2 || i === 7;
      const l = isLong ? 1.75 : 1;
      const q = new Painter().add(
        limb(
          [
            [0, 3, 1],
            [0, 1.6, 3.4],
            [0.4, 0.6, 6.5 * l],
            [0.9, 0.9, 9 * l],
            [0, 2.6, 10.4 * l],
          ],
          0.75,
          isLong ? 0.24 : 0.12,
          20
        ),
        i % 2 ? red : 0xb84a4b
      );
      if (isLong)
        q.add(ball(12, 8), 0xd98a80, [0, 2.8, 10.6 * l], [0.9, 1.7, 0.6]);
      const arm = this.mesh(q);
      arm.rotation.y = ((i - 4.5) / 9) * 2.9;
      arms.push(arm);
      root.add(arm);
    }
    root.scale.setScalar(1.25);
    return {
      root,
      move(t, awake) {
        const k = awake >= 0 ? 1 : 0.22;
        arms.forEach((a, i) => {
          a.rotation.x =
            k * (-0.3 + 0.28 * Math.sin(t * (1 + k * 1.6) + i * 1.3));
        });
        body.rotation.z = 0.05 * Math.sin(t * 1.4);
      },
    };
  }

  private submarine(): Creature {
    const root = new Group();
    const y = 0xf2b51d;
    const p = new Painter()
      .add(ball(40, 24), y, [0, 5.4, 0], [10.5, 4.3, 4.3])
      .add(
        new CylinderGeometry(1.9, 2.3, 3.4, 24),
        y,
        [-0.6, 10.2, 0],
        [1.5, 1, 1]
      )
      .add(
        new TorusGeometry(4.35, 0.28, 8, 40),
        0xb97f10,
        [2.5, 5.4, 0],
        [0.96, 0.96, 1],
        [0, Math.PI / 2, 0]
      )
      .add(
        new TorusGeometry(4.1, 0.28, 8, 40),
        0xb97f10,
        [-3.6, 5.4, 0],
        [0.96, 0.96, 1],
        [0, Math.PI / 2, 0]
      );
    for (const s of [-1, 1]) {
      p.add(
        new CylinderGeometry(0.55, 0.55, 15, 12),
        0x33383d,
        [0, 0.7, s * 2.9],
        [1, 1, 1],
        [0, 0, Math.PI / 2]
      );
      for (const x of [-4, 4])
        p.add(new CylinderGeometry(0.3, 0.3, 2.4, 8), 0x33383d, [
          x,
          1.7,
          s * 2.7,
        ]);
      for (const x of [-4.4, 0, 4.4]) {
        const z = s * 4.3 * Math.sqrt(1 - (x / 10.5) ** 2);
        p.add(
          new TorusGeometry(1.05, 0.26, 8, 24),
          0x8a5f0c,
          [x, 6, z],
          [1, 1, 1],
          [0, x * s * 0.045, 0]
        );
      }
    }
    p.add(new CylinderGeometry(0.24, 0.24, 4, 8), 0x40464c, [-0.6, 13.6, 0]);
    p.add(
      new CylinderGeometry(0.34, 0.34, 1.5, 10),
      0x40464c,
      [-0.2, 15.6, 0],
      [1, 1, 1],
      [0, 0, Math.PI / 2]
    );
    root.add(this.mesh(p, this.skin));
    const glass: Mesh[] = [];
    for (const s of [-1, 1])
      for (const x of [-4.4, 0, 4.4]) {
        const w = this.glow(0x16323c, 0.95, [
          x,
          6,
          s * 4.2 * Math.sqrt(1 - (x / 10.5) ** 2),
        ]);
        w.scale.z = 0.3;
        glass.push(w);
      }
    const lamps = [-1, 1].map((s) =>
      this.glow(0x6b6248, 0.75, [9.4, 3.4, s * 1.7])
    );
    const fan = new Painter();
    for (let i = 0; i < 4; i += 1)
      fan.add(
        ball(12, 8),
        0xa07a3a,
        [
          0,
          Math.cos((i * Math.PI) / 2) * 1.6,
          Math.sin((i * Math.PI) / 2) * 1.6,
        ],
        [0.2, 1.5, 0.7],
        [(i * Math.PI) / 2, 0.5, 0]
      );
    const prop = this.mesh(fan, this.metal);
    prop.position.set(-11, 5.4, 0);
    root.add(...glass, ...lamps, prop);
    const spin = new Group();
    spin.add(...root.children);
    spin.rotation.set(0.12, -0.45, 0);
    root.add(spin);
    const on = new Color(0xfff2b8);
    const off = new Color(0x16323c);
    return {
      root,
      move(t, awake) {
        const lit = awake >= 0 && (awake > 1.2 || Math.sin(awake * 30) > 0);
        for (const m of [...glass, ...lamps])
          (m.material as MeshBasicMaterial).color.copy(lit ? on : off);
        if (awake >= 0) prop.rotation.x = t * 9;
        spin.position.y =
          awake >= 0 ? 0.25 * Math.sin(t * 9) * Math.exp(-awake) : 0;
      },
    };
  }

  private chest(): Creature {
    const root = new Group();
    const wood = 0x6b4224;
    const p = new Painter().add(new BoxGeometry(8, 4, 5), wood, [0, 2, 0]);
    for (const x of [-3.2, 0, 3.2])
      p.add(new BoxGeometry(0.7, 4.1, 5.2), 0x8d7a3f, [x, 2, 0]);
    p.add(new BoxGeometry(7.4, 0.3, 4.4), 0x1d120a, [0, 3.95, 0]);
    root.add(this.mesh(p, this.dull));
    const gold = new Painter();
    for (let i = 0; i < 60; i += 1) {
      const a = i * 2.4;
      const r = Math.sqrt(i / 60);
      gold.add(
        new CylinderGeometry(0.55, 0.55, 0.16, 12),
        i % 9 === 4 ? 0xd9dfe6 : 0xf0c033,
        [
          Math.cos(a) * r * 3.3,
          4 + 1.2 * (1 - r) + 0.1 * (i % 3),
          Math.sin(a) * r * 1.8,
        ],
        [1, 1, 1],
        [Math.sin(i * 3) * 0.7, 0, Math.cos(i * 5) * 0.7]
      );
    }
    for (let i = 0; i < 7; i += 1)
      gold.add(
        new CylinderGeometry(0.55, 0.55, 0.16, 12),
        0xf0c033,
        [i * 1.3 - 4, 0.25, 3.4 + (i % 3) * 0.9],
        [1, 1, 1],
        [0.1 * i, 0, 0.12]
      );
    const coins = this.mesh(gold, this.metal);
    const lid = new Group();
    const top = new Painter().add(
      new CylinderGeometry(2.5, 2.5, 8, 24, 1, false, 0, Math.PI),
      wood,
      [0, 0, 2.5],
      [1, 1, 1],
      [0, 0, Math.PI / 2]
    );
    for (const x of [-3.2, 0, 3.2])
      top.add(
        new TorusGeometry(2.52, 0.2, 6, 20, Math.PI),
        0x8d7a3f,
        [x, 0, 2.5],
        [1, 1, 1.6],
        [0, Math.PI / 2, 0]
      );
    top.add(new BoxGeometry(1.2, 1.5, 0.5), 0xc9a43c, [0, -0.2, 5.1]);
    lid.add(this.mesh(top, this.dull));
    lid.position.set(0, 4, -2.5);
    const crab = this.littleCrab();
    crab.position.set(0, 5, 0.4);
    root.add(coins, lid, crab);
    root.scale.setScalar(1.15);
    return {
      root,
      move(t, awake) {
        const u = Math.min(1, Math.max(0, awake) * 1.6);
        const open =
          awake < 0 ? 0.05 : u * (1 + 0.25 * Math.sin(u * 6) * (1 - u));
        lid.rotation.x = -1.9 * open;
        coins.visible = awake >= 0;
        crab.visible = awake > 0.4;
        crab.position.y =
          5 +
          1.4 *
            Math.abs(Math.sin(t * 5)) *
            Math.exp(-Math.max(0, awake - 0.4) * 0.5);
        crab.position.x = Math.sin(t * 2);
      },
    };
  }

  private littleCrab(): Mesh {
    const p = new Painter().add(
      ball(16, 10),
      0xd8432a,
      [0, 0.7, 0],
      [1.3, 0.7, 0.95]
    );
    for (const s of [-1, 1]) {
      this.eye(p, [s * 0.4, 1.7, 0.6], 0.28);
      p.add(
        limb(
          [
            [s * 1.1, 0.7, 0.5],
            [s * 1.9, 1.1, 1],
            [s * 1.7, 1.9, 1.3],
          ],
          0.2,
          0.24,
          8,
          6
        ),
        0xc53a24
      );
      p.add(ball(10, 8), 0xe35a3a, [s * 1.65, 2.2, 1.35], [0.5, 0.6, 0.36]);
      for (let i = 0; i < 3; i += 1)
        p.add(
          limb(
            [
              [s * 1, 0.6, -0.4 + i * 0.35],
              [s * 1.9, 1, -0.7 + i * 0.5],
              [s * 2.3, 0, -0.9 + i * 0.6],
            ],
            0.16,
            0.06,
            8,
            5
          ),
          0xc53a24
        );
    }
    return this.mesh(p);
  }

  private smoker(): Creature {
    const root = new Group();
    const p = new Painter();
    const stack = (x: number, z: number, h: number, r: number, c: number) => {
      const g = new CylinderGeometry(r * 0.5, r * 1.5, h, 16, 14, true);
      const at = g.getAttribute("position");
      for (let k = 0; k < at.count; k += 1) {
        const y = at.getY(k);
        const f =
          1 + 0.24 * Math.sin(y * 1.5 + x) * Math.sin(k * 2.1 + y * 0.4);
        at.setXYZ(
          k,
          at.getX(k) * f + 0.4 * Math.sin(y * 0.4 + x),
          y,
          at.getZ(k) * f
        );
      }
      g.computeVertexNormals();
      p.add(g, c, [x, h / 2, z]);
      p.add(
        new TorusGeometry(r * 0.5, 0.35, 6, 16),
        0xb0622c,
        [x + 0.4 * Math.sin(h * 0.2 + x), h, z],
        [1, 1, 1],
        [Math.PI / 2, 0, 0]
      );
    };
    stack(0, 0, 17, 3, 0x4a3f3a);
    stack(-5, 1.6, 11, 2.3, 0x5a4a40);
    stack(4.6, 2, 8.5, 2, 0x53443c);
    // Tube worms.
    for (let i = 0; i < 26; i += 1) {
      const a = i * 2.4;
      const x = Math.cos(a) * (4.6 + (i % 5) * 0.8);
      const z = 3 + Math.abs(Math.sin(a)) * (2.6 + (i % 3));
      const h = 1.6 + (i % 4) * 0.7;
      p.add(new CylinderGeometry(0.2, 0.24, h, 7), 0xf0ece0, [x, h / 2, z]);
      p.add(ball(8, 6), 0xc92a2a, [x, h + 0.35, z], [0.32, 0.62, 0.32]);
    }
    root.add(this.mesh(p, this.dull));
    const smoke = new MeshStandardMaterial({
      color: 0x1d1a1a,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      roughness: 1,
    });
    const g = ball(12, 8);
    this.bin.add(smoke);
    this.bin.add(g);
    const puffs: Mesh[] = [];
    for (let i = 0; i < 24; i += 1) {
      const m = new Mesh(g, smoke);
      puffs.push(m);
      root.add(m);
    }
    const from = [
      [0, 17, 0],
      [-5, 11, 1.6],
      [4.6, 8.5, 2],
    ];
    return {
      root,
      move(t, awake) {
        const k = awake >= 0 && awake < 4 ? 1.8 : 1;
        puffs.forEach((m, i) => {
          const [x, y, z] = from[i % 3];
          const u = (t * 0.22 * k + i / puffs.length) % 1;
          m.position.set(
            x + Math.sin(i + u * 3) * 1.6 * u + 4 * u * u,
            y + 15 * u * k,
            z + Math.cos(i * 2 + u * 2) * u
          );
          m.scale.setScalar(0.7 + 2.9 * u * (1 - u * 0.4));
          m.visible = u < 0.94;
        });
      },
    };
  }

  private angler(): Creature {
    const root = new Group();
    const dark = 0x3b2f3a;
    const p = new Painter()
      .add(ball(30, 22), dark, [0, 4.2, -0.6], [3.7, 3.5, 4.2])
      .add(ball(24, 12), 0x120a10, [0, 3.2, 2.2], [2.9, 1.7, 1.8])
      .add(
        limb(
          [
            [-3, 3.8, 2.2],
            [-2, 2, 3.8],
            [0, 1.4, 4.4],
            [2, 2, 3.8],
            [3, 3.8, 2.2],
          ],
          0.42,
          0.42,
          20
        ),
        0x53404e
      );
    for (let i = 0; i < 11; i += 1) {
      const u = (i / 10) * 2 - 1;
      const z = 4.35 - 1.7 * u * u;
      p.add(
        new ConeGeometry(0.17, 1.5 + (i % 3) * 0.45, 6),
        0xf2ecd8,
        [u * 2.7, 2.35 + u * u * 1.2, z],
        [1, 1, 1],
        [-0.1, 0, u * -0.15]
      );
      if (i % 2)
        p.add(
          new ConeGeometry(0.15, 1.3, 6),
          0xf2ecd8,
          [u * 2.5, 4.8 - u * u * 0.5, z - 0.6],
          [1, 1, 1],
          [Math.PI + 0.2, 0, 0]
        );
    }
    for (const s of [-1, 1]) {
      this.eye(p, [s * 1.9, 6.1, 2], 0.72, 0xbfe6d8);
      p.add(
        ball(14, 8),
        0x5a4756,
        [s * 4, 3.6, -1],
        [1.7, 1.3, 0.25],
        [0, s * 0.7, s * 0.4]
      );
    }
    p.add(ball(16, 10), 0x5a4756, [0, 4.2, -5.6], [0.3, 2.3, 1.8]);
    root.add(this.mesh(p));
    const rod = new Group();
    rod.add(
      this.mesh(
        new Painter().add(
          limb(
            [
              [0, 0, 0],
              [0, 3, 0.8],
              [0, 4, 3],
              [0, 2.8, 4.6],
            ],
            0.2,
            0.12,
            14
          ),
          dark
        )
      )
    );
    const bulb = this.glow(0xb8fff0, 0.75, [0, 2.4, 4.7]);
    rod.add(bulb);
    rod.position.set(0, 7.2, 0.8);
    root.add(rod);
    root.scale.setScalar(1.05);
    return {
      root,
      move(t, awake) {
        rod.rotation.x = 0.12 * Math.sin(t * 2.2);
        bulb.scale.setScalar(
          0.62 +
            (awake >= 0 ? 0.42 : 0.14) *
              (0.5 + 0.5 * Math.sin(t * (awake >= 0 ? 7 : 2)))
        );
      },
    };
  }

  private crab(): Creature {
    const root = new Group();
    const shell = 0xc8552d;
    const p = new Painter()
      .add(ball(24, 16), shell, [0, 6, 0], [2.6, 1.7, 2.9])
      .add(ball(), 0xe8a878, [0, 5.5, 0.3], [2.3, 1.2, 2.6]);
    for (let i = 0; i < 16; i += 1) {
      const a = i * 2.4;
      const r = Math.sqrt(i / 16) * 2.1;
      p.add(new ConeGeometry(0.2, 0.6, 5), 0xe07a48, [
        Math.cos(a) * r,
        7.7 - r * r * 0.17,
        Math.sin(a) * r,
      ]);
    }
    this.eye(p, [-0.7, 6.8, 2.6], 0.5);
    this.eye(p, [0.7, 6.8, 2.6], 0.5);
    root.add(this.mesh(p));
    const legs: { m: Mesh; s: number; i: number }[] = [];
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i += 1) {
        const isArm = i === 0;
        const q = new Painter();
        if (isArm)
          q.add(
            limb(
              [
                [0, 0, 0],
                [s * 3, 1.8, 2],
                [s * 6, 0.4, 4.4],
              ],
              0.45,
              0.4,
              14
            ),
            shell
          )
            .add(
              ball(12, 8),
              0xf0d9b8,
              [s * 6.6, 0.2, 5.2],
              [0.7, 0.6, 1.4],
              [0, s * 0.4, 0]
            )
            .add(
              new ConeGeometry(0.34, 2.2, 7),
              0xf0d9b8,
              [s * 7, 0.6, 6.7],
              [1, 1, 1],
              [1.4, 0, 0]
            );
        else {
          const z = 1.6 - i * 1.5;
          q.add(
            limb(
              [
                [0, 0, 0],
                [s * 4, 3.4, z],
                [s * 8.6, 1, z * 1.7],
                [s * 10.2, -5.8, z * 2.1],
              ],
              0.46,
              0.13,
              20
            ),
            i % 2 ? shell : 0xd9693a
          );
        }
        const m = this.mesh(q);
        m.position.set(s * 1.9, 5.8, 1.2 - i * 0.6);
        legs.push({ m, s, i });
        root.add(m);
      }
    return {
      root,
      move(t, awake) {
        const k = awake >= 0 ? 1 : 0.12;
        root.children[0].position.y = k * 0.7 * Math.abs(Math.sin(t * 5));
        for (const { m, s, i } of legs) {
          m.position.y = 5.8 + root.children[0].position.y * (i ? 0.3 : 1);
          m.rotation.z = i
            ? k * 0.13 * Math.sin(t * 5 + i * 1.6 + s)
            : s * k * 0.55 * (0.5 + 0.5 * Math.sin(t * 5 + s));
        }
        root.children[0].rotation.z = k * 0.1 * Math.sin(t * 5);
      },
    };
  }

  private tooth(): Creature {
    const root = new Group();
    const s = new Shape();
    s.moveTo(-3.6, 0);
    s.quadraticCurveTo(-2.6, 5.5, 0, 9);
    s.quadraticCurveTo(2.6, 5.5, 3.6, 0);
    s.quadraticCurveTo(0, 1.6, -3.6, 0);
    const r = new Shape();
    r.moveTo(-3.8, 0.2);
    r.quadraticCurveTo(-4.4, -2.6, -2.9, -3.2);
    r.quadraticCurveTo(-1.2, -1.2, 0, -1);
    r.quadraticCurveTo(1.2, -1.2, 2.9, -3.2);
    r.quadraticCurveTo(4.4, -2.6, 3.8, 0.2);
    r.quadraticCurveTo(0, 1.8, -3.8, 0.2);
    const o = {
      depth: 0.7,
      bevelEnabled: true,
      bevelSize: 0.45,
      bevelThickness: 0.55,
      bevelSegments: 5,
      curveSegments: 18,
    };
    const m = this.mesh(
      new Painter()
        .add(new ExtrudeGeometry(s, o), 0x8f8a7c, [0, 0, -0.35])
        .add(
          new ExtrudeGeometry(r, { ...o, depth: 1.1 }),
          0x4c3d30,
          [0, 0, -0.55]
        )
    );
    m.position.y = 3.2;
    root.add(m);
    return {
      root,
      move(t, awake) {
        m.rotation.set(-0.3, awake >= 0 ? t * 1.4 : 0.2, awake >= 0 ? 0 : 0.35);
        m.position.y = awake >= 0 ? 4.6 + 0.3 * Math.sin(t * 2) : 1.6;
      },
    };
  }

  private cable(): Creature {
    const root = new Group();
    const points: At[] = [
      [-26, -0.4, -5],
      [-15, 0.7, 1],
      [-6, 0.9, 1.6],
      [0, 1.5, 0],
      [7, 0.9, -1.4],
      [16, 0.7, 1.6],
      [27, -0.4, -4],
    ];
    const p = new Painter().add(limb(points, 0.95, 0.95, 70, 12), 0x24282d);
    const curve = new CatmullRomCurve3(points.map(v));
    for (let i = 1; i < 14; i += 1) {
      const c = curve.getPointAt(i / 14);
      const d = curve.getTangentAt(i / 14);
      p.add(
        new TorusGeometry(1.02, 0.2, 6, 18),
        0xe0b52c,
        [c.x, c.y, c.z],
        [1, 1, 1],
        [0, Math.atan2(d.x, d.z), 0]
      );
    }
    root.add(this.mesh(p, this.dull));
    const bits = Array.from({ length: 9 }, (_, i) =>
      this.glow(i % 2 ? 0x7be0ff : 0xffe27b, 0.55, [0, 0, 0])
    );
    root.add(...bits);
    const c = new Vector3();
    return {
      root,
      move(t, awake) {
        bits.forEach((b, i) => {
          b.visible = awake >= 0;
          curve.getPointAt((t * 0.3 + i / 9) % 1, c);
          b.position.set(c.x, c.y + 1.2, c.z);
        });
      },
    };
  }

  private anchor(): Creature {
    const root = new Group();
    const iron = 0x5a4a42;
    const p = new Painter()
      .add(new CylinderGeometry(0.9, 1.3, 17, 14), iron, [0, 9.5, 0])
      .add(new TorusGeometry(1.9, 0.5, 10, 26), iron, [0, 19.6, 0])
      .add(
        new CylinderGeometry(0.7, 0.7, 11, 12),
        0x6a4b2c,
        [0, 16.2, 0],
        [1, 1, 1],
        [Math.PI / 2, 0, 0]
      )
      .add(
        limb(
          [
            [-8.6, 7, 0],
            [-6.6, 2.8, 0],
            [0, 0.8, 0],
            [6.6, 2.8, 0],
            [8.6, 7, 0],
          ],
          1.15,
          1.15,
          30,
          12
        ),
        iron
      );
    for (const s of [-1, 1])
      p.add(
        new ConeGeometry(2.3, 4.6, 4),
        iron,
        [s * 8.8, 8, 0],
        [1, 1, 0.4],
        [0, 0, s * -0.3]
      );
    for (let i = 0; i < 12; i += 1)
      p.add(
        new TorusGeometry(1.15, 0.36, 8, 18),
        0x4a3f3a,
        [1 + i * 1.9, Math.max(0.6, 19 - i * 3.2), 1.5 + i * 0.7],
        [1, 1.35, 1],
        [i % 2 ? 1.4 : 0.2, 0.4, 1.1]
      );
    for (let i = 0; i < 20; i += 1)
      p.add(
        ball(8, 5),
        i % 2 ? 0xb9a88f : 0x7d8a4a,
        [Math.sin(i * 3) * 1.1, 3 + ((i * 0.77) % 13), Math.cos(i * 3) * 1.1],
        [0.34, 0.34, 0.3]
      );
    const m = this.mesh(p, this.dull);
    root.add(m);
    return {
      root,
      move(t, awake) {
        // Leaning, its point in the mud.
        m.rotation.z =
          0.32 +
          (awake >= 0
            ? 0.12 * Math.sin(awake * 7) * Math.exp(-awake * 1.1)
            : 0);
        m.position.y = -1.6;
      },
    };
  }

  private clam(): Creature {
    const root = new Group();
    const half = (color: number) => {
      const g = ball(48, 14);
      const at = g.getAttribute("position");
      for (let k = 0; k < at.count; k += 1) {
        const a = Math.atan2(at.getX(k), at.getZ(k));
        const r = Math.hypot(at.getX(k), at.getZ(k));
        const f = 1 + 0.1 * Math.cos(a * 9) * r;
        at.setXYZ(
          k,
          at.getX(k) * f,
          Math.max(0, at.getY(k)) + 0.12 * Math.cos(a * 9) * r * r,
          at.getZ(k) * f
        );
      }
      g.computeVertexNormals();
      return new Painter().add(g, color, [0, 0, 4], [5.4, 2.7, 4.2]);
    };
    const low = this.mesh(half(0xa59a86), this.dull);
    low.rotation.z = Math.PI;
    low.position.y = 2.6;
    const inside = new Painter()
      .add(ball(24, 10), 0x2f7f8f, [0, 0, 4], [4.7, 0.7, 3.6])
      .add(ball(24, 10), 0x7c4aa0, [0, 0.35, 4], [3.6, 0.6, 2.7]);
    const flesh = this.mesh(inside);
    flesh.position.y = 2.6;
    const lid = this.mesh(half(0xb8ad97), this.dull);
    lid.position.y = 2.8;
    const pearl = this.mesh(
      new Painter().add(ball(24, 18), 0xfdf6ee, [0, 0, 0], [1.35, 1.35, 1.35])
    );
    pearl.position.set(0, 4.2, 5);
    root.add(low, flesh, lid, pearl);
    return {
      root,
      move(t, awake) {
        const peek = 0.05 + 0.05 * Math.max(0, Math.sin(t * 0.8));
        const u = Math.min(1, Math.max(0, awake) * 1.4);
        lid.rotation.x = -(awake < 0 ? peek : peek + u * 1.05);
        pearl.visible = awake >= 0;
        pearl.position.y = 4 + u * (0.7 + 0.25 * Math.sin(t * 3));
      },
    };
  }

  private temple(): Creature {
    const root = new Group();
    const stone = 0xb8b09c;
    const p = new Painter()
      .add(new BoxGeometry(25, 1.4, 13), stone, [0, 0.4, 0])
      .add(new BoxGeometry(22.5, 1.3, 11), 0xc4bca8, [0, 1.6, 0]);
    const column = (x: number, z: number, h: number) => {
      const g = new CylinderGeometry(0.95, 1.15, h, 20, 1);
      const at = g.getAttribute("position");
      for (let k = 0; k < at.count; k += 1) {
        const f = k % 2 ? 0.88 : 1.04;
        at.setX(k, at.getX(k) * f);
        at.setZ(k, at.getZ(k) * f);
      }
      g.computeVertexNormals();
      p.add(g, stone, [x, 2.2 + h / 2, z]);
      p.add(new BoxGeometry(2.8, 0.7, 2.8), 0xc9c1ad, [x, 2.4, z]);
    };
    [-9, -4.5, 0, 4.5, 9].forEach((x, i) => {
      const h = [12, 12, 12, 5.5, 8][i];
      column(x, 4, h);
      column(x, -4, i === 3 ? 12 : 12);
      if (h === 12)
        p.add(new BoxGeometry(2.9, 0.8, 2.9), 0xc9c1ad, [x, 14.6, 4]);
      p.add(new BoxGeometry(2.9, 0.8, 2.9), 0xc9c1ad, [x, 14.6, -4]);
    });
    p.add(new BoxGeometry(12, 1.7, 3), stone, [-4.4, 15.8, 4]);
    p.add(new BoxGeometry(21.5, 1.7, 3), stone, [0, 15.8, -4]);
    const gable = new Shape();
    gable.moveTo(-10.6, 0);
    gable.lineTo(10.6, 0);
    gable.lineTo(0, 4.6);
    p.add(
      new ExtrudeGeometry(gable, { depth: 1.6, bevelEnabled: false }),
      0xc4bca8,
      [0, 16.6, -4.8]
    );
    // Fallen: a drum of a column and a corner of the roof.
    p.add(
      new CylinderGeometry(1.05, 1.05, 5, 18),
      stone,
      [6.5, 1.1, 8.4],
      [1, 1, 1],
      [0, 0.4, Math.PI / 2]
    );
    p.add(
      new BoxGeometry(5, 1.6, 3),
      stone,
      [12.6, 0.8, 7],
      [1, 1, 1],
      [0.2, 0.7, 0.35]
    );
    for (let i = 0; i < 26; i += 1)
      p.add(
        ball(8, 5),
        [0x5f7a3a, 0xa8553f, 0x4a6b4a][i % 3],
        [Math.sin(i * 5) * 10.8, i % 2 ? 2.4 : 1.2, 5.6 + (i % 4) * 0.35],
        [0.8, 0.45, 0.6]
      );
    const m = this.mesh(p, this.dull);
    m.rotation.z = 0.04;
    root.add(m);
    const fish = Array.from({ length: 5 }, (_, i) => {
      const q = new Painter()
        .add(
          ball(14, 10),
          i % 2 ? 0xf08a24 : 0x2f7fd0,
          [0, 0, 0],
          [1.2, 0.75, 0.35]
        )
        .add(
          new ConeGeometry(0.7, 1.1, 4),
          i % 2 ? 0xf6b04a : 0x5fa8ea,
          [-1.5, 0, 0],
          [1, 1, 0.3],
          [0, 0, -Math.PI / 2]
        );
      return this.mesh(q);
    });
    root.add(...fish);
    return {
      root,
      move(t, awake) {
        // The fish that live there, hopping about a wet floor.
        fish.forEach((f, i) => {
          const hop = Math.abs(Math.sin(t * (awake >= 0 ? 5 : 2.6) + i * 1.9));
          f.position.set(
            -7 + i * 3.4 + Math.sin(t * 0.5 + i) * 1.2,
            2.9 + hop * (awake >= 0 ? 4 : 1.2),
            1 + (i % 3)
          );
          f.rotation.z = Math.cos(t * 5 + i * 1.9) * 0.5;
        });
      },
    };
  }

  private bottle(): Creature {
    const root = new Group();
    const g = new LatheGeometry(
      [
        [0, 0],
        [2, 0],
        [2.2, 0.4],
        [2.2, 6],
        [1.9, 7],
        [0.85, 8.4],
        [0.8, 10.6],
        [1.05, 10.8],
        [1.05, 11.3],
        [0.75, 11.4],
      ].map(([x, y]) => new Vector2(x, y)),
      28
    );
    const glass = new MeshStandardMaterial({
      color: 0x4fa37c,
      roughness: 0.06,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.bin.add(g);
    this.bin.add(glass);
    const b = new Group();
    const shell = new Mesh(g, glass);
    shell.renderOrder = 1;
    const note = this.mesh(
      new Painter()
        .add(new CylinderGeometry(1.05, 1.05, 5.4, 18), 0xf1e2ba, [0, 3.6, 0])
        .add(
          new TorusGeometry(1.08, 0.16, 6, 20),
          0xb3282d,
          [0, 3.6, 0],
          [1, 1, 1],
          [Math.PI / 2, 0, 0]
        )
        .add(new CylinderGeometry(0.72, 0.62, 1.7, 14), 0xa87b4a, [0, 11.3, 0]),
      this.dull
    );
    b.add(note, shell);
    root.add(b);
    return {
      root,
      move(t, awake) {
        if (awake < 0) {
          b.rotation.set(0, 0.5, 1.22);
          b.position.set(4, 1.6, 0);
        } else {
          b.rotation.set(0.1, t * 1.2, 0.12 * Math.sin(t * 2));
          b.position.set(0, 1 + 0.3 * Math.sin(t * 2), 0);
        }
      },
    };
  }

  private sock(): Creature {
    const root = new Group();
    const p = new Painter().add(
      limb(
        [
          [-2.6, 11.5, 0],
          [-2.5, 7.5, 0],
          [-1.6, 3.4, 0],
          [1.5, 1.9, 0],
          [5.6, 1.9, 0],
        ],
        2.05,
        1.85,
        40,
        20
      ),
      0xd9d4cc
    );
    p.add(ball(20, 14), 0xc4423a, [6.1, 1.95, 0], [2.1, 1.9, 1.9]);
    p.add(ball(20, 14), 0xc4423a, [-2, 2.5, 0], [2, 2, 1.95]);
    [10.9, 9.5, 8.1].forEach((y, i) =>
      p.add(
        new TorusGeometry(2.06, 0.42, 8, 28),
        i === 1 ? 0x2f5f9e : 0xc4423a,
        [-2.56, y, 0],
        [1, 1, 1],
        [Math.PI / 2, 0, 0]
      )
    );
    const m = this.mesh(p, this.dull);
    root.add(m);
    return {
      root,
      move(t, awake) {
        m.rotation.set(0, 0, awake >= 0 ? 0.08 * Math.sin(t * 9) : 0);
        m.position.y = awake >= 0 ? 0.9 * Math.abs(Math.sin(t * 4.5)) : -0.4;
      },
    };
  }

  private soap(): Creature {
    const root = new Group();
    const g = ball(36, 24);
    const at = g.getAttribute("position");
    const sq = (x: number) => Math.sign(x) * Math.abs(x) ** 0.55;
    for (let k = 0; k < at.count; k += 1)
      at.setXYZ(k, sq(at.getX(k)), sq(at.getY(k)), sq(at.getZ(k)));
    g.computeVertexNormals();
    const p = new Painter()
      .add(g, 0xf0a3b4, [0, 2, 0], [6, 2, 3.7])
      .add(
        new TorusGeometry(2.4, 0.2, 8, 40),
        0xd77f95,
        [0, 3.95, 0],
        [1.6, 1, 0.6],
        [Math.PI / 2, 0, 0]
      );
    const m = this.mesh(p);
    const suds = Array.from({ length: 16 }, (_, i) => {
      const b = this.glow(0xffffff, 1, [
        Math.cos(i * 2.4) * (4 + (i % 4)),
        0.4,
        Math.sin(i * 2.4) * (3 + (i % 3)),
      ]);
      const mat = b.material as MeshBasicMaterial;
      mat.transparent = true;
      mat.opacity = 0.65;
      return b;
    });
    root.add(m, ...suds);
    return {
      root,
      move(t, awake) {
        m.position.x =
          awake >= 0 ? 5 * Math.sin(awake * 3.4) * Math.exp(-awake * 0.45) : 0;
        m.rotation.y =
          awake >= 0 ? Math.sin(awake * 5) * 0.6 * Math.exp(-awake * 0.4) : 0.2;
        suds.forEach((b, i) => {
          const u = (t * 0.25 + i / 16) % 1;
          b.scale.setScalar(0.3 + (i % 4) * 0.25);
          b.position.y = awake >= 0 ? 0.4 + 9 * u : 0.4;
        });
      },
    };
  }

  private golden(): Creature {
    const root = new Group();
    const g = duckGeometry("fine");
    const m = new MeshStandardMaterial({
      color: 0xffc02e,
      metalness: 0.9,
      roughness: 0.2,
    });
    this.bin.add(g);
    this.bin.add(m);
    const duck = new Mesh(g, m);
    duck.castShadow = true;
    duck.scale.setScalar(1.5);
    root.add(duck);
    return {
      root,
      move(t, awake) {
        duck.rotation.y = awake >= 0 ? t * 2 : -0.9;
        duck.position.y =
          1.2 + (awake >= 0 ? 1.5 * Math.abs(Math.sin(t * 4)) : 0);
      },
    };
  }

  /** A puddle, `r` across, for whoever needs one. */
  puddle(r: number): Object3D {
    const g = new RingGeometry(0.01, r * 1.15, 48, 6).rotateX(-Math.PI / 2);
    const m = new MeshStandardMaterial({
      color: 0x1f6f7a,
      roughness: 0.05,
      metalness: 0.1,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    });
    this.bin.add(g);
    this.bin.add(m);
    // Its edge wanders in and out over the sand, and fades. (Each size is its
    // own program: the size is written into it.)
    m.customProgramCacheKey = () => `puddle-${r}`;
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vPud;")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvPud = position.xz;"
        );
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vPud;")
        .replace(
          "#include <color_fragment>",
          `{
  float a = atan(vPud.y, vPud.x);
  float edge = ${r.toFixed(2)} * (0.93 + 0.07 * sin(a * 3.0 + 1.0) + 0.05 * sin(a * 7.0) + 0.03 * sin(a * 13.0));
  float in01 = clamp((edge - length(vPud)) / ${(r * 0.45).toFixed(2)}, 0.0, 1.0);
  diffuseColor.rgb = mix(vec3(0.10, 0.17, 0.13), vec3(0.01, 0.13, 0.17), in01);
  diffuseColor.a = smoothstep(0.0, 0.05, in01) * mix(0.5, 0.88, in01);
}`
        );
    };
    const mesh = new Mesh(g, m);
    mesh.renderOrder = 1;
    mesh.receiveShadow = true;
    return mesh;
  }
}
