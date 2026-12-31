import { Group } from "three";
import type { ToyId } from "@/lib/tides-out/cars";
import { clamp, smooth } from "@/lib/tides-out/math";
import { TOYS } from "@/lib/tides-out/toys";
import {
  bitAt,
  FIRST,
  GULPS,
  LONGEST,
  PIECE,
  type Bit,
} from "@/lib/tides-out/wonk/long";
import { ball, CHROME, drum, GOLD, limb, Sculpt } from "../models/kit";
import { buildToy } from "../toys";
import { slab, soft } from "../toys/bits";
import { Many, solid } from "./shared";
import type { MakeWonk } from "./types";

const [BLACK, GLASS, WARM, TYRE] = [0x17181d, 0x31404c, 0xffd98a, 0x121315];

/** One length of limousine, its middle at 0, its wheels on the ground. */
const piece = () => {
  const s = new Sculpt();
  const glow = new Sculpt();
  const long = PIECE - 0.75;
  s.add(soft(long, 2.3, 5.7, 0.42), BLACK, [0.2, 2.35, 0]);
  s.add(soft(long, 2, 4.9, 0.5), BLACK, [0.2, 4.15, 0]);
  for (const z of [-1, 1]) {
    s.add(soft(long + 0.02, 0.26, 0.2, 0.08), CHROME, [0.2, 2.5, z * 2.86]);
    s.add(soft(long, 0.2, 0.2, 0.07), GOLD, [0.2, 3.3, z * 2.78]);
    s.add(soft(long - 0.9, 1.06, 0.14, 0.05), GLASS, [0.2, 4.15, z * 2.42]);
    glow.add(soft(long - 1.3, 0.72, 0.1, 0.03), WARM, [0.2, 4.12, z * 2.47]);
    glow.add(soft(long, 0.16, 0.12, 0.04), 0x52e6ff, [0.2, 1.22, z * 2.8]);
    s.within([0.2, 1.32, z * 2.55], [(z * Math.PI) / 2, 0, 0], () => {
      s.add(drum(1.32, 1.32, 0.95, 16), TYRE);
      s.add(drum(0.86, 0.72, 0.3, 12), CHROME, [0, 0.45, 0]);
    });
  }
  // Open to the sky, for whoever is riding in it.
  s.add(drum(1.5, 1.4, 0.34, 16), CHROME, [0.2, 5.15, 0]);
  s.add(drum(1.24, 1.24, 0.4, 14), 0x08090b, [0.2, 5.16, 0]);
  // And the rubbery bit it bends by.
  for (const [i, x] of [-2.2, -2.55, -2.9].entries())
    s.add(soft(0.3, i % 2 ? 3.3 : 3.6, i % 2 ? 4.5 : 4.9, 0.14), 0x2a2c31, [
      x,
      3.1,
      0,
    ]);
  return { body: s.done({ cell: 0.5, grain: 0.05 }), glow: glow.bare() };
};
/** The very end of her: 0 is where the last piece stops. */
const tail = () => {
  const s = new Sculpt();
  const glow = new Sculpt();
  s.add(soft(2.6, 2.3, 5.7, 0.55), BLACK, [-0.9, 2.35, 0]);
  s.add(soft(1.4, 1.6, 4.7, 0.6), BLACK, [-0.3, 4, 0]);
  s.add(soft(0.4, 0.5, 5.9, 0.14), CHROME, [-2.25, 1.6, 0]);
  s.add(soft(0.12, 0.8, 1.8, 0.05), 0xfff4d8, [-2.24, 2.5, 0]);
  for (const z of [-1, 1])
    glow.add(soft(0.2, 0.7, 1.5, 0.07), 0xff3b30, [-2.18, 2.75, z * 1.95]);
  // A flag, so nobody forgets where she ends.
  s.add(
    limb(
      [
        [-1.9, 3.4, 0],
        [-2.3, 7, 0],
        [-3.1, 10.2, 0],
      ],
      [0.13, 0.07],
      8,
      5
    ),
    CHROME
  );
  s.within([-3.1, 9.4, 0], [0, Math.PI / 2, 0], () =>
    s.add(
      slab(
        [
          [0, 1],
          [0, -1],
          [-3.1, 0],
        ],
        0.16,
        0
      ),
      0xff6a13
    )
  );
  s.add(ball(7, 5), GOLD, [-3.1, 10.35, 0], 0.26);
  return { body: s.done({ cell: 0.5, grain: 0.05 }), glow: glow.bare() };
};

