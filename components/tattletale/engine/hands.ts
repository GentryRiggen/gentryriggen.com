import { KINDS } from "@/lib/tattletale/kinds";
import { BALL, isHid, seatNow } from "@/lib/tattletale/kid";
import { coverAt, deepest, standsAlong } from "@/lib/tattletale/seat";
import { linkOf, roomAt } from "@/lib/tattletale/house/space";
import type {
  Command,
  Link,
  Own,
  Room,
  Round,
  Spill,
} from "@/lib/tattletale/types";
import type { Eye } from "./eye";
import {
  bodyPoint,
  floorY,
  kidPoint,
  linkPoint,
  TALL,
  thingPoint,
  type Vec,
} from "./layout";

/**
 * Fingers into commands. One rule, and no exceptions: a tap tells them what to
 * do, and a drag looks around. Everything else has a control of its own, that
 * can be seen (ui/Controls.tsx).
 */

export type Hit =
  | { on: "self" }
  | { on: "gran" }
  | { on: "dog" }
  | { on: "thing"; key: number }
  /** One of the ten in your pocket. */
  | { on: "pocket"; kind: Own }
  | { on: "ball" }
  | { on: "spot"; id: string }
  | { on: "link"; id: string }
  | { on: "clock" }
  | { on: "toy" }
  | { on: "spill"; kind: Spill["kind"] }
  | { on: "floor"; f: number; x: number };

/** Looking: a tap only tells you what it is. Hiding: a tap does something. */
export type Way = "look" | "hide";

/** Farther than this and it is a drag. */
const SLOP = { mouse: 6, other: 12 };
/** Up and down the picture is further back and nearer: this much of a step. */
const SLANT = 0.8;

interface Finger {
  id: number;
  x0: number;
  y0: number;
  x: number;
  y: number;
  at: number;
  slop: number;
}

export interface Camera {
  pan(dx: number, dy: number): void;
  zoom(k: number, px: number, py: number): void;
  /** Let go of, still going at this many pixels a second. */
  fling(vx: number, vy: number): void;
  /** A tap: and if it was on the room you are in, the picture goes in. */
  enter(px: number, py: number, hit: Hit): void;
}

/** The way up, or down, from one end of a link. */
export interface Arrow extends Vec {
  link: string;
  isUp: boolean;
}

const same = (a: Hit, b: Hit): boolean => {
  if (a.on === "floor" && b.on === "floor")
    return a.f === b.f && Math.abs(a.x - b.x) < 0.8;
  return JSON.stringify(a) === JSON.stringify(b);
};

/** The bit of floor that it stands on. */
function placeOf(r: Round, hit: Hit): { f: number; x: number } | null {
  if (hit.on === "link") {
    const { a, b, isOneWay } = linkOf(r.house, hit.id);
    const far = isOneWay || r.kid.at.f < b.f ? b : a;
    return { f: far.f, x: far.x };
  }
  const at =
    hit.on === "floor"
      ? hit
      : hit.on === "thing"
        ? r.things.find((t) => t.key === hit.key)
        : hit.on === "spot"
          ? r.house.spots.find((s) => s.id === hit.id)
          : hit.on === "clock"
            ? r.house.clock
            : hit.on === "toy"
              ? r.toy
              : hit.on === "ball"
                ? r.ball
                : null;
  return at ? { f: at.f, x: at.x } : null;
}

const isIn = (v: Vec, { f, x0, x1 }: Room): boolean =>
  v.x > x0 && v.x < x1 && v.y < floorY(f) + TALL;

/** An arrow at each foot and head on your floor. */
export function arrowsOf(r: Round): Arrow[] {
  const { kid, house } = r;
  if (kid.at.link) return [];
  const out: Arrow[] = [];
  const end = (l: Link, isA: boolean) => {
    const [from, to] = isA ? [l.a, l.b] : [l.b, l.a];
    if (from.f !== kid.at.f || (l.isOneWay && !isA)) return;
    const way = Math.sign(to.x - from.x);
    const isUp = to.f > from.f;
    out.push({
      link: l.id,
      isUp,
      x: from.x + way * (isUp ? 0.62 : 0.3),
      y: floorY(from.f) + (isUp ? 1.25 : 0.62),
      z: -0.6,
    });
  };
  for (const l of house.links) {
    if (l.kind === "secret") continue;
    end(l, true);
    end(l, false);
  }
  return out;
}

