import { newState, seenBy, step, STEP, thingOf } from "../../../session";
import { MUSEUM } from "..";
import type { Input, Pose, State } from "../../../types";
import { HALL } from "../hall";
import { sneakOf } from "../sneak";

/** You are Bones, and look about like that; somebody is after your bone. */
function play(seed: number, level: number, you: (t: number) => Input) {
  const s: State = newState({
    how: "seek",
    room: "museum",
    seed,
    rules: MUSEUM.hides!.rules,
    roles: ["seek", "hide"],
  });
  const me = s.players[1];
  if (me.role !== "hide") throw new Error();
  const dice = { s: seed };
  const it = {
    ...MUSEUM.tuck!(s, me.key, dice, null)!,
    act: MUSEUM.hides!.act(dice, level),
  };
  step(s, { 1: { be: it.be } });
  step(s, { 1: { stand: it.stand, isReady: true } });
  const at: Pose[] = [];
  let inSight = 0;
  for (let t = 0; t < 120 && s.phase !== "over"; t += STEP) {
    const was = thingOf(s, me.key).pose;
    step(s, { 0: you(t), 1: it.act(seenBy(s, 1), STEP) });
    const now = thingOf(s, me.key);
    at.push(now.pose);
    const isLit = seenBy(s, 0).lit?.includes(me.key);
    if (isLit && Math.hypot(was.x - now.pose.x, was.z - now.pose.z) > 1e-4)
      inSight += STEP;
  }
  return { s, it, at, inSight };
}
const LEVELS = [1, 5, 9];
const away = (): Input => ({ look: [Math.PI, -1.2] });
const about = (t: number): Input => ({ look: [Math.floor(t / 3) * 2.1, -0.2] });

test("it begins among its own sort, on the floor and far from your bone", () => {
  for (let seed = 0; seed < 12; seed += 1) {
    const { it, s, at } = play(seed, 5, away);
    expect([it.stand.on, it.stand.x < 7.8]).toEqual(["floor", true]);
    // And that is where it stood: nothing of it had to be put right.
    expect(at[0].x).toBeCloseTo(it.stand.x, 2);
    expect(at[0].z).toBeCloseTo(it.stand.z, 2);
    const kin = s.things.filter((t) => t.kind === it.be);
    expect(kin.length).toBeGreaterThan(1);
  }
});

test("never look round, and your bone is brought to you", () => {
  for (const level of LEVELS)
    for (const seed of [3, 20, 37]) {
      const { s } = play(seed, level, away);
      expect([level, seed, sneakOf(s).bone.isHome]).toEqual([
        level,
        seed,
        true,
      ]);
      expect(s.t).toBeGreaterThan(20);
    }
});

test("look about, and there is something to see: less, the better it is", () => {
  const seen = LEVELS.map((level) =>
    [3, 20, 37, 54].reduce((n, seed) => n + play(seed, level, about).inSight, 0)
  );
  expect(seen[0]).toBeGreaterThan(seen[2]);
  expect(seen[2]).toBeGreaterThan(0);
});

test("a child as Bones who finds it has found it: that is the end", () => {
  const { s } = play(3, 1, () => ({}));
  const t = newState({
    how: "seek",
    room: "museum",
    seed: 1,
    roles: ["seek", "hide"],
  });
  expect(MUSEUM.caught!(t, 1)).toBe(false);
  expect(s.room).toBe(HALL.id);
});

test("what crept while you looked away just stands there when you look again", () => {
  let n = 0;
  for (let seed = 1; seed < 40 && n < 3; seed += 1) {
    const s: State = newState({
      how: "seek",
      room: "museum",
      seed,
      rules: MUSEUM.hides!.rules,
      roles: ["seek", "hide"],
    });
    const [you, me] = s.players;
    if (me.role !== "hide" || you.role !== "seek") throw new Error();
    const to = MUSEUM.tuck!(s, me.key, { s: seed }, null)!;
    step(s, { 1: { be: to.be } });
    step(s, { 1: { stand: to.stand, isReady: true } });
    while (s.phase !== "seek") step(s, {});
    const at = () => {
      const { x, z } = thingOf(s, me.key).pose;
      return Math.atan2(x - you.eye.x, z - you.eye.z);
    };
    const look = (by: number, walk?: [number, number]) => {
      for (let i = 0; i < 30; i += 1)
        step(s, {
          0: { look: [at() + by, -0.2] },
          ...(walk && { 1: { walk } }),
        });
      return seenBy(s, 0).things.find((t) => t.key === me.key);
    };
    look(0);
    const old = look(Math.PI);
    if (!old) continue;
    const then = look(Math.PI, [0.4, 0.3]);
    const now = thingOf(s, me.key).pose;
    // It has gone somewhere, and nothing says so.
    expect(then).toEqual(old);
    if (Math.hypot(now.x - old.pose.x, now.z - old.pose.z) < 0.1) continue;
    step(s, { 1: {} });
    // And then it is there, and as still as all the rest.
    const again = look(0);
    expect(again?.isStirring).toBe(false);
    if (Math.abs(again!.pose.x - now.x) < 0.01) n += 1;
  }
  expect(n).toBe(3);
});
