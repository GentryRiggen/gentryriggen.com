import {
  CatmullRomCurve3,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Euler,
  TubeGeometry,
  Vector3,
  type Object3D,
} from "three";
import {
  NECK,
  type Goat,
  type GoatWorld,
  type Yeti,
} from "@/lib/tides-out/lands/goat/herd";
import { liftAt, liftYaw } from "@/lib/tides-out/lands/goat/place";
import { END } from "@/lib/tides-out/lands/goat/avalanche";
import { clamp, fbm, smooth, turnTo } from "@/lib/tides-out/math";
import type { Session } from "@/lib/tides-out/session";
import { Shoal } from "../../crowd";
import { ball, hoop } from "../../models/kit";
import { fun } from "../../toys/bits";
import { plainGnome } from "../gear";
import type { Extra, LandExtra, LandModel } from "../types";
import * as A from "./animals";
import { clod } from "./props";
import { PLACE } from "./sky";

const E = new Euler();
const Q = new Quaternion();
const G = new Quaternion();
const L = new Quaternion();
const V = new Vector3();
type Part = A.GoatPart;
const PARTS: readonly Part[] = ["body", "leg", "head", "jaw"];

/** Everything on the mountain that chews, shouts, or falls down it. */
export class GoatView implements LandExtra {
  private readonly w: GoatWorld;
  private readonly bin: { dispose(): void }[] = [];
  private readonly moves: ((dt: number, t: number, s: Session) => void)[] = [];

  constructor(private readonly o: Extra) {
    this.w = o.world as GoatWorld;
    PLACE.uPlace.value = o.world.arches.length > 0 ? 1 : 0;
    this.herd();
    if (this.w.yeti) this.him(this.w.yeti);
    if (this.w.rings) this.rings();
    if (o.world.arches.length > 0) this.lift();
    if (o.world.movers.some((m) => m.id === "nightcap")) this.avalanche();
  }
  private keep<X extends { dispose(): void }>(x: X): X {
    this.bin.push(x);
    return x;
  }
  private model(id: string, make: () => LandModel): LandModel {
    return this.o.stock.get(`goat-own-${id}`, make) as LandModel;
  }
  private shoal(id: string, make: () => LandModel, n: number): Shoal {
    const q = new Shoal(this.model(id, make).body, this.o.stock.dull, n).into(
      this.o.into
    );
    q.mesh.receiveShadow = true;
    this.keep(q.mesh);
    return q;
  }
  private mesh(id: string, make: () => LandModel, into: Object3D): Mesh {
    const m = new Mesh(this.model(id, make).body, this.o.stock.dull);
    m.castShadow = m.receiveShadow = true;
    into.add(m);
    return m;
  }

  // ----------------------------------------------------------------- goats

  private herd(): void {
    const { goats } = this.w;
    const lots = [0, 1, 2].map((coat) => {
      const n = goats.filter((g) => g.coat === coat).length;
      if (!n) return null;
      const make = (p: Part) =>
        this.shoal(
          `${p}-${coat}`,
          A.goatPart(p, coat),
          p === "leg" ? n * 4 : n
        );
      return Object.fromEntries(PARTS.map((p) => [p, make(p)])) as Record<
        Part,
        Shoal
      >;
    });
    const straw = this.shoal("straw", A.straw, goats.length);
    const rider = goats.some((g) => g.isHer)
      ? this.shoal("rider", plainGnome, 1)
      : null;
    // Where each is looking.
    const looks = goats.map(() => 0);
    this.moves.push((dt, t, s) => {
      for (const lot of lots) if (lot) for (const p of PARTS) lot[p].start();
      straw.start();
      rider?.start();
      goats.forEach((g, i) => {
        const lot = lots[g.coat];
        if (!lot || g.isHidden) return;
        looks[i] = this.goat(g, i, lot, straw, looks[i], dt, t, s);
        if (g.isHer && rider) {
          V.set(-0.4, 4.6, 0).multiplyScalar(g.size).applyQuaternion(G);
          rider.putAs(
            g.x + V.x,
            g.y + V.y,
            g.z + V.z,
            G,
            0.62 * g.size,
            0.62 * g.size,
            0.62 * g.size
          );
        }
      });
      for (const lot of lots) if (lot) for (const p of PARTS) lot[p].done();
      straw.done();
      rider?.done();
    });
  }

