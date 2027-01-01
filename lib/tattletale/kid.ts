import {
  advance,
  crossed,
  floorEnds,
  inside,
  linkOf,
  linkSecs,
  ride,
  roomAt,
  route,
  RUN,
  TIPTOE,
} from "./house/space";
import { KINDS, SIZES } from "./kinds";
import type {
  Command,
  Errand,
  Gait,
  Link,
  Place,
  RoomId,
  Round,
  RoundEvent,
} from "./types";

/** You: where you go, what you are, and how badly you want to laugh. */

export const DT = 1 / 30;
export const FOLD = 0.34;
/** With something in your arms: the bigger, the slower. */
const LADEN = { small: 1.6, middle: 1.4, big: 1.15 };
/** Small feet are quick on the stairs; running, there is less to gain. */
const CLIMB = { walk: 1.7, run: 1.2 };
/** The ball is carried like a thing. */
export const BALL = -1;
const STRIDE = { run: 0.62, tiptoe: 0.44, shuffle: 0.3, carry: 0.42, still: 9 };
/** Prints before your feet are dry. */
const WET = 9;
const BREATH = 5;
const CATCH_BREATH = 3.2;

export type Say = (event: RoundEvent) => void;

const canUse =
  (r: Round) =>
  (link: Link): boolean =>
    link.kind !== "secret" || r.gran.mind.memory.knowsSecret;

const speedOf = (r: Round): number => {
  const { kid } = r;
  if (kid.as) return SIZES[KINDS[kid.as].size].shuffle;
  if (kid.carrying !== null) {
    const t = r.things.find((o) => o.key === kid.carrying);
    return LADEN[t ? KINDS[t.kind].size : "small"];
  }
  return kid.isRunning ? RUN : TIPTOE;
};

const climbOf = (r: Round): number =>
  r.kid.isRunning && !r.kid.as ? CLIMB.run : CLIMB.walk;

function stop(r: Round): void {
  const { kid } = r;
  kid.stick = null;
  kid.errand = { do: "stand" };
  // On the stairs you can't stand about: the legs you are on stay.
  kid.legs = kid.at.link && kid.legs[0] ? [kid.legs[0]] : [];
}

/** What can be done with something in your arms. */
const keeps = (e: Errand): boolean => e.do === "stand" || e.do === "put";

function send(r: Round, to: Place, isRun: boolean, errand: Errand): void {
  const { kid, house } = r;
  const isLaden = kid.carrying !== null && keeps(errand);
  kid.isRunning = isRun && !kid.as && !isLaden;
  const legs = route(
    house,
    kid.at,
    inside(house, to),
    canUse(r),
    speedOf(r),
    climbOf(r)
  );
  if (!legs) return;
  kid.stick = null;
  kid.legs = legs;
  kid.errand = errand;
}

const thingAt = (r: Round, key: number) =>
  key === BALL
    ? r.ball && { f: r.ball.f, x: r.ball.x, half: 0.16 }
    : (() => {
        const t = r.things.find((o) => o.key === key);
        return t && { f: t.f, x: t.x, half: KINDS[t.kind].half };
      })();

/** Beside it, on the side you are on, and in the same room. */
function beside(r: Round, at: Place, gap: number): Place {
  const room = roomAt(r.house, at);
  const isLeft = r.kid.at.f === at.f ? r.kid.at.x < at.x : at.x > r.kid.at.x;
  const first = at.x + (isLeft ? -gap : gap);
  const fits = (x: number) => x > room.x0 + 0.25 && x < room.x1 - 0.25;
  return { f: at.f, x: fits(first) ? first : at.x + (isLeft ? gap : -gap) };
}

/**
 * Where a thing stood before the round, if it is gone from there: a place with
 * nothing in it, where she expects to see one.
 */
export function emptyPlace(r: Round, key: number): Place | null {
  const t = r.things.find((o) => o.key === key);
  const was = r.gran.mind.marks.find((k) => k.key === key);
  if (!t?.isTouched || !was || r.kid.carrying === key) return null;
  if (t.f === was.f && Math.abs(t.x - was.x) < 0.8) return null;
  return { f: was.f, x: was.x };
}

export function unfold(r: Round, say: Say): void {
  const { kid } = r;
  if (kid.spot) {
    kid.spot = null;
    kid.fold = FOLD * 0.6;
  }
  if (kid.as) {
    kid.as = null;
    kid.copied = null;
    kid.fold = FOLD * 0.6;
    say({ is: "fold", kind: null });
  }
}

