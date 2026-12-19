import type { CloudGame } from "../cloudGame";
import { unpack } from "../cloudSave";
import {
  BACKUPS,
  backUp,
  readBackups,
  readDevice,
  restoreBackup,
  takenBundle,
} from "../deviceSave";

const KEY = "toy:v1";
const AUTH = "toy:auth";
const game: CloudGame = {
  slug: "planet-smasher",
  build: 1004,
  keys: [KEY, AUTH],
  keepIfMissing: [AUTH],
  isUntouched: (b) => !b[KEY],
};
const stars = (n: number) => JSON.stringify({ stars: n });
const starsOf = (data: string) =>
  JSON.parse(JSON.parse(unpack(data)!).keys[KEY]).stars;

beforeEach(() => localStorage.clear());

describe("copies set aside", () => {
  it("keeps the newest five per player, packed, and never shows one player another's", () => {
    for (let n = 1; n <= 7; n += 1)
      expect(backUp(game, "kid", { [KEY]: stars(n) }, n)).toBe(true);
    backUp(game, "sister", { [KEY]: stars(99) }, 50);
    const kept = readBackups("kid", game.slug);
    expect(kept).toHaveLength(BACKUPS);
    expect(kept.map((b) => starsOf(b.data))).toEqual([7, 6, 5, 4, 3]);
    expect(kept[0].data.startsWith("lz:")).toBe(true);
    expect(readBackups("sister", game.slug).map((b) => b.at)).toEqual([50]);
  });

  it("gets an earlier copy back, setting the game here aside first", () => {
    backUp(game, "kid", { [KEY]: stars(3), [AUTH]: "old" }, 1);
    localStorage.setItem(KEY, stars(8));
    localStorage.setItem(AUTH, "mine");
    expect(restoreBackup(game, "kid", 1, 2)).toBe(true);
    expect(readDevice(game)).toEqual({ [KEY]: stars(3), [AUTH]: "old" });
    expect(starsOf(readBackups("kid", game.slug)[0].data)).toBe(8);
    expect(restoreBackup(game, "kid", 12345, 3)).toBe(false);
    expect(restoreBackup(game, "sister", 1, 3)).toBe(false);
  });
});

describe("copies set aside in one moment", () => {
  it("each has its own time, so either can be got back", () => {
    backUp(game, "kid", { [KEY]: stars(2) }, 10);
    backUp(game, "kid", { [KEY]: stars(5) }, 10);
    const [five, two] = readBackups("kid", game.slug);
    expect(five.at).not.toBe(two.at);
    expect(restoreBackup(game, "kid", two.at, 11)).toBe(true);
    expect(readDevice(game)).toEqual({ [KEY]: stars(2) });
  });
});

describe("an earlier copy on someone else's device", () => {
  it("sets the game here aside as theirs, and none of their accounts comes along", () => {
    backUp(game, "kid", { [KEY]: stars(3) }, 1);
    localStorage.setItem(KEY, stars(8));
    localStorage.setItem(AUTH, "brother");
    expect(restoreBackup(game, "kid", 1, 2, "brother-uid")).toBe(true);
    expect(readDevice(game)).toEqual({ [KEY]: stars(3) });
    expect(readBackups("kid", game.slug)).toHaveLength(1);
    const [his] = readBackups("brother-uid", game.slug);
    expect(JSON.parse(unpack(his.data)!).keys[AUTH]).toBe("brother");
  });
});

describe("takenBundle", () => {
  it("keeps this player's own anonymous account, and nothing of another player's", () => {
    const theirs = { [KEY]: stars(5) };
    const mine = { [KEY]: stars(1), [AUTH]: "here" };
    expect(takenBundle(game, theirs, mine, true)).toEqual({
      [KEY]: stars(5),
      [AUTH]: "here",
    });
    expect(takenBundle(game, theirs, mine, false)).toEqual(theirs);
  });

  it("never replaces or removes the device's own keys, whoever's game comes", () => {
    const LB = "lb:auth";
    const shared: CloudGame = { ...game, keys: [KEY, LB], keepHere: [LB] };
    const theirs = { [KEY]: stars(5), [LB]: "account's" };
    for (const isOwn of [true, false]) {
      expect(
        takenBundle(shared, theirs, { [KEY]: stars(1), [LB]: "device" }, isOwn)
      ).toEqual({ [KEY]: stars(5), [LB]: "device" });
    }
  });
});
