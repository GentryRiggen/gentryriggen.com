import {
  type Bundle,
  gameFingerprint,
  isSameGame,
} from "@/lib/account/cloudGame";
import { buildOf } from "@/lib/account/cloudSave";
import { type Common, decide } from "@/lib/account/decide";
import { TATTLETALE_CLOUD as game } from "../cloudSave";
import { newMemory } from "../memory";
import { newSave, parseSave, type Save, SAVE_KEY, type Stay } from "../save";

/** A game with that in it at Gran's, and something won on the boat. */
const bundle = (gran: Partial<Stay> = {}, boat: Partial<Stay> = {}): Bundle => {
  const s: Save = newSave();
  Object.assign(s.houses.gran, gran);
  Object.assign(s.houses.boat, boat);
  s.rounds = s.houses.gran.rounds + s.houses.boat.rounds;
  return { [SAVE_KEY]: JSON.stringify(s) };
};
const hid = { never: true, fooled: false, home: false };
const fooled = { never: false, fooled: true, home: false };
const here = bundle({
  reached: 2,
  rounds: 3,
  marks: { 1: hid },
  memory: { ...newMemory(), been: { lamp: 2 }, knowsSecret: true },
});
const there = bundle({
  reached: 4,
  rounds: 9,
  marks: { 1: fooled, 3: hid },
  memory: { ...newMemory(), been: { chair: 1 } },
});
const first: Common = {
  rev: 0,
  base: null,
  changedAt: null,
  hasStartedOver: false,
};
const cloud = (theirs: Bundle, patch: object = {}) => ({
  bundle: theirs,
  save: {
    data: "",
    rev: 4,
    build: game.build,
    wrote: "",
    at: 1,
    ...patch,
  },
});

it("keeps every mark won on either device, whichever way round", () => {
  for (const [a, b] of [
    [here, there],
    [there, here],
  ]) {
    const next = decide(game, a, cloud(b), first);
    expect(next).toMatchObject({ to: "merge", rev: 5 });
    const joined = parseSave(
      (next as { merged: Bundle }).merged[SAVE_KEY] ?? null
    )!;
    expect(joined.houses.gran).toMatchObject({
      reached: 4,
      rounds: 9,
      marks: { 1: { never: true, fooled: true, home: false }, 3: hid },
    });
    // The Gran who has played more with you, and all either knew for good.
    expect(joined.houses.gran.memory).toEqual({
      ...parseSave(there[SAVE_KEY])!.houses.gran.memory,
      knowsSecret: true,
    });
  }
});

it("a save damaged here and played on from nothing forgets nothing", () => {
  const base = gameFingerprint(game, there);
  const next = decide(
    game,
    bundle({ rounds: 1, marks: { 2: hid } }),
    cloud(there),
    { ...first, rev: 4, base }
  );
  const joined = parseSave(
    (next as { merged: Bundle }).merged[SAVE_KEY] ?? null
  )!;
  expect(Object.keys(joined.houses.gran.marks)).toEqual(["1", "2", "3"]);
  expect(joined.houses.gran.memory.been).toEqual({ chair: 1 });
});

it("knows an untouched game, a lost round, an unreadable one and a newer one", () => {
  expect(game.isUntouched!({})).toBe(true);
  expect(game.isUntouched!(bundle())).toBe(true);
  expect(game.isUntouched!(bundle({ rounds: 1 }))).toBe(false);
  expect(game.isUntouched!(here)).toBe(false);
  const broken = { [SAVE_KEY]: "{oops" };
  expect(game.isUntouched!(broken)).toBe(false);
  expect(game.normalize!(broken)).toBeNull();
  expect(game.merge!(broken, here)).toBeNull();
  const newer = { [SAVE_KEY]: '{"v":99,"rounds":1}' };
  expect(game.isNewer!(newer)).toBe(true);
  expect(game.isNewer!(here)).toBe(false);
  expect(game.merge!(newer, here)).toBeNull();
  expect(decide(game, here, cloud(newer), first)).toEqual({ to: "update" });
});

it("joins what was won on the boat with what was won at Gran's", () => {
  const [a, b] = [
    bundle({ marks: { 2: hid } }),
    bundle({}, { marks: { 1: fooled } }),
  ];
  const joined = parseSave(game.merge!(a, b)![SAVE_KEY] ?? null)!;
  expect(joined.houses.gran.marks).toEqual({ 2: hid });
  expect(joined.houses.boat.marks).toEqual({ 1: fooled });
  expect(game.progressOf!(b)).toBeGreaterThan(0);
});

it("gets further with marks and nights", () => {
  expect(game.progressOf!(bundle())).toBe(0);
  expect(game.progressOf!(here)).toBe(2);
  expect(game.progressOf!(there)).toBe(5);
});

it("is the same game whatever order it was written in, and however it reads", () => {
  const a = { [SAVE_KEY]: '{"reached":2,"rounds":1}' };
  const b = { [SAVE_KEY]: '{"rounds":1,"reached":2,"marks":{},"junk":1}' };
  expect(isSameGame(game, a, b)).toBe(true);
});

it("a new device takes the account's game, and an empty account takes this one's", () => {
  expect(decide(game, {}, cloud(there), first)).toMatchObject({ to: "take" });
  expect(decide(game, here, "none", first)).toMatchObject({ to: "put" });
});

it("an older game never goes over a newer one's, while the version is 0.x too", () => {
  expect(buildOf("0.10.0")).toBeGreaterThan(buildOf("0.9.3"));
  expect(buildOf("0.4.1")).toBe(buildOf("0.4.0"));
  expect(buildOf("1.0.0")).toBeGreaterThan(buildOf("0.99.0"));
  expect(
    decide(game, here, cloud(there, { build: game.build + 1 }), first)
  ).toEqual({ to: "update" });
});

test("stars in the album are something to keep, and both devices' are", () => {
  const only = (stars: Save["stars"]): Bundle => ({
    [SAVE_KEY]: JSON.stringify({ ...newSave(), stars }),
  });
  const a = only({ "gran/teapot": 3 });
  expect(game.isUntouched!(only({}))).toBe(true);
  expect(game.isUntouched!(a)).toBe(false);
  expect(game.progressOf!(a)).toBe(3);
  const both = game.merge!(a, only({ "boat/rope": 4 }))!;
  expect(parseSave(both[SAVE_KEY])!.stars).toEqual({
    "gran/teapot": 3,
    "boat/rope": 4,
  });
});