export class Hands {
  private readonly fingers = new Map<number, Finger>();
  /** The one that may still turn out to be a tap. */
  private tapper: Finger | null = null;
  /** In a room: the finger that has hold of you. */
  private grip: Finger | null = null;
  /** A thumb on the dial. */
  private isTurning = false;
  /** Where it means you to be. */
  private want: { x: number; back: number; turn: number } | null = null;
  private vx = 0;
  private vy = 0;
  private lastMove = 0;
  private readonly keys = new Set<string>();
  /** Down since the last picture, and maybe up again by now: a nudge. */
  private readonly taps = new Set<string>();
  private wasKeys = false;
  private wasPad = new Set<number>();
  private goal: Hit | null = null;
  /** Where the keys have slid to. */
  private leant = 0;
  /** The cup that the keys are leaning, and whether they still are. */
  private cup: Round["kid"]["quiet"] = null;
  private isLeaning = false;
  way: Way = "look";
  /** Picked out of the ten with a controller. */
  chosen: number | null = null;

  constructor(
    private readonly eye: Eye,
    private readonly camera: Camera,
    private readonly round: () => Round | null,
    private readonly send: (c: Command) => void,
    /** Somebody wants to know what this is. */
    private readonly onLook: (hit: Hit) => void,
    /** A key for something that isn't the round's. */
    private readonly onKey: (does: "way" | "find" | "ready") => boolean
  ) {}

  get isDragging(): boolean {
    return this.fingers.size > 0 && this.tapper === null;
  }

  private get isHidden(): boolean {
    const r = this.round();
    return r !== null && isHid(r);
  }

