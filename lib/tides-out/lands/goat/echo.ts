import { STEP } from "../../drive";
import { clamp, dice, lerp, smooth } from "../../math";
import { makePlace } from "../place";
import type { Deck, LandRun, Level, Put } from "../types";
import { flyHer, goat, throwHer, withGoats, type GoatWorld } from "./herd";
import { ECHO, OOPS } from "./words";

/** The mountain at the far end honks back, and what it hits moves. */
export const FACE = { x: 384, y: 22, z: 0 } as const;
const MOUNTAIN_Y = -70;
const GAP = { from: 46, to: 100 } as const;
const HERD_X = 160;
const FLAG = { x: 322, z: 0 } as const;
const OUT_S = 0.42;
const MOUTH_S = 0.34;
const BACK_S = 0.5;
/** Nobody answers for this long, the last time. */
const HUSH_S = 1.5;
const ICE = [0, 1, 2, 3, 4, 5].flatMap((i) =>
  [-1, 1].map((k) => ({ x: GAP.from + 4.5 + i * 9.1, z: k * 6.2 }))
);
/** Where the icicles hang, over the road. */
const HANG = 25;

export const echo: Level = {
  id: "goat-5",
  name: "Honk if you hear me",
  line: ECHO.line,
  won: ECHO.won,
  oops: OOPS,
  says: [ECHO.ice, ECHO.faint, ECHO.quiet, ECHO.behind],
  wonk: null,
  quick: 10.5,
  world(seed) {
    const roll = dice(seed);
    const side = roll() < 0.5 ? -1 : 1;
    const isFar = roll() < 0.5;
    const gx = isFar ? 116 + 66 * roll() : -40 + 60 * roll();
    const bridge: Deck = {
      x: (GAP.from + GAP.to) / 2,
      z: 0,
      long: GAP.to - GAP.from + 4,
      wide: 24,
      // Not there yet.
      y: -800,
      kind: "none",
    };
    const things: Put[] = [
      { id: "icearch", x: (GAP.from + GAP.to) / 2, y: 0, z: 0, yaw: 0 },
      { id: "honksign", x: 20, z: 14, yaw: Math.PI, r: 1, h: 8 },
      { id: "pine", x: -26, z: -16, size: 0.8 },
      { id: "pine2", x: -38, z: -13, size: 1.2 },
      { id: "pine", x: 116, z: -15, size: 0.9 },
      { id: "pine2", x: 186, z: -15, size: 1.1 },
      { id: "pine2", x: 334, z: 17, size: 1.2 },
      { id: "pine", x: 338, z: -15, size: 0.9 },
      { id: "villager", x: 330, z: -6, yaw: 3, size: 1.2 },
      { id: "villager", x: 332, z: 7, yaw: 3.3, size: 1.2 },
    ];
    const w = makePlace({
      start: { x: -34, z: 0, yaw: 0 },
      floor: -34,
      decks: [
        { x: -4, z: 0, long: 100, wide: 40, y: 0 },
        { x: 149, z: 0, long: 98, wide: 40, y: 0 },
        { x: 322, z: 0, long: 58, wide: 58, y: 0, isRound: true },
        { x: gx, z: side * 25, long: 18, wide: 18, y: -0.4 },
        bridge,
      ],
      movers: [
        { id: "mountain", x: FACE.x + 26, y: MOUNTAIN_Y, z: 0, yaw: Math.PI },
        ...ICE.map((p, i) => ({
          id: "icicle",
          ...p,
          y: HANG + 1.5 * Math.sin(i * 5),
          yaw: i,
          size: 1 + 0.08 * Math.sin(i * 3),
          n: i,
        })),
      ],
      things,
      flag: FLAG,
      gnome: { x: gx, z: side * 27 },
      tune: "ice",
    });
    const herd = Array.from({ length: 6 }, (_, i) =>
      goat(
        HERD_X + (i % 2) * 2,
        0,
        (i - 2.5) * 6.4,
        Math.PI + 0.3 * Math.sin(i * 7),
        1.35,
        (i % 3) as 0 | 1 | 2
      )
    );
    return withGoats(
      w,
      [
        ...herd,
        goat(312, 0, -20, 2.7, 1.1, 0),
        goat(GAP.to + 8, 0, -16, 2.9, 1.1, 1),
      ],
      {
        rings: Array.from({ length: 5 }, () => ({
          x: 0,
          y: 0,
          z: 0,
          size: 1,
          isOn: false,
        })),
      }
    );
  },
  cam({ q, d, tall }) {
    const { n } = q;
    const isLong = n.big > 0 ? 1 : 0;
    return {
      eye: [
        d.x - 46 - tall * 16 - isLong * 8,
        d.y * 0.6 + 35 + tall * 18,
        d.z * 0.4 + 26,
      ],
      at: [d.x + 46 - tall * 6, d.y * 0.6 + 9, d.z * 0.5 - 2],
      fov: 52 + 12 * tall,
      quick: 6,
    };
  },
  step(r) {
    const { q, d } = r;
    const world = r.world as GoatWorld;
    const { n } = q;
    const [mountain, ...ice] = world.movers;
    q.stats = { weight: 1, size: 1 };
    n.stage ??= 0;
    n.mouth = Math.max(0, (n.mouth ?? 0) - STEP * 2);
    mountain.up = 1 + 0.018 * n.mouth * Math.sin(q.t * 50);
    if (r.isHonk && !n.echoT && !n.flyT) {
      n.echoT = STEP;
      n.ox = d.x;
      n.oz = d.z;
      // The last one is different; but only from the last ledge.
      n.big = n.stage === 2 && d.x > HERD_X + 6 ? 1 : 0;
    }
    if (n.echoT) wave(r, world);

    icicles(world, ice, r);
    faint(r, world);
    if (flyHer(r)) return;
    // There is a kerb of snow all along, but for where the gnome's ledge is.
    const ledge = world.gnome;
    const isLedge = !!ledge && Math.abs(d.x - ledge.x) < 9 && d.z * ledge.z > 0;
    if (d.x < 198 && !d.isAir && Math.abs(d.z) > 17 && !isLedge) {
      d.z = clamp(d.z, -17, 17);
      d.vz = 0;
    }
    // Solid as a wall, and quite as interested.
    if (n.stage < 2 && !n.faintT && d.x > HERD_X - 7 && d.x < HERD_X + 4) {
      d.x = HERD_X - 7;
      if (d.vx > 14) r.noise("g-meh", 0.5);
      d.vx = -Math.abs(d.vx) * 0.4;
    }
  },
  bot({ q, d }) {
    const { n } = q;
    if (n.flyT) return { x: FLAG.x, z: 0 };
    const isHonk = q.t % 0.5 < 0.02;
    const stage = n.stage ?? 0;
    if (stage === 0) return { x: 38, z: 0, isHonk, gas: d.x > 28 ? 0 : 1 };
    if (stage === 1)
      return {
        x: HERD_X - 12,
        z: 0,
        isHonk: isHonk && d.x > 90,
        gas: d.x > HERD_X - 26 ? 0 : 1,
      };
    return { x: 184, z: 0, isHonk, gas: d.x > 176 ? 0 : 1 };
  },
};

