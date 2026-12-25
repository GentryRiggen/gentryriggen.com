/** @jest-environment jsdom */
import { newDocId } from "@/lib/analytics/gameSend";
import { enqueue, readQueue } from "../queue";
import { flushRecords } from "../report";
import { playedRecord } from "./fixtures";

/** Tests run in dev on localhost: a stand-in for every such place. */
it("sends nothing where nothing is recorded, whatever is waiting", async () => {
  const fetchSpy = jest.fn();
  global.fetch = fetchSpy as unknown as typeof fetch;
  enqueue(window.localStorage, newDocId(), playedRecord());
  expect(readQueue(window.localStorage)).toHaveLength(1);
  await expect(flushRecords(true)).resolves.toBe(false);
  expect(fetchSpy).not.toHaveBeenCalled();
  expect(readQueue(window.localStorage)).toHaveLength(1);
});