  private goat(
    g: Goat,
    i: number,
    lot: Record<Part, Shoal>,
    straw: Shoal,
    was: number,
    dt: number,
    t: number,
    { drive: d }: Session
  ): number {
    const k = g.size;
    const up = k * (g.up ?? 1);
    const run = g.run;
    const cross = g.cross ?? 0;
    const isSat = g.pose === "sit";
    const isOne = g.pose === "leg";
    if (g.q) G.fromArray(g.q as unknown as number[]);
    else
      G.setFromEuler(
        E.set(
          g.roll ?? 0,
          -g.yaw,
          (g.pitch ?? 0) + (isSat ? 1.22 : isOne ? 0.1 : 0),
          "YXZ"
        )
      );
    const at = (x: number, y: number, z: number) =>
      V.set(x * k, y * up, z * k).applyQuaternion(G);
    // Sat, it is its behind that is on the seat.
    const foot = isSat ? 1.5 * k : 0;
    const hop = run === undefined ? 0 : 0.32 * Math.abs(Math.sin(run)) * k;
    const [ox, oy, oz] = [g.x, g.y + foot + hop, g.z];
    const put = (m: Shoal, x: number, y: number, z: number, q: Quaternion) => {
      at(x, y, z);
      m.putAs(ox + V.x, oy + V.y, oz + V.z, q, k, up, k);
    };
    put(lot.body, isSat ? 1.6 : 0, isSat ? -1.6 : 0, 0, G);

    // Legs: trotting, folded, stiff, or all on one.
    [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ].forEach(([fx, fz], n) => {
      let swing = 0;
      let out = 0;
      let x = fx * A.LEG.x;
      let z = fz * A.LEG.z;
      if (run !== undefined)
        swing = 0.75 * Math.sin(run + (n === 0 || n === 3 ? 0 : Math.PI));
      if (isSat) {
        x += 1.6;
        swing = fx > 0 ? 0.5 + 0.12 * Math.sin(t * 1.7 + i + n) : 1.3;
      }
      if (isOne) {
        if (n === 0) {
          x = 0;
          z = 0;
        } else {
          swing = fx * 1.05;
          out = fz * 0.5;
        }
      }
      if (cross > 0 && run === undefined && n === 0)
        swing = 0.5 * cross * Math.abs(Math.sin(t * 9));
      Q.setFromEuler(E.set(-out, 0, swing, "YXZ"));
      L.copy(G).multiply(Q);
      put(lot.leg, x, A.LEG.y - (isSat ? 1.6 : 0), z, L);
    });

    // The head follows her round. Nothing else does.
    const to = Math.atan2(d.z - g.z, d.x - g.x);
    const far = Math.hypot(d.x - g.x, d.z - g.z);
    const want =
      g.isStiff || g.q || far > 130
        ? 0
        : clamp(turnTo(g.yaw, to), -1.45, 1.45) * (1 - cross);
    const look = was + (want - was) * (1 - Math.exp(-dt * 2.6));
    const tilt = isSat ? -1.15 : 0;
    const down = -0.95 * cross;
    Q.setFromEuler(
      E.set(0, -look, tilt + down + 0.04 * Math.sin(t * 0.8 + i), "YXZ")
    );
    L.copy(G).multiply(Q);
    const nx = NECK.x + (isSat ? 1.6 : 0);
    const ny = NECK.y - (isSat ? 1.6 : 0);
    put(lot.head, nx, ny, 0, L);
    // Round and round, in no hurry; it stops to think.
    const beat = t * 5.4 + i * 1.9;
    const isAt =
      g.isStiff && !g.isHer
        ? 0
        : smooth(-0.55, -0.25, Math.sin(t * 0.43 + i * 2.2));
    const side = 0.15 * Math.sin(beat) * isAt;
    const drop = 0.13 * (0.5 - 0.5 * Math.cos(beat)) * isAt;
    V.set(0, -drop, side).multiplyScalar(k).applyQuaternion(L);
    const [jx, jy, jz] = [V.x, V.y, V.z];
    at(nx, ny, 0);
    const [hx, hy, hz] = [ox + V.x + jx, oy + V.y + jy, oz + V.z + jz];
    lot.jaw.putAs(hx, hy, hz, L, k, up, k);
    if (i % 3 === 0 && !g.isHer) straw.putAs(hx, hy, hz, L, k, up, k);
    return look;
  }

