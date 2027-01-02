import { deal, dealPocket } from "./deal";
import { roomBy, roomOf } from "./house/space";
import { gapTo } from "./gran/view";
import {
  hear,
  hearGiggle,
  hearTitter,
  isLie,
  isUsingKid,
  stepGran,
} from "./gran/act";
import { dogIn, stepDog } from "./dog";
import { command, DT, isHid, stepGiggle, stepKid, type Say } from "./kid";
import { kindsIn } from "./kinds";
import { nightOf } from "./nights";
import { isSliding, newSea, stepSwell } from "./swell";
import { between, pick, shuffled, type Rng } from "./rng";
import type {
  Command,
  Ending,
  House,
  Memory,
  Place,
  Round,
  RoundEvent,
  Sort,
} from "./types";

/** One round: she counts, she hunts, and it ends one of three ways. */

export const TICKS = Math.round(1 / DT);

export function newRound(
  house: House,
  n: number,
  seed: number,
  memory: Memory,
  sort: Sort = "things"
): Round {
  const isHiding = sort === "hiding";
  const night = nightOf(house, n);
  const rng: Rng = { s: seed | 0 };
  const things = deal(house, rng);
  const known = things.map(({ key, kind, f, x, isLit, isUp, spot }) => ({
    key,
    kind,
    f,
    x,
    isUp,
    spot,
    isLit,
  }));
  const spare = house.toys.map((p) => ({
    ...p,
    x: p.x + between(rng, -0.25, 0.25),
  }));
  const toy = pick(rng, spare);
  const ball = pick(
    rng,
    spare.filter((p) => p !== toy)
  );
  const pocket = isHiding ? [] : dealPocket(house, rng, memory.pocket);
  // Some of what you have, and some that she only says she has counted.
  const counted = shuffled(rng, [
    ...shuffled(
      rng,
      pocket.map((o) => o.kind)
    ).slice(0, Math.ceil(night.counts / 2)),
    ...shuffled(rng, kindsIn(house)),
  ])
    .filter((k, i, all) => all.indexOf(k) === i)
    .slice(0, isHiding ? 0 : night.counts);
  return {
    sort,
    house,
    night,
    sea: night.sea ? newSea(seed) : null,
    seed,
    rng,
    tick: 0,
    toCount: night.count,
    isHurried: false,
    hunted: 0,
    calls: 0,
    phase: "count",
    things,
    pocket,
    finds: 0,
    doors: house.doors.map((d) => ({
      id: d.id,
      isOpen: false,
      swing: 0,
      by: null,
    })),
    prints: [],
    spills: night.hasSpills ? house.spills.map((s) => ({ ...s })) : [],
    toy,
    ball: night.hasDog ? ball : null,
    kid: {
      at: { ...house.start, link: null, t: 0, face: 1 },
      gait: "still",
      as: null,
      isUp: false,
      spot: null,
      reach: 0,
      legs: [],
      isRunning: false,
      errand: { do: "stand" },
      stick: null,
      push: null,
      giggle: 0,
      quiet: null,
      lastQuiet: null,
      touch: { isDown: false, lean: 0, caught: null },
      slips: 0,
      calm: 0,
      alone: 99,
      luck: { s: (seed ^ 0x51ed27) | 0 },
      wet: 0,
      wetWith: "mud",
      fold: 0,
      carrying: null,
      isMoving: false,
      stride: 0,
      trail: 0,
    },
    gran: {
      at: { ...house.clock, link: null, t: 0, face: -1 },
      doing: { do: "count" },
      mind: {
        memory: {
          trust: { ...memory.trust },
          been: { ...memory.been },
          hid: { ...memory.hid },
          knowsSecret: memory.knowsSecret,
          pocket: memory.pocket,
        },
        known,
        marks: known.map((k) => ({ ...k })),
        counted,
        clues: [],
        looked: {},
        cleared: [],
        doorsSeen: [],
        printsSeen: [],
        odd: [],
        wonders: [],
        care: 1,
        doubt: 0,
        nextClue: 1,
      },
      bubble: null,
      isHumming: false,
      hasChecked: false,
      hasUsed: false,
      hasPoked: false,
      keen: 0,
      lastUse: 0,
      stride: 0,
    },
    dog: night.hasDog ? dogIn(house) : null,
    isClockLit: false,
    hasHid: false,
    foundAt: null,
    ending: null,
    wasFound: false,
    foundBy: null,
    fooledHer: false,
    nearest: { gap: 99, t: 0, at: house.start },
    events: [],
    log: [],
  };
}

