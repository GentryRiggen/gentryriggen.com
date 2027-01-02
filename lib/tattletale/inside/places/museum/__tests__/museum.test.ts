import { newMind } from "../../../brain";
import { newState, seenBy, step, STEP } from "../../../session";
import type { Input, State } from "../../../types";
import { MUSEUM } from "..";
import { creep, newCreeper, type Creeper } from "../creeper";
import { CUSHION, STAND } from "../hall";
import { puppyOf, think, type Mood } from "../puppy";
import { LIVES, sneakOf } from "../sneak";

const begun = (seed: number, level = 0): State => {
  const s = newState({
    how: "solo",
    room: "museum",
    seed,
    roles: ["hide", "seek"],
  });
  sneakOf(s).level = level;
  return s;
};

interface Played {
  s: State;
  moods: Partial<Record<Mood, number>>;
}

/** A whole round, with Bones as he is and somebody who plays like that. */
function play(
  seed: number,
  level: number,
  who: (s: State, t: number) => Input
): Played {
  const s = begun(seed, level);
  const mind = newMind(seed + 7);
  const moods: Played["moods"] = {};
  step(s, { 0: { isReady: true } });
  for (let i = 0; i < 260 / STEP && s.phase !== "over"; i += 1) {
    const his = s.phase === "seek" ? think(seenBy(s, 1), {}, mind, STEP) : {};
    step(s, { 0: who(s, i * STEP), 1: his });
    const { mood } = puppyOf(mind);
    moods[mood] = (moods[mood] ?? 0) + STEP;
  }
  return { s, moods };
}
const careful = (how?: Parameters<typeof newCreeper>[0]) => {
  const c: Creeper = newCreeper(how);
  return (s: State) => creep(seenBy(s, 0), c, STEP);
};
const SEEDS = Array.from({ length: 5 }, (_, i) => i * 31 + 5);
const wins = (level: number, who: () => (s: State, t: number) => Input) =>
  SEEDS.map((seed) => play(seed, level, who()).s).filter(
    (s) => sneakOf(s).bone.isHome
  ).length / SEEDS.length;

test("whoever creeps while he looks away gets the bone home", () => {
  const easy = wins(0, () => careful());
  const hard = wins(6, () => careful());
  expect([easy, easy > 0.85]).toEqual([easy, true]);
  expect([hard, hard > 0.35]).toEqual([hard, true]);
});

test("whoever is slow to stop has him over for a sniff, and no more", () => {
  for (const seed of SEEDS.slice(0, 3)) {
    const late = careful({ stops: 0.6, starts: 0.2, pace: 1 });
    const { s, moods } = play(seed, 0, late);
    expect(moods.sniff).toBeGreaterThan(1);
    expect([sneakOf(s).bone.isHome, sneakOf(s).caught]).toEqual([true, 0]);
  }
});

test("whoever never stops is carried back three times", () => {
  const rash = wins(1, () => careful({ stops: 99, pace: 1 }));
  expect([rash, rash < 0.4]).toEqual([rash, true]);
});

test("whoever stands still is never found", () => {
  for (const seed of SEEDS.slice(0, 2)) {
    const { s, moods } = play(seed, 6, () => ({}));
    expect(sneakOf(s).caught).toBe(0);
    expect(s.phase).toBe("over");
    // He isn't only walking about: he smells things, and looks up.
    expect(moods.nose).toBeGreaterThan(8);
    expect(moods.look).toBeGreaterThan(20);
    expect(moods.sniff ?? 0).toBe(0);
  }
});

test("caught: back to the start, and the bone stays where it fell", () => {
  const s = begun(3);
  step(s, { 0: { isReady: true } });
  while (s.phase !== "seek") step(s, {});
  const [me, him] = s.players;
  if (me.role !== "hide" || him.role !== "seek") throw new Error();
  const thing = s.things.find((t) => t.key === me.key)!;
  thing.pose = { ...thing.pose, x: CUSHION.x - 0.3, z: CUSHION.z };
  step(s, { 0: { walk: [0, 0] } });
  expect(sneakOf(s).bone.by).toBe(0);
  him.eye = { ...him.eye, x: CUSHION.x - 1.4, z: CUSHION.z, turn: Math.PI / 2 };
  step(s, { 1: { poke: me.key } });
  let most = 0;
  for (let i = 0; i < 12 / STEP; i += 1) {
    step(s, {});
    most = Math.max(most, thing.pose.y);
  }
  const k = sneakOf(s);
  expect([k.caught, k.carry, k.bone.by]).toEqual([1, null, null]);
  expect(most).toBeGreaterThan(0.4);
  expect([thing.pose.y, thing.pose.x < 1.5]).toEqual([0, true]);
  expect(k.bone.x).toBeGreaterThan(CUSHION.x - 0.5);
  expect(s.phase).toBe("seek");
  expect(me.isFound).toBe(false);
  expect(LIVES).toBe(3);
});

test("the bone on his stand ends it", () => {
  const s = begun(4);
  step(s, { 0: { isReady: true } });
  while (s.phase !== "seek") step(s, {});
  const k = sneakOf(s);
  k.bone.by = 0;
  const me = s.players[0];
  const thing = s.things.find((t) => me.role === "hide" && t.key === me.key)!;
  thing.pose = { ...thing.pose, x: STAND.x0 - 0.3, z: 4.5 };
  step(s, {});
  expect([k.bone.isHome, s.phase]).toEqual([true, "over"]);
});

test("whoever looks is never told who has the bone, or where it went", () => {
  const s = begun(5);
  step(s, { 0: { isReady: true } });
  while (s.phase !== "seek") step(s, {});
  const k = sneakOf(s);
  expect(seenBy(s, 1).extra).toMatchObject({ bone: { x: CUSHION.x } });
  k.bone.by = 0;
  expect(seenBy(s, 1).extra).toMatchObject({ bone: null, isMine: false });
  expect(seenBy(s, 0).extra).toMatchObject({ isMine: true });
});

test("what another iPad says of it is taken whole, or not at all", () => {
  const s = begun(6);
  step(s, { 0: { isReady: true } });
  const told = MUSEUM.tell!(s, 1) as unknown as Record<string, unknown>;
  const isExtra = MUSEUM.isExtra!;
  expect(isExtra(told)).toBe(true);
  expect(isExtra(JSON.parse(JSON.stringify(told)))).toBe(true);
  for (const bad of [
    null,
    [],
    {},
    { ...told, more: 1 },
    { ...told, level: NaN },
    { ...told, isMine: 1 },
    { ...told, bone: { x: 1e9, z: 2 } },
    { ...told, bone: { x: 1, z: 2, by: 0 } },
  ])
    expect([bad, isExtra(bad)]).toEqual([bad, false]);
});

test("run rings round him, and he has you before long", () => {
  for (const level of [0, 3, 5])
    for (let seed = 5; seed < 135; seed += 13) {
      const s = newState({
        how: "solo",
        room: "museum",
        seed,
        roles: ["hide", "seek"],
      });
      sneakOf(s).level = level;
      const mind = newMind(seed + 7);
      step(s, { 0: { isReady: true } });
      for (let t = 0; t < 40 && !sneakOf(s).caught; t += STEP)
        step(s, {
          0: {
            walk:
              t < 7 ? [1, t < 4 ? 0.5 : 0] : [Math.cos(t * 2), Math.sin(t * 2)],
          },
          1: s.phase === "seek" ? think(seenBy(s, 1), {}, mind, STEP) : {},
        });
      expect([level, seed, sneakOf(s).caught]).toEqual([level, seed, 1]);
    }
});
