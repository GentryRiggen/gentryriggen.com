import { parseLessons, waitsFor } from "../lessons";

describe("how much is shown", () => {
  it("is all of it twice, then until you play, then nothing", () => {
    expect(waitsFor({ seen: 0, kept: 0 })).toBe("watch");
    expect(waitsFor({ seen: 1, kept: 5 })).toBe("watch");
    expect(waitsFor({ seen: 2, kept: 0 })).toBe("press");
    expect(waitsFor({ seen: 2, kept: 3 })).toBeNull();
  });
  it("reads what is kept, and nothing else", () => {
    expect(parseLessons("breathe:2:1,nonsense:9:9,sneeze:x")).toEqual({
      breathe: { seen: 2, kept: 1 },
      sneeze: { seen: 0, kept: 0 },
    });
    expect(parseLessons(null)).toEqual({});
  });
});