export function command(r: Round, c: Command, say: Say): void {
  const { kid, house } = r;
  if (r.phase === "over") return;
  if (c.do === "hold") {
    kid.isHolding = c.isOn;
    return;
  }
  if (c.do === "stick") {
    if (Math.hypot(c.x, c.y) < 0.15) {
      if (kid.stick) stop(r);
      return;
    }
    if (kid.spot) unfold(r, say);
    kid.stick = { x: c.x, y: c.y, isRun: c.isRun };
    kid.errand = { do: "stand" };
    if (!kid.at.link) kid.legs = [];
    return;
  }
  if (c.do === "self") {
    if (kid.as || kid.spot) {
      stop(r);
      unfold(r, say);
    } else stop(r);
    return;
  }
  if (kid.spot) unfold(r, say);
  switch (c.do) {
    case "go": {
      if (c.link) {
        const link = linkOf(house, c.link);
        const end = link.isOneWay || kid.at.f < link.b.f ? link.a : link.b;
        kid.isRunning = c.isRun && !kid.as && kid.carrying === null;
        const legs = route(
          house,
          kid.at,
          end,
          canUse(r),
          speedOf(r),
          climbOf(r)
        );
        if (!legs) return;
        kid.stick = null;
        kid.legs = [...legs, { link: link.id, isUp: end === link.a }];
        kid.errand = { do: "stand" };
      } else send(r, c, c.isRun, { do: "stand" });
      return;
    }
    case "become": {
      const t = thingAt(r, c.key);
      if (!t || c.key === BALL) return;
      send(r, beside(r, t, t.half * 2 + 0.14), c.isRun, {
        do: "become",
        key: c.key,
      });
      return;
    }
    case "hide": {
      const spot = house.spots.find((s) => s.id === c.spot);
      if (!spot) return;
      if (kid.as) unfold(r, say);
      send(r, spot, c.isRun, { do: "hide", spot: spot.id });
      return;
    }
    case "fill": {
      // Empty, or there is nothing to fill.
      const at = emptyPlace(r, c.key);
      if (!at) return;
      if (kid.as) unfold(r, say);
      send(r, at, c.isRun, { do: "fill", key: c.key });
      return;
    }
    case "lift": {
      const t = thingAt(r, c.key);
      if (!t || kid.carrying === c.key) return;
      if (kid.as) unfold(r, say);
      send(r, beside(r, t, t.half + 0.24), c.isRun, {
        do: "lift",
        key: c.key,
      });
      return;
    }
    case "put": {
      if (kid.carrying === null) return;
      const t = thingAt(r, kid.carrying)!;
      const at = inside(house, c);
      send(r, beside(r, at, t.half + 0.24), false, {
        do: "put",
        f: at.f,
        x: at.x,
      });
      return;
    }
    case "drop":
      if (kid.carrying === null || kid.at.link) return;
      stop(r);
      putDown(r, null, say);
      return;
    case "squeak":
      send(r, r.toy, c.isRun, { do: "squeak" });
      return;
    case "home":
      if (kid.as) unfold(r, say);
      send(r, house.clock, c.isRun, { do: "home" });
  }
}

/** Is there a way up or down here, that way? */
function linkHere(
  r: Round,
  isUpwards: boolean
): { link: Link; isUp: boolean } | null {
  for (const link of r.house.links) {
    if (link.kind === "secret") continue;
    for (const isUp of [true, false]) {
      if (!isUp && link.isOneWay) continue;
      const [from, to] = isUp ? [link.a, link.b] : [link.b, link.a];
      if (from.f !== r.kid.at.f || to.f > from.f !== isUpwards) continue;
      if (Math.abs(from.x - r.kid.at.x) < 0.45) return { link, isUp };
    }
  }
  return null;
}

function throughDoor(r: Round, i: number, isRun: boolean, say: Say): void {
  const d = r.doors[i];
  d.swing = 0.5;
  if (isRun) {
    if (!d.isOpen)
      say({ is: "door", id: d.id, isOpen: true, who: "kid", isLoud: true });
    d.isOpen = true;
    d.by = "kid";
  } else if (d.isOpen) {
    d.isOpen = false;
    d.by = null;
    say({ is: "door", id: d.id, isOpen: false, who: "kid", isLoud: false });
  } else
    say({ is: "door", id: d.id, isOpen: false, who: "kid", isLoud: false });
}

function footfall(
  r: Round,
  gait: Gait,
  was: number,
  moved: number,
  say: Say
): void {
  const { kid } = r;
  if (gait === "run" && !kid.at.link)
    for (const s of r.spills)
      if (s.f === kid.at.f && was < s.x !== kid.at.x < s.x) {
        kid.wet = WET;
        kid.wetWith = s.kind;
        kid.trail += 1;
        say({ is: "splat", spill: s.kind, at: { f: s.f, x: s.x } });
      }
  kid.stride += moved;
  if (kid.stride < STRIDE[gait]) return;
  kid.stride = 0;
  say({ is: "step", who: "kid", gait, at: { f: kid.at.f, x: kid.at.x } });
  // Only running feet leave prints; tiptoe wipes them.
  if (kid.wet <= 0 || kid.at.link) return;
  kid.wet -= 1;
  if (gait !== "run") return;
  r.prints.push({
    id: r.prints.length,
    f: kid.at.f,
    x: kid.at.x,
    face: kid.at.face,
    kind: kid.wetWith,
    trail: kid.trail,
  });
}