  /** What is under a finger: near enough counts. */
  hit(px: number, py: number): Hit {
    const r = this.round()!;
    const { eye } = this;
    const { house, kid, gran } = r;
    const isLook = this.way === "look";
    // In a room there is that room: the rest is behind its walls.
    const inside = eye.inRoom;
    const isHere = (o: { f: number; x: number }) =>
      !inside || roomAt(house, o) === inside;
    const v = { x: 0, y: 0, z: 0 };
    const gap = (
      x: number,
      y: number,
      z: number,
      half: number,
      tall: number
    ) => {
      if (inside && !eye.isBefore(x, y, z)) return 1e3;
      const a = eye.toScreen(x, y, z);
      const k = eye.scaleAt({ x, y, z });
      const w = Math.max(23, half * k + 5);
      const h = Math.max(46, tall * k + 8);
      const dx = Math.max(0, Math.abs(px - a.x) - w);
      const cy = a.y - h / 2 + 4;
      const dy = Math.max(0, Math.abs(py - cy) - h / 2);
      // Among those it is on, the one whose middle is nearest.
      return dx + dy > 0 ? 1e3 : Math.abs(px - a.x) / w + Math.abs(py - cy) / h;
    };
    const { f, x } = eye.toHouse(px, py);
    let best: Hit = { on: "floor", f, x };
    let least = 1e3;
    const offer = (g: number, hit: Hit, weight = 1) => {
      if (g >= 1e3 || g * weight >= least) return;
      least = g * weight;
      best = hit;
    };
    // A tap on yourself does nothing, so you are never in the way of one.
    if (isLook) {
      kidPoint(r, v);
      const tall = kid.as ? KINDS[kid.as].tall : 1.1;
      offer(gap(v.x, v.y, v.z, 0.26, tall), { on: "self" }, 0.8);
      bodyPoint(house, gran.at, v);
      if (isHere(gran.at))
        offer(gap(v.x, v.y, v.z, 0.3, 1.9), { on: "gran" }, 0.9);
      if (r.dog && isHere(r.dog.at)) {
        bodyPoint(house, r.dog.at, v);
        offer(gap(v.x, v.y, v.z, 0.35, 0.6), { on: "dog" });
      }
      for (const s of r.spills.filter(isHere))
        offer(
          gap(s.x, floorY(s.f), 0.5, 0.3, 0.1),
          { on: "spill", kind: s.kind },
          1.2
        );
    }
    for (const t of r.things) {
      if (t.key === kid.carrying || !isHere(t)) continue;
      const { half, tall } = KINDS[t.kind];
      thingPoint(house, t, v);
      offer(gap(v.x, v.y, v.z, half, tall), { on: "thing", key: t.key });
    }
    if (r.ball && kid.carrying !== BALL && isHere(r.ball))
      offer(gap(r.ball.x, floorY(r.ball.f), 0.1, 0.16, 0.3), { on: "ball" });
    if (isHere(r.toy))
      offer(gap(r.toy.x, floorY(r.toy.f), 0.3, 0.16, 0.25), { on: "toy" }, 1.1);
    // On the curtain is behind it; on the floor before it is only the floor.
    const isLow = this.rise(px, py) < 0.14;
    // Seen from in there the floor before the stairs is as plain as they are.
    const isFloor = Boolean(inside) && isLow && eye.isFloor;
    for (const s of house.spots.filter(isHere))
      if (isLook || (!isLow && kid.carrying === null))
        offer(
          gap(s.x, floorY(s.f), -0.9, s.isLow ? s.half : 0.42, s.most ?? 1.5),
          { on: "spot", id: s.id },
          1.3
        );
    if (isHere(house.clock))
      offer(
        gap(house.clock.x, floorY(house.clock.f), -1, 0.34, 2.1),
        { on: "clock" },
        r.isClockLit ? 0.5 : 1.1
      );
    for (const l of isFloor ? [] : house.links) {
      if (l.kind === "secret") {
        for (const end of [l.a, l.b].filter(isHere))
          offer(
            gap(end.x, floorY(end.f), -1, 0.34, 1.8),
            { on: "link", id: l.id },
            1.2
          );
        continue;
      }
      // All the way along it, a good step deep.
      for (let i = 0; i <= 10; i += 1) {
        linkPoint(l, i / 10, v);
        if (inside && (v.y < floorY(inside.f) - 0.1 || !isIn(v, inside)))
          continue;
        offer(
          gap(v.x, v.y - 0.1, v.z, 0.22, 0.7),
          { on: "link", id: l.id },
          1.1
        );
      }
    }
    if (!isLook)
      for (const a of arrowsOf(r))
        offer(
          gap(a.x, a.y - 0.25, a.z, 0.3, 0.5),
          { on: "link", id: a.link },
          0.5
        );
    // Stood before the stairs, a tap on you is you: every round begins there.
    const does = gran.doing.do;
    if (
      (best as Hit).on === "link" &&
      !isLook &&
      !kid.isMoving &&
      does !== "gasp" &&
      does !== "chase"
    ) {
      kidPoint(r, v);
      const a = eye.toScreen(v.x, v.y, v.z);
      const k = eye.scaleAt(v);
      const tall = kid.as ? KINDS[kid.as].tall : 0.86;
      if (
        Math.abs(px - a.x) < Math.max(18, 0.24 * k) &&
        py < a.y + 10 &&
        py > a.y - tall * k
      )
        best = { on: "self" };
    }
    return best;
  }

  // ---- Fingers

  press(id: number, x: number, y: number, kind = "mouse"): void {
    if (!this.round()) return;
    const f: Finger = {
      id,
      x0: x,
      y0: y,
      x,
      y,
      at: performance.now(),
      slop: kind === "mouse" ? SLOP.mouse : SLOP.other,
    };
    this.fingers.set(id, f);
    this.tapper = this.fingers.size === 1 ? f : null;
    this.grip = this.tapper && this.isOnYou(x, y) ? f : null;
    if (this.grip) this.want = null;
    this.vx = 0;
    this.vy = 0;
    this.camera.fling(0, 0);
  }

