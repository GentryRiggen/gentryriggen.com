import {
  gameFingerprint,
  isSameGame,
  type Bundle,
} from "@/lib/account/cloudGame";
import { decide } from "@/lib/account/decide";
import { TIDES_OUT_CLOUD as game } from "../cloudSave";
import { newProgress, type Progress } from "../progress";
import { parseSave, SAVE_KEY, saveText } from "../save";

const bundle = (patch: Partial<Progress> = {}): Bundle => ({
  [SAVE_KEY]: saveText({ ...newProgress(), ...patch }),
});

const here = bundle({
  earned: 50,
  stars: { "coral-race": 3 },
  best: { "coral-race": 50 },
  parts: { engine: 1 },
  secrets: ["tooth"],
  seen: ["wrecks"],
});
const there = bundle({
  earned: 90,
  stars: { "coral-air": 2 },
  best: { "coral-race": 45 },
  secrets: ["sock"],
  seen: ["coral"],
  flips: 3,
});

it("joins two devices the same way round or the other", () => {
  const one = game.merge!(here, there)!;
  const two = game.merge!(there, here)!;
  expect(one).toEqual(two);
  expect(parseSave(one[SAVE_KEY])).toMatchObject({
    earned: 90,
    stars: { "coral-race": 3, "coral-air": 2 },
    best: { "coral-race": 45 },
    parts: { engine: 1 },
    secrets: ["sock", "tooth"],
    seen: ["coral", "wrecks"],
    flips: 3,
  });
});

it("keeps this device's look", () => {
  const mine = bundle({
    look: { paint: "teal", driver: "crab", topper: "none" },
  });
  const joined = game.merge!(mine, there)!;
  expect(parseSave(joined[SAVE_KEY])!.look.paint).toBe("teal");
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
