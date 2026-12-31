import { lerp, smooth, turnTo } from "./math";
import { FAR_IDS, type FarId } from "./far/places";
import { middleOf, roundOf, VOLCANO, type RegionId } from "./regions";

/**
 * The sand road: somewhere clear to drive flat out. A loop round Coral Bay,
 * a way out of it into each of the five places, and round home both ways;
 * and far out a second one, with five ways between the two.
 * Always in the same place: open.ts keeps everything hard off it, evens the
 * ground along it and puts pads, ramps and pearls on it; the ground's shader
 * draws it from `bakeRoad`, and the maps from `ways`.
 */
export const ROAD = {
  wide: 28,
  /** Between one point of a way and the next. */
  gap: 4,
  /** Nothing hard within this of its middle. */
  clear: 17,
} as const;

export interface Way {
  /** x, z, x, z: a point every `ROAD.gap`. */
  at: Float32Array;
  n: number;
  long: number;
  isLoop: boolean;
  /** Where it goes, if it leaves the bay. */
  to: RegionId | null;
}
export interface Road {
  ways: readonly Way[];
  /** Where a way out leaves the loop, which of the ways it is, and where
   *  to: a signpost stands by it. */
  forks: readonly {
    x: number;
    z: number;
    yaw: number;
    way: number;
    to: RegionId;
  }[];
}

type P = readonly [x: number, z: number];
interface End {
  from?: number;
  to?: number;
}
/** A bend of two knots alone leaves and arrives this much harder: nearer a
 *  quarter of a circle. */
const PULL = 1.17;

/**
 * A smooth line through `knots`: each stretch a cubic that leaves one knot
 * and comes to the next along the line between their neighbours.
 */