  move(id: number, x: number, y: number): void {
    const f = this.fingers.get(id);
    if (!f || !this.round()) return;
    if (this.tapper === f) {
      if (Math.hypot(x - f.x0, y - f.y0) <= f.slop) return;
      this.tapper = null;
      // From here on it follows the finger exactly.
      f.x = x;
      f.y = y;
      this.lastMove = performance.now();
      return;
    }
    const dx = x - f.x;
    const dy = y - f.y;
    if (this.grip === f && this.canPlace) {
      f.x = x;
      f.y = y;
      this.lastMove = performance.now();
      this.slide(dx, dy);
      return;
    }
    const others = [...this.fingers.values()].filter((o) => o !== f);
    if (others.length === 0) {
      const now = performance.now();
      const dt = Math.max(0.004, (now - this.lastMove) / 1000);
      this.lastMove = now;
      const k = 1 - Math.exp(-dt * 22);
      this.vx += (dx / dt - this.vx) * k;
      this.vy += (dy / dt - this.vy) * k;
      this.camera.pan(dx, dy);
    } else {
      const o = others[0];
      const was = Math.hypot(f.x - o.x, f.y - o.y);
      const now = Math.hypot(x - o.x, y - o.y);
      this.camera.pan(dx / 2, dy / 2);
      if (was > 20 && now > 20)
        this.camera.zoom(was / now, (x + o.x) / 2, (y + o.y) / 2);
    }
    f.x = x;
    f.y = y;
  }

  release(id: number): void {
    const f = this.fingers.get(id);
    if (!f) return;
    this.fingers.delete(id);
    const isGrip = this.grip === f && this.tapper !== f;
    if (this.grip === f) this.grip = null;
    const r = this.round();
    if (!r) return;
    if (this.tapper === f) {
      this.tapper = null;
      const hit = this.hit(f.x0, f.y0);
      const y = this.rise(f.x0, f.y0);
      this.tap(r, hit, y);
      this.camera.enter(f.x0, f.y0, hit);
      return;
    }
    if (isGrip) return;
    const isStill = performance.now() - this.lastMove > 90;
    if (this.fingers.size === 0 && !isStill)
      this.camera.fling(this.vx, this.vy);
  }

  // ---- Putting yourself just so, from in the room

  /** You are a thing, in the room with the picture, and can be moved. */
  get canPlace(): boolean {
    const r = this.round();
    if (!r || !this.eye.isInside || this.way !== "hide" || r.ending)
      return false;
    const { kid } = r;
    return kid.as !== null && !kid.at.link && kid.legs.length === 0;
  }

  /** A hand is on you: the picture keeps still. */
  get isPlacing(): boolean {
    return (this.grip !== null && this.tapper !== this.grip) || this.isTurning;
  }

  /** What is being done to you by hand, this moment. */
  get putting(): "slide" | "turn" | null {
    if (this.isTurning) return "turn";
    return this.isPlacing ? "slide" : null;
  }

  private isOnYou(px: number, py: number): boolean {
    const r = this.round();
    if (!r || !this.canPlace) return false;
    const v = { x: 0, y: 0, z: 0 };
    kidPoint(r, v);
    const { half, tall } = KINDS[r.kid.as!];
    const a = this.eye.toScreen(v.x, v.y, v.z);
    const k = this.eye.scaleAt(v);
    return (
      Math.abs(px - a.x) < Math.max(28, half * k + 10) &&
      py < a.y + 16 &&
      py > a.y - Math.max(48, tall * k + 10)
    );
  }

  /** Along the floor, or the shelf: to the side as far as the finger went. */
  private slide(dx: number, dy: number): void {
    const r = this.round()!;
    const v = { x: 0, y: 0, z: 0 };
    kidPoint(r, v);
    const k = this.eye.scaleAt(v);
    const a = this.eye.turn;
    const aside = dx / k;
    const away = -dy / k / SLANT;
    this.nudge(
      aside * Math.cos(a) - away * Math.sin(a),
      aside * Math.sin(a) + away * Math.cos(a),
      0
    );
  }

  /** A thumb comes down on the dial, or goes. */
  holdDial(isOn: boolean): void {
    this.isTurning = isOn;
    this.want = null;
  }

  /** The dial: round by so much. */
  turnBy(by: number): void {
    if (this.canPlace) this.nudge(0, 0, by);
  }