function onLink(r: Round, link: Link, say: Say): void {
  const at = { f: r.kid.at.f, x: r.kid.at.x };
  if (link.kind === "slide") say({ is: "slide", at });
  else if (link.kind === "secret") say({ is: "secret", at, who: "kid" });
  else if (link.isLoud) say({ is: "creak", at });
}

function byStick(r: Round, say: Say): number {
  const { kid, house } = r;
  const s = kid.stick!;
  kid.isRunning = s.isRun && !kid.as && kid.carrying === null;
  const speed = speedOf(r);
  if (kid.at.link) return 0;
  if (Math.abs(s.y) > 0.55 && Math.abs(s.y) > Math.abs(s.x) * 0.8) {
    const here = linkHere(r, s.y > 0);
    if (here) {
      kid.legs = [{ link: here.link.id, isUp: here.isUp }];
      return 0;
    }
    // Near one: walk to it.
    const near = house.links
      .flatMap((l) =>
        l.kind === "secret"
          ? []
          : [
              ...(l.a.f === kid.at.f && l.b.f > l.a.f === s.y > 0 ? [l.a] : []),
              ...(l.b.f === kid.at.f && !l.isOneWay && l.a.f > l.b.f === s.y > 0
                ? [l.b]
                : []),
            ]
      )
      .filter((p) => Math.abs(p.x - kid.at.x) < 1.4)
      .sort((p, q) => Math.abs(p.x - kid.at.x) - Math.abs(q.x - kid.at.x))[0];
    if (near) return walk(r, Math.sign(near.x - kid.at.x), speed, say);
  }
  if (Math.abs(s.x) < 0.2) return 0;
  return walk(r, Math.sign(s.x), speed, say);
}

function walk(r: Round, way: number, speed: number, say: Say): number {
  const { kid, house } = r;
  const [a, b] = floorEnds(house, kid.at.f);
  const was = kid.at.x;
  kid.at.x = Math.max(a, Math.min(b, was + way * speed * DT));
  kid.at.face = way > 0 ? 1 : -1;
  const door = crossed(house, kid.at.f, was, kid.at.x);
  if (door !== null) throughDoor(r, door, kid.isRunning, say);
  return Math.abs(kid.at.x - was);
}

/** What you have in your arms goes where you go. */
function carry(r: Round): void {
  const { kid } = r;
  if (kid.carrying === null) return;
  const t = held(r);
  if (!t) return;
  t.f = kid.at.f;
  t.x = kid.at.x + (kid.at.link ? 0 : kid.at.face * 0.18);
}

const held = (r: Round): Place | null | undefined =>
  r.kid.carrying === BALL
    ? r.ball
    : r.things.find((o) => o.key === r.kid.carrying);

/** The nearest x to there where it stands in nothing else. */
function clear(
  r: Round,
  key: number,
  at: Place,
  half: number,
  [a, b]: readonly [number, number]
): number {
  const others = r.things.filter((o) => o.key !== key && o.f === at.f);
  const x = Math.max(a, Math.min(b, at.x));
  for (let off = 0; off < 1.2; off += 0.1)
    for (const way of [1, -1]) {
      const to = x + off * way;
      if (to < a || to > b) continue;
      if (
        others.every(
          (o) => Math.abs(o.x - to) > (KINDS[o.kind].half + half) * 0.9
        )
      )
        return to;
    }
  return x;
}

/** Down it goes: there, or in front of you; never in a doorway. */
export function putDown(r: Round, at: Place | null, say: Say): void {
  const { kid, house } = r;
  const t = held(r);
  const key = kid.carrying;
  kid.carrying = null;
  if (!t || key === null) return;
  const thing = r.things.find((o) => o.key === key);
  const half = thing ? KINDS[thing.kind].half : 0.16;
  const from = kid.at.link ? linkEnd(r) : kid.at;
  const want = at ?? { f: from.f, x: from.x + kid.at.face * (half + 0.2) };
  const room = roomAt(house, at ?? from);
  t.f = want.f;
  t.x = clear(r, key, { f: want.f, x: want.x }, half, [
    room.x0 + half + 0.08,
    room.x1 - half - 0.08,
  ]);
  say({ is: "put", key, at: { f: t.f, x: t.x } });
}

/** The end of the stairs you are nearer to. */
function linkEnd(r: Round): Place {
  const link = linkOf(r.house, r.kid.at.link!);
  return r.kid.at.t < 0.5 ? link.a : link.b;
}

