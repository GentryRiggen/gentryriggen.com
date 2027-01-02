import { hasKin, judge, oftenAt } from "../eye";
import { GRANS_HOUSE } from "../house/gran";
import { roomAt } from "../house/space";
import { suits } from "../kinds";
import { learn, newMemory } from "../memory";
import { between, pick, shuffled, type Rng } from "../rng";
import { newRound, step } from "../round";
import { seatNow } from "../kid";
import { deepest, seatAt, settle, standsAlong } from "../seat";
import { NONE, quietly, SURE, type Finger } from "../fingers";
import type {
  Command,
  House,
  KindId,
  Memory,
  Round,
  Seat,
  Sort,
  Thing,
} from "../types";

/**
 * Players made of rules, to keep the nights honest: better ideas must score
 * better. They are a guard, never proof that it is fun.
 */
export type Bot = (r: Round, rng: Rng) => Command[];
export type BotMaker = () => Bot;

const secs = (r: Round): number => r.tick / 30;

/** Somewhere to be something. */
export interface Nook {
  kind: KindId;
  seat: Seat;
  y: number;
}

const HEIGHTS = [0.1, 1] as const;

/** Every place where that might stand, a hand's breadth apart. */
export function nooksFor(
  house: House,
  things: readonly Thing[],
  kind: KindId
): Nook[] {
  const out: Nook[] = [];
  for (const room of house.rooms)
    for (let x = room.x0 + 0.2; x < room.x1; x += 0.3)
      for (const y of HEIGHTS) {
        const at = seatAt(house, kind, room.f, x, y);
        const seat = settle(house, things, kind, at);
        if (
          !out.some(
            (o) =>
              o.seat.f === seat.f &&
              Math.abs(o.seat.x - seat.x) < 0.15 &&
              o.seat.isUp === seat.isUp &&
              o.seat.spot === seat.spot
          )
        )
          out.push({ kind, seat, y });
      }
  return out;
}

const all = (r: Round): Nook[] =>
  r.pocket
    .filter((o) => !o.isUsed)
    .flatMap((o) => nooksFor(r.house, r.things, o.kind));

type Taste = (r: Round, n: Nook) => boolean;

const looks = (r: Round, n: Nook) =>
  judge(r.house, r.things, { kind: n.kind, ...n.seat });
const fits: Taste = (r, n) =>
  suits(n.kind, roomAt(r.house, n.seat).id) &&
  !r.gran.mind.counted.includes(n.kind);
export const isNatural: Taste = (r, n) => {
  const { odd, score } = looks(r, n);
  return fits(r, n) && odd === null && score < 0.1;
};
/** The right room, and the middle of the floor. */
const isMiddle: Taste = (r, n) => fits(r, n) && looks(r, n).odd === "alone";
/** Behind something, or one more of the same. */
export const isClever: Taste = (r, n) =>
  isNatural(r, n) &&
  (n.seat.spot !== null ||
    hasKin(r.house, r.things, { kind: n.kind, ...n.seat }));

const idle = (r: Round): boolean =>
  r.kid.legs.length === 0 && r.kid.errand.do === "stand" && r.kid.fold === 0;

const isAfter = (r: Round): boolean => {
  const d = r.gran.doing;
  // It takes a moment to see what has happened.
  if (d.do === "gasp") return d.left < r.night.gasp - 0.6;
  return d.do === "chase" || d.do === "tag";
};

const be = (n: Nook, isRun: boolean): Command => ({
  do: "be",
  kind: n.kind,
  at: { f: n.seat.f, x: n.seat.x, y: n.y },
  isRun,
});

interface Plan {
  /** Where they would like to be, in order of liking. */
  likes: readonly Taste[];
  /** How good they are at keeping quiet. */
  hand?: Finger;
  /** Rather somewhere new than where she knows to look. */
  isFresh?: boolean;
}