/** Out it goes, small; and back it comes, not small. */
function wave(r: LandRun, world: GoatWorld): void {
  const { q, d } = r;
  const { n } = q;
  const rings = world.rings!;
  const was = n.echoT;
  n.echoT += STEP;
  const t = n.echoT;
  const pass = (at: number) => was < at && t >= at;
  for (const o of rings) o.isOn = false;
  if (t < OUT_S) {
    rings.slice(0, 3).forEach((o, i) => {
      const u = t / OUT_S - i * 0.09;
      if (u <= 0) return;
      const x = lerp(n.ox + 5, FACE.x, u);
      Object.assign(o, { x, y: lerp(4, FACE.y, u), z: lerp(n.oz, 0, u) });
      Object.assign(o, { size: 3 + 5 * u, isOn: true });
    });
    return;
  }
  if (pass(OUT_S)) {
    r.puff("dust", FACE.x - 8, FACE.y + 16, 0, 26);
    r.noise("rumble");
  }
  const wait = OUT_S + (n.big ? HUSH_S : MOUTH_S);
  if (n.big && pass(OUT_S + 0.7)) r.say(ECHO.quiet);
  if (pass(wait)) {
    n.mouth = 1.4;
    r.noise("g-echo", n.big ? 1 : 0.4);
    if (n.big) {
      r.yell("HOOOOONK!", "Behind you!");
      r.say(ECHO.behind);
      r.noise("horn");
    } else r.yell("Honk!");
  }
  if (t < wait) return;
  const u = (t - wait) / BACK_S;
  // All the way round the world, and in at the back.
  const from = n.big ? d.x - 230 : FACE.x - 6;
  const to = n.big ? d.x : Math.min(d.x, HERD_X);
  const x = lerp(from, to, Math.min(1, u));
  rings.forEach((o, i) => {
    const k = u - i * 0.07;
    if (k <= 0 || k > 1) return;
    Object.assign(o, {
      x: lerp(from, to, k),
      y: n.big ? 8 : lerp(FACE.y, 8, k),
      z: d.z * k,
      size: (n.big ? 20 : 12) + 10 * k - i,
      isOn: true,
    });
  });
  if (n.big) {
    if (u < 1) return;
    n.echoT = 0;
    for (const o of rings) o.isOn = false;
    n.big = 0;
    r.noise("cannon");
    r.puff("dust", d.x, d.y + 3, d.z, 30);
    r.puff("star", d.x, d.y + 3, d.z, 16);
    throwHer(r, { x: FLAG.x - 5, y: 0, z: 0 }, 44, 2.1, 2);
    return;
  }
  if (n.stage === 0 && x < GAP.to + 6 && !n.iceT) {
    n.iceT = STEP;
    r.noise("ice");
    r.noise("creak");
  }
  if (n.stage === 1 && n.iceT > 1 && x < HERD_X + 8 && !n.faintT) {
    n.faintT = STEP;
    r.noise("g-meh", 0.9);
  }
  if (u >= 1.35) n.echoT = 0;
}