const sayTo =
  (r: Round): Say =>
  (event) => {
    r.events.push(event);
  };

/** Things worth telling again once it is over. */
const KEEP: ReadonlySet<RoundEvent["is"]> = new Set([
  "hunt",
  "fold",
  "hid",
  "tag",
  "pass",
  "clue",
  "poke",
  "oops",
  "check",
  "doubt",
  "use",
  "used",
  "stare",
  "giggle",
  "hush",
  "phew",
  "titter",
  "gasp",
  "lost",
  "sawSecret",
  "secret",
  "slide",
  "squeak",
  "unplug",
  "lift",
  "put",
  "chime",
  "close",
  "peep",
  "sea",
  "whee",
  "over",
]);

/** How far off something can be heard, by its noise. */
const gapBetween = (a: Place, b: Place): number =>
  Math.abs(a.x - b.x) + Math.abs(a.f - b.f) * 4;

function ears(r: Round, event: RoundEvent, say: Say): void {
  const { gran } = r;
  if (!("at" in event)) return;
  const gap = gapBetween(event.at, gran.at);
  if (event.is === "step" && event.who === "kid" && event.gait === "run") {
    // She can't peek while she counts, but she can listen. Not while the
    // whole boat creaks.
    if (!isSliding(r) && gap < (r.phase === "count" ? 9 : 5.2))
      hear(r, event.at, 0.62, "noise", say);
  } else if (
    (event.is === "step" && event.who === "kid" && event.gait === "carry") ||
    event.is === "put"
  ) {
    // Something big in small arms bumps about a bit.
    if (gap < 3.2) hear(r, event.at, 0.5, "noise", say);
  } else if (event.is === "slide" && gap < 12)
    hear(r, { f: event.at.f - 1, x: event.at.x + 2 }, 0.9, "noise", say);
  else if (event.is === "creak" && gap < 7)
    hear(r, event.at, 0.6, "noise", say);
  else if (event.is === "squeak" && gap < 15)
    hear(r, event.at, 0.95, "noise", say);
  else if (event.is === "fold" && event.kind && r.phase === "hunt") {
    // Puff! It is a small noise.
    if (gap < 5) hear(r, event.at, 0.7, "noise", say);
  } else if (event.is === "giggle") hearGiggle(r, say);
  else if (event.is === "titter") hearTitter(r, say);
}

function finish(r: Round, how: Ending, say: Say): void {
  r.ending = how;
  r.phase = "over";
  r.gran.doing = { do: "done" };
  r.gran.bubble = null;
  say({ is: "over", how });
}

/** The numbers she says out loud, the last of them. */
export const ALOUD = 5;
/** How much faster she counts when you ask her to. */
export const FAST = 4;

/** There is some counting left to hurry through. */
export const canHurry = (r: Round): boolean =>
  r.phase === "count" && r.toCount > ALOUD;

/**
 * A number a second, unless you ask for it faster. Either way every number
 * comes: she never skips one. The last five take as long as ever.
 */
function count(r: Round): void {
  if (r.phase !== "count") return;
  if (!canHurry(r)) r.isHurried = false;
  r.toCount -= DT * (r.isHurried ? FAST : 1);
}

/** Between her call and your answer. */
const ANSWER = 1.1;

/**
 * "Yoo-hoo!" she calls, and you can't help peeping back. She learns the room,
 * and nothing else. So she always comes, and you have a moment to be ready.
 */