  // ------------------------------------------------------------------- him

  private him(y: Yeti): void {
    const root = new Group();
    const top = new Group();
    this.o.into.add(root);
    root.add(top);
    this.mesh("yeti-body", A.yetiBody, top);
    const mouth = this.mesh("yeti-mouth", A.yetiMouth, top);
    mouth.position.set(
      ...(A.YETI.mouth as unknown as [number, number, number])
    );
    const limbs = [-1, 1].map((side) => {
      const arm = this.mesh("yeti-arm", A.yetiArm, top);
      arm.position.set(0, A.YETI.shoulder, side * 4.9);
      const leg = this.mesh("yeti-leg", A.yetiLeg, root);
      leg.position.set(0, A.YETI.hip, side * 2.7);
      return { side, arm, leg };
    });
    this.moves.push((_dt, t) => {
      const step = Math.sin(y.run);
      const calm = Math.max(y.puffed, y.give);
      const hop = Math.abs(step) * 1.2 * (1 - calm);
      root.position.set(y.x, y.y + hop, y.z);
      root.rotation.set(0, -y.yaw, 0);
      const pant = y.puffed * Math.sin(t * 13);
      top.rotation.z =
        -0.14 * (1 - calm) - 0.42 * y.puffed * (1 - y.give) + 0.03 * pant;
      top.rotation.x = 0.07 * step * (1 - calm);
      top.position.set(0.5 * y.puffed, -1.2 * y.puffed, 0);
      top.scale.setScalar(1 + 0.02 * pant);
      const open = Math.max(
        0.22,
        1.25 * Math.sin(Math.min(1, y.roar * 1.6) * 1.57),
        y.puffed * (0.6 + 0.3 * Math.sin(t * 13))
      );
      mouth.scale.set(1, open, 1 - 0.18 * open);
      for (const { side, arm, leg } of limbs) {
        leg.rotation.z = 0.85 * step * side * (1 - calm);
        const wave = Math.sin(t * 9 + side) * 0.22 * (1 - calm);
        if (side > 0) {
          // The one with the flag in: up, then out.
          arm.rotation.z =
            2.75 * (1 - y.give) * (1 - 0.3 * y.puffed) + 1.45 * y.give;
          arm.rotation.x = -0.2 + wave * 0.6;
        } else {
          arm.rotation.z = (2.5 + wave * 2) * (1 - calm) + 0.45 * calm;
          arm.rotation.x = 0.35 * (1 - calm) - 0.1;
        }
      }
    });
  }

  // ----------------------------------------------------------------- rings