function choose(r: Round, rng: Rng, p: Plan): Nook | null {
  const nooks = all(r).filter((n) => {
    const d =
      Math.abs(n.seat.x - r.kid.at.x) + 4 * Math.abs(n.seat.f - r.kid.at.f);
    return r.phase === "count" ? d < 22 : d > 3 && d < 14;
  });
  for (const like of p.likes) {
    const isFresh = (n: Nook) =>
      !r.gran.mind.memory.been[n.kind] &&
      oftenAt(r.gran.mind.memory.hid, n.seat) < 0.2;
    // In any order, the first that will do: the same as one of all those.
    const mixed = shuffled(rng, nooks);
    const one =
      (p.isFresh && mixed.find((n) => isFresh(n) && like(r, n))) ||
      mixed.find((n) => like(r, n));
    if (one) return one;
  }
  return nooks.length > 0 ? pick(rng, nooks) : null;
}

/** Picks a place, is it there, and does the same again if found. */
const planner =
  (p: Plan): BotMaker =>
  () => {
    let isSet = false;
    let hasFled = false;
    const quiet = quietly(p.hand ?? SURE);
    return (r, rng) => {
      const out = quiet(r, rng);
      if (!isSet) {
        isSet = true;
        const n = choose(r, rng, p);
        if (n) out.push(be(n, false));
      } else if (isAfter(r)) {
        if (!hasFled) {
          hasFled = true;
          const n = choose(r, rng, p);
          if (r.isClockLit && r.kid.at.f === r.house.clock.f)
            out.push({ do: "home", isRun: true });
          else if (n) out.push(be(n, true));
        }
      } else if (r.gran.doing.do !== "gasp") hasFled = false;
      return out;
    };
  };

/** Any old thing, anywhere. */
export const dumper = planner({ likes: [() => true] });
/** The right room, and the middle of its floor. */
export const middler = planner({ likes: [isMiddle] });
/** Where it might always have stood. */
export const natural = planner({ likes: [isNatural] });
/** Behind something, or among its own. */
export const clever = planner({
  likes: [isClever, isNatural],
  isFresh: true,
});
/** The same, and never holds the giggle in. */
export const giggler = planner({ likes: [isNatural], hand: NONE });

/** How far from the best of it a child lands who only taps. */
const ROUGHLY = 0.5;
/** How well anybody can tell two places apart by looking. */
const SQUINT = 0.05;

/**
 * Two that pick the same place, off the same dice. One taps about there and
 * lets it be. The other looks close, shuffles this way and that, and stays
 * where it goes best with what is round it.
 */
const placer =
  (isCareful: boolean): BotMaker =>
  () => {
    const inner = planner({ likes: [isNatural], isFresh: true })();
    return (r, rng) =>
      inner(r, rng).map((c) => {
        if (c.do !== "be" || !c.at) return c;
        const { kind, at } = c;
        const x = at.x + between(rng, -ROUGHLY, ROUGHLY);
        // So that both throw the same dice from here on.
        const eyes: Rng = { s: rng.s + 1 };
        if (!isCareful) return { ...c, at: { ...at, x } };
        let best = at.x;
        let least = Infinity;
        for (let to = x - 0.9; to <= x + 0.9; to += 0.04) {
          const seat = settle(
            r.house,
            r.things,
            kind,
            seatAt(r.house, kind, at.f, to, at.y)
          );
          const stands =
            judge(r.house, r.things, { kind, ...seat }).stands +
            between(eyes, -SQUINT, SQUINT);
          if (stands < least) {
            least = stands;
            best = seat.x;
          }
        }
        return { ...c, at: { ...at, x: best } };
      });
  };
export const careful = placer(true);
export const careless = placer(false);

/**
 * The careful one, who then goes into the room: further back or nearer, round
 * to face as the others do, half behind something, whatever looks best.
 */