function call(r: Round, say: Say): void {
  if (r.phase !== "hunt" || r.wasFound) return;
  const at = r.night.calls[r.calls];
  if (at === undefined) return;
  if (r.hunted >= at && r.hunted - DT < at) say({ is: "call", at: r.gran.at });
  if (r.hunted < at + ANSWER) return;
  r.calls += 1;
  const { kid, house } = r;
  const room = roomOf(house, kid.at);
  if (!room) return;
  say({ is: "peep", at: { f: kid.at.f, x: kid.at.x } });
  const { x0, x1 } = roomBy(house, room);
  hear(r, { f: kid.at.f, x: (x0 + x1) / 2 }, 1.2, "noise", say);
}

/** One thirtieth of a second. */
export function step(r: Round, commands: readonly Command[] = []): void {
  r.events = [];
  if (r.phase === "over") return;
  const say = sayTo(r);
  for (const c of commands) {
    if (c.do !== "hurry") command(r, c, say);
    else if (canHurry(r) && r.isHurried !== c.isOn) {
      r.isHurried = c.isOn;
      if (c.isOn) say({ is: "hurry" });
    }
  }
  r.tick += 1;
  const t = r.tick / TICKS;
  const { night, kid, gran, house } = r;
  for (const d of r.doors) d.swing = Math.max(0, d.swing - DT);

  const wasHome = kid.errand.do === "home";
  stepKid(r, say);
  stepDog(r, say);
  stepSwell(r, say);

  count(r);
  if (r.phase === "count" && r.toCount <= 0) {
    r.phase = "hunt";
    gran.doing = { do: "look", left: 1.6, total: 1.6 };
    say({ is: "hunt" });
  }
  // The kettle waits while she is after you.
  const { do: now } = r.gran.doing;
  const isAfter =
    now === "gasp" || now === "chase" || now === "tag" || now === "huff";
  if (r.phase === "hunt" && !isAfter) r.hunted += DT;
  const { hunted } = r;
  call(r, say);
  if (r.phase === "hunt") {
    if (isHid(r)) r.hasHid = true;
    const isLit = hunted >= night.chime;
    if (isLit && !r.isClockLit) say({ is: "chime", at: house.clock });
    r.isClockLit = isLit;
  }
  for (const event of [...r.events]) ears(r, event, say);
  if (r.phase === "hunt") {
    const gap = gapTo(r);
    const isUsed = isUsingKid(r);
    stepGiggle(r, gap, isUsed, (event) => {
      say(event);
      ears(r, event, say);
    });
    if (isHid(r) && gap < r.nearest.gap - 0.05) {
      if (gap < 1.2 && r.nearest.gap >= 1.2)
        say({ is: "close", at: { f: kid.at.f, x: kid.at.x } });
      r.nearest = { gap, t, at: { f: kid.at.f, x: kid.at.x } };
    }
  }
  stepGran(r, say);

  if (r.ending === "caught") finish(r, "caught", say);
  else if (r.phase === "hunt") {
    const isChased = gran.doing.do === "chase" || gran.doing.do === "gasp";
    const isAtClock =
      !kid.at.link &&
      kid.at.f === house.clock.f &&
      Math.abs(kid.at.x - house.clock.x) < 0.4 &&
      !isHid(r) &&
      kid.fold === 0;
    if (
      isAtClock &&
      r.isClockLit &&
      r.hasHid &&
      (isChased || wasHome || kid.isMoving)
    )
      finish(r, "home", say);
    else if (hunted >= night.hunt && !isChased) finish(r, "kettle", say);
  }
  for (const event of r.events) {
    if (!KEEP.has(event.is)) continue;
    const logged: Round["log"][number] = { t, event };
    if (event.is === "clue") {
      const { clue } = event;
      const mine =
        isHid(r) &&
        clue.targets.some(
          (o) => o.target === r.things.length || o.target === kid.spot
        );
      logged.isTrue = mine;
      logged.isLie =
        !mine && clue.targets.some((o) => isLie(r, clue.kind, o.target));
    }
    r.log.push(logged);
  }
}
