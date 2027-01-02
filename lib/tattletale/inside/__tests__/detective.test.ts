import { roomOf } from "../places";
import { newState, seenBy, STEP, step, thingOf, TOGETHER } from "../session";
import { shuffled } from "../../rng";
import { tuckIn } from "../tuck";
import type { Hider, Seeker, Seen, State, Thing } from "../types";

/**
 * Somebody reads everything that a seeker's iPad is sent. Nothing in it may
 * say who hides: each way of guessing may be right only as often as luck is.
 */

const ROUNDS = 60;
const room = roomOf("real");

/** A round with somebody well put away, and a seeker who sees all of it. */
function round(seed: number): { sent: Seen[]; key: number; s: State } {
  const s = newState({ room: "real", seed, roles: ["seek", "hide"] });
  const sent = [seenBy(s, 0)];
  const me = s.players[1] as Hider;
  const to = tuckIn(room, s.things, me.key, s.hand, { s: seed * 7 + 1 })!;
  const go = (input = {}) => {
    step(s, { 1: input });
    sent.push(seenBy(s, 0));
  };
  go({ be: to.be });
  go({ stand: to.stand });
  // A photo is as loud as it is, whoever else is in the room.
  const mark = {
    seen: 1,
    out: seed % 2 ? 0.95 : 0.01,
    belongs: 1,
    total: 50,
    name: 3 as const,
    why: "none" as const,
  };
  go({ mark, isReady: true });
  while (s.phase === "count") go();
  const eye = (s.players[0] as Seeker).eye;
  for (const stop of shuffled({ s: seed }, room.stops))
    for (const turn of stop.looks) {
      Object.assign(eye, { x: stop.x, z: stop.z, turn, tilt: -0.24 });
      for (let i = 0; i < 4; i += 1) go();
    }
  return { sent, key: me.key, s };
}

const rounds = Array.from({ length: ROUNDS }, (_, i) => round(i + 1));
const last = (sent: Seen[]) => sent[sent.length - 1].things;

const most = (all: Thing[], of: (t: Thing, i: number) => number): number =>
  [...all.entries()].sort((a, b) => of(b[1], b[0]) - of(a[1], a[0]))[0][1].key;
const digits = (n: number) => String(Math.abs(n)).split(".")[1]?.length ?? 0;
const fine = ({ pose: p }: Thing) =>
  digits(p.x) + digits(p.z) + digits(p.turn) + digits(p.y);

/** Everything a number could tell, both ways round. */
const CLUES: Record<string, (t: Thing, i: number) => number> = {
  "its key": (t) => t.key,
  "its place in the list": (_, i) => i,
  "how loud it is": (t) => t.out,
  "how finely it is put": fine,
  "a round number": (t) =>
    Math.max(...[t.pose.x, t.pose.z, t.pose.turn].map((n) => -digits(n))),
  "how square it is": (t) => Math.abs(Math.sin(t.pose.turn * 2)),
  "how high it stands": (t) =>
    Math.abs(t.pose.y - room.shelves.find((s) => s.id === t.pose.on)!.y),
  "whether it stirs": (t) => Number(t.isStirring),
  "how much is said of it": (t) => JSON.stringify(t).length,
  "how many fields it has": (t) => Object.keys(t).length,
};

const rate = (guess: (sent: Seen[]) => number) =>
  rounds.filter((r) => guess(r.sent) === r.key).length / ROUNDS;
/** One in thirty or so is luck; five in sixty would be rare luck. */
const LUCK = 0.12;

test.each(Object.keys(CLUES))("%s says nothing", (name) => {
  const of = CLUES[name];
  expect(rate((sent) => most(last(sent), of))).toBeLessThan(LUCK);
  expect(rate((sent) => most(last(sent), (t, i) => -of(t, i)))).toBeLessThan(
    LUCK
  );
});

test("everybody was seen, or there would be nothing to guess", () => {
  const seen = rounds.filter((r) => last(r.sent).some((t) => t.key === r.key));
  // About 13 in 100 stand right by the doorway, where no stop looks: room for
  // that to fall a little either way when the room changes.
  expect(seen.length).toBeGreaterThan(ROUNDS * 0.75);
});

test("nothing is sent while eyes are shut, so nothing is new after", () => {
  for (const { sent } of rounds)
    for (const s of sent) {
      if (s.phase === "seek") continue;
      expect(s.things).toEqual([]);
      expect(s.hand).toEqual([]);
      expect(s.hiders).toEqual([]);
    }
});

test("whoever knows the room by heart still has others to choose from", () => {
  const isHome = (t: Thing) =>
    room.things.some(
      (o) =>
        o.kind === t.kind &&
        Math.hypot(o.pose.x - t.pose.x, o.pose.z - t.pose.z) < 0.02 &&
        o.pose.on === t.pose.on
    );
  const chance = rounds.map(({ sent, key }) => {
    const odd = last(sent).filter((t) => !isHome(t));
    return odd.some((t) => t.key === key) ? 1 / odd.length : 0;
  });
  expect(chance.reduce((a, b) => a + b, 0) / ROUNDS).toBeLessThan(0.3);
});

test("a poke that began in time counts, whatever the clock says", () => {
  const { s, key } = round(5);
  const me = s.players[0] as Seeker;
  const { pose } = thingOf(s, key);
  s.since = TOGETHER.seek - 0.2;
  Object.assign(me.eye, {
    x: pose.x,
    z: pose.z + 1,
    turn: Math.PI,
    tilt: 0,
  });
  step(s, { 0: { poke: key } });
  expect(me.poking?.key).toBe(key);
  for (let i = 0; i < 60 && s.phase !== "over"; i += 1) step(s, {}, STEP);
  expect(s.phase).toBe("over");
  expect((s.players[1] as Hider).isFound).toBe(true);
});