export const insider: BotMaker = () => {
  const inner = careful();
  let was: string | null = null;
  return (r, rng) => {
    const out = inner(r, rng);
    const { kid } = r;
    if (!kid.as || kid.fold > 0) {
      if (!kid.as) was = null;
      return out;
    }
    const here = `${kid.as} ${kid.at.f}`;
    if (was === here || out.length > 0) return out;
    was = here;
    const eyes: Rng = { s: r.seed + r.tick };
    const seat = seatNow(r);
    let best: Command | null = null;
    let least = Infinity;
    const turns = [0];
    for (const t of r.things)
      if (t.f === seat.f && Math.abs(t.x - seat.x) < 1.6)
        turns.push((t.turn ?? 0) + between(eyes, -0.12, 0.12));
    const [x0, x1] = standsAlong(r.house, kid.as, seat);
    for (let x = seat.x - 0.6; x <= seat.x + 0.6; x += 0.1) {
      if (x < x0 || x > x1) continue;
      const [near, far] = deepest(r.house, kid.as, { ...seat, x });
      for (let back = near; back <= far; back += 0.07)
        for (const turn of turns) {
          const at = { ...seat, x, back, turn, fit: 1 };
          const stands =
            judge(r.house, r.things, { kind: kid.as, ...at }).stands +
            between(eyes, -SQUINT, SQUINT);
          if (stands >= least) continue;
          least = stands;
          best = { do: "fit", x, back, turn };
        }
    }
    return best ? [best] : out;
  };
};

/** Takes a real one off to another room, and is it where it stood. */
export const swapper =
  (only?: KindId): BotMaker =>
  () => {
    let stage = 0;
    let key = 0;
    const rest = clever();
    return (r, rng) => {
      const { kid, house } = r;
      if (stage === 0) {
        const has = (k: KindId) =>
          r.pocket.some((o) => o.kind === k && !o.isUsed);
        const { been, hid } = r.gran.mind.memory;
        const ok = r.things.filter(
          (t) =>
            has(t.kind) &&
            suits(t.kind, roomAt(house, t).id) &&
            roomAt(house, t).id !== roomAt(house, house.clock).id &&
            (only ? t.kind === only : !been[t.kind] && oftenAt(hid, t) < 0.2)
        );
        if (ok.length === 0) {
          stage = 9;
          return rest(r, rng);
        }
        key = pick(rng, ok).key;
        stage = 1;
        return [{ do: "lift", key, isRun: false }];
      }
      if (stage === 1 && kid.carrying === key) {
        const from = roomAt(house, kid.at);
        // Through the nearest door, and a step or two more.
        const [x] = house.doors
          .filter((d) => d.f === kid.at.f)
          .sort((p, q) => Math.abs(p.x - kid.at.x) - Math.abs(q.x - kid.at.x))
          .map((d) => d.x + (d.x > (from.x0 + from.x1) / 2 ? 1 : -1));
        stage = 2;
        return [{ do: "put", f: kid.at.f, x, y: 1 }];
      }
      if (stage === 2 && kid.carrying === null && idle(r)) {
        const was = r.gran.mind.known.find((k) => k.key === key)!;
        stage = 9;
        rest(r, rng);
        return [
          {
            do: "be",
            kind: was.kind,
            at: { f: was.f, x: was.x, y: was.isUp ? 1 : 0.1 },
          },
        ];
      }
      return stage === 9 ? rest(r, rng) : [];
    };
  };

/** Always the same place, whatever it is. */
export const homebird = (f: number, x: number): BotMaker => {
  const near =
    (reach: number): Taste =>
    (r, n) =>
      n.seat.f === f && Math.abs(n.seat.x - x) < reach && isNatural(r, n);
  return planner({ likes: [near(0.7), near(1.6), isNatural] });
};

/** No things at all: behind a curtain, under a table, as nobody but itself. */
export const hider: BotMaker = () => {
  let isSet = false;
  let hasFled = false;
  const go = (r: Round, rng: Rng, isRun: boolean): Command[] => {
    const { hid } = r.gran.mind.memory;
    const far = (s: { f: number; x: number }) =>
      Math.abs(s.x - r.kid.at.x) + 4 * Math.abs(s.f - r.kid.at.f);
    const all = r.house.spots.filter((s) =>
      isRun ? far(s) > 3 && far(s) < 14 : far(s) < 22
    );
    const fresh = all.filter((s) => oftenAt(hid, s) < 0.2);
    const { id } = pick(rng, fresh.length > 0 ? fresh : all);
    return [{ do: "hide", spot: id, isRun }];
  };
  const quiet = quietly(SURE);
  return (r, rng) => {
    const out = quiet(r, rng);
    if (!isSet) {
      isSet = true;
      return [...out, ...go(r, rng, false)];
    }
    if (isAfter(r)) {
      if (hasFled) return out;
      hasFled = true;
      if (r.isClockLit && r.kid.at.f === r.house.clock.f)
        return [...out, { do: "home", isRun: true }];
      return [...out, ...go(r, rng, true)];
    }
    if (r.gran.doing.do !== "gasp") hasFled = false;
    return out;
  };
};