/** Down they come, broad end up: a row of stepping stones. */
function icicles(world: GoatWorld, ice: GoatWorld["movers"], r: LandRun): void {
  const { n } = r.q;
  if (!n.iceT) {
    for (const o of ice) o.roll = 0.012 * Math.sin(r.q.t * 2 + (o.n ?? 0));
    return;
  }
  const was = n.iceT;
  n.iceT += STEP;
  for (const o of ice) {
    const late = 0.12 + 0.045 * (o.n ?? 0);
    const t = n.iceT - late;
    const from = HANG + 1.5 * Math.sin((o.n ?? 0) * 5);
    if (t < 0) {
      o.roll = 0.05 * Math.sin(n.iceT * 60 + (o.n ?? 0));
      continue;
    }
    const down = from - 75 * t * t;
    o.roll = 0;
    if (down < -0.7 && o.v !== 1) {
      o.v = 1;
      r.noise("ice");
      r.puff("splash", o.x, 0, o.z, 7);
    }
    o.y = Math.max(-0.7, down);
  }
  if (was < 0.85 && n.iceT >= 0.85) {
    const bridge = world.decks.find((k) => k.kind === "none")!;
    bridge.y = -0.5;
    n.stage = Math.max(1, n.stage);
    r.say(ECHO.ice);
    r.noise("found");
    // Down there already? Up on top of it.
    const { d } = r;
    if (d.x > GAP.from - 4 && d.x < GAP.to + 4 && d.y < 0) d.y = 0.5;
  }
}

/** Stiff as boards, one after the other, and off the side of the road. They
 *  are quite all right. */
function faint(r: LandRun, world: GoatWorld): void {
  const { n } = r.q;
  const herd = world.goats.slice(0, 6);
  if (!n.faintT) return;
  const was = n.faintT;
  n.faintT += STEP;
  herd.forEach((g, i) => {
    const t = n.faintT - 0.1 - 0.09 * Math.abs(i - 2.5);
    const side = i < 3 ? -1 : 1;
    if (t < 0) return;
    g.isStiff = n.faintT < 4;
    const over = smooth(0, 0.3, t) * (1 - smooth(3.6, 4, t));
    g.roll = side * (Math.PI / 2) * over;
    const slide = smooth(0.25, 0.9, t);
    g.z = lerp((i - 2.5) * 6.4, side * (14.6 + (i % 3) * 1.4), slide);
    g.x = HERD_X + (i % 2) * 2 + slide * ((i % 3) - 1) * 6.5;
    g.y = 1.1 * over;
  });
  if (was < 0.45 && n.faintT >= 0.45) {
    r.noise("flump");
    r.noise("topple", 3);
    r.puff("dust", HERD_X, 1, -10, 14);
    r.puff("dust", HERD_X, 1, 10, 14);
  }
  if (was < 0.8 && n.faintT >= 0.8) {
    n.stage = 2;
    r.say(ECHO.faint);
  }
}
