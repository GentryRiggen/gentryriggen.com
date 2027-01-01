import { GRANS_HOUSE } from "../house/gran";
import { roomAt, route } from "../house/space";
import { KINDS, suits } from "../kinds";
import { learn, newMemory } from "../memory";
import { isUsingKid } from "../gran/act";
import { gapTo } from "../gran/view";
import { newRound, step } from "../round";
import { pick, type Rng } from "../rng";
import type { Command, Memory, Round, Thing } from "../types";

/**
 * Players made of rules, to keep the nights honest: better ideas must score
 * better. They are a guard, never proof that it is fun.
 */
export type Bot = (r: Round, rng: Rng) => Command[];
export type BotMaker = () => Bot;

const secs = (r: Round): number => r.tick / 30;

/** Everybody holds the giggle when it gets bad, and runs for it if found. */
function reflexes(r: Round, skill: number): Command[] {
  const { kid, gran } = r;
  const out: Command[] = [];
  const wants = kid.giggle > 1 - skill && (gapTo(r) < 2.6 || isUsingKid(r));
  if (wants !== kid.isHolding) out.push({ do: "hold", isOn: wants });
  const d = gran.doing.do;
  // It takes a moment to see what has happened.
  const isAwake =
    gran.doing.do !== "gasp" || gran.doing.left < r.night.gasp - 0.6;
  if (
    isAwake &&
    (d === "gasp" || d === "chase") &&
    kid.errand.do !== "home" &&
    !kid.isRunning &&
    skill > 0.15
  )
    // Somebody who didn't plan for this just runs.
    out.push(
      skill < 0.35 && r.seed % 5 < 3
        ? { do: "go", f: r.seed % 3, x: 3 + (r.seed % 13), isRun: true }
        : { do: "home", isRun: true }
    );
  return out;
}

const idle = (r: Round): boolean =>
  r.kid.legs.length === 0 && r.kid.errand.do === "stand" && r.kid.fold === 0;

/** Runs about, and is anything, anywhere. */
export const careless: BotMaker = () => {
  let stage = 0;
  return (r, rng) => {
    const out = reflexes(r, 0.3);
    if (stage === 0) {
      stage = 1;
      out.push({ do: "become", key: pick(rng, r.things).key, isRun: true });
    } else if (stage === 1 && r.kid.as && idle(r)) {
      stage = 2;
      const room = pick(rng, r.house.rooms);
      out.push({
        do: "go",
        f: room.f,
        x: room.x0 + 0.6 + (rng.s % 2),
        isRun: true,
      });
    } else if (
      stage === 2 &&
      idle(r) &&
      r.phase === "hunt" &&
      r.tick % 240 === 0
    ) {
      // Can't sit still.
      out.push({ do: "go", f: r.kid.at.f, x: r.kid.at.x + 0.8, isRun: true });
    }
    return out;
  };
};

const free = (r: Round, t: Thing): boolean =>
  suits(t.kind, roomAt(r.house, t).id);

/** On tiptoe, beside one of the same, in a room where it belongs. */
export const tidy: BotMaker = () => tidyWith(0.5);

/** The same, and never holds the giggle in. */
export const giggler: BotMaker = () => tidyWith(-1);

function tidyWith(skill: number): Bot {
  let stage = 0;
  return (r, rng) => {
    const out = reflexes(r, skill);
    if (stage === 0) {
      stage = 1;
      const ok = r.things.filter(
        (t) => free(r, t) && roomAt(r.house, t).id !== "hall"
      );
      out.push({ do: "become", key: pick(rng, ok).key, isRun: false });
    }
    return out;
  };
}

/**
 * Takes the real one off to another room, puts it down there, and is it where
 * it stood.
 */
export const swapper =
  (only?: Thing["kind"]): BotMaker =>
  () => {
    let stage = 0;
    let key = 0;
    return (r, rng) => {
      const out = reflexes(r, 0.6);
      const { kid, house } = r;
      if (stage === 0) {
        const been = r.gran.mind.memory.been;
        const ok = r.things.filter(
          (t) =>
            free(r, t) &&
            !(roomAt(house, t).id === "hall") &&
            (only ? t.kind === only : !been[t.kind] && !KINDS[t.kind].isLight)
        );
        const near =
          ok.length > 0 ? ok : r.things.filter((t) => !only || t.kind === only);
        key = pick(rng, near).key;
        out.push({ do: "lift", key, isRun: false });
        stage = 1;
      } else if (stage === 1 && kid.carrying === key) {
        const from = roomAt(house, kid.at);
        // Through the nearest door, and a step or two more.
        const [x] = house.doors
          .filter((d) => d.f === kid.at.f)
          .sort((p, q) => Math.abs(p.x - kid.at.x) - Math.abs(q.x - kid.at.x))
          .map((d) => d.x + (d.x > (from.x0 + from.x1) / 2 ? 1 : -1));
        out.push({ do: "put", f: kid.at.f, x });
        stage = 2;
      } else if (stage === 2 && kid.carrying === null && idle(r)) {
        out.push({ do: "fill", key, isRun: false });
        stage = 3;
      }
      return out;
    };
  };