function pickUp(r: Round, key: number, say: Say): void {
  const { kid } = r;
  const t = thingAt(r, key);
  if (!t || t.f !== kid.at.f || Math.abs(t.x - kid.at.x) > 1.6) return;
  kid.at.face = t.x >= kid.at.x ? 1 : -1;
  kid.carrying = key;
  const thing = r.things.find((o) => o.key === key);
  if (thing) {
    thing.isTouched = true;
    if (thing.isLit) {
      thing.isLit = false;
      say({ is: "unplug", key });
    }
  }
  say({ is: "lift", key, at: { f: kid.at.f, x: kid.at.x } });
}

/** One step of you. Says what happened; Gran hears it from there. */
export function stepKid(r: Round, say: Say): void {
  const { kid, house } = r;
  kid.isMoving = false;
  if (kid.fold > 0) {
    kid.fold = Math.max(0, kid.fold - DT);
    return;
  }
  // Your arms are wanted for something else: down it goes first.
  if (kid.carrying !== null && !kid.at.link && !keeps(kid.errand))
    putDown(r, null, say);
  const was = kid.at.x;
  let gait: Gait = "still";
  let moved = 0;
  if (kid.at.link && kid.legs.length === 0) {
    // Let go of on the stairs: carry on the way you were going.
    const link = linkOf(house, kid.at.link);
    ride(
      link,
      kid.at,
      kid.at.face === Math.sign(link.b.x - link.a.x),
      linkSecs(link, speedOf(r), climbOf(r)),
      DT
    );
    moved = speedOf(r) * DT;
  } else if (kid.legs.length > 0) {
    const out = advance(house, kid.at, kid.legs, speedOf(r), DT, climbOf(r));
    moved = out.moved;
    if (out.door !== null) throughDoor(r, out.door, kid.isRunning, say);
    if (out.took) onLink(r, out.took, say);
    if (out.isThere) arrive(r, say);
  } else if (kid.stick) moved = byStick(r, say);
  if (moved > 1e-5) {
    gait =
      kid.carrying !== null
        ? "carry"
        : kid.as
          ? "shuffle"
          : kid.isRunning
            ? "run"
            : "tiptoe";
    kid.isMoving = true;
    footfall(r, gait, was, moved, say);
  }
  kid.gait = gait;
  carry(r);
}

function arrive(r: Round, say: Say): void {
  const { kid } = r;
  const e = kid.errand;
  kid.errand = { do: "stand" };
  kid.isRunning = false;
  if (e.do === "lift") pickUp(r, e.key, say);
  else if (e.do === "put") {
    kid.at.face = e.x >= kid.at.x ? 1 : -1;
    putDown(r, e, say);
  } else if (e.do === "become" || e.do === "fill") {
    const t = r.things.find((o) => o.key === e.key);
    if (!t) return;
    const isBy = t.f === kid.at.f && Math.abs(t.x - kid.at.x) <= 1.6;
    if (e.do === "become" && !isBy) return;
    kid.as = t.kind;
    kid.copied = t.key;
    kid.fold = FOLD;
    say({ is: "fold", kind: t.kind });
  } else if (e.do === "hide") {
    kid.spot = e.spot;
    kid.fold = FOLD;
    say({ is: "hid", spot: e.spot });
  } else if (e.do === "squeak") say({ is: "squeak", at: { ...r.toy } });
}

/**
 * The giggle: it grows while she is near, and gallops while she is using you.
 * Holding it in costs breath.
 */
export function stepGiggle(
  r: Round,
  gap: number,
  isUsed: boolean,
  say: Say
): void {
  const { kid, night } = r;
  const isHidden = kid.as !== null || kid.spot !== null;
  const isNear = isHidden && gap < 2.6;
  if (kid.isHolding && kid.breath > 0 && (isNear || isUsed)) {
    kid.breath = Math.max(0, kid.breath - DT / BREATH);
    kid.giggle = Math.max(0, kid.giggle - 0.05 * DT);
    if (kid.breath > 0) return;
    // All out of breath: it nearly bursts.
    kid.giggle = Math.min(0.97, kid.giggle + 0.12);
    return;
  }
  if (!kid.isHolding || !isNear)
    kid.breath = Math.min(1, kid.breath + DT / CATCH_BREATH);
  if (!isNear && !isUsed) {
    kid.giggle = Math.max(0, kid.giggle - 0.14 * DT);
    return;
  }
  const size = kid.as ? SIZES[KINDS[kid.as].size].tickle : 1;
  const rate = isUsed ? 0.6 : 0.23 * (1 - gap / 2.9);
  kid.giggle += rate * size * night.tickle * DT;
  if (kid.giggle < 1) return;
  kid.giggle = 0.4;
  say({ is: "giggle", at: { f: kid.at.f, x: kid.at.x } });
}

export const kidRoom = (r: Round): RoomId => roomAt(r.house, r.kid.at).id;
