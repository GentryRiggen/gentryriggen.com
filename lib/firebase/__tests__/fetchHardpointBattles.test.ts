import { playedRecord } from "@/lib/hardpoint/telemetry/__tests__/fixtures";
import { fetchHardpointBattles, recentDays } from "../client";

jest.mock("firebase/app", () => ({
  getApps: () => [{}],
  initializeApp: () => ({}),
}));

const good = playedRecord();
const stamp = { toDate: () => new Date() };
const NOW = new Date("2026-12-19T15:00:00Z");

/** What each day holds; a query reads at most its limit of them. */
const mockDays: Record<string, object[]> = {};

jest.mock("firebase/firestore", () => {
  const snap = (data: object) => ({ data: () => data });
  return {
    getFirestore: () => ({}),
    collection: () => ({}),
    where: (_field: string, _op: string, day: string) => ({ day }),
    limit: (n: number) => ({ limit: n }),
    query: (_c: object, ...parts: { day?: string; limit?: number }[]) =>
      Object.assign({}, ...parts),
    getDocs: async ({ day, limit }: { day: string; limit: number }) => {
      const docs = (mockDays[day] ?? []).slice(0, limit).map(snap);
      return { docs, size: docs.length };
    },
  };
});

beforeEach(() => {
  for (const day of Object.keys(mockDays)) delete mockDays[day];
});

it("lists the last days, newest first, in UTC", () => {
  expect(recentDays(3, NOW)).toEqual([
    "2026-12-19",
    "2026-12-18",
    "2026-12-17",
  ]);
  expect(recentDays(0, NOW)).toEqual([]);
});

it("keeps records that parse, without their timestamps, and counts the rest", async () => {
  mockDays["2026-12-19"] = [
    { ...good, createdAt: stamp, expireAt: stamp },
    { ...good, commander: "<script>" },
    { ...good, actions: "hello" },
    { ...good, youDeck: ["brawler", { x: 1 }] },
    { nothing: true },
  ];
  const result = await fetchHardpointBattles(30, 300, NOW);
  expect(result.records).toEqual([good]);
  expect(result.skipped).toBe(4);
  expect(result.cappedDays).toEqual([]);
});

it("reads each day on its own, so a flooded day can't crowd out the rest", async () => {
  mockDays["2026-12-19"] = Array(50).fill({ nothing: true });
  mockDays["2026-12-17"] = [good, good];
  const result = await fetchHardpointBattles(7, 10, NOW);
  expect(result.records).toEqual([good, good]);
  expect(result.skipped).toBe(10);
  expect(result.cappedDays).toEqual(["2026-12-19"]);
});