export function play(
  maker: BotMaker,
  night: number,
  seed: number,
  memory: Memory = newMemory(),
  sort: Sort = "things",
  house: House = GRANS_HOUSE
): Round {
  const r = newRound(house, night, seed, memory, sort);
  const bot = maker();
  const rng: Rng = { s: seed * 7919 + 13 };
  while (r.phase !== "over" && secs(r) < 240) step(r, bot(r, rng));
  return r;
}

/** How often it gets away, over this many rounds. */
export function score(
  maker: BotMaker,
  night: number,
  rounds: number,
  from = 1,
  sort: Sort = "things",
  house: House = GRANS_HOUSE
) {
  let away = 0;
  let found = 0;
  let fooled = 0;
  let used = 0;
  let pokes = 0;
  let finds = 0;
  const by: Record<string, number> = {};
  for (let i = 0; i < rounds; i += 1) {
    const r = play(maker, night, from + i * 101, newMemory(), sort, house);
    if (r.ending !== "caught") away += 1;
    if (r.wasFound) {
      found += 1;
      by[r.foundBy ?? "?"] = (by[r.foundBy ?? "?"] ?? 0) + 1;
    }
    finds += r.finds;
    if (r.fooledHer) fooled += 1;
    if (r.log.some((l) => l.event.is === "use" && l.event.isKid)) used += 1;
    pokes += r.log.filter((l) => l.event.is === "poke").length;
  }
  const pc = (n: number) => Math.round((100 * n) / rounds);
  return {
    away: pc(away),
    found: pc(found),
    fooled: pc(fooled),
    used: pc(used),
    pokes: pokes / rounds,
    finds: finds / rounds,
    by,
  };
}

/** The same trick, round after round: how often she never finds you. */
export function streak(
  maker: BotMaker,
  night: number,
  rounds: number,
  tries: number,
  sort: Sort = "things",
  house: House = GRANS_HOUSE
): number[] {
  const clean = Array.from({ length: rounds }, () => 0);
  for (let i = 0; i < tries; i += 1) {
    let memory = newMemory();
    for (let n = 0; n < rounds; n += 1) {
      const r = play(maker, night, i * 977 + n * 31 + 5, memory, sort, house);
      if (r.finds === 0) clean[n] += 1;
      memory = learn(r);
    }
  }
  return clean.map((n) => Math.round((100 * n) / tries));
}

/** Never hides: stands at the clock and waits to be seen. */
export const clockStander: BotMaker = () => {
  let isSent = false;
  return (r) => {
    if (isSent && r.tick % 30 !== 0) return [];
    isSent = true;
    return [{ do: "home", isRun: true }];
  };
};

/** Is something in the hall, and never keeps still. */
export const shuffler: BotMaker = () => {
  let isSent = false;
  return (r) => {
    if (!isSent) {
      isSent = true;
      return [{ do: "be", kind: r.pocket[0].kind }];
    }
    if (r.phase !== "hunt" || !r.kid.as) return [];
    const x = Math.floor(r.tick / 30) % 2 === 0 ? 1 : -1;
    return [{ do: "stick", x, y: 0, isRun: false }];
  };
};

/** Sits by the clock, and lunges for it if found. */
export const camper = planner({
  likes: [
    (r, n) =>
      n.seat.f === r.house.clock.f &&
      Math.abs(n.seat.x - r.house.clock.x) < 2.4 &&
      isNatural(r, n),
    isNatural,
  ],
});
