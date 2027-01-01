import {
  gameFingerprint,
  isSameGame,
  type Bundle,
} from "@/lib/account/cloudGame";
import { decide } from "@/lib/account/decide";
import { FLOODGATE_CLOUD as game } from "../cloudSave";
import { newProgress, type Progress } from "../progress";
import { parseSave, SAVE_KEY, saveText } from "../save";

const bundle = (patch: Partial<Progress> = {}): Bundle => ({
  [SAVE_KEY]: saveText({ ...newProgress(), ...patch }),
});
const here = bundle({
  goals: { creek: ["mill"], beach: ["moat"] },
  finds: ["trex"],
  held: { creek: 5 },
  dares: { "creek-1": 2, "creek-3": 6 },
  wishes: ["creek-kite"],
  last: "beach",
});
const there = bundle({
  goals: { creek: ["pond"] },
  finds: ["pot"],
  held: { creek: 3, volcano: 1 },
  dares: { "creek-1": 4, "creek-3": 5, "beach-2": 1 },
  wishes: ["beach-duck", "creek-kite"],
});

it("joins two devices, whichever way round", () => {
  for (const [a, b] of [
    [here, there],
    [there, here],
  ])
    expect(parseSave(game.merge!(a, b)![SAVE_KEY])).toMatchObject({
      goals: { creek: ["mill", "pond"], beach: ["moat"] },
      finds: ["trex", "pot"],
      held: { creek: 5, volcano: 1 },
      dares: { "creek-1": 2, "creek-3": 5, "beach-2": 1 },
      wishes: ["beach-duck", "creek-kite"],
    });
});

it("knows an untouched game, an unreadable one and a newer one", () => {
  expect(game.isUntouched!({})).toBe(true);
  expect(game.isUntouched!(bundle({ last: "volcano" }))).toBe(true);
  expect(game.isUntouched!(there)).toBe(false);
  expect(game.isUntouched!({ [SAVE_KEY]: "{oops" })).toBe(false);
  expect(game.normalize!({ [SAVE_KEY]: "{oops" })).toBeNull();
  const newer = { [SAVE_KEY]: '{"schema":99}' };
  expect(game.isNewer!(newer)).toBe(true);
  expect(game.merge!(newer, bundle())).toBeNull();
});

it("gets further with goals, finds, floods held, dares and wishes", () => {
  for (const patch of [
    { goals: { creek: ["mill"] } },
    { finds: ["pot" as const] },
    { held: { beach: 1 } },
    { dares: { "beach-2": 9 } },
    { wishes: ["creek-kite"] },
  ])
    expect(game.progressOf!(bundle(patch))).toBe(1);
});

it("is the same game whatever order it was written in", () => {
  const a = { [SAVE_KEY]: '{"finds":["trex","pot"],"goals":{}}' };
  const b = { [SAVE_KEY]: '{"goals":{},"finds":["pot","trex"],"held":{}}' };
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