function line(
  knots: readonly P[],
  isLoop: boolean,
  to: RegionId | null,
  end: End = {}
): Way {
  const n = knots.length;
  const wrap = (i: number) =>
    isLoop ? knots[((i % n) + n) % n] : knots[Math.max(0, Math.min(n - 1, i))];
  const aim = (i: number): P => {
    if (!isLoop && i === 0 && end.from !== undefined)
      return [Math.cos(end.from), Math.sin(end.from)];
    if (!isLoop && i === n - 1 && end.to !== undefined)
      return [Math.cos(end.to), Math.sin(end.to)];
    const a = wrap(i - 1);
    const b = wrap(i + 1);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  // Finely first, then a point every `gap` along it.
  const fine: number[] = [];
  const last = isLoop ? n : n - 1;
  for (let i = 0; i < last; i += 1) {
    const a = wrap(i);
    const b = wrap(i + 1);
    const ta = aim(i);
    const tb = aim(isLoop ? (i + 1) % n : i + 1);
    const chord = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const l = chord * (n === 2 && !isLoop ? PULL : 1);
    const STEPS = Math.max(8, Math.ceil(chord / 2));
    for (let k = i === 0 ? 0 : 1; k <= STEPS; k += 1) {
      const u = k / STEPS;
      const u2 = u * u;
      const u3 = u2 * u;
      const h0 = 2 * u3 - 3 * u2 + 1;
      const h1 = u3 - 2 * u2 + u;
      const h2 = -2 * u3 + 3 * u2;
      const h3 = u3 - u2;
      fine.push(
        h0 * a[0] + h1 * l * ta[0] + h2 * b[0] + h3 * l * tb[0],
        h0 * a[1] + h1 * l * ta[1] + h2 * b[1] + h3 * l * tb[1]
      );
    }
  }
  let long = 0;
  for (let i = 2; i < fine.length; i += 2)
    long += Math.hypot(fine[i] - fine[i - 2], fine[i + 1] - fine[i - 1]);
  const count = Math.max(2, Math.round(long / ROAD.gap) + (isLoop ? 0 : 1));
  const step = long / (isLoop ? count : count - 1);
  const at = new Float32Array(count * 2);
  let seg = 0;
  let before = 0;
  for (let i = 0; i < count; i += 1) {
    const s = i * step;
    let l = 0;
    for (;;) {
      l = Math.hypot(
        fine[seg * 2 + 2] - fine[seg * 2],
        fine[seg * 2 + 3] - fine[seg * 2 + 1]
      );
      if (before + l >= s || seg * 2 + 4 >= fine.length) break;
      before += l;
      seg += 1;
    }
    const u = l > 0 ? Math.min(1, (s - before) / l) : 0;
    at[i * 2] = fine[seg * 2] + (fine[seg * 2 + 2] - fine[seg * 2]) * u;
    at[i * 2 + 1] =
      fine[seg * 2 + 1] + (fine[seg * 2 + 3] - fine[seg * 2 + 1]) * u;
  }
  return { at, n: count, long, isLoop, to };
}

/** A way's point `i` along, and which way it heads there. */
export function wayAt(
  w: Way,
  i: number
): { x: number; z: number; yaw: number } {
  const wrap = (k: number) =>
    w.isLoop ? ((k % w.n) + w.n) % w.n : Math.max(0, Math.min(w.n - 1, k));
  const k = wrap(i);
  const a = wrap(k - 1);
  const b = wrap(k + 1);
  return {
    x: w.at[k * 2],
    z: w.at[k * 2 + 1],
    yaw: Math.atan2(
      w.at[b * 2 + 1] - w.at[a * 2 + 1],
      w.at[b * 2] - w.at[a * 2]
    ),
  };
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const polar = (deg: number, r: number): P => [
  r * Math.cos(rad(deg)),
  r * Math.sin(rad(deg)),
];
/** `far` out from the middle of a place in the ring, `side` along the ring. */
const out = (id: RegionId, far: number, side = 0): P => {
  const m = middleOf(id);
  const a = roundOf(id);
  return [
    m.x + far * Math.cos(a) - side * Math.sin(a),
    m.z + far * Math.sin(a) + side * Math.cos(a),
  ];
};

/**
 * Round the bay: degrees round from home, and how far out. It bends in to
 * pass in front of home, and in and out to miss what stands there.
 */
const LOOP: readonly P[] = [
  [0, 287],
  [11, 293],
  [22, 314],
  [31, 334],
  [40, 343],
  [49, 336],
  [58, 313],
  [66, 293],
  [73, 285],
  [78, 284],
  [88, 286],
  [96, 291],
  [103, 298],
  [110, 306],
  [118, 306],
  [126, 298],
  [133, 290],
  [140, 283],
  [150, 287],
  [163, 297],
  [176, 289],
  [183, 281],
  [188, 284.3],
  [193, 289.5],
  [202, 290],
  [216, 291],
  [226, 288],
  [237, 272],
  [247, 259],
  [257, 272],
  [265, 290],
  [272, 297],
  [280, 294],
  [288, 288],
  [296, 292],
  [303, 308],
  [311, 331],
  [320, 344],
  [329, 341],
  [335, 334],
  [342, 313],
  [350, 295],
];

/** The places whose way in is straight out through their arch: how far
 *  round before and after it the loop is left (degrees), and how far out
 *  the two sides come together. */
const DOORS: readonly (readonly [RegionId, number, number, number])[] = [
  ["wrecks", 18, 20, 120],
  ["ice", 19, 19, 88],
  ["trench", 19, 19, 92],
];

/** The big loop, far out: it only leans away from the snowy hill. */
const FAR_LOOP: readonly P[] = Array.from({ length: 30 }, (_, i): P => {
  const deg = i * 12;
  return [deg, 1112 + 12 * Math.cos(rad(deg - 216)) ** 9];
});
/** From the bay to the big loop: how far round it goes out (degrees), how
 *  far round before that it leaves the bay's loop (less than 0: she goes
 *  round the other way), and the bends on its way. */
const SPURS: Readonly<Record<FarId, readonly [number, number, ...P[]]>> = {
  airport: [47, 20, [47, 470], [47, 570], [42, 730], [36, 900]],
  city: [
    96.5,
    -20,
    [96.5, 420],
    [97, 560],
    [97.6, 650],
    [103, 800],
    [108, 920],
  ],
  bones: [181, 19, [181, 390], [181, 560], [180, 740], [180, 900]],
  castle: [260, 20, [260, 390], [259, 560], [255, 740], [252, 900]],
  canyon: [312, -20, [312, 460], [312, 560], [318, 730], [324, 900]],
};

/** Round a middle: knots from `from` degrees to `to`, a step apart. */
const arc = (m: P, r: number, from: number, to: number, step: number): P[] => {
  const knots: P[] = [];
  const n = Math.round(Math.abs(to - from) / step);
  for (let i = 1; i <= n; i += 1) {
    const deg = from + ((to - from) * i) / n;
    knots.push([m[0] + r * Math.cos(rad(deg)), m[1] + r * Math.sin(rad(deg))]);
  }
  return knots;
};

/**
 * From `a`, heading `ya`, round to `b`, heading `yb`: straight, one bend as
 * wide as there is room for, straight. The knots between the two.
 */
function bend(a: P, ya: number, b: P, yb: number): P[] {
  const ca = Math.cos(ya);
  const sa = Math.sin(ya);
  const cb = Math.cos(yb);
  const sb = Math.sin(yb);
  const cross = ca * sb - sa * cb;
  if (Math.abs(cross) < 0.05) return [];
  // Where the two lines meet, and how far that is from each end.
  const ta = ((b[0] - a[0]) * sb - (b[1] - a[1]) * cb) / cross;
  const tb = ((b[0] - a[0]) * sa - (b[1] - a[1]) * ca) / cross;
  if (ta <= 0 || tb >= 0) return [];
  const turn = turnTo(ya, yb);
  const t = Math.min(ta, -tb);
  const r = t / Math.tan(Math.abs(turn) / 2);
  const side = turn > 0 ? 1 : -1;
  const from: P = [a[0] + ca * (ta - t), a[1] + sa * (ta - t)];
  const m: P = [from[0] - sa * r * side, from[1] + ca * r * side];
  const knots: P[] = ta - t > 6 ? [from] : [];
  const n = Math.max(2, Math.round(Math.abs(turn) / 0.26));
  for (let i = 1; i < n; i += 1) {
    const y = ya + (turn * i) / n;
    knots.push([m[0] + Math.sin(y) * r * side, m[1] - Math.cos(y) * r * side]);
  }
  if (-tb - t > 6) knots.push([b[0] + cb * (tb + t), b[1] + sb * (tb + t)]);
  return knots;
}

/** The loop's point nearest `deg` round. */
function onLoop(loop: Way, deg: number) {
  let best = 0;
  let off = 9;
  for (let i = 0; i < loop.n; i += 1) {
    const d = Math.abs(
      turnTo(rad(deg), Math.atan2(loop.at[i * 2 + 1], loop.at[i * 2]))
    );
    if (d < off) {
      off = d;
      best = i;
    }
  }
  return wayAt(loop, best);
}

/** The volcano's own road, where it is `deg` round the volcano. */
const lane = (deg: number, wide = 0): P => {
  const r = 159 - (125 * (deg / 360 + 0.5)) / 1.75 + wide;
  return [
    VOLCANO.x + r * Math.cos(rad(deg)),
    VOLCANO.z + r * Math.sin(rad(deg)),
  ];
};

function build(): Road {
  const loop = line(
    LOOP.map(([deg, r]) => polar(deg, r)),
    true,
    null
  );
  const ways: Way[] = [loop];
  const forks: Road["forks"][number][] = [];

  /** Off a loop from both sides, and together on the way out. */
  const fork = (
    id: RegionId,
    deg: number,
    off: readonly [number, number],
    side: (side: number) => P[],
    at: P,
    yaw: number,
    ring = loop,
    sign = id
  ) => {
    for (const s of [-1, 1]) {
      const p = onLoop(ring, deg + s * off[s < 0 ? 0 : 1]);
      const from = s < 0 ? p.yaw : p.yaw + Math.PI;
      const between = side(s);
      forks.push({ x: p.x, z: p.z, yaw: from, way: ways.length, to: sign });
      ways.push(
        line(
          [
            [p.x, p.z],
            ...(between.length > 0 ? between : bend([p.x, p.z], from, at, yaw)),
            at,
          ],
          false,
          id,
          { from, to: yaw }
        )
      );
    }
  };

  for (const [id, before, after, far] of DOORS) {
    const a = roundOf(id);
    const deg = (a * 180) / Math.PI;
    const from = onLoop(loop, deg);
    const at = polar(deg, Math.hypot(from.x, from.z) + far);
    fork(id, deg, [before, after], () => [], at, a);
    ways.push(line(INTO[id](at), false, id, { from: a }));
  }

  // Round the back of home's hill from both sides, and out through the
  // park's arch to its biggest ramp.
  fork(
    "stunt",
    0,
    [42, 42],
    (s) => [
      [330, s * 143.5],
      [378.5, s * 86],
      [426.7, s * 28.6],
      [454.2, s * 7.5],
    ],
    [488, 0],
    0
  );
  ways.push(
    line(
      [
        [488, 0],
        [520, -2],
        [550, -3],
      ],
      false,
      "stunt",
      { from: 0, to: 0 }
    )
  );
  // From her own front door.
  ways.push(
    line(
      [
        [322, 0],
        [287, 0],
      ],
      false,
      null
    )
  );

  // To the volcano, and up onto the road that winds round it.
  {
    const p = onLoop(loop, 103);
    forks.push({ x: p.x, z: p.z, yaw: p.yaw, way: ways.length, to: "smokers" });
    ways.push(
      line(
        [
          [p.x, p.z],
          [-140, 298],
          [-222, 302],
          [-294, 305],
          ...arc([-294, 400], 95, 270, 180, 15),
          lane(12, 35),
          lane(30, 23),
          lane(50, 14),
          lane(65, 5),
          lane(78),
        ],
        false,
        "smokers",
        { from: p.yaw, to: rad(78 + 93) }
      )
    );
  }

  // The big loop, and the ways out to it and on into the far places.
  const big = line(
    FAR_LOOP.map(([deg, r]) => polar(deg, r)),
    true,
    null
  );
  ways.push(big);
  for (const id of FAR_IDS) {
    const a = roundOf(id);
    const deg = (a * 180) / Math.PI;
    const on = onLoop(big, deg);
    const r = Math.hypot(on.x, on.z);
    const back = polar(deg, r - 104);
    const [round, before, first, ...bends] = SPURS[id];
    const p = onLoop(loop, round - before);
    const from = before > 0 ? p.yaw : p.yaw + Math.PI;
    const off = polar(...first);
    forks.push({ x: p.x, z: p.z, yaw: from, way: ways.length, to: id });
    ways.push(
      line(
        [
          [p.x, p.z],
          ...bend([p.x, p.z], from, off, rad(round)),
          off,
          ...bends.map(([d, far]) => polar(d, far)),
          back,
        ],
        false,
        id,
        { from, to: a }
      )
    );
    fork(id, deg, [5.4, 5.4], () => [], back, a + Math.PI, big, "coral");
    const at = polar(deg, r + 92);
    fork(id, deg, [4.8, 4.8], () => [], at, a, big);
    ways.push(line([at, out(id, -100)], false, id, { from: a, to: a }));
  }
  return { ways, forks };
}

/** From where the two sides come together, on into the place. */
const INTO: Readonly<Record<string, (from: P) => P[]>> = {
  // To the shipyard.
  wrecks: (from) => [
    from,
    out("wrecks", -190),
    out("wrecks", -120, 6),
    out("wrecks", -60, 30),
    out("wrecks", -20, 70),
  ],
  // Out onto the frozen lake.
  ice: (from) => [from, out("ice", -215), out("ice", -177)],
  // Down through the ditch, to the loops in the middle.
  trench: (from) => [
    from,
    out("trench", -215),
    out("trench", -160, 14),
    out("trench", -124, 18),
  ],
};

let made: Road | null = null;
export function theRoad(): Road {
  made ??= build();
  return made;
}

/** The road, as the ground knows it: one number for each point of its grid. */
export interface RoadMap {
  /** How far from the road's middle (`REACH` at most). */
  far: Float32Array;
  /** From the nearest point of its middle to here: x, z. */
  off: Float32Array;
  /** How high the road is hereabouts. */
  y: Float32Array;
}
/** No further than this from the road is anything known of it. */
export const REACH = 48;

interface Grid {
  nx: number;
  nz: number;
  cell: number;
  x0: number;
  z0: number;
}

/** Never steeper than this along its length, however the ground falls. */
const STEEP = 0.2;

/**
 * How high each way is at each of its points: the bare ground under it, but
 * a cliff is a long ramp, no crest is sharp enough to throw her off, and
 * where ways meet they are at one height.
 */
function eased(
  road: Road,
  bare: (x: number, z: number) => number
): Float32Array[] {
  const { ways } = road;
  const h = ways.map((w) => {
    const y = new Float32Array(w.n);
    for (let i = 0; i < w.n; i += 1) y[i] = bare(w.at[i * 2], w.at[i * 2 + 1]);
    return y;
  });

  // The ends of ways, and the points of other ways they lie on: one place.
  const knots: [way: number, i: number][][] = [];
  const knotOf = new Map<number, number>();
  const key = (k: number, i: number) => k * 10000 + i;
  ways.forEach((w, k) => {
    if (w.isLoop) return;
    for (const e of [0, w.n - 1]) {
      const x = w.at[e * 2];
      const z = w.at[e * 2 + 1];
      const same: [number, number][] = [[k, e]];
      ways.forEach((o, j) => {
        if (j === k) return;
        let best = -1;
        let least = 3;
        for (let i = 0; i < o.n; i += 1) {
          const d = Math.hypot(o.at[i * 2] - x, o.at[i * 2 + 1] - z);
          if (d < least) {
            least = d;
            best = i;
          }
        }
        if (best >= 0) same.push([j, best]);
      });
      if (same.length < 2) continue;
      // Joined to a knot one of them is in already, if any is.
      const old = same
        .map(([j, i]) => knotOf.get(key(j, i)))
        .find((q) => q !== undefined);
      const at = old ?? knots.push([]) - 1;
      for (const [j, i] of same) {
        if (knotOf.has(key(j, i))) continue;
        knotOf.set(key(j, i), at);
        knots[at].push([j, i]);
      }
    }
  });
  const tie = (
    list: Float32Array[],
    pick: (values: number[]) => number
  ): void => {
    for (const knot of knots) {
      const v = pick(knot.map(([k, i]) => list[k][i]));
      for (const [k, i] of knot) list[k][i] = v;
    }
  };

  // Half way between the ground with every climb cut down and the ground
  // with every drop filled in.
  const lo = h.map((y) => y.slice());
  const hi = h.map((y) => y.slice());
  const most = STEEP * ROAD.gap;
  for (let turn = 0; turn < 5; turn += 1) {
    ways.forEach((w, k) => {
      const { n } = w;
      const [a, b] = [lo[k], hi[k]];
      const at = (i: number) => (w.isLoop ? (i + n) % n : i);
      for (let i = w.isLoop ? 0 : 1; i < n; i += 1) {
        a[i] = Math.min(a[i], a[at(i - 1)] + most);
        b[i] = Math.max(b[i], b[at(i - 1)] - most);
      }
      for (let i = w.isLoop ? n - 1 : n - 2; i >= 0; i -= 1) {
        a[i] = Math.min(a[i], a[at(i + 1)] + most);
        b[i] = Math.max(b[i], b[at(i + 1)] - most);
      }
    });
    tie(lo, (v) => Math.min(...v));
    tie(hi, (v) => Math.max(...v));
  }
  let now = h.map((y, k) => y.map((_, i) => (lo[k][i] + hi[k][i]) / 2));
  // And the corners rounded off. An end that meets nothing stays put.
  let next = h.map((y) => new Float32Array(y.length));
  for (let turn = 0; turn < 16; turn += 1) {
    ways.forEach((w, k) => {
      const { n } = w;
      const [from, to] = [now[k], next[k]];
      for (let i = 0; i < n; i += 1) {
        if (w.isLoop || (i > 0 && i < n - 1))
          to[i] = (from[(i + n - 1) % n] + 2 * from[i] + from[(i + 1) % n]) / 4;
        else if (knotOf.has(key(k, i)))
          to[i] = (from[i] + from[i === 0 ? 1 : n - 2]) / 2;
        else to[i] = from[i];
      }
    });
    tie(next, (v) => v.reduce((sum, q) => sum + q, 0) / v.length);
    [now, next] = [next, now];
  }
  return now;
}

/**
 * Lays the road on a grid: how far each point is from it, and how high the
 * road is by there: the ground along its middle, evened out.
 */
export function bakeRoad(
  road: Road,
  g: Grid,
  bare: (x: number, z: number) => number
): RoadMap {
  const size = g.nx * g.nz;
  const far = new Float32Array(size).fill(REACH);
  const off = new Float32Array(size * 2);
  const sum = new Float32Array(size);
  const weight = new Float32Array(size);
  const heights = eased(road, bare);
  road.ways.forEach((w, at) => {
    const high = heights[at];
    const segs = w.isLoop ? w.n : w.n - 1;
    // Two points at a time: so gentle a line is as good as straight between.
    for (let i = 0; i < segs; i += 2) {
      const j = w.isLoop ? (i + 2) % w.n : Math.min(i + 2, w.n - 1);
      const ax = w.at[i * 2];
      const az = w.at[i * 2 + 1];
      const dx = w.at[j * 2] - ax;
      const dz = w.at[j * 2 + 1] - az;
      const l2 = dx * dx + dz * dz || 1;
      const h = (high[i] + high[j]) / 2;
      const i0 = Math.max(0, Math.ceil((ax - REACH - g.x0) / g.cell));
      const i1 = Math.min(g.nx - 1, Math.floor((ax + REACH - g.x0) / g.cell));
      const j0 = Math.max(0, Math.ceil((az - REACH - g.z0) / g.cell));
      const j1 = Math.min(g.nz - 1, Math.floor((az + REACH - g.z0) / g.cell));
      for (let q = j0; q <= j1; q += 1) {
        const pz = g.z0 + q * g.cell - az;
        for (let p = i0; p <= i1; p += 1) {
          const px = g.x0 + p * g.cell - ax;
          let u = (px * dx + pz * dz) / l2;
          u = u < 0 ? 0 : u > 1 ? 1 : u;
          const ox = px - dx * u;
          const oz = pz - dz * u;
          const d2 = ox * ox + oz * oz;
          if (d2 >= REACH * REACH) continue;
          const k = q * g.nx + p;
          const fade = 1 - d2 / (REACH * REACH);
          sum[k] += fade * fade * h;
          weight[k] += fade * fade;
          if (d2 < far[k] * far[k]) {
            far[k] = Math.sqrt(d2);
            off[k * 2] = ox;
            off[k * 2 + 1] = oz;
          }
        }
      }
    }
  });
  for (let k = 0; k < size; k += 1)
    sum[k] = weight[k] > 0 ? sum[k] / weight[k] : 0;
  return { far, off, y: sum };
}

/** The ground is the road's own height this near its middle, and its own
 *  again this far from it. */
const EVEN = { full: 15, none: 40 } as const;
/** The ground at a point of the grid, with the road evened into it. */
export const evened = (map: RoadMap, k: number, y: number) =>
  map.far[k] >= EVEN.none
    ? y
    : lerp(y, map.y[k], smooth(EVEN.none, EVEN.full, map.far[k]));

/** A place on the road: which way, which of its points, how far off. */
export interface OnRoad {
  way: number;
  i: number;
  far: number;
}
/** The nearest of the road to a place, within `reach`, or null: of every
 *  way but `not`, if that is given. */
export function nearRoad(
  road: Road,
  x: number,
  z: number,
  reach = 60,
  not = -1
): OnRoad | null {
  const near = squares(road);
  let best: OnRoad | null = null;
  let least = reach;
  const lo = Math.floor((z - reach) / SQUARE);
  const hi = Math.floor((z + reach) / SQUARE);
  for (
    let a = Math.floor((x - reach) / SQUARE);
    a <= Math.floor((x + reach) / SQUARE);
    a += 1
  )
    for (let b = lo; b <= hi; b += 1)
      for (const k of near.get(a * 4096 + b) ?? NONE) {
        if (k >> 12 === not) continue;
        const w = road.ways[k >> 12];
        const i = k & 4095;
        const far = Math.hypot(w.at[i * 2] - x, w.at[i * 2 + 1] - z);
        if (far >= least) continue;
        least = far;
        best = { way: k >> 12, i, far };
      }
  return best;
}
const SQUARE = 64;
const NONE: readonly number[] = [];
let sorted: { road: Road; map: Map<number, number[]> } | null = null;
function squares(road: Road) {
  if (sorted?.road === road) return sorted.map;
  const map = new Map<number, number[]>();
  road.ways.forEach((w, k) => {
    for (let i = 0; i < w.n; i += 1) {
      const key =
        Math.floor(w.at[i * 2] / SQUARE) * 4096 +
        Math.floor(w.at[i * 2 + 1] / SQUARE);
      const list = map.get(key);
      if (list) list.push((k << 12) | i);
      else map.set(key, [(k << 12) | i]);
    }
  });
  sorted = { road, map };
  return map;
}

/**
 * Further along the road from a place near it, the way `yaw` heads, and onto
 * whatever way joins where this one stops. Null where there is no road, or
 * no more of it that way.
 */
export function alongRoad(
  road: Road,
  x: number,
  z: number,
  yaw: number,
  far: number,
  reach = 60
): { x: number; z: number; yaw: number } | null {
  let at = nearRoad(road, x, z, reach);
  let heading = yaw;
  let left = far;
  for (let hops = 0; hops < 4 && at; hops += 1) {
    const w = road.ways[at.way];
    const here = wayAt(w, at.i);
    const dir = Math.abs(turnTo(heading, here.yaw)) < Math.PI / 2 ? 1 : -1;
    const want = at.i + dir * Math.round(left / ROAD.gap);
    if (w.isLoop || (want >= 0 && want < w.n)) {
      const p = wayAt(w, want);
      return { x: p.x, z: p.z, yaw: dir > 0 ? p.yaw : p.yaw + Math.PI };
    }
    // The end of it: on from there, on whatever else is there.
    const end = dir > 0 ? w.n - 1 : 0;
    left -= Math.abs(end - at.i) * ROAD.gap;
    const e = wayAt(w, end);
    heading = dir > 0 ? e.yaw : e.yaw + Math.PI;
    at = nearRoad(road, e.x, e.z, 12, at.way);
  }
  return null;
}

/** How a way bends at a point, driven forwards: 1 over the bend's radius,
 *  more than 0 to the right. */
export function curveAt(w: Way, i: number): number {
  const a = wayAt(w, i - 3);
  const b = wayAt(w, i + 3);
  const run = Math.hypot(b.x - a.x, b.z - a.z);
  return run > 0 ? turnTo(a.yaw, b.yaw) / run : 0;
}
/** The radius of the bend at a point (big: straight). */
export const bendAt = (w: Way, i: number) =>
  1 / Math.max(1e-6, Math.abs(curveAt(w, i)));
