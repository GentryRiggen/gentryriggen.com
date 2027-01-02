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
  const s: State = newState({
    how: "seek",
    room: "museum",
    seed: 20,
    rules: MUSEUM.hides!.rules,
    roles: ["seek", "hide"],
  });
  const me = s.players[1];
  if (me.role !== "hide") throw new Error();
  const dice = { s: 20 };
  const to = MUSEUM.tuck!(s, me.key, dice, null)!;
  step(s, { 1: { be: to.be } });
  step(s, { 1: { stand: to.stand, isReady: true } });
  while (s.phase !== "seek") step(s, {});
  const toward = (turn: number): Input => ({ look: [turn, -0.2] });
  const you = s.players[0];
  if (you.role !== "seek") throw new Error();
  const west = Math.atan2(to.stand.x - you.eye.x, to.stand.z - you.eye.z);
  for (let i = 0; i < 30; i += 1) step(s, { 0: toward(west + Math.PI) });
  const told = () => thingOf(seenBy(s, 0), me.key);
  const old = told().pose;
  for (let i = 0; i < 40; i += 1)
    step(s, { 0: toward(west + Math.PI), 1: { walk: [0.5, 0.2] } });
  // It has gone somewhere, and nothing says so.
  expect(thingOf(s, me.key).pose).not.toEqual(old);
  expect(told()).toMatchObject({ pose: old, isStirring: false });
  // And then it is there, and as still as all the rest.
  for (let i = 0; i < 30; i += 1) {
    step(s, { 0: toward(west) });
    expect(told().isStirring).toBe(false);
  }
});