/** Only shifts it along, in the same room, and stands where it stood. */
export const nudger: BotMaker = () => {
  let stage = 0;
  let key = 0;
  return (r, rng) => {
    const out = reflexes(r, 0.6);
    const { kid, house } = r;
    if (stage === 0) {
      const ok = r.things.filter(
        (t) =>
          free(r, t) && roomAt(house, t).id !== "hall" && !KINDS[t.kind].isLight
      );
      key = pick(rng, ok).key;
      out.push({ do: "lift", key, isRun: false });
      stage = 1;
    } else if (stage === 1 && kid.carrying === key) {
      const room = roomAt(house, kid.at);
      const { x } = r.gran.mind.marks.find((k) => k.key === key)!;
      const side = room.x1 - x > x - room.x0 ? 1 : -1;
      out.push({ do: "put", f: kid.at.f, x: x + side * 1.3 });
      stage = 2;
    } else if (stage === 2 && kid.carrying === null && idle(r)) {
      out.push({ do: "fill", key, isRun: false });
      stage = 3;
    }
    return out;
  };
};

/** Sends her to something silly in another room, and hides well elsewhere. */
export const decoy: BotMaker = () => {
  let stage = 0;
  let key = 0;
  let to = { f: 0, x: 0 };
  return (r, rng) => {
    const out = reflexes(r, 0.6);
    const { kid, house } = r;
    if (stage === 0) {
      // Something by a door, into a room where it is silly.
      const ok = r.things.flatMap((t) =>
        house.doors
          .filter((d) => d.f === t.f && Math.abs(d.x - t.x) < 2.6)
          .map((d) => ({ t, x: d.x + Math.sign(d.x - t.x) * 0.9 }))
          .filter(({ x }) => !suits(t.kind, roomAt(house, { f: t.f, x }).id))
      );
      const one = pick(rng, ok);
      key = one.t.key;
      to = { f: one.t.f, x: one.x };
      out.push({ do: "lift", key, isRun: false });
      stage = 1;
    } else if (stage === 1 && kid.carrying === key) {
      out.push({ do: "put", ...to });
      stage = 2;
    } else if (stage === 2 && kid.carrying === null && idle(r)) {
      const been = r.gran.mind.memory.been;
      const from = roomAt(house, kid.at).id;
      const ok = r.things.filter(
        (t) =>
          free(r, t) &&
          !been[t.kind] &&
          t.key !== key &&
          roomAt(house, t).id !== from &&
          (route(house, kid.at, t)?.length ?? 9) < 6
      );
      out.push({ do: "become", key: pick(rng, ok).key, isRun: false });
      stage = 3;
    }
    return out;
  };
};

/** In behind something, and hope. */
export const small: BotMaker = () => {
  let stage = 0;
  return (r, rng) => {
    const out = reflexes(r, 0.35);
    if (stage === 0) {
      stage = 1;
      out.push({ do: "hide", spot: pick(rng, r.house.spots).id, isRun: false });
    }
    return out;
  };
};

export function play(
  maker: BotMaker,
  night: number,
  seed: number,
  memory: Memory = newMemory()
): Round {
  const r = newRound(GRANS_HOUSE, night, seed, memory);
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
  from = 1
) {
  let away = 0;
  let found = 0;
  let fooled = 0;
  let used = 0;
  let pokes = 0;
  const by: Record<string, number> = {};
  for (let i = 0; i < rounds; i += 1) {
    const r = play(maker, night, from + i * 101);
    if (r.ending !== "caught") away += 1;
    if (r.wasFound) {
      found += 1;
      by[r.foundBy ?? "?"] = (by[r.foundBy ?? "?"] ?? 0) + 1;
    }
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
    by,
  };
}

/** The same trick, round after round, with Gran remembering. */
export function streak(
  maker: BotMaker,
  night: number,
  rounds: number,
  tries: number
): number[] {
  const away = Array.from({ length: rounds }, () => 0);
  for (let i = 0; i < tries; i += 1) {
    let memory = newMemory();
    for (let n = 0; n < rounds; n += 1) {
      const r = play(maker, night, i * 977 + n * 31 + 5, memory);
      if (r.ending !== "caught") away[n] += 1;
      memory = learn(r);
    }
  }
  return away.map((n) => Math.round((100 * n) / tries));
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
      const hall = r.things.find((t) => roomAt(r.house, t).id === "hall");
      return [{ do: "become", key: (hall ?? r.things[0]).key, isRun: false }];
    }
    if (r.phase !== "hunt" || !r.kid.as) return [];
    const x = Math.floor(r.tick / 30) % 2 === 0 ? 1 : -1;
    return [{ do: "stick", x, y: 0, isRun: false }];
  };
};

/** Becomes whatever stands nearest to the clock, and lunges for it if found. */
export const camper: BotMaker = () => {
  let isSent = false;
  return (r) => {
    const out = reflexes(r, 0.5);
    if (isSent) return out;
    isSent = true;
    const { clock } = r.house;
    const near = r.things
      .filter((t) => t.f === clock.f)
      .sort((a, b) => Math.abs(a.x - clock.x) - Math.abs(b.x - clock.x));
    return [{ do: "become", key: near[0].key, isRun: false }, ...out];
  };
};
