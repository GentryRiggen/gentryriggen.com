import { settle } from "../place";
import { PLACES, roomOf } from "../places";
import { newState, rulesFor, step, thingOf } from "../session";
import { othersOf } from "../solid";
import type { Hider, Pose, Seeker } from "../types";

const room = roomOf("real");
const three = (seed: number) =>
  newState({
    room: "real",
    seed,
    roles: ["hide", "hide", "seek"],
    hand: ["clock", "chair"],
  });

describe("somebody in the way", () => {
  /** One is a chair where everybody begins, the other a clock on a shelf. */
  function crowded() {
    const s = three(1);
    const [a, b] = [0, 1].map((i) => thingOf(s, (s.players[i] as Hider).key));
    a.kind = "chair";
    b.kind = "clock";
    const fits = (kind: "clock" | "chair", at: Pose) =>
      settle(room, othersOf(room, s.things, b.key), kind, at);
    for (const { id, x0, x1, z0, z1 } of room.shelves.slice(1)) {
      const mid = { x: (x0 + x1) / 2, y: 0, z: (z0 + z1) / 2, turn: 0, on: id };
      const at = fits("clock", mid);
      if (!at || fits("chair", at)) continue;
      b.pose = at;
      for (let n = 0; n < 1200; n += 1) {
        const [x, z] = [(n % 20) - 9.5, (Math.floor(n / 20) % 20) - 9.5];
        a.pose = {
          ...room.start,
          x: room.start.x + x * 0.04,
          z: room.start.z + z * 0.04,
          turn: Math.floor(n / 400) * 0.5,
        };
        if (!fits("chair", room.start)) return { s, b };
      }
    }
    throw new Error("nowhere is crowded");
  }

  it("stays as it was when there is nowhere to be something else", () => {
    const { s, b } = crowded();
    const { pose } = b;
    step(s, { 1: { be: "chair" } });
    expect(b).toMatchObject({ kind: "clock", pose });
    // And the round goes on.
    for (let n = 0; n < 30 * 60; n += 1) step(s, {});
    expect(s.phase).toBe("seek");
  });

  it("is something else where they say it fits", () => {
    const { s, b } = crowded();
    const others = othersOf(room, s.things, b.key);
    const spots = Array.from({ length: 400 }, (_, i) => ({
      x: 0.3 * (i % 20) - 1,
      y: 0,
      z: 0.3 * Math.floor(i / 20),
      turn: 0,
      on: "floor",
    }));
    const stand = spots.find((p) => settle(room, others, "chair", p))!;
    step(s, { 1: { be: "chair", stand } });
    expect(b.kind).toBe("chair");
    expect(b.pose.on).toBe("floor");
  });
});

it("doesn't let anybody turn while a friend looks, nor stir once found", () => {
  const s = three(5);
  const all = { 0: { isReady: true }, 1: { isReady: true } };
  while (s.phase !== "seek") step(s, all);
  const t = thingOf(s, (s.players[0] as Hider).key);
  const { turn } = t.pose;
  for (let n = 0; n < 30; n += 1) step(s, { 0: { turn: turn + 1 } });
  expect(t.pose.turn).toBe(turn);

  const free = newState({
    room: "real",
    seed: 5,
    roles: ["hide", "hide", "seek"],
    rules: { canTurn: true },
  });
  while (free.phase !== "seek") step(free, all);
  const me = free.players[0] as Hider;
  const mine = thingOf(free, me.key);
  const input = { 0: { turn: mine.pose.turn + 1 } };
  step(free, input);
  expect(mine.isStirring).toBe(true);
  (free.players[2] as Seeker).poking = { key: mine.key, t: 10 };
  step(free, input);
  step(free, input);
  expect(me.isFound).toBe(true);
  expect(mine.isStirring).toBe(false);
});

it("is so together wherever it is, and not with the computer", () => {
  for (const { id } of Object.values(PLACES)) {
    expect(rulesFor(id, "together").canTurn).toBe(false);
    expect(rulesFor(id, "solo").canTurn).toBe(true);
  }
});
