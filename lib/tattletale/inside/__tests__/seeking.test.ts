import { fitOf } from "../belong";
import { PLACES } from "../places";
import { hidden, LEVELS, parseSeekings, seekingIn, sought } from "../seeking";
import { newState } from "../session";
import { hideAway } from "../tuck";
import type { Hider } from "../types";

test("it hides better when you find it, and worse when you don't", () => {
  let all = parseSeekings(null);
  const first = seekingIn(all, "gran").level;
  all = sought(all, "gran", true);
  expect(seekingIn(all, "gran").level).toBe(first + 1);
  expect(seekingIn(all, "other").level).toBe(first);
  for (let i = 0; i < 20; i += 1) all = sought(all, "gran", true);
  expect(seekingIn(all, "gran").level).toBe(LEVELS);
  for (let i = 0; i < 20; i += 1) all = sought(all, "gran", false);
  expect(seekingIn(all, "gran").level).toBe(1);
  expect(parseSeekings(JSON.stringify(all))).toEqual(all);
});

test("anything spoilt is as at first", () => {
  for (const raw of ["", "{", "[]", "null", '{"gran":3}', '{"gran":{}}'])
    expect(parseSeekings(raw)).toEqual({});
  const odd = '{"gran":{"level":99,"last":{"be":4}}}';
  expect(parseSeekings(odd)).toEqual({ gran: { level: LEVELS, last: null } });
});

describe.each(Object.values(PLACES))("$id", ({ id, room }) => {
  const s = newState({
    room: id,
    seed: 5,
    how: "seek",
    roles: ["hide", "seek"],
  });
  const { key } = s.players[0] as Hider;
  const fitting = (level: number) => {
    let sum = 0;
    for (let i = 0; i < 12; i += 1) {
      const dice = { s: 100 + i };
      const at = hideAway(room, s.things, key, s.hand, dice, {
        level,
        last: null,
      })!;
      const me = { key, kind: at.be, pose: at.stand };
      const rest = s.things.filter((t) => t.key !== key);
      sum += fitOf(room, [...rest, me], me).all;
    }
    return sum / 12;
  };

  test("the better you look, the better it fits in", () => {
    expect(fitting(LEVELS)).toBeGreaterThan(fitting(1) + 0.08);
  });

  test("never the same thing, nor the same shelf, twice running", () => {
    let all = parseSeekings(null);
    for (let i = 0; i < 12; i += 1) {
      const seeking = seekingIn(all, id);
      const at = hideAway(room, s.things, key, s.hand, { s: i + 1 }, seeking)!;
      expect(at.be).not.toBe(seeking.last?.be);
      if (at.stand.on !== "floor")
        expect(at.stand.on).not.toBe(seeking.last?.on);
      all = hidden(all, id, { be: at.be, on: at.stand.on });
    }
  });
});
