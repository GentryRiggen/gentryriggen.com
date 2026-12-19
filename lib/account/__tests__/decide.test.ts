import {
  type Bundle,
  type CloudGame,
  bundleText,
  gameFingerprint,
  isSameGame,
  parseBundle,
} from "../cloudGame";
import type { CloudSave } from "../cloudSave";
import { type Common, decide } from "../decide";

const KEY = "test:v1";
const game: CloudGame = {
  slug: "shipwreck",
  build: 2005,
  keys: [KEY, "test:auth"],
  // A save from before v2 kept the score as text: loading makes it a number.
  normalize: (b) => {
    if (b[KEY] === undefined) return { score: 0 };
    const v = JSON.parse(b[KEY]) as { score: number | string; v?: number };
    if ((v.v ?? 1) > 2) return null;
    return { score: Number(v.score) };
  },
  isUntouched: (b) => !b[KEY] || Number(JSON.parse(b[KEY]).score) === 0,
  progressOf: (b) => Number(JSON.parse(b[KEY] ?? '{"score":0}').score),
  isNewer: (b) => {
    try {
      return (JSON.parse(b[KEY] ?? "{}").v ?? 1) > 2;
    } catch {
      return false;
    }
  },
};

const at = (score: number | string, extra: object = {}): Bundle => ({
  [KEY]: JSON.stringify({ score, v: 2, ...extra }),
});
const empty: Bundle = {};
const cloud = (b: Bundle, rev: number, patch: Partial<CloudSave> = {}) => ({
  bundle: b,
  save: {
    data: bundleText(game, b),
    rev,
    build: 2005,
    wrote: "",
    at: 1000,
    ...patch,
  },
});
const common = (patch: Partial<Common> = {}): Common => ({
  rev: 0,
  base: null,
  changedAt: null,
  hasStartedOver: false,
  ...patch,
});
const synced = (b: Bundle, rev: number, patch: Partial<Common> = {}) =>
  common({ rev, base: gameFingerprint(game, b), ...patch });

describe("bundles", () => {
  it("keep only the game's keys, and read back the same", () => {
    const b: Bundle = { ...at(3), "test:auth": "{}", other: "x" };
    const text = bundleText(game, b);
    expect(parseBundle(game, text)).toEqual({
      [KEY]: b[KEY],
      "test:auth": "{}",
    });
    expect(parseBundle(game, "nonsense")).toBeNull();
    expect(parseBundle(game, '{"v":9,"keys":{}}')).toBeNull();
  });

  it("are the same game when loading would make them so", () => {
    expect(isSameGame(game, at("4"), at(4))).toBe(true);
    expect(isSameGame(game, at(4), at(5))).toBe(false);
  });
});

describe("decide", () => {
  it("puts a first game up, and leaves an empty one alone", () => {
    expect(decide(game, at(3), "none", common())).toEqual({
      to: "put",
      rev: 1,
    });
    expect(decide(game, empty, "none", common())).toEqual({ to: "rest" });
  });

  it("knows the account's game was deleted elsewhere", () => {
    expect(decide(game, at(3), "none", synced(at(3), 4))).toEqual({
      to: "gone",
    });
  });

  it("rests when nothing moved, a migration included", () => {
    expect(decide(game, at("3"), cloud(at(3), 2), synced(at(3), 2))).toEqual({
      to: "rest",
    });
  });

  it("puts this device's game up when only it moved on", () => {
    expect(decide(game, at(5), cloud(at(3), 2), synced(at(3), 2))).toEqual({
      to: "put",
      rev: 3,
    });
  });

  it("takes the account's when only it moved on", () => {
    expect(decide(game, at(3), cloud(at(9), 5), synced(at(3), 2))).toEqual({
      to: "take",
    });
  });

  it("takes the account's on a new device, and on one with nothing played", () => {
    expect(decide(game, empty, cloud(at(9), 5), common())).toEqual({
      to: "take",
    });
  });

  it("brings a lost game back, but not one started over", () => {
    expect(decide(game, empty, cloud(at(9), 5), synced(at(9), 5))).toEqual({
      to: "take",
    });
    expect(
      decide(
        game,
        empty,
        cloud(at(9), 5),
        synced(at(9), 5, { hasStartedOver: true })
      )
    ).toEqual({ to: "put", rev: 6 });
  });

  it("keeps the game further on when both moved on, backing up the other", () => {
    expect(decide(game, at(12), cloud(at(9), 5), synced(at(3), 2))).toEqual({
      to: "put",
      rev: 6,
      backUp: "theirs",
    });
    expect(decide(game, at(4), cloud(at(9), 5), synced(at(3), 2))).toEqual({
      to: "take",
      backUp: "mine",
    });
    // Two different games meeting for the first time.
    expect(decide(game, at(4), cloud(at(9), 5), common())).toEqual({
      to: "take",
      backUp: "mine",
    });
  });

  it("keeps the one played last when neither is further on", () => {
    const flat: CloudGame = {
      ...game,
      normalize: (b) => JSON.parse(b[KEY] ?? "{}"),
      progressOf: () => 1,
    };
    const mine = at(4, { name: "a" });
    const theirs = at(4, { name: "b" });
    expect(
      decide(
        flat,
        mine,
        cloud(theirs, 5, { at: 1000 }),
        synced(at(3), 2, {
          changedAt: 2000,
        })
      )
    ).toEqual({ to: "put", rev: 6, backUp: "theirs" });
    expect(
      decide(
        flat,
        mine,
        cloud(theirs, 5, { at: 3000 }),
        synced(at(3), 2, {
          changedAt: 2000,
        })
      )
    ).toEqual({ to: "take", backUp: "mine" });
  });

  it("joins the two when the game can", () => {
    const joining: CloudGame = {
      ...game,
      merge: (a, b) => at(game.progressOf!(a) + game.progressOf!(b)),
    };
    expect(decide(joining, at(4), cloud(at(9), 5), synced(at(3), 2))).toEqual({
      to: "merge",
      rev: 6,
      merged: at(13),
    });
  });

  it("never takes or writes over a newer game's save", () => {
    expect(
      decide(game, at(4), cloud(at(9), 5, { build: 2006 }), synced(at(3), 2))
    ).toEqual({ to: "update" });
    const newer = { [KEY]: JSON.stringify({ score: 9, v: 3 }) };
    expect(decide(game, at(4), cloud(newer, 5), synced(at(3), 2))).toEqual({
      to: "update",
    });
  });

  it("puts this game over one nothing can read", () => {
    expect(
      decide(game, at(4), cloud({ [KEY]: "{broken" }, 5), synced(at(3), 2))
    ).toEqual({ to: "put", rev: 6 });
    expect(
      decide(
        game,
        at(4),
        { bundle: null, save: cloud(at(1), 5).save },
        common()
      )
    ).toEqual({ to: "put", rev: 6 });
  });
});
