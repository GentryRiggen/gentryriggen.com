import {
  bundleText,
  gameFingerprint,
  isSameGame,
  type Bundle,
} from "@/lib/account/cloudGame";
import { decide } from "@/lib/account/decide";
import { readDevice } from "@/lib/account/deviceSave";
import { BUG_SAFARI_CLOUD as game } from "../cloudSave";
import { meet, newProgress, type Progress } from "../progress";
import {
  loadProgress,
  NAME_KEY,
  parseSave,
  SAVE_KEY,
  saveProgress,
  saveText,
} from "../save";

const bundle = (p: Progress): Bundle => ({ [SAVE_KEY]: saveText(p) });
const met = (patch: Progress["met"], rest: Partial<Progress> = {}) => ({
  ...newProgress(),
  met: patch,
  ...rest,
});

beforeEach(() => localStorage.clear());

it("never holds the explorer's name", () => {
  saveProgress(localStorage, { ...met({ snail: 1 }), name: "Zebedee" });
  expect(localStorage.getItem(NAME_KEY)).toBe("Zebedee");
  expect(game.keys).toEqual([SAVE_KEY]);
  const sent = bundleText(game, readDevice(game, localStorage)!);
  expect(sent).toContain("snail");
  expect(sent).not.toMatch(/zebedee|name/i);
  const joined = game.merge!(
    { [SAVE_KEY]: JSON.stringify({ name: "Zebedee", met: { snail: 1 } }) },
    bundle(met({ cicada: 1 }))
  );
  expect(JSON.stringify(joined)).not.toMatch(/zebedee|name/i);
});

it("keeps this device's name when the account's game is another's", () => {
  localStorage.setItem(NAME_KEY, "Sam");
  localStorage.setItem(
    SAVE_KEY,
    JSON.stringify({ schema: 2, name: "Mallory", met: { snail: 1 } })
  );
  expect(loadProgress(localStorage).name).toBe("Sam");
  localStorage.removeItem(NAME_KEY);
  saveProgress(localStorage, newProgress());
  expect(localStorage.getItem(NAME_KEY)).toBeNull();
});

it("joins two devices without losing anything", () => {
  const joined = game.merge!(
    bundle(met({ snail: 3, cicada: 1 }, { raised: 2 })),
    bundle(met({ snail: 1, ladybug: 2 }, { seenPlaces: ["meadow", "pond"] }))
  )!;
  expect(parseSave(joined[SAVE_KEY])).toEqual({
    ...newProgress(),
    met: { snail: 3, cicada: 1, ladybug: 2 },
    raised: 2,
    seenPlaces: ["meadow", "pond"],
  });
});

it("knows an untouched game, an unreadable one and a newer one", () => {
  expect(game.isUntouched!({})).toBe(true);
  expect(game.isUntouched!(bundle(newProgress()))).toBe(true);
  expect(game.isUntouched!(bundle(met({ snail: 1 })))).toBe(false);
  expect(game.isUntouched!(bundle(met({}, { raised: 1 })))).toBe(false);
  expect(game.isUntouched!({ [SAVE_KEY]: "{oops" })).toBe(false);
  expect(game.normalize!({ [SAVE_KEY]: "{oops" })).toBeNull();
  const newer = { [SAVE_KEY]: '{"schema":3,"met":{"snail":1}}' };
  expect(game.isNewer!(newer)).toBe(true);
  expect(game.merge!(newer, bundle(newProgress()))).toBeNull();
  expect(game.isNewer!(bundle(newProgress()))).toBe(false);
});

it("gets further with every meeting", () => {
  let p = newProgress();
  let far = game.progressOf!(bundle(p));
  for (const id of ["snail", "snail", "cicada"] as const) {
    p = meet(p, id).progress;
    expect(game.progressOf!(bundle(p))).toBeGreaterThan(far);
    far = game.progressOf!(bundle(p));
  }
});

it("is the same game whatever order it was written in", () => {
  const a = { [SAVE_KEY]: '{"schema":2,"met":{"snail":1,"ladybug":2}}' };
  const b = { [SAVE_KEY]: '{"met":{"ladybug":2,"snail":1},"raised":0}' };
  expect(isSameGame(game, a, b)).toBe(true);
  expect(gameFingerprint(game, a)).toBe(gameFingerprint(game, b));
});

it("two devices that both played are joined, not asked about", () => {
  const next = decide(
    game,
    bundle(met({ snail: 1 })),
    {
      bundle: bundle(met({ cicada: 1 })),
      save: { data: "", rev: 4, build: game.build, wrote: "", at: 1 },
    },
    { rev: 0, base: null, changedAt: null, hasStartedOver: false }
  );
  expect(next).toMatchObject({ to: "merge", rev: 5 });
});
