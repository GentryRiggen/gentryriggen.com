import { FALLS, type FallId, nextSeen, pickFall } from "../falls";

const ending = {
  winner: "quiet",
  blow: null,
  isBoss: false,
  seed: 7,
} as const;

describe("which way a Walker goes down", () => {
  it("shows every one before any comes round again", () => {
    let seen: readonly FallId[] = [];
    const shown: FallId[] = [];
    for (let seed = 1; shown.length < FALLS.length; seed++) {
      const id = pickFall({ ...ending, seed: seed * 7919 }, seen);
      seen = nextSeen(seen, id);
      shown.push(id);
    }
    expect(new Set(shown).size).toBe(FALLS.length);
  });

  it("never shows the same one twice running", () => {
    let seen: readonly FallId[] = [];
    let last: FallId | null = null;
    for (let seed = 1; seed < 400; seed++) {
      const id = pickFall({ ...ending, isBoss: seed % 3 === 0, seed }, seen);
      expect(id).not.toBe(last);
      seen = nextSeen(seen, id);
      last = id;
    }
  });

  it("flattens whoever Hammerfall finished", () => {
    expect(
      pickFall({ ...ending, winner: "brass", blow: "overdrive" }, ["flat"])
    ).toBe("flat");
  });

  it("lets a Warlord keep their dignity", () => {
    for (let seed = 0; seed < 200; seed++)
      expect(["flag", "rocket", "eject"]).not.toContain(
        pickFall({ ...ending, isBoss: true, seed }, [])
      );
  });
});
