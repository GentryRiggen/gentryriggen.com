import { oftenAt } from "../eye";
import { middle, roomAt, routeSecs, route } from "../house/space";
import { between, next, type Rng } from "../rng";
import type { Clue, Intent, Place, Target } from "../types";
import type { GranView } from "./view";

/** She goes and pokes something at this much suspicion. */
export const ENOUGH = 0.42;
const HALF_LIFE = 34;

/** What she saw or heard for herself she never doubts. */
const isSure = (c: Clue): boolean =>
  c.kind === "stir" ||
  c.kind === "feet" ||
  c.kind === "giggle" ||
  c.kind === "again" ||
  c.kind === "hunch";

export const worth = (
  v: Pick<GranView, "mind" | "t">,
  c: Clue,
  isDoubting = v.t < v.mind.doubt
): number =>
  c.strength *
  v.mind.memory.trust[c.kind] *
  Math.pow(0.5, (v.t - c.born) / HALF_LIFE) *
  (isDoubting && !isSure(c) ? 0.5 : 1);

export interface Suspect {
  target: Target;
  at: Place;
  score: number;
  clue: Clue;
}

const placeOf = (v: GranView, target: Target): Place | null => {
  if (typeof target === "string") {
    const spot = v.house.spots.find((s) => s.id === target);
    return spot ? { f: spot.f, x: spot.x } : null;
  }
  const known = v.mind.known.find((k) => k.key === target);
  return known ? { f: known.f, x: known.x } : null;
};

/** Everything she has something against, the worst first. */
export function suspects(
  v: GranView,
  isDoubting = v.t < v.mind.doubt
): Suspect[] {
  const by = new Map<Target, Suspect>();
  for (const clue of v.mind.clues)
    for (const { target, weight } of clue.targets) {
      const at = placeOf(v, target);
      if (!at) continue;
      const score = worth(v, clue, isDoubting) * weight;
      const was = by.get(target);
      if (!was) by.set(target, { target, at, score, clue });
      else {
        if (score > worth(v, was.clue, isDoubting)) was.clue = clue;
        was.score += score;
      }
    }
  for (const s of by.values()) {
    const hid =
      typeof s.target === "string" ? oftenAt(v.mind.memory.hid, s.at) : 0;
    s.score += hid * 0.1;
  }
  return [...by.values()].sort((a, b) => b.score - a.score);
}

/** What she would have poked, had she not just been made a fool of. */
export function doubts(v: GranView): Suspect | null {
  if (v.t >= v.mind.doubt) return null;
  const first = suspects(v, false)[0];
  if (!first || first.score < ENOUGH || roomAt(v.house, first.at).id !== v.room)
    return null;
  return suspects(v)[0].score < ENOUGH ? first : null;
}

const secsTo = (v: GranView, at: Place): number => {
  const from = { ...v.at, link: null, t: 0, face: v.face };
  const legs = route(
    v.house,
    from,
    at,
    (l) =>
      (l.kind !== "slide" || Boolean(v.night.isSlider)) &&
      (l.kind !== "secret" || v.mind.memory.knowsSecret),
    v.night.walk
  );
  return legs ? routeSecs(v.house, from, legs, v.night.walk) : 99;
};

/** She heard you, in there: no dawdling. */
export const isOff = (v: GranView): boolean =>
  v.mind.clues.some(
    (c) =>
      c.targets.length === 0 &&
      c.strength > 0.8 &&
      c.room !== v.room &&
      v.t - c.born < 12
  );

/** This many places in one room are more than one look is good for. */
const MANY = 3;

/** Behind one of them is enough in here; or she may want another look. */
export const isEnough = (v: GranView): boolean =>
  // The first nights she is easily content.
  v.night.near >= 0.5 ||
  v.house.spots.filter((s) => roomAt(v.house, s).id === v.room).length < MANY;

/** What to do next, from what she can see and what she remembers. */
export function decide(
  v: GranView,
  rng: Rng,
  been: { hasChecked: boolean; hasUsed: boolean; sinceUse: number }
): Intent {
  // Two the same is a coin to toss, and she takes her time over far ones.
  const first = suspects(v)
    .map((s) => ({
      ...s,
      score: s.score * between(rng, 0.94, 1.06) - secsTo(v, s.at) * 0.012,
    }))
    .sort((a, b) => b.score - a.score)[0];
  if (first && first.score >= ENOUGH)
    return {
      go: "target",
      target: first.target,
      at: first.at,
      clue: first.clue,
    };

  // What is new in here, and looks right, or nearly: that wants a look.
  const isBusy = isOff(v);
  for (const { key, isTwice } of v.mind.wonders) {
    const t = v.things.find((o) => o.key === key);
    if (t && !isBusy)
      return { go: "eye", key, at: { f: t.f, x: t.x }, isTwice };
  }

  // Something to look behind: a near one sooner, but never always the same.
  if (!been.hasChecked && !isBusy) {
    const spot = v.house.spots
      .filter(
        (s) =>
          roomAt(v.house, s).id === v.room &&
          !v.mind.cleared.some((c) => c.target === s.id && v.t - c.at < 45)
      )
      .map((s) => ({
        s,
        far: Math.abs(s.x - v.at.x) * v.night.near + between(rng, 0, 2.4),
      }))
      .sort((a, b) => a.far - b.far)[0]?.s;
    if (
      spot &&
      next(rng) < v.night.habit + oftenAt(v.mind.memory.hid, spot) * 0.2
    )
      return { go: "spot", spot: spot.id, at: spot };
  }
  if (
    !been.hasUsed &&
    !isBusy &&
    been.sinceUse > 8 &&
    v.things.some((t) => t.spot === null)
  ) {
    // She uses what is near, and sooner what she had forgotten she had.
    const far = (o: { key: number; x: number }) =>
      Math.abs(o.x - v.at.x) - (v.mind.odd.includes(o.key) ? 2.2 : 0);
    const near = v.things
      .filter((t) => t.spot === null)
      .sort((a, b) => far(a) - far(b));
    const one = near[Math.min(near.length - 1, next(rng) < 0.62 ? 0 : 1)];
    if (next(rng) < 0.85)
      return { go: "use", key: one.key, at: { f: one.f, x: one.x } };
  }
  let best: Intent | null = null;
  let most = -Infinity;
  for (const room of v.house.rooms) {
    if (room.id === v.room) continue;
    let clue: Clue | null = null;
    for (const c of v.mind.clues)
      if (
        c.room === room.id &&
        c.targets.length === 0 &&
        (!clue || worth(v, c) > worth(v, clue))
      )
        clue = c;
    const at = clue ? clue.at : middle(room);
    // "I know where you like to be."
    let liked = 0;
    if (v.night.clues.includes("again"))
      for (let x = room.x0 + 0.5; x < room.x1; x += 1)
        liked = Math.max(liked, oftenAt(v.mind.memory.hid, { f: room.f, x }));
    const waited = Math.min(60, v.t - (v.mind.looked[room.id] ?? -30));
    const score =
      (clue ? worth(v, clue) * 2.4 : 0) +
      waited * 0.02 +
      liked * 0.35 -
      secsTo(v, at) * 0.09 +
      between(rng, 0, 0.45);
    if (score > most) {
      most = score;
      best = { go: "room", room: room.id, at, clue };
    }
  }
  return best!;
}