  private nudge(x: number, back: number, turn: number): void {
    const r = this.round()!;
    const { kid, house } = r;
    const seat = seatNow(r);
    const want = (this.want ??= {
      ...(kid.aim ?? { x: seat.x, back: kid.back, turn: kid.turn }),
    });
    const clamp = (v: number, [a, b]: readonly [number, number]) =>
      Math.max(a, Math.min(b, v));
    want.x = clamp(want.x + x, standsAlong(house, kid.as!, seat));
    want.back = clamp(
      want.back + back,
      deepest(house, kid.as!, { ...seat, x: want.x })
    );
    want.turn += turn;
    this.send({ do: "fit", ...want });
  }

  /** How far up from the floor that is. */
  private rise(px: number, py: number): number {
    const at = this.eye.toHouse(px, py);
    return Math.max(0, at.y - floorY(at.f));
  }

  /** Taken away by the device: it was no tap. */
  lose(id: number): void {
    const f = this.fingers.get(id);
    if (this.tapper === f) this.tapper = null;
    if (this.grip === f) this.grip = null;
    this.fingers.delete(id);
  }

  /** A wheel turns to come closer; two fingers on a pad slide the picture. */
  wheel(
    x: number,
    y: number,
    dx: number,
    dy: number,
    isPinch: boolean,
    isLines: boolean
  ): void {
    if (!this.round()) return;
    const isWheel =
      isLines || (dx === 0 && Math.abs(dy) >= 40 && Number.isInteger(dy));
    if (isPinch) this.camera.zoom(Math.exp(dy * 0.011), x, y);
    else if (isWheel) this.camera.zoom(Math.exp(Math.sign(dy) * 0.14), x, y);
    else this.camera.pan(-dx, -dy);
  }

  // ---- What a tap does

  private tap(r: Round, hit: Hit, y: number): void {
    if (this.way === "look") {
      this.onLook(hit);
      return;
    }
    const does = r.gran.doing.do;
    const isChased = does === "gasp" || does === "chase";
    // The same place once more: hurry up.
    const isRun =
      isChased || Boolean(r.kid.isMoving && this.goal && same(hit, this.goal));
    if (hit.on === "clock" && r.isClockLit) {
      this.goal = hit;
      this.send({ do: "home", isRun: true });
      return;
    }
    // Hidden, only what has a control of its own does anything.
    if (this.isHidden) return;
    this.goal = hit;
    // With your arms full there is one thing to say: put it there.
    if (r.kid.carrying !== null) {
      const to = placeOf(r, hit);
      if (to) this.send({ do: "put", ...to, y });
      return;
    }
    // On the way to be something: a tap about there says hurry.
    const { errand } = r.kid;
    const to = placeOf(r, hit);
    if (
      errand.do === "be" &&
      to?.f === errand.seat.f &&
      Math.abs(to.x - errand.seat.x) < 0.9
    ) {
      const { kind, seat } = errand;
      this.send({
        do: "be",
        kind,
        at: { ...seat, y: r.kid.reach },
        isRun: true,
      });
      return;
    }
    switch (hit.on) {
      case "spot":
        this.send({ do: "hide", spot: hit.id, isRun });
        return;
      case "thing":
        this.beside(r, hit.key, y, isRun);
        return;
      case "ball":
        this.send({ do: "lift", key: BALL, isRun });
        return;
      case "link":
        this.send({ do: "go", f: 0, x: 0, isRun, link: hit.id });
        return;
      case "toy":
        this.send({ do: "squeak", isRun });
        return;
      case "clock":
      case "floor": {
        const { f, x } = hit.on === "clock" ? r.house.clock : hit;
        this.send({ do: "go", f, x, isRun, y });
      }
    }
  }

  /** To one of her things: what you could do with it is in your hand. */
  private beside(r: Round, key: number, y: number, isRun: boolean): void {
    const t = r.things.find((o) => o.key === key);
    if (!t) return;
    const { at } = r.kid;
    const isLeft = at.f === t.f ? at.x < t.x : t.x > 9;
    const x = t.x + (isLeft ? -1 : 1) * (KINDS[t.kind].half + 0.24);
    this.send({ do: "go", f: t.f, x, isRun, y });
  }

