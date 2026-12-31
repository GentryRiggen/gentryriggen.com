import {
  BoxGeometry,
  CanvasTexture,
  DoubleSide,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
} from "three";
import { BOX, CHUTE, OUTSIDE } from "@/lib/tides-out/lands/fair/claw";
import {
  BUILT,
  LANDING,
  LOW,
  lowY,
  railY,
  TRACK,
} from "@/lib/tides-out/lands/fair/coaster";
import { GATE, RINK } from "@/lib/tides-out/lands/fair/dodge";
import { HALL } from "@/lib/tides-out/lands/fair/ghosts";
import {
  HUB,
  RING_EDGE,
  RINGS,
  ringsHigh,
} from "@/lib/tides-out/lands/fair/rings";
import type {
  ClawShow,
  CoasterShow,
  DodgeShow,
  GhostShow,
  RingsShow,
  WheelShow,
} from "@/lib/tides-out/lands/fair/shows";
import { WHEEL, wheelLean } from "@/lib/tides-out/lands/fair/wheel";
import { TURN } from "@/lib/tides-out/math";
import type { Session } from "@/lib/tides-out/session";
import { Shoal } from "../../crowd";
import {
  ball,
  BRASS,
  CHROME,
  crisp,
  drum,
  GOLD,
  hoop,
  lathe,
  type Sculpt,
} from "../../models/kit";
import { fun, rounded, slab as flat, soft, starShape } from "../../toys/bits";
import { painted, plainGnome } from "../gear";
import {
  CREAM,
  dodgem,
  floss,
  PINK,
  PLUM,
  RED,
  stall,
  stripes,
  SUN,
  TEAL,
} from "./models";
import { Bulbs, HUES } from "./night";
import { bigWheel, clawCable, clawFinger, clawHead, wheelFeet } from "./rides";
import type { Stage } from "./stage";

/** The levels' own scenery, one set of it each. */

const { warm, white, pink, teal, gold, green } = HUES;
type Run<K> = (show: K, t: number, dt: number, s: Session) => void;

/** A picture, painted here, laid or stood up somewhere. */
function board(
  stage: Stage,
  w: number,
  h: number,
  map: CanvasTexture,
  look: { rough?: number; glow?: number } = {}
): Mesh {
  stage.keep(map);
  const m = stage.keep(
    new MeshStandardMaterial({
      map,
      roughness: look.rough ?? 0.5,
      emissive: look.glow ? 0xffffff : 0,
      emissiveMap: look.glow ? map : null,
      emissiveIntensity: look.glow ?? 0,
    })
  );
  const mesh = new Mesh(stage.keep(new PlaneGeometry(w, h)), m);
  mesh.receiveShadow = true;
  stage.o.into.add(mesh);
  return mesh;
}
function star(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.beginPath();
  starShape(r, 0.46).forEach(([u, v], i) =>
    i ? c.lineTo(x + u, y - v) : c.moveTo(x + u, y - v)
  );
  c.closePath();
  c.fill();
}

// ------------------------------------------------- 1. What goes around

export function ringsSet(stage: Stage): Run<RingsShow> {
  const root = stage.pair();
  const hues = [
    [0xc8323a, CREAM],
    [0x178a90, 0xf2c14a],
    [0x7a3cb0, 0xf5a3c4],
  ] as const;
  const discs = RINGS.map((k, i) => {
    const p = root.pair(false);
    const [a, b] = hues[i];
    // Exactly the ground's own rise at each edge.
    const line: [number, number][] = [];
    for (let j = 0; j <= 12; j += 1) {
      const r = k.from + 0.5 + ((k.to - k.from - 1) * j) / 12;
      line.push([r, ringsHigh(r) + 0.16]);
    }
    line.reverse();
    const n = 10 + i * 5;
    p.model({
      body: fun(
        (s) => {
          s.add(crisp(lathe(line, 120)), (c, x, _y, z) => {
            const r = Math.hypot(x, z);
            const u = Math.atan2(z, x) / TURN + 1;
            const rim = Math.min(r - k.from, k.to - r);
            c.set(rim < 1.9 ? SUN : Math.floor(u * n * 2) % 2 ? a : b);
          });
          for (let j = 0; j < n; j += 1) {
            const u = ((j * 2 + 0.5) / (n * 2)) * TURN;
            const r = (k.from + k.to) / 2;
            s.add(
              flat(starShape(3.1, 0.48), 0.16, 0.02),
              j % 2 ? SUN : CREAM,
              [Math.cos(u) * r, ringsHigh(r) + 0.3, Math.sin(u) * r],
              1,
              [0, -u, Math.PI / 2]
            );
          }
        },
        { grain: 0.03, cell: 3, shade: [0.9, 0.9, 0.9] }
      )().body,
    });
    const l = new Bulbs();
    l.ring(
      24 + i * 14,
      k.to - 1,
      [0, ringsHigh(k.to - 1) + 0.55, 0],
      [warm, white],
      0.62,
      6
    );
    p.bulbs(l);
    return p;
  });
  // Poles come round with their horses, till there are no horses.
  const poles = [
    { ring: 1, at: 41 },
    { ring: 2, at: 62 },
  ].map(({ ring, at }) => {
    const n = stage.o.world.movers.filter((o) => o.n === ring);
    const p = root.pair(false);
    p.model(
      fun((s, glow) => {
        for (const o of n) {
          const a = o.v ?? 0;
          s.add(drum(0.36, 0.36, 17, 9), GOLD, [
            Math.cos(a) * at,
            8.5 + ringsHigh(at),
            Math.sin(a) * at,
          ]);
          glow.add(
            ball(10, 8),
            0xffd890,
            [Math.cos(a) * at, 17.4 + ringsHigh(at), Math.sin(a) * at],
            0.85
          );
        }
      })()
    );
    return { p, ring };
  });
  root.pair(false).model(
    fun((s, glow) => {
      const y = ringsHigh(0);
      s.add(
        crisp(
          lathe(
            [
              [HUB + 0.4, y - 0.6],
              [HUB, y + 0.5],
              [0, y + 0.5],
            ],
            48
          )
        ),
        stripes(8, SUN, RED)
      );
      s.add(flat(starShape(8, 0.5), 0.3, 0.05), CREAM, [0, y + 0.62, 0], 1, [
        0,
        0,
        Math.PI / 2,
      ]);
      for (let i = 0; i < 16; i += 1) {
        const a = (i / 16) * TURN;
        glow.add(
          ball(6, 5),
          i % 2 ? 0xffc870 : 0xff70b0,
          [Math.cos(a) * 10.8, y + 0.8, Math.sin(a) * 10.8],
          0.45
        );
      }
    })()
  );
  fence(stage, RING_EDGE + 7, 22);
  stage.pools([
    [0, 0.3, 0, 124, 0xff9a50],
    ...stage.o.world.things.map((o) => [o.x, 0, o.z, 30, 0xff70a8] as const),
  ]);
  return (show) => {
    discs.forEach((p, i) => p.each((o) => (o.rotation.y = -show.turns[i])));
    for (const { p, ring } of poles)
      p.each((o) => (o.rotation.y = -show.turns[ring]));
  };
}