/** Who is on board: mostly gnomes. Any more fares, please? */
const RIDERS: readonly ToyId[] = ["gnome", "cow", "flamingo", "duck"];
const WHO = [0, 0, 1, 0, 2, 0, 3, 0, 0, 1, 2, 0];
const AS_BIG = [0.86, 0.52, 0.74, 0.54];

export const long: MakeWonk = (stock) => {
  const root = new Group();
  const p = stock.get("wonk-piece", piece);
  const e = stock.get("wonk-tail", tail);
  const body = new Many(p.body, stock.track, LONGEST);
  const lamps = new Many(p.glow!, stock.glow, LONGEST, false);
  const riders = RIDERS.map(
    (id) =>
      new Many(stock.get(`toy-${id}`, buildToy[id]).body, stock.satin, LONGEST)
  );
  const end = new Group();
  end.add(solid(e.body, stock.track), solid(e.glow!, stock.glow, false));
  root.add(end, body.mesh, lamps.mesh, ...riders.map((r) => r.mesh));
  const at: Bit = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 };
  return {
    root,
    hides: [],
    update(d, state, _dt, t, _ground, put) {
      const { n } = state;
      const { segs = FIRST, grown = -9, size = 1 } = n;
      put.back = (3 + 0.75 * segs) * size;
      if (state.list.length === 0) return;
      body.start();
      lamps.start();
      for (const r of riders) r.start();
      for (let i = 0; i < segs; i += 1) {
        bitAt(d, state, i, at);
        // What she ate goes by; and the newest one pops out.
        let fat = 0;
        for (let g = 0; g < GULPS; g += 1) {
          const j = n[`gulp${g}`] ?? -1;
          if (j >= 0) fat = Math.max(fat, Math.exp(-((i - j) ** 2) / 1.6));
        }
        const since = i === segs - 1 && segs > FIRST ? state.t - grown : 9;
        const born =
          since < 0.5
            ? smooth(0, 0.18, since) *
              (1 + 0.35 * Math.sin(since * 22) * (1 - since / 0.5))
            : 1;
        const k = size * Math.max(0.05, born);
        const wide = k * (1 + 0.42 * fat);
        const ride = 0.16 * Math.abs(Math.sin(t * 11 + i * 1.3));
        const y = at.y + ride;
        const { yaw, pitch, roll } = at;
        body.put(at.x, y, at.z, yaw, pitch, roll, k, wide, wide);
        lamps.put(at.x, y, at.z, yaw, pitch, roll, k, wide, wide);
        const who = WHO[i % WHO.length];
        const big = AS_BIG[who] * k;
        const high = TOYS[RIDERS[who]].high;
        const wave = Math.sin(t * 5 + i * 0.9);
        // Up out of the roof, and down again: a wave goes along them.
        riders[who].put(
          at.x,
          y,
          at.z,
          yaw + 0.35 * Math.sin(t * 2.1 + i * 2),
          pitch,
          0.16 * wave,
          big,
          big,
          big,
          0.2 * k,
          (4.9 + 0.8 * wave + 1.2 * fat) * k + high * big * 0.36,
          roll
        );
      }
      body.done();
      lamps.done();
      for (const r of riders) r.done();
      const wag = clamp((n.whip ?? 9) < 1 ? 0.3 : 0.06, 0, 1);
      end.rotation.set(
        at.roll + wag * Math.sin(t * 9),
        -at.yaw,
        at.pitch,
        "YZX"
      );
      end.scale.setScalar(size);
      end.position.set(
        at.x - Math.cos(at.yaw) * 2.6 * size,
        at.y,
        at.z - Math.sin(at.yaw) * 2.6 * size
      );
    },
    dispose() {
      for (const m of [body, lamps, ...riders]) m.mesh.dispose();
    },
  };
};