  // ---- The controls

  /** Something of hers, into your arms. */
  lift(key: number): void {
    this.goal = { on: "thing", key };
    this.send({ do: "lift", key, isRun: false });
  }
  drop(): void {
    this.send({ do: "drop" });
  }
  /** One of the ten, or only you: right here, or over there. */
  be(kind: Own, at?: { f: number; x: number; y: number }): void {
    const r = this.round();
    const does = r?.gran.doing.do;
    const isRun = does === "gasp" || does === "chase" || does === "tag";
    this.goal = at ? { on: "floor", f: at.f, x: at.x } : null;
    if (kind === "me") {
      if (!r) return;
      // A tap on yourself is you again, or you behind what you stand at.
      if (!at && isHid(r)) {
        this.hopOut();
        return;
      }
      const to = at ?? r.kid.at;
      const spot = coverAt(r.house, to.f, to.x);
      if (spot) this.send({ do: "hide", spot: spot.id, isRun });
      else if (at) this.send({ do: "go", ...at, isRun });
      return;
    }
    this.send({ do: "be", kind, at, isRun });
  }
  hopOut(): void {
    this.send({ do: "self" });
  }
  /** Count faster, please; or as you were. */
  hurry(): void {
    const r = this.round();
    if (r) this.send({ do: "hurry", isOn: !r.isHurried });
  }
  hush(isOn: boolean): void {
    this.send({ do: "hold", isOn });
  }
  /** In the small games: slide, and touch one of the titters. */
  lean(to: number): void {
    this.leant = Math.max(-1, Math.min(1, to));
    this.send({ do: "lean", to: this.leant });
  }
  pop(i: number): void {
    this.send({ do: "catch", i });
  }
  /** With a key or a button: whatever it is that wants a press. */
  private squeeze(r: Round, isDown: boolean): void {
    this.hush(isDown);
    const q = r.kid.quiet;
    if (!isDown || q?.id !== "titters") return;
    const i = q.all.findIndex((b) => !b.went && q.t >= b.at);
    if (i >= 0) this.pop(i);
  }
  shuffle(way: -1 | 0 | 1): void {
    this.send({ do: "stick", x: way, y: 0, isRun: false });
  }

  cancel(): void {
    // Whatever a finger was about to do, it didn't.
    this.fingers.clear();
    this.tapper = null;
    this.grip = null;
    this.isTurning = false;
    this.keys.clear();
    this.taps.clear();
    this.wasKeys = false;
    this.goal = null;
    if (!this.round()) return;
    this.send({ do: "hold", isOn: false, isAway: true });
    this.shuffle(0);
  }

  // ---- Keys, and a game controller

  key(code: string, isDown: boolean): boolean {
    const r = this.round();
    if (!r) return false;
    const isArrow = /^Arrow|^Key[WASD]$|^Shift/.test(code);
    const digit = /^Digit(\d)$/.exec(code);
    if (
      !isArrow &&
      !digit &&
      !["Space", "Enter", "KeyL", "KeyF", "KeyC", "KeyH", "KeyR"].includes(code)
    )
      return false;
    if (isDown && this.keys.has(code)) return true;
    if (isDown) {
      this.keys.add(code);
      this.taps.add(code);
    } else this.keys.delete(code);
    // 1 to 9 and 0: the pictures, in their order.
    const own = digit && r.pocket[(Number(digit[1]) + 9) % 10];
    if (own) {
      if (isDown) this.be(own.kind);
    } else if (code === "Space") this.squeeze(r, isDown);
    else if (isDown && code === "KeyL") this.onKey("way");
    else if (isDown && code === "KeyF") this.onKey("find");
    else if (isDown && code === "KeyC") this.arms(r);
    else if (isDown && code === "KeyH") this.be("me");
    else if (isDown && code === "Enter") this.act(r);
    else if (isDown && code === "KeyR") this.hurry();
    return true;
  }

  private near(r: Round) {
    return r.things
      .filter((t) => t.f === r.kid.at.f && Math.abs(t.x - r.kid.at.x) < 2)
      .sort(
        (a, b) => Math.abs(a.x - r.kid.at.x) - Math.abs(b.x - r.kid.at.x)
      )[0];
  }