/** Lamps in a ring, with bulbs strung from each to the next, and flags. */
function fence(stage: Stage, r: number, n: number) {
  const root = stage.pair();
  root.model(
    fun(
      (s, glow) => {
        for (let i = 0; i < n; i += 1) {
          // Between two of them is where she starts.
          const a = ((i + 0.5) / n) * TURN;
          const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
          s.add(drum(0.7, 0.5, 20, 9), 0x4b3a80, [x, 10, z]);
          s.add(drum(1.6, 1.3, 1.4, 10), 0x34285e, [x, 0.7, z]);
          glow.add(ball(12, 9), 0xffd8a0, [x, 21, z], 1.15);
          const b = ((i + 1.5) / n) * TURN;
          for (let k = 1; k < 6; k += 1) {
            const u = k / 6;
            const at = [
              x + (Math.cos(b) * r - x) * u,
              8.2 - 6 * u * (1 - u),
              z + (Math.sin(b) * r - z) * u,
            ] as [number, number, number];
            s.add(
              flat(
                [
                  [-1.7, 1.4],
                  [1.7, 1.4],
                  [0, -2],
                ],
                0.16,
                0.02
              ),
              [RED, SUN, TEAL, PINK, CREAM][k - 1],
              at,
              1,
              [0, -(a + b) / 2, 0]
            );
          }
        }
      },
      { cell: 3, shade: [0.9, 0.9, 0.9] }
    )()
  );
  const b = new Bulbs();
  for (let i = 0; i < n; i += 1) {
    const [p, q] = [((i + 0.5) / n) * TURN, ((i + 1.5) / n) * TURN];
    b.swag(
      [Math.cos(p) * r, 20, Math.sin(p) * r],
      [Math.cos(q) * r, 20, Math.sin(q) * r],
      5,
      [warm, pink, warm, teal],
      2.6,
      0.62
    );
  }
  root.bulbs(b);
}

// ------------------------------------------------- 2. Dodgems, from above

