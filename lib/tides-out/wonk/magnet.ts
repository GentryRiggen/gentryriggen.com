import type { ToyId } from "../cars";
import { STEP } from "../drive";
import { clamp, smooth, TURN } from "../math";
import type { Held, Play } from "../openplay";
import { stood, take } from "../toybox";
import { TOYS } from "../toys";
import { frameOf, newFrame, times, turnOf, type Frame } from "./place";
import { event, hurl, launch } from "./toss";
import type { WonkEvent, WonkRule, WonkScene, WonkState } from "./types";

/** As many as stick. */
export const STUCK = 40;
/** How far off it pulls from, and how often one comes loose. */
const PULL = 52;
const EVERY = 0.07;
/** With nothing about, something comes from over the hill, this often. */
const STRAY = 0.42;
const STRAYS = 32;
/** After a fling it has to get its breath back. */
const REST = 1.1;
/** Stuck things are drawn smaller, or she would never see out. */
const SMALL = 0.66;
/** Magnetic, all of them. Nobody knows why the cows are. */
const FROM_AFAR: readonly ToyId[] = [
  "cow",
  "gnome",
  "toilet",
  "gnome",
  "cow",
  "fridge",
  "gnome",
  "duck",
  "sofa",
  "flamingo",
  "cow",
  "gnome",
  "tyre",
  "piano",
  "gnome",
  "cone",
  "dino",
];

/** Where the `i`th sticks: round her, then round those. Ahead, up, right. */
export function slotAt(i: number, out: number[]): void {
  const isOuter = i >= 15;
  const k = isOuter ? i - 15 : i;
  const n = isOuter ? STUCK - 15 : 15;
  // Even all over a ball, but for its top (the magnet) and its underside.
  const y = -0.25 + (((k * 7) % n) / n) * 1.05;
  const a = k * 2.39996 + (isOuter ? 1 : 0);
  const flat = Math.sqrt(1 - y * y);
  const by = (isOuter ? 1.5 : 1) * (0.95 + 0.1 * ((i * 0.37) % 1));
  // Less of it in front: she looks out between two cows.
  const ahead = Math.cos(a) * flat;
  out[0] = (ahead > 0 ? 4.6 : 5.6) * ahead * by - 0.4;
  out[1] = 3.2 + 4.3 * y * by;
  out[2] = 4.7 * Math.sin(a) * flat * by;
}

const FRAMES = new WeakMap<WonkState, Frame>();
const AT = [0, 0, 0];
const TILT: [number, number, number, number] = [0, 0, 0, 1];

function grab(w: WonkScene, p: Play, held: Omit<Held, "slot" | "q">): void {
  // The first free place: a hole in the lump is filled again.
  let slot = 0;
  while (p.held.some((h) => h.slot === slot)) slot += 1;
  const q = [0, 1, 2, 3].map(() => w.roll() - 0.5);
  const l = Math.hypot(...q) || 1;
  held.toy.isAwake = false;
  held.toy.fall = -1;
  p.held.push({ ...held, slot, q: q.map((x) => x / l) as Held["q"] });
}

/** The nearest thing not nailed down. */
function pull(w: WonkScene, p: Play): boolean {
  const { d } = w;
  let best: { s: Play["sets"][number]; i: number } | null = null;
  let near = PULL;
  for (const s of p.sets) {
    const { plan } = s;
    const isLoose = plan.kind === "rain" || plan.kind === "flung";
    if (!isLoose && Math.hypot(plan.x - d.x, plan.z - d.z) > plan.r + PULL + 60)
      continue;
    for (let i = 0; i < s.toys.length; i += 1) {
      const t = s.toys[i];
      const far = Math.hypot(t.x - d.x, t.z - d.z);
      if (far > near || Math.abs(t.y - d.y) > PULL) continue;
      near = far;
      best = { s, i };
    }
  }
  if (!best) return false;
  const t = best.s.toys[best.i];
  take(best.s, t);
  if (best.s.plan.kind === "rain" || best.s.plan.kind === "flung")
    best.s.all = undefined;
  grab(w, p, { toy: t, k: 0, from: { x: t.x, y: t.y, z: t.z } });
  return true;
}

/** One from over the hill. */
function call(w: WonkScene, p: Play, n: number): void {
  const { d, roll } = w;
  const id = FROM_AFAR[n % FROM_AFAR.length];
  const a = d.yaw + (roll() - 0.5) * 2.4;
  const far = 85 + 35 * roll();
  const x = d.x + Math.cos(a) * far;
  const z = d.z + Math.sin(a) * far;
  const from = { x, y: w.track.ground(x, z) + TOYS[id].high / 2, z };
  grab(w, p, { toy: stood(id, { ...from, yaw: roll() * TURN }), k: 0, from });
}

function letGo(w: WonkScene, p: Play, hard: number): void {
  const { d, roll } = w;
  for (const { toy: t } of p.held) {
    let dx = t.x - d.x;
    let dz = t.z - d.z;
    const l = Math.hypot(dx, dz);
    if (l < 0.5) {
      const a = roll() * TURN;
      dx = Math.cos(a);
      dz = Math.sin(a);
    } else {
      dx /= l;
      dz /= l;
    }
    const out = (34 + 34 * roll()) * hard;
    const x = Math.max(t.y, w.track.ground(t.x, t.z) + TOYS[t.id].high / 2);
    t.y = x;
    hurl(
      p,
      t,
      dx * out + d.vx * 0.55,
      (20 + 34 * roll()) * hard,
      dz * out + d.vz * 0.55
    );
  }
  p.held = [];
}

