import {
  gameFingerprint,
  isSameGame,
  type Bundle,
} from "@/lib/account/cloudGame";
import { decide } from "@/lib/account/decide";
import { TIDES_OUT_CLOUD as game } from "../cloudSave";
import { lookOf } from "../looks";
import { newProgress, type Progress } from "../progress";
import { parseSave, SAVE_KEY, saveText } from "../save";

const bundle = (patch: Partial<Progress> = {}): Bundle => ({
  [SAVE_KEY]: saveText({ ...newProgress(), ...patch }),
});

const here = bundle({
  earned: 50,
  stars: { "coral-race": 3 },
  best: { "coral-race": 50 },
  car: "bus",
  looks: { bus: { ...lookOf("bus"), a: "mint" } },
  secrets: ["tooth"],
  seen: ["wrecks"],
  titanic: { round: 0, parts: ["bell"] },
  lands: {
    "moon-1": { quick: true, gnome: false },
    "moon-3": { quick: false, gnome: false },
  },
});
const there = bundle({
  earned: 90,
  stars: { "coral-air": 2 },
  best: { "coral-race": 45 },
  secrets: ["sock"],
  seen: ["coral"],
  flips: 3,
  titanic: { round: 0, parts: ["wheel"] },
  lands: { "moon-1": { quick: false, gnome: true } },
});

it("joins two devices, whichever way round", () => {
  const all = {
    earned: 90,
    stars: { "coral-race": 3, "coral-air": 2 },
    best: { "coral-race": 45 },
    looks: { bus: { a: "mint" } },
    secrets: ["sock", "tooth"],
    seen: ["coral", "wrecks"],
    flips: 3,
    titanic: { round: 0, parts: ["wheel", "bell"] },
    // A flag, a stopwatch and a gnome each stay, wherever they were got.
    lands: {
      "moon-1": { quick: true, gnome: true },
      "moon-3": { quick: false, gnome: false },
    },
  };
  for (const [a, b] of [
    [here, there],
    [there, here],
  ])
    expect(parseSave(game.merge!(a, b)![SAVE_KEY])).toMatchObject(all);
});

it("keeps this device's car and how it looks", () => {
  const joined = game.merge!(
    here,
    bundle({ car: "toilet", looks: { bus: lookOf("bus") } })
  )!;
  const p = parseSave(joined[SAVE_KEY])!;
  expect(p.car).toBe("bus");
  expect(p.looks.bus!.a).toBe("mint");
});

it("knows an untouched game, an unreadable one and a newer one", () => {
  expect(game.isUntouched!({})).toBe(true);
  expect(game.isUntouched!(bundle())).toBe(true);
  expect(game.isUntouched!(there)).toBe(false);
  expect(game.isUntouched!({ [SAVE_KEY]: "{oops" })).toBe(false);
  expect(game.normalize!({ [SAVE_KEY]: "{oops" })).toBeNull();
  const newer = { [SAVE_KEY]: '{"schema":99,"earned":1}' };
  expect(game.isNewer!(newer)).toBe(true);
  expect(game.merge!(newer, bundle())).toBeNull();
});

it("gets further with stars, pearls, secrets and flips", () => {
  const far = game.progressOf!(bundle());
  for (const patch of [
    { stars: { "coral-race": 1 } },
    { earned: 1 },
    { secrets: ["sock" as const] },
    { flips: 1 },
  ])
    expect(game.progressOf!(bundle(patch))).toBeGreaterThan(far);
});

it("is the same game whatever order it was written in", () => {
  const a = { [SAVE_KEY]: '{"earned":5,"secrets":["sock","tooth"]}' };
  const b = { [SAVE_KEY]: '{"secrets":["tooth","sock"],"earned":5,"flips":0}' };
  expect(isSameGame(game, a, b)).toBe(true);
  expect(gameFingerprint(game, a)).toBe(gameFingerprint(game, b));
});

it("two devices that both played are joined, not asked about", () => {
  const next = decide(
    game,
    here,
    {
      bundle: there,
      save: { data: "", rev: 4, build: game.build, wrote: "", at: 1 },
    },
    { rev: 0, base: null, changedAt: null, hasStartedOver: false }
  );
  expect(next).toMatchObject({ to: "merge", rev: 5 });
});
