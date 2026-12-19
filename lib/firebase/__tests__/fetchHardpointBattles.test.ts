import { playedRecord } from "@/lib/hardpoint/telemetry/__tests__/fixtures";
import { fetchHardpointBattles } from "../client";

jest.mock("firebase/app", () => ({
  getApps: () => [{}],
  initializeApp: () => ({}),
}));

const good = playedRecord();
const stamp = { toDate: () => new Date() };

jest.mock("firebase/firestore", () => {
  const snap = (data: object) => ({ data: () => data });
  return {
    getFirestore: () => ({}),
    collection: () => ({}),
    where: () => ({}),
    orderBy: () => ({}),
    limit: () => ({}),
    query: () => ({}),
    getDocs: async () => {
      const docs = [
        snap({ ...good, createdAt: stamp, expireAt: stamp }),
        snap({ ...good, commander: "<script>" }),
        snap({ ...good, actions: "hello" }),
        snap({ ...good, youDeck: ["brawler", { x: 1 }] }),
        snap({ nothing: true }),
      ];
      return { docs, size: docs.length };
    },
  };
});

it("keeps records that parse, without their timestamps, and counts the rest", async () => {
  const result = await fetchHardpointBattles(30);
  expect(result.records).toEqual([good]);
  expect(result.skipped).toBe(4);
  expect(result.truncated).toBe(false);
  expect((await fetchHardpointBattles(30, 5)).truncated).toBe(true);
});