function carry(w: WonkScene, state: WonkState, p: Play): WonkEvent[] {
  const { d, stats, track } = w;
  const events: WonkEvent[] = [];
  let f = FRAMES.get(state);
  if (!f) FRAMES.set(state, (f = newFrame()));
  frameOf(track, d, STEP, f);
  turnOf(f, TILT);
  const size = stats.size ?? 1;
  const pace = Math.min(1, Math.hypot(d.vx, d.vz) / 50);
  // Turned over in the air, it all goes round her middle.
  const mid = d.turn !== 0 && !d.ride ? 2.2 * size : 0;
  for (const h of p.held) {
    const { toy: t } = h;
    slotAt(h.slot, AT);
    // Nothing in a heap of cows sits still.
    const wob = 0.22 * pace * Math.sin(state.t * 13 + h.slot * 2.1);
    const a = AT[0] * size;
    const b = (AT[1] + wob) * size - mid;
    const c = AT[2] * size;
    const x = d.x + f.f[0] * a + f.u[0] * b + f.r[0] * c;
    const y = d.y + mid + f.f[1] * a + f.u[1] * b + f.r[1] * c;
    const z = d.z + f.f[2] * a + f.u[2] * b + f.r[2] * c;
    if (h.k < 1) {
      const far = Math.hypot(h.from.x - x, h.from.z - z);
      h.k = Math.min(1, h.k + STEP / clamp(far / 95, 0.3, 1.1));
      if (h.k >= 1)
        events.push(
          event(
            "magnet",
            t.id === "cow" ? "moo" : t.id === "gnome" ? "hey" : "clang",
            { x, y, z },
            clamp(TOYS[t.id].heavy / 2, 0.2, 1)
          )
        );
    }
    // Slowly off the ground, then all at once.
    const k = h.k ** 2.2;
    const u = 1 - k;
    t.x = h.from.x * u + x * k;
    t.z = h.from.z * u + z * k;
    t.y = h.from.y * u + y * k + 13 * Math.sin(Math.PI * h.k) * u;
    t.size = Math.min(1, h.k * 9 + 0.1) * (1 - (1 - SMALL * size) * k);
    if (h.k < 1) {
      const s = Math.sin(h.k * 6);
      times([0, s, 0, Math.cos(h.k * 6)], h.q, t.q);
    } else times(TILT, h.q, t.q);
  }
  return events;
}

export const magnet: WonkRule = {
  name: "Sticky!",
  on: [
    "Your car is a giant magnet. Hide your cows!",
    "Everything wants a hug. Everything!",
    "Sticky car! Drive past some stuff. Any stuff!",
  ],
  off: [
    "The magnet has let go. Sorry, everybody!",
    "Unstuck! Those gnomes are not happy.",
  ],
  step(w, state, drive) {
    const { d, input, stats, play: p } = w;
    const { n } = state;
    const events: ReturnType<WonkRule["step"]> = [];
    const many = p ? p.held.length : 0;
    n.many = many;
    n.fling = (n.fling ?? 9) + STEP;
    n.stray = (n.stray ?? STRAY) - STEP;
    n.next = (n.next ?? 0) - STEP;
    const isPressed = input.isTurbo && !n.was;
    n.was = input.isTurbo ? 1 : 0;
    // A lump of cows is no racing car.
    const load = many / STUCK;
    events.push(
      ...drive(input, {
        ...stats,
        top: stats.top * (1 - 0.22 * load),
        spring: stats.spring * (1 + 0.1 * load),
      })
    );
    if (!p) return events;
    if (isPressed && many > 0 && n.fling > 0.4) {
      letGo(w, p, 1);
      n.fling = 0;
      if (!d.ride && d.downT < 0 && !d.isAir) {
        // Off they go, and up she goes.
        d.vy = 14 + 22 * smooth(0, 24, many);
        d.isAir = true;
        d.air = 0;
      }
      events.push(event("magnet", "fling", d, clamp(many / 24, 0.2, 1)));
      return events;
    }
    // What is thrown at somebody counts.
    if (n.fling < 1.4) {
      const loose = p.sets.find((s) => s.plan.kind === "flung");
      for (const t of loose?.toys ?? []) {
        if (!t.isAwake || Math.hypot(t.vx, t.vz) < 14) continue;
        for (const { drive: q } of p.cruisers)
          if (
            !q.isAir &&
            Math.abs(t.x - q.x) < 6 &&
            Math.abs(t.z - q.z) < 6 &&
            Math.abs(t.y - q.y) < 7
          )
            launch(q, q.vx + t.vx * 0.5, 26, q.vz + t.vz * 0.5);
      }
    }
    if (n.fling > REST && d.downT < 0) {
      n.hum = (n.hum ?? 0) - STEP;
      if (n.hum <= 0) {
        n.hum = 0.6;
        events.push(event("magnet", "hum", d, load));
      }
      if (many < STUCK && n.next <= 0) {
        n.next = EVERY;
        if (pull(w, p)) n.stray = STRAY;
      }
      if (n.stray <= 0) {
        n.stray = STRAY;
        n.calls = (n.calls ?? Math.floor(w.roll() * 9)) + 1;
        if (p.held.length < STRAYS) call(w, p, n.calls);
      }
      // The others feel it too.
      for (const { drive: q } of p.cruisers) {
        const dx = d.x - q.x;
        const dz = d.z - q.z;
        const far = Math.hypot(dx, dz);
        if (far > 60 || far < 15 || q.isAir) continue;
        q.vx += (dx / far) * 60 * STEP;
        q.vz += (dz / far) * 60 * STEP;
      }
    }
    events.push(...carry(w, state, p));
    return events;
  },
  end(w) {
    if (w.play) letGo(w, w.play, 0.5);
  },
};