  private rings(): void {
    const rings = this.w.rings!;
    const g = this.keep(hoop(1, 0.085, 44, 7).rotateY(Math.PI / 2));
    const m = this.keep(
      new MeshBasicMaterial({
        color: 0x2f7fe0,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    const all = rings.map(() => {
      const o = new Mesh(g, m);
      o.renderOrder = 6;
      this.o.into.add(o);
      return o;
    });
    this.moves.push(() => {
      rings.forEach((r, i) => {
        all[i].visible = r.isOn;
        all[i].position.set(r.x, r.y, r.z);
        all[i].scale.setScalar(r.size);
      });
    });
  }

  // ------------------------------------------------------------------ lift

  private lift(): void {
    for (const side of [-4, 4]) {
      const line = new CatmullRomCurve3(
        Array.from({ length: 13 }, (_, i) => {
          const p = liftAt(i / 12);
          return new Vector3(
            p.x - Math.sin(liftYaw) * side,
            p.y,
            p.z + Math.cos(liftYaw) * side
          );
        })
      );
      const g = this.keep(new TubeGeometry(line, 30, 0.2, 5));
      const rope = new Mesh(
        g,
        this.keep(new MeshStandardMaterial({ color: 0x20242c, roughness: 0.6 }))
      );
      rope.castShadow = true;
      this.o.into.add(rope);
    }
  }

  // ------------------------------------------------------------- avalanche

  /** A heap of snow, with a face. It was having such a nice dream. */
  private avalanche(): void {
    const { stock, into } = this.o;
    const w = this.w;
    const root = new Group();
    into.add(root);
    const X0 = -92;
    const X1 = 20;
    const half = 47;
    const g = new PlaneGeometry(X1 - X0, half * 2, 38, 34).rotateX(
      -Math.PI / 2
    );
    const at = g.getAttribute("position");
    for (let i = 0; i < at.count; i += 1) {
      const x = at.getX(i) + (X0 + X1) / 2;
      const z = at.getZ(i);
      const side = Math.sqrt(Math.max(0, 1 - (z / half) ** 2));
      const nose = X1 - 15 * (1 - side) - 5 * fbm(z / 9 + 3, 2);
      const front = Math.sqrt(
        Math.max(0, 1 - Math.max(0, (x - nose + 16) / 16) ** 2)
      );
      const back = smooth(X0, -34, x);
      const y =
        front *
        back *
        (0.35 + 0.65 * side) *
        (0.86 + 0.32 * fbm(x / 13, z / 13));
      at.setXYZ(i, Math.min(x, nose), y - 0.06, z);
    }
    g.computeVertexNormals();
    this.keep(g);
    const heap = new Mesh(
      g,
      this.keep(new MeshStandardMaterial({ color: 0xf3f8ff, roughness: 0.9 }))
    );
    heap.castShadow = heap.receiveShadow = true;
    root.add(heap);

    // Its face: brows, eyes and a mouth, dug into the front.
    const face = new Group();
    root.add(face);
    const eyes = [-1, 1].map((z) => {
      const eye = new Group();
      eye.position.set(0, 0.2, z * 8.2);
      face.add(eye);
      const white = this.mesh(
        "ava-eye",
        fun(
          (s) => {
            s.add(ball(16, 11), 0xfffdf6, [0, 0, 0], [1.7, 3.4, 3.2]);
            s.add(ball(10, 8), 0x1a2030, [1.4, -0.2, 0], [0.6, 1.4, 1.2]);
          },
          {},
          true
        ),
        eye
      );
      const lid = this.mesh(
        "ava-lid",
        fun(
          (s) =>
            s.add(
              hoop(2.9, 0.52, 16, 6, Math.PI)
                .rotateX(Math.PI)
                .rotateY(Math.PI / 2),
              0x4a6284
            ),
          {},
          true
        ),
        eye
      );
      const brow = this.mesh(
        "ava-brow",
        fun(
          (s) => s.add(ball(12, 8), 0xdfeafa, [0.8, 0, 0], [2.6, 1.7, 4.8]),
          {},
          true
        ),
        eye
      );
      return { z, white, lid, brow };
    });
    const mouth = this.mesh(
      "ava-mouth",
      fun(
        (s) => {
          s.add(ball(18, 11), 0x27405f, [0, 0, 0], [1.5, 1, 1]);
          s.add(ball(12, 8), 0x101a2a, [0.5, 0, 0], [1.3, 0.8, 0.86]);
        },
        {},
        true
      ),
      face
    );

    const N = 96;
    const clods = new Shoal(this.model("clod", clod).body, stock.dull, N).into(
      into
    );
    clods.mesh.receiveShadow = true;
    this.keep(clods.mesh);

    let high = 15;
    this.moves.push((_dt, t, s) => {
      const { n } = s.land!;
      const nap = smooth(0, 1, n.nap ?? 0);
      const isUp = !!n.wakeT && !nap;
      const wake = smooth(0, 0.35, n.wakeT ?? 0);
      const lie = n.lie ?? 0;
      const isRide = !!n.onT && !nap;
      const isEnd = isRide && s.drive.x > END - 60;
      const breath = Math.sin(t * 2.1);
      if (n.hx === undefined) return;
      const { hx: x, hz: z } = n;
      const want = isRide
        ? // It sets her down, so it goes down with her.
          isEnd
          ? Math.min(13.5, n.lift + 1.2)
          : 13.5
        : isUp
          ? 27
          : (nap || 1) * 16.5 + breath;
      high += (want - high) * (isEnd ? 0.4 : isUp ? 0.12 : 1);
      const y = w.ground(x, z);
      const yaw = isRide ? 0 : n.hyaw;
      const dx =
        ((w.ground(x + 12, z) - w.ground(x - 40, z)) / 52) * Math.cos(yaw);
      root.position.set(x, y - 0.8, z);
      root.rotation.set(0, -yaw, Math.atan(dx), "YXZ");
      heap.scale.set(isRide ? 1 : 0.62, high, isUp ? 0.95 : 0.56);
      // The face looks down the hill at whoever that was.
      face.visible = !isRide;
      const nose = X1 * heap.scale.x;
      face.position.set(nose - 5.2, high * (isRide ? 0.5 : 0.52), 0);
      face.rotation.z = 0.32;
      const open = isRide || nap ? 0 : wake;
      for (const e of eyes) {
        e.white.visible = open > 0.05;
        e.white.scale.set(1.2, 1.35 * Math.max(0.05, open), 1.35);
        e.white.position.x = 1.2;
        e.lid.visible = open <= 0.05;
        e.brow.position.set(
          1.6,
          3.6 + 0.5 * open + 0.3 * breath * (1 - open),
          0
        );
        // Cross, now.
        e.brow.rotation.x = e.z * (0.2 - 0.75 * open);
      }
      const yawn = isUp && !isRide ? 1 : 0;
      mouth.position.set(1.6, -6.2 - 1.5 * yawn, 0);
      mouth.scale.set(
        1,
        0.9 +
          0.35 * breath * (1 - yawn) +
          yawn * (3.4 + 0.7 * Math.sin(t * 21)),
        1.5 + 4.6 * yawn
      );

      clods.start();
      if (isUp)
        for (let i = 0; i < N; i += 1) {
          // Over the top, down the front, and under.
          const u =
            (((t * (0.9 + 0.5 * ((i * 0.37) % 1)) + i * 0.618) % 1) + 1) % 1;
          const across = ((i * 0.7548) % 1) * 2 - 1;
          const a = u * Math.PI * 0.62;
          const wide = half * heap.scale.z * 0.94;
          const bow = 1 - across * across * 0.55;
          const out = nose - 13 + 17 * Math.sin(a) * bow - 9 * across * across;
          const h = high * Math.cos(a) * (0.45 + 0.55 * bow);
          const live = (1 - lie) * Math.sin(Math.min(1, u * 5) * 1.57);
          const size = (1.5 + 3 * ((i * 0.271) % 1)) * live;
          if (size < 0.1) continue;
          // Not through the middle of its face.
          if (!isRide && Math.abs(across) < 0.42 && u > 0.12) continue;
          const px = x + out;
          const pz = z + across * wide;
          clods.put(
            px,
            w.ground(px, pz) + Math.max(0.3, h) - 0.5,
            pz,
            i,
            size,
            -t * 6 - i,
            i
          );
        }
      clods.done();
    });
  }

  update(dt: number, t: number, s: Session): void {
    for (const go of this.moves) go(dt, t, s);
  }
  dispose(): void {
    for (const x of this.bin) x.dispose();
  }
}