export function dodgeSet(stage: Stage): Run<DodgeShow> {
  const { x: X, z: Z } = RINK;
  const root = stage.pair(false);
  const floor = board(
    stage,
    X * 2,
    Z * 2,
    painted(1584, 1008, (c) => {
      const [w, h] = [1584, 1008];
      c.fillStyle = "#2b2450";
      c.fillRect(0, 0, w, h);
      // Steel plates, not two the same.
      for (let i = 0; i < 12; i += 1)
        for (let j = 0; j < 8; j += 1) {
          const k = (i * 7 + j * 13) % 5;
          c.fillStyle = ["#332a5e", "#2f2758", "#382e66", "#2c2452", "#352c60"][
            k
          ];
          c.fillRect((i * w) / 12 + 2, (j * h) / 8 + 2, w / 12 - 4, h / 8 - 4);
          c.fillStyle = "#1c1738";
          for (const [u, v] of [
            [12, 12],
            [w / 12 - 12, 12],
            [12, h / 8 - 12],
            [w / 12 - 12, h / 8 - 12],
          ]) {
            c.beginPath();
            c.arc((i * w) / 12 + u, (j * h) / 8 + v, 3, 0, TURN);
            c.fill();
          }
        }
      c.lineWidth = 26;
      c.strokeStyle = "#e0457f";
      c.beginPath();
      c.ellipse(w / 2, h / 2, w * 0.36, h * 0.34, 0, 0, TURN);
      c.stroke();
      c.lineWidth = 8;
      c.strokeStyle = "#ffc02a";
      c.beginPath();
      c.ellipse(w / 2, h / 2, w * 0.335, h * 0.302, 0, 0, TURN);
      c.stroke();
      c.fillStyle = "#ffc02a";
      star(c, w / 2, h / 2, 170);
      c.fillStyle = "#e0457f";
      star(c, w / 2, h / 2, 118);
      // Years of skids.
      c.lineCap = "round";
      for (let i = 0; i < 46; i += 1) {
        const a = i * 2.4;
        const [x, y] = [
          w * (0.5 + 0.42 * Math.cos(a * 1.7)),
          h * (0.5 + 0.42 * Math.sin(a)),
        ];
        c.strokeStyle = `rgba(12,8,24,${0.16 + 0.12 * ((i * 3) % 4) * 0.4})`;
        c.lineWidth = 9;
        c.beginPath();
        c.arc(x, y, 50 + ((i * 37) % 90), a, a + 0.9);
        c.stroke();
      }
      // Out this way.
      c.fillStyle = "#fff0d8";
      for (let i = 0; i < 3; i += 1) {
        const x = w - 210 + i * 58;
        c.beginPath();
        c.moveTo(x, h / 2 - 62);
        c.lineTo(x + 30, h / 2 - 62);
        c.lineTo(x + 72, h / 2);
        c.lineTo(x + 30, h / 2 + 62);
        c.lineTo(x, h / 2 + 62);
        c.lineTo(x + 42, h / 2);
        c.fill();
      }
    }),
    { rough: 0.34 }
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.02;
  stage.tarmac(420, 320, 0, -0.6, 0);
  root.model(
    fun(
      (s, glow) => {
        // A fat rubber wall, then a kerb with lamps on.
        const side = (x: number, z: number, long: number, isX: boolean) => {
          const at = (h: number): [number, number, number] => [x, h, z];
          const turn: [number, number, number] = [0, isX ? 0 : Math.PI / 2, 0];
          s.add(soft(long, 3.2, 2.6, 0.9), 0x191624, at(1.6), 1, turn);
          s.add(soft(long, 0.9, 3, 0.3), PINK, at(3.4), 1, turn);
          s.add(
            soft(long + 1, 1.4, 5.4, 0.5),
            PLUM,
            [
              x + (isX ? 0 : Math.sign(x) * 3.6),
              1,
              z + (isX ? Math.sign(z) * 3.6 : 0),
            ],
            1,
            turn
          );
        };
        side(0, -Z - 1, X * 2 + 5, true);
        side(0, Z + 1, X * 2 + 5, true);
        side(-X - 1, 0, Z * 2 + 4, false);
        for (const k of [-1, 1])
          side(X + 1, k * (GATE + (Z - GATE) / 2 + 0.6), Z - GATE, false);
        // The road out, and a kerb each side of it.
        s.add(soft(44, 0.5, GATE * 2, 0.2), 0x3a3060, [X + 22, -0.24, 0]);
        for (let i = 0; i < 5; i += 1)
          s.add(soft(1.8, 0.1, GATE * 2 - 3, 0.04), i % 2 ? CREAM : SUN, [
            X + 8 + i * 8,
            0.04,
            0,
          ]);
        for (const k of [-1, 1])
          s.add(soft(44, 1.6, 1.8, 0.5), SUN, [X + 23, 0.8, k * (GATE + 0.4)]);
        for (const [x, z] of [
          [-X - 2, -Z - 2],
          [X + 2, -Z - 2],
          [-X - 2, Z + 2],
          [X + 2, Z + 2],
          [X + 2, -GATE - 1],
          [X + 2, GATE + 1],
        ]) {
          s.add(crisp(drum(3.2, 2.9, 6, 20)), SUN, [x, 3, z]);
          s.add(crisp(drum(2.4, 2.4, 0.6, 20)), RED, [x, 6.2, z]);
          glow.add(ball(12, 8), 0xffe0a0, [x, 6.8, z], [1.6, 1, 1.6]);
        }
      },
      { cell: 1.2 }
    )()
  );
  // Whoever is waiting for a go.
  const queue = new Shoal(
    stage.stock.get("fair-gnome", plainGnome).body,
    stage.stock.satin,
    24
  ).into(root.real);
  stage.keep(queue.mesh);
  const b = new Bulbs();
  for (const k of [-1, 1]) {
    b.swag(
      [-X, 4.3, k * (Z + 1)],
      [X, 4.3, k * (Z + 1)],
      0,
      [warm, pink, white],
      3.4,
      0.7,
      7
    );
    b.swag(
      [-X - 1, 4.3, 0],
      [-X - 1, 4.3, k * Z],
      0,
      [warm, teal, white],
      3.4,
      0.7,
      7
    );
    b.swag(
      [X + 1, 4.3, k * GATE],
      [X + 1, 4.3, k * Z],
      0,
      [warm, teal, white],
      3.4,
      0.7,
      7
    );
    b.swag(
      [X + 3, 2.2, k * (GATE + 0.4)],
      [X + 44, 2.2, k * (GATE + 0.4)],
      0,
      [green, white],
      2.6,
      0.6,
      5
    );
  }
  root.bulbs(b);
  const arm = root.pair().put(X + 1.4, 3.4, -GATE);
  arm.model(
    fun(
      (s, glow) => {
        for (let i = 0; i < 8; i += 1)
          s.add(soft(1.5, 1.5, 2.8, 0.4), i % 2 ? CREAM : RED, [
            0,
            0,
            1.4 + i * 2.72,
          ]);
        glow.add(ball(8, 6), 0xff4030, [0, 1.1, 11], 0.7);
      },
      {},
      true
    )()
  );
  stage.pools([
    [0, 0.05, 0, 96, 0x8a5cff],
    [X + 22, 0.05, 0, 34, 0x40e080],
    [-X, 0.05, 0, 46, 0xff9048],
  ]);
  let up = 0;
  let cheer = 0;
  return (show, t, dt) => {
    up += ((show.isOpen ? 1 : 0) - up) * (1 - Math.exp(-5 * dt));
    cheer = Math.max(show.isOpen ? 1 : 0.25, cheer - dt);
    arm.each((o) => (o.rotation.x = -1.45 * up));
    queue.start();
    for (let i = 0; i < 24; i += 1) {
      const k = i % 2 ? 1 : -1;
      const x = -X + 6 + ((i * 11.3) % (X * 2 - 8));
      queue.put(
        x,
        0.6 + cheer * 1.8 * Math.abs(Math.sin(t * 6 + i * 1.7)),
        k * (Z + 9 + (i % 3) * 3),
        (-k * Math.PI) / 2 + 0.4 * Math.sin(t + i),
        1.15
      );
    }
    queue.done();
  };
}

// ------------------------------------------------- 3. The wheel

export function wheelSet(stage: Stage): Run<WheelShow> {
  const root = stage.pair();
  stage.tarmac(1100, 520, 120, 0, -40);
  const feet = root.pair();
  feet.model(wheelFeet(WHEEL.y, 8.5, 26));
  const hub = root.pair();
  const w = bigWheel(hub, stage, WHEEL.rim, WHEEL.r, WHEEL.n, 6, WHEEL.wide);
  // The rest of the fair, behind: soft and small, so that it stays behind.
  const m = stage.stock.get("fair-stall", stall);
  const back = [stage.stock.satin, stage.stock.glow].map((stuff, i) =>
    new Shoal(i ? m.glow! : m.body, stuff, 12, false).into(root.real)
  );
  for (const q of back) {
    stage.keep(q.mesh);
    q.start();
    for (let i = 0; i < 12; i += 1)
      q.put(
        -170 + i * 52,
        0,
        -58 - (i % 3) * 12,
        Math.PI / 2 + 0.2 * ((i % 3) - 1),
        1.5
      );
    q.done();
  }
  const b = new Bulbs();
  for (let i = 0; i < 14; i += 1) {
    const x = -200 + i * 44;
    b.swag(
      [x, 32, -36],
      [x + 44, 32, -36],
      7,
      [warm, warm, pink, warm, teal],
      2.8,
      0.7
    );
    b.add(x, 32, -36, warm, 1.8);
  }
  root.bulbs(b);
  root.model(
    fun(
      (s) => {
        for (let i = 0; i < 15; i += 1)
          s.add(drum(0.8, 0.5, 32, 8), 0x3f2f6c, [-200 + i * 44, 16, -36]);
        // Barriers along the front of it: low, and well behind her.
        for (let i = 0; i < 44; i += 1) {
          const x = -190 + i * 13;
          s.add(soft(11.4, 3, 0.8, 0.3), i % 2 ? CREAM : RED, [x, 3.4, -16]);
          for (const k of [-4, 4])
            s.add(drum(0.35, 0.35, 4, 6), CHROME, [x + k, 2, -16]);
        }
      },
      { cell: 2 }
    )()
  );
  stage.pools([
    ...Array.from(
      { length: 14 },
      (_, i) => [-200 + i * 44, 0, -30, 34] as const
    ),
    [0, 0, 6, 76, 0xff6aa0],
    [150, 0, 6, 60, 0xff9a50],
  ]);
  return (show, t) => {
    hub.each((o) => {
      o.position.set(show.x, show.y, 0);
      o.rotation.x = wheelLean(show);
    });
    w.turn(show.turn, t);
  };
}

// ------------------------------------------------- 4. The house

export function ghostSet(stage: Stage): Run<GhostShow> {
  const { x: X, z: Z } = HALL;
  const root = stage.pair(false);
  const boards = painted(1024, 640, (c) => {
    for (let i = 0; i < 20; i += 1) {
      const y = i * 32;
      let x = -((i * 137) % 260);
      while (x < 1024) {
        const long = 210 + ((i * 53 + x * 3) % 120);
        const k = Math.abs((i * 31 + Math.round(x)) % 5);
        c.fillStyle = ["#7a4a34", "#6c3f2e", "#84523a", "#744530", "#643a2a"][
          k
        ];
        c.fillRect(x + 1, y + 1, long - 2, 30);
        c.strokeStyle = "rgba(40,16,16,.25)";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(x + 12, y + 12 + (k % 3) * 3);
        c.quadraticCurveTo(x + long / 2, y + 8 + k * 3, x + long - 12, y + 15);
        c.stroke();
        x += long;
      }
    }
    c.fillStyle = "rgba(30,8,24,.35)";
    c.fillRect(0, 0, 1024, 30);
    // A rug: older than any of them.
    c.save();
    c.translate(512, 330);
    for (const [r, hue] of [
      [230, "#4a1f5e"],
      [214, "#d8a03a"],
      [202, "#8a2a56"],
      [150, "#d8a03a"],
      [142, "#4a1f5e"],
      [70, "#d8a03a"],
      [62, "#8a2a56"],
    ] as const) {
      c.fillStyle = hue;
      c.beginPath();
      c.ellipse(0, 0, r * 1.35, r * 0.92, 0, 0, TURN);
      c.fill();
    }
    c.fillStyle = "#e8b850";
    for (let i = 0; i < 18; i += 1) {
      const a = (i / 18) * TURN;
      star(c, Math.cos(a) * 176 * 1.35, Math.sin(a) * 176 * 0.92, 15);
    }
    c.restore();
  });
  const floor = board(stage, X * 2, Z * 2, boards, { rough: 0.42 });
  floor.rotation.x = -Math.PI / 2;
  const H = 34;
  const paper = (w: number) =>
    painted(w * 8, H * 8, (c) => {
      const [W, T] = [w * 8, H * 8];
      for (let x = 0; x < W; x += 48) {
        c.fillStyle = (x / 48) % 2 ? "#4a3a86" : "#40317a";
        c.fillRect(x, 0, 48, T);
        c.fillStyle = "#6a55ae";
        for (let y = 22; y < T - 70; y += 44)
          star(c, x + 24, y + ((x / 48) % 2) * 22, 7);
      }
      c.fillStyle = "#2c1c46";
      c.fillRect(0, T - 62, W, 62);
      c.fillStyle = "#5c3a78";
      for (let x = 6; x < W; x += 48) c.fillRect(x, T - 50, 36, 38);
      c.fillStyle = "#e0a838";
      c.fillRect(0, T - 66, W, 5);
      c.fillRect(0, 0, W, 8);
    });
  const back = board(stage, X * 2, H, paper(X * 2), { rough: 0.8 });
  back.position.set(0, H / 2, -Z);
  for (const k of [-1, 1]) {
    const side = board(stage, Z * 2, H, paper(Z * 2), { rough: 0.8 });
    side.position.set(k * X, H / 2, 0);
    side.rotation.y = (-k * Math.PI) / 2;
  }
  root.model(
    fun(
      (s, glow) => {
        // The house, sawn in half: its thick edge.
        s.add(soft(X * 2 + 6, 3, 3, 0.5), PLUM, [0, H + 0.6, -Z - 0.6]);
        for (const k of [-1, 1]) {
          s.add(soft(3, 3, Z * 2 + 5, 0.5), PLUM, [k * (X + 0.6), H + 0.6, 0]);
          s.add(soft(3, H + 2, 3, 0.5), PLUM, [k * (X + 0.6), H / 2, Z + 0.6]);
        }
        s.add(soft(X * 2 + 6, 4, 3, 0.5), PLUM, [0, -1.7, Z + 1.2]);
        // Windows, with the fair going on without them.
        for (const x of [-44, 0, 44]) {
          s.within([x, 20, -Z + 0.4], [0, -Math.PI / 2, 0], () => {
            s.add(flat(rounded(13, 18, 6), 1, 0.3), CREAM);
            glow.add(flat(rounded(10.6, 15.6, 5), 0.6, 0.05), 0x5a3cc0, [
              x * 0,
              0,
              0,
            ]);
            s.add(soft(0.7, 16, 0.7, 0.2), CREAM, [0.6, 0, 0]);
            s.add(soft(0.7, 0.7, 11, 0.2), CREAM, [0.6, 0, 0]);
          });
          glow.within([x, 20, -Z + 0.8], [0, -Math.PI / 2, 0], () => {
            glow.add(flat(rounded(10.6, 15.6, 5), 0.5, 0.05), 0x3c2a94);
            glow.add(
              ball(12, 8),
              0xffe8b0,
              [0.4, 3.6, x ? 2 : -2],
              [0.1, 1.7, 1.7]
            );
          });
        }
        // Grandmothers, in frames, all of them rather surprised.
        for (const [x, w] of [
          [-22, 0],
          [22, 1],
        ] as const)
          s.within([x, 21, -Z + 0.5], [0, -Math.PI / 2, w ? 0 : 0], () => {
            s.add(flat(rounded(9, 11.4, 1.4), 1, 0.35), GOLD);
            s.add(
              flat(rounded(7, 9.4, 0.8), 0.5, 0.05),
              w ? 0x2a6a6c : 0x7a2a3c,
              [0.4, 0, 0]
            );
            s.add(ball(14, 10), 0xf4f0ff, [0.8, -0.6, 0], [0.35, 3, 2.1]);
            for (const z of [-0.8, 0.8])
              s.add(ball(8, 6), 0x15101c, [1.15, 0.6, z], [0.12, 0.62, 0.4]);
            s.add(ball(8, 6), 0x15101c, [1.15, -1, 0], [0.12, 0.6, 0.45]);
            s.add(ball(10, 8), w ? SUN : PINK, [0.9, 2.6, 0], [0.4, 0.9, 1.6]);
          });
        for (const k of [-1, 1])
          for (const z of [-20, 16]) {
            s.add(ball(10, 8), BRASS, [k * (X - 1), 18, z], [0.8, 1.2, 1.2]);
            s.add(drum(0.4, 0.4, 2.4, 8), CREAM, [k * (X - 3), 20, z]);
            glow.add(
              ball(10, 8),
              0xffc060,
              [k * (X - 3), 22.2, z],
              [0.55, 1.15, 0.55]
            );
          }
      },
      { cell: 1.2, shade: [0.6, 0.55, 0.65] }
    )()
  );
  stage.pools([
    [0, 0.05, 2, 62, 0xc07040],
    [6, 0.05, 4, 26, 0xffa050],
    [-X + 6, 0.05, -20, 32],
    [X - 6, 0.05, -20, 32],
    [-X + 6, 0.05, 16, 32],
    [X - 6, 0.05, 16, 32],
  ]);
  return () => {};
}

// ------------------------------------------------- 5. The claw machine

export function clawSet(stage: Stage): Run<ClawShow> {
  const { x: X, z: Z } = BOX;
  const root = stage.pair(false);
  const T = 44;
  const back = board(
    stage,
    X * 2 + 4,
    T + 4,
    painted(1024, 640, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 640);
      g.addColorStop(0, "#2a1a66");
      g.addColorStop(1, "#a0327c");
      c.fillStyle = g;
      c.fillRect(0, 0, 1024, 640);
      // Rays, and stars.
      c.save();
      c.translate(512, 420);
      for (let i = 0; i < 24; i += 2) {
        c.fillStyle = "rgba(255,190,90,.14)";
        c.beginPath();
        c.moveTo(0, 0);
        c.arc(0, 0, 900, (i / 24) * TURN, ((i + 1) / 24) * TURN);
        c.fill();
      }
      c.restore();
      c.fillStyle = "#ffd860";
      for (let i = 0; i < 26; i += 1)
        star(c, (i * 397) % 1024, (i * 211) % 520, 10 + ((i * 7) % 16));
    }),
    { glow: 0.55 }
  );
  back.position.set(0, T / 2, -Z - 1);
  const tray = board(
    stage,
    X * 2,
    Z * 2 + 6,
    painted(1024, 700, (c) => {
      c.fillStyle = "#58207a";
      c.fillRect(0, 0, 1024, 700);
      for (let i = 0; i < 16; i += 1)
        for (let j = 0; j < 11; j += 1) {
          if ((i + j) % 2) continue;
          c.fillStyle = "#6c2c92";
          c.fillRect(i * 64, j * 64, 64, 64);
        }
    }),
    { rough: 0.3 }
  );
  tray.rotation.x = -Math.PI / 2;
  tray.position.set(0, 0, 3);
  root.model(
    fun(
      (s, glow) => {
        // Its corners, its top, and its front, with a mouth in it.
        for (const x of [-X - 1.6, X + 1.6]) {
          s.add(soft(3.2, T + 6, 3.2, 0.9), PINK, [x, T / 2, Z + 5]);
          s.add(soft(3.2, T + 6, 3.2, 0.9), PINK, [x, T / 2, -Z - 1]);
          glow.add(soft(0.6, T, 0.6, 0.15), 0xff70c0, [x, T / 2, Z + 6.8]);
        }
        s.add(soft(X * 2 + 10, 9, Z * 2 + 14, 1.6), PINK, [0, T + 5, 2]);
        s.add(soft(X * 2 + 11, 1.4, Z * 2 + 15, 0.5), SUN, [0, T + 1, 2]);
        for (const x of [-26, -13, 0, 13, 26])
          glow.add(
            flat(starShape(3, 0.48), 0.5, 0.1).rotateY(-Math.PI / 2),
            x % 2 ? 0xffe060 : 0x40f0e0,
            [x, T + 5.4, Z + 9.4]
          );
        const [F, D] = [26.4, -OUTSIDE];
        // The front, round the flap she comes out of.
        s.add(soft(X * 2 + 8, 2.4, 3.6, 0.7), SUN, [0, -0.6, F]);
        s.add(soft(CHUTE.x - 9 + X + 4, D, 3, 0.6), PINK, [
          (CHUTE.x - 9 - X - 4) / 2,
          -D / 2 - 1,
          F,
        ]);
        s.add(soft(X + 4 - CHUTE.x - 8, D, 3, 0.6), PINK, [
          (X + 4 + CHUTE.x + 8) / 2,
          -D / 2 - 1,
          F,
        ]);
        s.add(soft(17, 3.4, 3, 0.6), PINK, [CHUTE.x - 0.5, -3, F]);
        s.add(soft(17, D, 1, 0.2), 0x1a0c22, [CHUTE.x - 0.5, -D / 2, F - 3]);
        for (let i = 0; i < 9; i += 1)
          s.add(soft(1.7, 4, 0.5, 0.15), i % 2 ? SUN : RED, [
            CHUTE.x - 7.3 + i * 1.72,
            -6,
            F + 0.4,
          ]);
        // Slot, buttons, and a lever somebody has hold of.
        s.add(
          flat(rounded(16, 8, 1.6), 0.8, 0.25).rotateY(-Math.PI / 2),
          0x5a1a4a,
          [-22, -7.5, F + 1.8]
        );
        for (const [x, hue] of [
          [-26, 0x58f078],
          [-22, 0xffc02a],
          [-18, 0xff4030],
        ])
          glow.add(ball(12, 8), hue, [x, -7.5, F + 2.4], [1.4, 1.4, 0.7]);
        s.add(flat(rounded(5, 8, 1), 0.8, 0.25).rotateY(-Math.PI / 2), CHROME, [
          -4,
          -7.5,
          F + 1.8,
        ]);
        s.add(soft(0.6, 4, 0.5, 0.1), 0x1a0c22, [-4, -7, F + 2.4]);
        // The hole prizes go down.
        const [cx, cz] = [CHUTE.x, CHUTE.z];
        s.add(
          crisp(
            lathe(
              [
                [CHUTE.r, 0],
                [CHUTE.r, 4.4],
                [CHUTE.r - 0.6, 5],
                [CHUTE.r - 1.4, 4.4],
                [CHUTE.r - 1.4, 0],
              ],
              36
            )
          ),
          stripes(9, SUN, RED),
          [cx, 0, cz]
        );
        s.add(crisp(drum(CHUTE.r - 1.2, CHUTE.r - 1.2, 0.3, 30)), 0x100818, [
          cx,
          0.6,
          cz,
        ]);
        for (let i = 0; i < 12; i += 1) {
          const a = (i / 12) * TURN;
          glow.add(
            ball(6, 5),
            i % 2 ? 0xffd070 : 0xff80c0,
            [
              cx + Math.cos(a) * (CHUTE.r - 0.7),
              5.1,
              cz + Math.sin(a) * (CHUTE.r - 0.7),
            ],
            0.4
          );
        }
        // Balls to land on, all round the edges.
        const hues = [SUN, TEAL, RED, 0x7a3cc0, 0xff9acb, 0x58a8ff];
        for (let i = 0; i < 74; i += 1) {
          const u = (i / 74) * 2 - 1;
          s.add(
            ball(10, 8),
            hues[(i * 5) % 6],
            [u * X, 0.6 + ((i * 7) % 3) * 0.9, -Z + 0.6 + ((i * 11) % 3) * 0.7],
            1.5 + (i % 3) * 0.3
          );
        }
        for (const k of [-1, 1])
          for (let i = 0; i < 26; i += 1)
            s.add(
              ball(10, 8),
              hues[(i * 5 + 2) % 6],
              [k * (X + 0.2), 0.5 + ((i * 7) % 3) * 0.6, -Z + i * 1.8],
              1.4 + (i % 3) * 0.25
            );
        for (const z of [-Z + 4, Z - 4])
          s.add(soft(X * 2, 1.4, 1.2, 0.3), CHROME, [0, T - 3, z]);
        // What it all stands on.
        s.add(soft(170, 2, 60, 0.6), 0x34285e, [0, OUTSIDE - 1, F + 24]);
        for (let i = -4; i <= 4; i += 1)
          for (const z of [38, 50, 62])
            s.add(
              soft(11, 0.12, 5, 0.05),
              (i + z / 2) % 2 ? 0x4a3a86 : 0x5a4a9a,
              [i * 13 + (z % 8), OUTSIDE + 0.06, z]
            );
      },
      { cell: 1, shade: [0.6, 0.5, 0.6] }
    )()
  );
  const b = new Bulbs();
  for (const y of [T + 9, T + 1.4])
    b.swag(
      [-X - 4, y, Z + 10],
      [X + 4, y, Z + 10],
      0,
      [gold, white],
      2.8,
      0.75,
      6
    );
  for (const x of [-X - 3.6, X + 3.6])
    b.swag([x, 0, Z + 6.8], [x, T, Z + 6.8], 0, [gold, pink], 2.8, 0.6, 6);
  b.swag(
    [-X - 3, 1.2, 28],
    [X + 3, 1.2, 28],
    0,
    [warm, pink, teal],
    2.8,
    0.55,
    6
  );
  root.bulbs(b);

  // Him with the coins, and his nose against the glass.
  const gnome = stage.stock.get("fair-gnome", plainGnome).body;
  const he = new Mesh(gnome, stage.stock.satin);
  he.scale.setScalar(9);
  stage.o.into.add(he);
  const pane = stage.keep(
    new MeshStandardMaterial({
      color: 0xffe0f8,
      transparent: true,
      opacity: 0.07,
      roughness: 0.04,
      depthWrite: false,
      side: DoubleSide,
    })
  );
  const glass = new Mesh(stage.keep(new BoxGeometry(X * 2 + 2, T, 0.4)), pane);
  glass.position.set(0, T / 2, Z + 5);
  glass.renderOrder = 5;
  stage.o.into.add(glass);

  const grab = root.pair();
  grab.model(clawHead(), "shiny");
  const cable = grab.pair().model(clawCable(), "shiny");
  const fingers = [0, 1, 2].map((i) => {
    const arm = grab.pair().put(0, 0, 0, (i / 3) * TURN + 0.5);
    const f = arm.pair().put(1.6, 0, 0);
    f.model(clawFinger(), "shiny");
    return f;
  });
  const cart = root.pair().model(
    fun(
      (s, glow) => {
        s.add(soft(9, 3, 8, 0.7), SUN);
        s.add(soft(3, 1.6, Z * 2 - 4, 0.4), 0x6a6a80, [0, 1.8, 0]);
        glow.add(ball(8, 6), 0xff4030, [0, 0, 4.2], 0.8);
      },
      {},
      true
    )()
  );
  const mark = root.pair().model(
    fun(
      (_s, glow) => {
        glow.add(hoop(6.6, 0.32, 40, 5).rotateX(Math.PI / 2), 0xff4a90);
        for (let i = 0; i < 4; i += 1) {
          const a = (i / 4) * TURN;
          glow.add(
            soft(2.6, 0.3, 0.7, 0.1),
            0xff4a90,
            [Math.cos(a) * 5, 0, Math.sin(a) * 5],
            1,
            [0, -a, 0]
          );
        }
        _s.add(soft(0.1, 0.1, 0.1, 0.02), PINK);
      },
      {},
      true
    )(),
    "satin",
    false
  );
  stage.pools([
    [0, 0.05, 0, 44, 0xff80c0],
    [-18, OUTSIDE + 0.15, 50, 40, 0xffa050],
    [CHUTE.x, OUTSIDE + 0.15, 40, 26, 0xffc060],
  ]);
  stage.tarmac(700, 260, 0, OUTSIDE - 2, 20);
  let peer = 0;
  return (s, t) => {
    grab.each((o) => {
      o.position.set(s.x, s.y, s.z);
      o.rotation.set(0, s.doing === "carry" ? 0 : 0.15 * Math.sin(t), -s.swing);
    });
    cable.each((o) => (o.scale.y = T - 1.6 - s.y));
    fingers.forEach((f) =>
      f.each((o) => (o.rotation.z = -0.1 + 0.62 * s.open))
    );
    cart.each((o) => o.position.set(s.x, T - 1.6, 0));
    mark.each((o) => {
      o.visible = s.isMarked;
      o.position.set(s.mark.x, 0.5, s.mark.z);
      o.rotation.y = t * 1.4;
      o.scale.setScalar(
        1.25 - 0.3 * Math.min(1, s.t / 1.9) + 0.04 * Math.sin(t * 18)
      );
    });
    peer += (s.x * 0.5 - peer) * 0.05;
    he.position.set(
      peer,
      -15 + 3.5 * s.glee * Math.abs(Math.sin(t * 7)),
      -Z - 24
    );
    he.rotation.set(0.05 * Math.sin(t * 1.3), -Math.PI / 2 - peer * 0.01, 0);
    back.visible = false;
  };
}

