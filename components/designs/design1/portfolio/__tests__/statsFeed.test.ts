import { parseLiveStats } from "../statsFeed";

describe("parseLiveStats", () => {
  it("keeps the contributions and the last 52 weeks", () => {
    const weeks = Array.from({ length: 60 }, (_, i) => i);
    expect(parseLiveStats({ contributions: 6635, weeks, extra: "x" })).toEqual({
      contributions: 6635,
      weeks: weeks.slice(-52),
    });
  });

  it("rejects anything that isn't the expected shape", () => {
    expect(parseLiveStats(null)).toBeNull();
    expect(parseLiveStats({ contributions: "6635", weeks: [] })).toBeNull();
    expect(parseLiveStats({ contributions: 5, weeks: [1, "2"] })).toBeNull();
    expect(parseLiveStats({ contributions: -1, weeks: [] })).toBeNull();
    expect(parseLiveStats({ contributions: Infinity, weeks: [] })).toBeNull();
  });
});
