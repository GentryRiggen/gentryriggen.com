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
import { newQuiet, stepQuiet } from "./quiet";
import {
  deepest,
  keepIn,
  limitOf,
  seatAt,
  settle,
  standsAlong,
  surfaceAt,
} from "./seat";
import type {
  Command,
  Errand,
  Gait,
  KindId,
  Link,
  Place,
  RoomId,
  Round,
  RoundEvent,
  Seat,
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
  kid.push = null;
  kid.aim = null;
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

/** Where that would stand, put down there, with nothing else in its place. */
export function freeSeat(
  r: Round,
  kind: KindId,
  f: number,
  x: number,
  y: number,
  but: number | null = r.kid.carrying
): Seat {
  const others = r.things.filter((t) => t.key !== but);
  return settle(r.house, others, kind, seatAt(r.house, kind, f, x, y));
}

/** As a thing, or behind one: she doesn't see you. */
export const isHid = ({ kid }: Round): boolean =>
  kid.as !== null || kid.spot !== null;

/** Is it in your pocket, and not found out yet? */
export const mayBe = (r: Round, kind: KindId): boolean =>
  r.pocket.some((o) => o.kind === kind && !o.isUsed);

/** No further back than anybody would put it, and facing the room. */
function asItComes({ kid }: Round): void {
  kid.back = 0;
  kid.turn = 0;
  kid.fit = 0;
  kid.aim = null;
}

export function unfold(r: Round, say: Say): void {
  const { kid } = r;
  if (!isHid(r)) return;
  const { isUp, spot } = kid;
  kid.as = null;
  kid.isUp = false;
  kid.spot = null;
  asItComes(r);
  kid.fold = FOLD * 0.6;
  say({ is: "fold", kind: null, at: { f: kid.at.f, x: kid.at.x, isUp, spot } });
}

export function command(r: Round, c: Command, say: Say): void {
  const { kid, house } = r;
  if (r.phase === "over") return;
  if (c.do === "hold") {
    kid.touch.isDown = c.isOn;
    if (c.isAway && kid.quiet) kid.touch.rest = BACK;
    return;
  }
  if (c.do === "lean") {
    kid.touch.lean = c.to;
    return;
  }
  if (c.do === "catch") {
    kid.touch.caught = c.i;
    return;
  }
  if (c.do === "stick") {
    if (Math.hypot(c.x, c.y) < 0.15) {
      // The lightest tap is still a whole nudge.
      if (kid.push && kid.push.secs < NUDGE) kid.push.isLetGo = true;
      else if (kid.stick) stop(r);
      return;
    }
    const way = c.x < 0 ? -1 : 1;
    if (!kid.as) kid.push = null;
    else if (kid.push?.way !== way || kid.push.isLetGo)
      kid.push = { way, secs: 0, held: 0, isLetGo: false };
    if (!kid.as) unfold(r, say);
    kid.reach = 0;
    kid.stick = { x: c.x, y: c.y, isRun: c.isRun };
    kid.errand = { do: "stand" };
    if (!kid.at.link) kid.legs = [];
    return;
  }
  if (c.do === "fit") {
    // On your way somewhere, or up to something else: not now.
    if (!kid.as || kid.at.link || kid.legs.length > 0) return;
    kid.stick = null;
    kid.push = null;
    kid.aim = { x: c.x, back: c.back, turn: c.turn };
    return;
  }
  kid.aim = null;
  if (c.do === "self") {
    stop(r);
    unfold(r, say);
    return;
  }
  // Nobody walks about behind a curtain.
  if (!kid.as) unfold(r, say);
  switch (c.do) {
    case "go": {
      kid.reach = c.y ?? 0;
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
    case "be": {
      if (!mayBe(r, c.kind) || (kid.as === c.kind && !c.at)) return;
      const from = kid.at.link ? linkEnd(r) : kid.at;
      const { f, x, y } = c.at ?? { ...from, y: kid.reach };
      const seat = freeSeat(r, c.kind, f, x, y);
      if (kid.carrying !== null) putDown(r, null, say);
      if (c.at && kid.as) unfold(r, say);
      // You know where you are going, and she isn't looking: be quick.
      send(r, seat, Boolean(c.isRun), { do: "be", kind: c.kind, seat });
      kid.reach = y;
      return;
    }
    case "hide": {
      const spot = house.spots.find((s) => s.id === c.spot);
      if (!spot) return;
      if (kid.as) unfold(r, say);
      if (kid.carrying !== null) putDown(r, null, say);
      send(r, spot, Boolean(c.isRun), { do: "hide", spot: spot.id });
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
      const thing = r.things.find((o) => o.key === kid.carrying);
      const at = inside(house, c);
      // The ball only ever lies on the floor.
      const seat: Seat = thing
        ? freeSeat(r, thing.kind, at.f, at.x, c.y, thing.key)
        : { ...at, isUp: false, spot: null };
      send(r, beside(r, seat, t.half + 0.24), false, { do: "put", seat });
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
  if (kid.as && kid.push) return shuffle(r, kid.push, speed, say);
  return walk(r, Math.sign(s.x), speed, say);
}

/** A tap is this long, at least, and goes about three centimetres. */
const NUDGE = 0.1;
/** It starts as slow as this, and only then goes as fast as it can. */
const INCH = 0.3;
const SLOWLY = 0.45;
const SPED = 1.15;
/** Up against something, you have to mean it. */
const MEANT = 0.45;

/**
 * A thing, a hair at a time: it starts slowly, so that a tap is a nudge, and
 * comes to rest against what it meets. Keep pushing, and it goes on past.
 */
function shuffle(
  r: Round,
  push: NonNullable<Round["kid"]["push"]>,
  speed: number,
  say: Say
): number {
  const { kid } = r;
  const { way } = push;
  const k = Math.max(0, Math.min(1, (push.secs - SLOWLY) / (SPED - SLOWLY)));
  push.secs += DT;
  const was = kid.at.x;
  const end = limitOf(r.house, r.things, kid.as!, seatNow(r), way);
  const fast = INCH + (speed - INCH) * k;
  let moved = 0;
  if (!end || (end.x - was) * way > fast * DT) {
    push.held = 0;
    moved = walk(r, way, fast, say);
  } else {
    // As far as it goes, and then a push to get past.
    kid.at.x = end.x;
    moved = Math.abs(end.x - was);
    push.held += DT;
    if (push.held > MEANT && !end.isFirm) moved = walk(r, way, fast, say);
  }
  if (push.isLetGo && push.secs >= NUDGE - 1e-6) stop(r);
  return moved;
}

/** As a thing: where you stand, and how. */
export const seatNow = ({ kid }: Round): Seat => ({
  f: kid.at.f,
  x: kid.at.x,
  isUp: kid.isUp,
  spot: kid.spot,
  back: kid.back,
  turn: kid.turn,
  fit: kid.fit,
});

/** Turning, in radians a second; and back or forward, in steps a second. */
const SPIN = 3.4;
const INWARDS = 1.3;
/** A hand is quicker than small feet under a big thing. */
const HANDY = 1.3;
/** This far, or turned by this much, and you are where your hand put you. */
const MINE = { far: 0.16, turn: 0.4 };

const towards = (from: number, to: number, most: number): number =>
  Math.max(-most, Math.min(most, to - from));

/**
 * After your finger, from in the room: along, further back or nearer, and
 * round. Never through the next one, unless you are well behind it or before.
 */
function fit(r: Round, say: Say): number {
  const { kid, house } = r;
  const aim = kid.aim!;
  const { as } = kid;
  const seat = seatNow(r);
  const { f, x } = kid.at;
  const wide = standsAlong(house, as!, seat);
  let to = Math.max(wide[0], Math.min(wide[1], aim.x));
  const way = to < x ? -1 : 1;
  const end = limitOf(house, r.things, as!, seat, way);
  if (end && (to - end.x) * way > 0) to = end.x;
  let along = towards(x, to, Math.max(speedOf(r), HANDY) * DT);
  const deep = deepest(house, as!, { ...seat, x: x + along });
  // Before a table, come forward first.
  if (kid.back > deep[1] + 0.03 && deep[1] < deepest(house, as!, seat)[1])
    along = 0;
  const back = towards(
    kid.back,
    Math.max(deep[0], Math.min(deep[1], aim.back)),
    INWARDS * DT
  );
  const turn = towards(kid.turn, aim.turn, SPIN * DT);
  const gone = Math.hypot(along, back);
  if (gone + Math.abs(turn) < 1e-4) {
    kid.aim = null;
    return 0;
  }
  kid.back += back;
  kid.turn += turn;
  kid.fit = Math.min(1, kid.fit + gone / MINE.far + Math.abs(turn) / MINE.turn);
  if (along) {
    kid.at.x = x + along;
    kid.at.face = along > 0 ? 1 : -1;
    const door = crossed(house, f, x, kid.at.x);
    if (door !== null) throughDoor(r, door, false, say);
  }
  return gone + Math.abs(turn) * 0.2;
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

/** Down it goes: there, or in front of you. */
export function putDown(r: Round, at: Seat | null, say: Say): void {
  const { kid } = r;
  const t = held(r);
  const key = kid.carrying;
  kid.carrying = null;
  if (!t || key === null) return;
  const thing = r.things.find((o) => o.key === key);
  const half = thing ? KINDS[thing.kind].half : 0.16;
  const from = kid.at.link ? linkEnd(r) : kid.at;
  const x = from.x + kid.at.face * (half + 0.2);
  if (thing)
    Object.assign(thing, at ?? freeSeat(r, thing.kind, from.f, x, 0, key));
  else {
    t.f = at?.f ?? from.f;
    t.x = keepIn(r.house, t.f, at?.x ?? x, half);
  }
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
    thing.isUp = false;
    thing.spot = null;
    if (thing.isLit) {
      thing.isLit = false;
      say({ is: "unplug", key });
    }
  }
  say({ is: "lift", key, at: { f: kid.at.f, x: kid.at.x } });
}

/** A thing that shuffles comes out from behind, and down off a table. */
function hopDown(r: Round): void {
  const { kid, house } = r;
  if (kid.isUp && !surfaceAt(house, kid.at.f, kid.at.x)) kid.isUp = false;
  const spot = kid.spot && house.spots.find((s) => s.id === kid.spot);
  if (spot && Math.abs(spot.x - kid.at.x) > spot.half + 0.2) kid.spot = null;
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
  else if (kid.aim && kid.as) moved = fit(r, say);
  if (moved > 1e-5) {
    if (kid.as) hopDown(r);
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

/** Hop: you are it, there. */
function become(r: Round, kind: KindId, seat: Seat, say: Say): void {
  const { kid } = r;
  kid.at.f = seat.f;
  kid.at.x = seat.x;
  kid.as = kind;
  kid.isUp = seat.isUp;
  kid.spot = seat.spot;
  asItComes(r);
  kid.fold = FOLD;
  say({ is: "fold", kind, at: seat });
}

function arrive(r: Round, say: Say): void {
  const { kid } = r;
  const e = kid.errand;
  kid.errand = { do: "stand" };
  kid.isRunning = false;
  if (e.do === "lift") pickUp(r, e.key, say);
  else if (e.do === "put") {
    kid.at.face = e.seat.x >= kid.at.x ? 1 : -1;
    putDown(r, e.seat, say);
  } else if (e.do === "be") {
    if (mayBe(r, e.kind)) become(r, e.kind, e.seat, say);
  } else if (e.do === "hide") {
    kid.spot = e.spot;
    kid.fold = FOLD;
    say({
      is: "hid",
      at: { f: kid.at.f, x: kid.at.x, isUp: false, spot: e.spot },
    });
  } else if (e.do === "squeak") say({ is: "squeak", at: { ...r.toy } });
}

/** So near that you want to laugh. */
const NEAR = 2.6;
/** It tickles this much before you have to do something about it. */
const TICKLES = 0.38;
/** She has to be away this long before old titters are forgotten. */
const FORGOTTEN = 4;

/** How hard it is to keep quiet just now, 0 to 1. */
export function hardnessOf(r: Round, isUsed: boolean): number {
  const size = r.kid.as ? KINDS[r.kid.as].size : "middle";
  return (
    r.night.hush +
    (isUsed ? 0.15 : 0) +
    (size === "small" ? 0.1 : size === "big" ? -0.1 : 0)
  );
}

/** Back from a pause, a small game waits this long for your finger. */
const BACK = 0.8;

/**
 * The giggle: it grows while she is near, and gallops while she is using you.
 * When it tickles there is a small game to keep it in (quiet.ts). Once or
 * twice it is only a titter; after that the whole giggle gets out.
 */
export function stepGiggle(
  r: Round,
  gap: number,
  isUsed: boolean,
  say: Say
): void {
  const { kid, night } = r;
  const { touch } = kid;
  const isNear = isHid(r) && (gap < NEAR || isUsed);
  const at = { f: kid.at.f, x: kid.at.x };
  kid.calm = Math.max(0, kid.calm - DT);
  kid.alone = isNear ? 0 : kid.alone + DT;
  if (kid.alone > FORGOTTEN) kid.slips = 0;
  if (!isHid(r) || kid.alone > 0.6) kid.quiet = null;
  const q = kid.quiet;
  if (q && touch.rest) {
    touch.rest = Math.max(0, touch.rest - DT);
    touch.caught = null;
    return;
  }
  if (q) {
    const how = stepQuiet(q, touch, DT);
    touch.caught = null;
    kid.giggle = TICKLES + (0.97 - TICKLES) * Math.min(1, q.strain);
    if (how === "on") return;
    kid.quiet = null;
    kid.lastQuiet = q.id;
    if (how === "kept") {
      kid.giggle = 0.05;
      kid.calm = 3.4 - 1.4 * night.hush;
      say({ is: "phew", id: q.id, at });
      return;
    }
    kid.slips += 1;
    kid.calm = 1.4;
    kid.giggle = 0.2;
    if (kid.slips > night.slips) {
      kid.slips = 0;
      kid.giggle = 0.3;
      say({ is: "giggle", at });
    } else say({ is: "titter", id: q.id, at });
    return;
  }
  touch.caught = null;
  if (!isNear) {
    kid.giggle = Math.max(0, kid.giggle - 0.14 * DT);
    return;
  }
  if (kid.calm > 0) return;
  const size = kid.as ? SIZES[KINDS[kid.as].size].tickle : 1;
  const rate = isUsed ? 0.9 : 0.3 * (1 - gap / 2.9);
  kid.giggle += rate * size * night.tickle * DT;
  if (kid.giggle < TICKLES) return;
  touch.lean = 0;
  touch.rest = 0;
  kid.quiet = newQuiet(kid.luck, kid.lastQuiet, hardnessOf(r, isUsed));
  say({ is: "hush", id: kid.quiet.id, at });
}

export const kidRoom = (r: Round): RoomId => roomAt(r.house, r.kid.at).id;