// ------------------------------------------------- 6. Off the rails

export function coasterSet(stage: Stage): Run<CoasterShow> {
  const root = stage.pair();
  stage.tarmac(2200, 700, 480, 0, -120);
  const GAP = 3.4;
  const bit = fun(
    (s, glow) => {
      for (const z of [-3.2, 3.2]) {
        s.add(soft(GAP + 0.5, 0.8, 0.9, 0.2), 0xe8d8ff, [0, -0.3, z]);
        glow.add(soft(GAP, 0.24, 0.3, 0.05), z > 0 ? 0xff4fa0 : 0x2ff0dc, [
          0,
          0.12,
          z + Math.sign(z) * 0.5,
        ]);
      }
      s.add(soft(1.2, 0.7, 8.4, 0.2), 0x7a3cb0, [0, -0.9, 0]);
      s.add(soft(GAP + 0.4, 1.2, 1.4, 0.35), 0x5a2a86, [0, -1.9, 0]);
    },
    { cell: 0.7 },
    true
  );
  interface Tie {
    x: number;
    y: number;
    a: number;
  }
  const lay = (
    from: number,
    to: number,
    high: (x: number) => number
  ): Tie[] => {
    const out: Tie[] = [];
    let x = from + 1;
    while (x < to - 0.6) {
      const tilt = (high(x + 1) - high(x - 1)) / 2;
      out.push({ x, y: high(x), a: Math.atan(tilt) });
      x += GAP / Math.hypot(1, tilt);
    }
    return out;
  };
  const still = [
    ...TRACK.flatMap(([a, b]) => lay(a, b, railY)),
    ...lay(LOW.from, LOW.to, lowY),
  ];
  const fresh = lay(BUILT.from, BUILT.to, railY);
  const many = still.length + fresh.length;
  const m = stage.stock.get("fair-rail", bit);
  const ties = [
    new Shoal(m.body, stage.stock.track, many).into(root.real),
    new Shoal(m.glow!, stage.stock.glow, many, false).into(root.real),
  ];
  const wetTies = root.wet
    ? new Shoal(m.glow!, stage.stock.glow, many, false).into(root.wet)
    : null;
  for (const q of [...ties, wetTies]) if (q) stage.keep(q.mesh);

  const legs = root.pair(false);
  const b = new Bulbs();
  const leg = (s: Sculpt, x: number, y: number, isLow = false) => {
    for (const z of [-1, 1])
      s.strut(
        [x, y - 2, z * 2.4],
        [x, 0, z * 9],
        1,
        1,
        isLow ? 0x3c5a9c : 0x5a48a4
      );
    for (let h = y - 14; h > 6; h -= 14) {
      const w = 2.4 + 6.6 * (1 - h / y);
      s.strut([x, h, -w], [x, h, w], 0.6, 0.6, 0x4a3a8c);
    }
  };
  legs.model(
    fun(
      (s, glow) => {
        TRACK.forEach(([a, c], i) => {
          for (let x = a + 8; x < c - 3; x += 25) {
            // Not down through the scenic route.
            if (x > LOW.from - 2 && x < LOW.to + 4 && i === 2 && x < LOW.to)
              continue;
            leg(s, x, railY(x));
          }
          // Where it stops: a board across the end, and a lamp nobody saw.
          for (const [x, k] of [
            [a, -1],
            [c, 1],
          ] as const) {
            if (x < 0) continue;
            for (const z of [-3.2, 3.2])
              s.add(
                soft(5, 0.7, 0.8, 0.15),
                0xe8d8ff,
                [x + k * 2, railY(x) - 0.6, z],
                1,
                [0, z * 0.05 * k, -k * (0.25 + z * 0.04)]
              );
            for (const z of [-5.6, 5.6]) {
              s.add(drum(0.4, 0.4, 4.4, 8), SUN, [x, railY(x) + 1, z]);
              glow.add(ball(10, 8), 0xff4030, [x, railY(x) + 3.8, z], 0.95);
            }
          }
        });
        for (let x = LOW.from + 10; x < LOW.to - 8; x += 25)
          leg(s, x, lowY(x), true);
        // The scenery on the scenic route: gnomes' washing.
        for (let i = 0; i < 9; i += 1)
          s.add(
            flat(
              [
                [-1.6, 1.4],
                [1.6, 1.4],
                [0, -2],
              ],
              0.16,
              0.02
            ),
            [RED, SUN, TEAL, PINK][i % 4],
            [LOW.from + 36 + i * 5, lowY(LOW.from + 60) + 13, -6],
            1,
            [0, Math.PI / 2, 0]
          );
        // And where she comes down: far too much candyfloss, in a bowl.
        const { x, y } = LANDING;
        s.add(
          crisp(
            lathe(
              [
                [0, 0],
                [26, 0],
                [24, 3],
                [12, 6],
                [14, 9],
                [50, y - 6],
                [LANDING.half, y + 1],
                [LANDING.half + 1.6, y + 1],
                [LANDING.half + 1.4, y - 1],
                [0, y - 5],
              ],
              56
            )
          ),
          stripes(14, RED, CREAM),
          [x, 0, 0]
        );
        for (let i = 0; i < 64; i += 1) {
          const r = Math.sqrt(i / 64) * 54;
          const a = i * 2.4;
          if (i % 3 === 0)
            floss(
              s,
              [x + Math.cos(a) * r, y - 6, Math.sin(a) * r],
              9,
              i % 2 ? 0xff9acb : 0xffb6dc
            );
        }
        s.add(crisp(drum(12, 12, 1, 36)), CREAM, [x, y - 0.6, 0]);
        s.add(crisp(drum(8, 8, 1, 36)), RED, [x, y - 0.5, 0]);
        s.add(crisp(drum(4, 4, 1, 30)), CREAM, [x, y - 0.4, 0]);
      },
      { cell: 2.4, shade: [0.6, 0.5, 0.65] }
    )()
  );
  b.ring(
    70,
    LANDING.half + 1,
    [LANDING.x, LANDING.y + 1.8, 0],
    [warm, pink],
    0.9,
    7
  );

  // The fair, a long way down.
  const wheels = [-10, 270, 640, 900].map((x, i) => ({
    x,
    r: 34 + (i % 2) * 12,
    z: -120 - (i % 3) * 30,
  }));
  for (const w of wheels) {
    b.ring(
      Math.round(w.r * 1.3),
      w.r,
      [w.x, w.r + 6, w.z],
      [pink, white, gold],
      1.4,
      6,
      true
    );
    for (let i = 0; i < 6; i += 1)
      for (let k = 1; k < 5; k += 1) {
        const a = (i / 6) * TURN;
        b.add(
          w.x,
          w.r + 6 + (Math.cos(a) * w.r * k) / 5,
          w.z + (Math.sin(a) * w.r * k) / 5,
          teal,
          1
        );
      }
  }
  for (let i = 0; i < 34; i += 1) {
    const x = -160 + i * 42;
    const z = -44 - (i % 3) * 26;
    b.swag(
      [x, 17, z],
      [x + 42, 17, z + ((i % 3) - 1) * 14],
      5,
      [warm, warm, pink, teal],
      3.4,
      0.85
    );
  }
  root.bulbs(b);
  // Turned to face her: rings are made facing along the track.
  const st = stage.stock.get("fair-stall", stall);
  const stalls = [
    new Shoal(st.body, stage.stock.satin, 34, false),
    new Shoal(st.glow!, stage.stock.glow, 34, false),
  ];
  for (const q of stalls) {
    q.into(root.real);
    stage.keep(q.mesh);
    q.start();
    for (let i = 0; i < 34; i += 1)
      q.put(
        -150 + i * 40,
        0,
        -52 - (i % 4) * 20,
        Math.PI / 2 + ((i % 3) - 1) * 0.3,
        1.4
      );
    q.done();
  }
  stage.pools(
    Array.from(
      { length: 34 },
      (_, i) =>
        [
          -150 + i * 40,
          0,
          -46 - (i % 4) * 20,
          36,
          i % 3 ? 0xff9a48 : 0xff60a8,
        ] as const
    )
  );

  // The rest of the train, and the lads.
  const cart = stage.stock.get("fair-cart", dodgem(RED, SUN));
  const carts = [
    new Shoal(cart.body, stage.stock.satin, 3),
    new Shoal(cart.glow!, stage.stock.glow, 3, false),
  ];
  const lads = new Shoal(
    stage.stock.get("fair-gnome", plainGnome).body,
    stage.stock.satin,
    9
  );
  const hammer = stage.stock.get(
    "fair-hammer",
    fun(
      (s) => {
        s.add(drum(0.2, 0.2, 3.4, 7), 0xc98a4a, [0, 1.4, 0]);
        s.add(soft(1.9, 1.1, 1.1, 0.25), CHROME, [0, 3.2, 0]);
      },
      {},
      true
    )
  );
  const hammers = new Shoal(hammer.body, stage.stock.satin, 4);
  for (const q of [...carts, lads, hammers]) {
    q.into(root.real);
    stage.keep(q.mesh);
  }
  return (show, t) => {
    for (const q of [...ties, wetTies]) {
      if (!q) continue;
      q.start();
      for (const o of still) q.put(o.x, o.y, 0, 0, 1, o.a);
      for (const o of fresh) {
        if (o.x > show.built) break;
        // Down it comes, just in time.
        const u = Math.min(1, (show.built - o.x) / 16);
        q.put(o.x, o.y + 12 * (1 - u) ** 2, 0, (1 - u) * 1.2, 1, o.a);
      }
      q.done();
    }
    for (const q of carts) q.start();
    lads.start();
    hammers.start();
    const { trail } = show;
    for (let i = 1; i <= 3; i += 1) {
      // Ten along the track each: found where she was.
      let k = 0;
      while (
        k + 3 < trail.length &&
        Math.hypot(trail[k] - trail[0], trail[k + 1] - trail[1]) < 11.5 * i
      )
        k += 3;
      if (k + 3 >= trail.length) continue;
      for (const q of carts)
        q.put(trail[k], trail[k + 1] + 0.1, 0, 0, 0.95, trail[k + 2]);
    }
    if (show.built > BUILT.from + 50 || show.her > 0)
      for (let i = 0; i < 4; i += 1) {
        const isOut = show.flying >= 0;
        const x = Math.min(BUILT.to, show.built) - 4 - i * 4.4;
        if (x < BUILT.from) continue;
        const hop = Math.abs(Math.sin(t * (isOut ? 5 : 15) + i * 1.3));
        const z = i % 2 ? 5.4 : -5.4;
        const y = railY(x) + hop * (isOut ? 2.4 : 0.8);
        lads.put(x, y, z, isOut ? 0 : Math.PI + (i % 2 ? 0.7 : -0.7), 1.1);
        hammers.put(
          x + (isOut ? 0 : -1.4),
          y + 3.4,
          z * 0.82,
          isOut ? 0 : Math.PI,
          1.1,
          isOut ? 0 : -1.3 * hop + 0.3
        );
      }
    for (const q of [...carts, lads, hammers]) q.done();
  };
}
