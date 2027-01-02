import { between, next, shuffled, type Rng } from "../rng";
import { fitOf } from "./belong";
import { LEVELS, type Seeking } from "./seeking";
import { shownFrom } from "./sight";
import { othersOf, reachOf } from "./solid";
import { settle } from "./place";
import { spiesFor } from "./photo";
import type { KindId, Pose, Room } from "./types";

interface Stands {
  key: number;
  kind: KindId;
  pose: Pose;
}

/**
 * Somebody to look for, when nobody else is there: one of tonight's things,
 * put where it could well belong. Good, and not perfect.
 */
export function tuckIn(
  room: Room,
  things: readonly Stands[],
  key: number,
  hand: readonly KindId[],
  dice: Rng
): { be: KindId; stand: Pose } | null {
  let best: { be: KindId; stand: Pose } | null = null;
  let most = 0;
  const others = othersOf(room, things, key);
  for (const be of shuffled(dice, hand).slice(0, 5))
    for (const t of shuffled(dice, things).slice(0, 9)) {
      if (t.key === key) continue;
      const side = next(dice) < 0.5 ? -1 : 1;
      const gap =
        reachOf(room, be).hx +
        reachOf(room, t.kind).hx +
        between(dice, 0.02, 0.3);
      const want = {
        ...t.pose,
        x: t.pose.x + Math.cos(t.pose.turn) * gap * side,
        z: t.pose.z - Math.sin(t.pose.turn) * gap * side,
        turn: t.pose.turn + between(dice, -0.15, 0.15),
      };
      const stand = settle(room, others, be, want);
      if (!stand || Math.hypot(stand.x - want.x, stand.z - want.z) > 0.25)
        continue;
      const me = { key, kind: be, pose: stand };
      const all = [...things.filter((o) => o.key !== key), me];
      const fit = fitOf(room, all, me).all;
      const isSeen = (spiesFor(room, all, key)[0]?.shown ?? 0) > 0.25;
      const score = fit * between(dice, 0.75, 1) * (isSeen ? 1 : 0.4);
      if (score <= most) continue;
      most = score;
      best = { be, stand };
    }
  return best;
}

/** So many places it thinks of, and so few it may choose between. */
const IDEAS = 70;
const CHOICE = 4;
/** The best of all of them for the best, and only middling for a beginner. */
const WORST = 0.45;
/** It is to be found: this much of it shows, to somebody who stands right. */
const SHOWS = 0.34;

/**
 * The game's turn to hide, from you. It thinks of a good many places, beside
 * things and behind them and out by itself, and takes one that is as good as
 * you are at finding it. Not what it was last time, nor on the same shelf.
 */
export function hideAway(
  room: Room,
  things: readonly Stands[],
  key: number,
  hand: readonly KindId[],
  dice: Rng,
  { level, last }: Seeking
): { be: KindId; stand: Pose } | null {
  const others = othersOf(room, things, key);
  const rest = things.filter((t) => t.key !== key);
  const fresh = hand.filter((k) => k !== last?.be);
  const pick = <T>(all: readonly T[]): T =>
    all[Math.floor(next(dice) * all.length)];
  const ideas: { be: KindId; stand: Pose; good: number }[] = [];
  for (let i = 0; i < IDEAS; i += 1) {
    const be = pick(fresh.length ? fresh : hand);
    const kin = rest.filter((t) => t.kind === be);
    const by = kin.length && next(dice) < 0.4 ? pick(kin) : pick(rest);
    let want: Pose;
    if (!by || i % 4 === 3) {
      const s = pick(room.shelves);
      want = {
        x: between(dice, s.x0, s.x1),
        z: between(dice, s.z0, s.z1),
        y: s.y,
        on: s.id,
        turn: s.face ?? between(dice, -Math.PI, Math.PI),
      };
    } else {
      const side = next(dice) < 0.5 ? -1 : 1;
      const gap =
        reachOf(room, be).hx +
        reachOf(room, by.kind).hx +
        between(dice, 0.02, 0.3);
      want = {
        ...by.pose,
        x: by.pose.x + Math.cos(by.pose.turn) * gap * side,
        z: by.pose.z - Math.sin(by.pose.turn) * gap * side,
        turn: by.pose.turn + between(dice, -0.12, 0.12),
      };
    }
    const stand = settle(room, others, be, want);
    if (!stand || (last && stand.on === last.on && stand.on !== "floor"))
      continue;
    const me = { key, kind: be, pose: stand };
    const all = [...rest, me];
    // Everywhere a child can stand and look from, and not only a photographer.
    const shown = Math.max(
      ...room.stops.map((s) =>
        shownFrom(room, { ...s, y: 1.1 }, be, stand, others)
      )
    );
    if (shown < SHOWS) continue;
    const good = fitOf(room, all, me).all + (1 - shown) * 0.3;
    ideas.push({ be, stand, good });
  }
  if (!ideas.length) return null;
  ideas.sort((a, b) => b.good - a.good);
  const at = (1 - (level - 1) / (LEVELS - 1)) * WORST * ideas.length;
  const one =
    ideas[Math.min(ideas.length - 1, Math.floor(at + next(dice) * CHOICE))];
  return { be: one.be, stand: one.stand };
}