  /** Enter: be what is picked out, or yourself again. */
  private act(r: Round): void {
    if (this.onKey("ready")) return;
    if (this.isHidden) {
      this.hopOut();
      return;
    }
    const own = r.pocket[this.chosen ?? 0];
    if (own && !own.isUsed) this.be(own.kind);
  }

  /** C: pick the nearest thing up, or put it down. */
  private arms(r: Round): void {
    if (this.isHidden) return;
    const near = this.near(r);
    if (r.kid.carrying !== null) this.drop();
    else if (near) this.lift(near.key);
  }

  /** Each picture. Keys walk you, or move the picture while you look. */
  tick(dt: number): void {
    const r = this.round();
    if (!r) return;
    const has = (...codes: string[]) =>
      codes.some((c) => this.keys.has(c) || this.taps.has(c));
    let x =
      (has("ArrowRight", "KeyD") ? 1 : 0) - (has("ArrowLeft", "KeyA") ? 1 : 0);
    let y =
      (has("ArrowUp", "KeyW") ? 1 : 0) - (has("ArrowDown", "KeyS") ? 1 : 0);
    let isRun = has("ShiftLeft", "ShiftRight");
    this.taps.clear();
    const pad =
      typeof navigator !== "undefined" ? navigator.getGamepads?.()[0] : null;
    if (pad) {
      if (Math.hypot(pad.axes[0] ?? 0, pad.axes[1] ?? 0) > 0.3) {
        x = pad.axes[0];
        y = -pad.axes[1];
        isRun = Math.hypot(x, y) > 0.85;
      }
      const [px, py] = [pad.axes[2] ?? 0, pad.axes[3] ?? 0];
      if (Math.hypot(px, py) > 0.25)
        this.camera.pan(-px * 900 * dt, -py * 900 * dt);
      this.buttons(pad, r);
    }
    const isOn = x !== 0 || y !== 0;
    if (this.way === "look") {
      if (isOn) this.camera.pan(-x * 700 * dt, y * 700 * dt);
      return;
    }
    // While there is a cup to keep level, left and right are for that.
    if (r.kid.quiet?.id === "balance") {
      if (this.cup !== r.kid.quiet) this.leant = r.kid.touch.lean;
      this.cup = r.kid.quiet;
      if (isOn) this.lean(this.leant + x * 2.4 * dt);
      if (this.wasKeys) this.shuffle(0);
      this.wasKeys = false;
      this.isLeaning = isOn;
      return;
    }
    this.cup = null;
    // Still leaning as it ends isn't walking off: let go of it first.
    if (this.isLeaning && isOn) return;
    this.isLeaning = false;
    if (isOn || this.wasKeys) this.send({ do: "stick", x, y, isRun });
    this.wasKeys = isOn;
  }

  /** The next of the ten that is still any good. */
  private choose(r: Round, way: -1 | 1): void {
    const n = r.pocket.length;
    let i = this.chosen ?? (way > 0 ? -1 : 0);
    for (let k = 0; k < n; k += 1) {
      i = (i + way + n) % n;
      if (!r.pocket[i].isUsed) break;
    }
    this.chosen = i;
  }

  /**
   * A: be it, or hop out. B: Shh. X: pick up. Y: look, or hide. The two at the
   * top go along the ten.
   */
  private buttons(pad: Gamepad, r: Round): void {
    const does: readonly ((isDown: boolean) => void)[] = [
      (isDown) => isDown && this.act(r),
      (isDown) => this.squeeze(r, isDown),
      (isDown) => isDown && this.arms(r),
      (isDown) => void (isDown && this.onKey("way")),
      (isDown) => isDown && this.choose(r, -1),
      (isDown) => isDown && this.choose(r, 1),
    ];
    does.forEach((act, i) => {
      const isDown = Boolean(pad.buttons[i]?.pressed);
      if (isDown === this.wasPad.has(i)) return;
      if (isDown) this.wasPad.add(i);
      else this.wasPad.delete(i);
      act(isDown);
    });
  }
}
