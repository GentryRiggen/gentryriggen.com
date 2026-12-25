import { newDocId } from "@/lib/analytics/gameSend";
import { emptySave, SAVE_KEY, writeSave } from "../../save";
import {
  BUSY_WAIT,
  enqueue,
  flushQueue,
  MAX_QUEUE_CHARS,
  MAX_WAITING,
  PER_PASS,
  readQueue,
  REFUSED_WAITS,
} from "../queue";
import type { BattleRecord } from "../record";
import { QUEUE_KEY } from "../room";
import type { SendOutcome } from "../send";

const RECORD: BattleRecord = {
  v: 1,
  build: "0.95.0",
  day: "2026-12-24",
  mode: "ranked",
  rank: 3,
  you: "brass",
  foe: "quiet",
  commander: "okoro",
  youDeck: ["brawler", "militia"],
  foeDeck: [],
  youHull: 16,
  foeHull: 14,
  seed: 7,
  steady: true,
  ordered: false,
  evenStart: false,
  noOverdrive: false,
  winner: "you",
  givenUp: false,
  rounds: 9,
  youLeft: 5,
  foeLeft: 0,
  actions: "D015E",
  ok: true,
  owner: true,
};

/** A localStorage that holds `room` characters. */
class FakeStorage {
  items = new Map<string, string>();
  constructor(public room = Infinity) {}
  getItem(key: string) {
    return this.items.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    let used = value.length;
    this.items.forEach((v, k) => (used += k === key ? 0 : v.length));
    if (used > this.room) throw new Error("QuotaExceededError");
    this.items.set(key, value);
  }
  removeItem(key: string) {
    this.items.delete(key);
  }
}

const T0 = Date.parse("2026-12-26T10:00:00Z");

function setup(count: number, room?: number) {
  const storage = new FakeStorage(room);
  const ids = Array.from({ length: count }, () => newDocId());
  ids.forEach((id, seed) => enqueue(storage, id, { ...RECORD, seed }));
  const sent: { id: string; record: BattleRecord }[] = [];
  let at = T0;
  const flush = (
    answer: SendOutcome | ((id: string) => SendOutcome | Promise<SendOutcome>),
    shouldStop?: () => boolean
  ) =>
    flushQueue({
      storage,
      now: () => at,
      send: async (record, id) => {
        sent.push({ id, record });
        return typeof answer === "function" ? answer(id) : answer;
      },
      shouldStop,
    });
  return {
    storage,
    ids,
    sent,
    flush,
    wait: (ms: number) => (at += ms),
    left: () => readQueue(storage).map((e) => e.id),
  };
}

describe("records waiting to be sent", () => {
  it("go a few at a time, oldest first, and come off as they are stored", async () => {
    const q = setup(PER_PASS + 2);
    await expect(q.flush("sent")).resolves.toBe(true);
    expect(q.sent.map((s) => s.id)).toEqual(q.ids.slice(0, PER_PASS));
    expect(q.left()).toEqual(q.ids.slice(PER_PASS));
    await expect(q.flush("sent")).resolves.toBe(false);
    expect(q.left()).toEqual([]);
  });

  it("carry the day they are sent; build and owner stay as played", async () => {
    const q = setup(1);
    await q.flush("sent");
    expect(q.sent[0].record).toEqual({ ...RECORD, seed: 0, day: "2026-12-26" });
  });

  it("offline: one try, all kept, and the same id next time", async () => {
    const q = setup(3);
    await expect(q.flush("unknown")).resolves.toBe(false);
    expect(q.sent).toHaveLength(1);
    expect(q.left()).toEqual(q.ids);
    q.wait(1);
    await q.flush("sent");
    expect(q.sent.filter((s) => s.id === q.ids[0])).toHaveLength(2);
    expect(q.left()).toEqual([]);
  });

  it("one that never gets an answer doesn't hold up the rest", async () => {
    const q = setup(3);
    const answer = (id: string) => (id === q.ids[0] ? "unknown" : "sent");
    await q.flush(answer);
    q.wait(1);
    await q.flush(answer);
    expect(q.left()).toEqual([q.ids[0]]);
  });

  it("a server in trouble stops the pass, and that one waits", async () => {
    const q = setup(2);
    await expect(q.flush("busy")).resolves.toBe(false);
    expect(q.sent).toHaveLength(1);
    await q.flush("sent");
    expect(q.left()).toEqual([q.ids[0]]);
    q.wait(BUSY_WAIT);
    await q.flush("sent");
    expect(q.left()).toEqual([]);
  });

  it("a refusal is tried again over a day, then dropped", async () => {
    const q = setup(1);
    for (const wait of REFUSED_WAITS) {
      await q.flush("refused");
      const tries = q.sent.length;
      q.wait(wait - 1);
      await q.flush("refused");
      expect(q.sent).toHaveLength(tries);
      q.wait(1);
    }
    expect(q.left()).toEqual(q.ids);
    await q.flush("refused");
    expect(q.left()).toEqual([]);
    expect(q.sent).toHaveLength(REFUSED_WAITS.length + 1);
  });

  it("survives the rules arriving after the game", async () => {
    const q = setup(1);
    await q.flush("refused");
    q.wait(REFUSED_WAITS[0]);
    await q.flush("sent");
    expect(q.left()).toEqual([]);
  });

  it("a clock put back doesn't leave one waiting for good", async () => {
    const q = setup(1);
    await q.flush("refused");
    q.wait(-30 * 86_400_000);
    await q.flush("sent");
    expect(q.left()).toEqual([]);
  });

  it("stops when a battle starts, after the send in hand", async () => {
    const q = setup(3);
    await expect(q.flush("sent", () => true)).resolves.toBe(false);
    expect(q.left()).toEqual(q.ids.slice(1));
  });

  it("another tab's send, or making room, mid-send puts nothing back", async () => {
    const q = setup(2);
    await q.flush(() => {
      q.storage.removeItem(QUEUE_KEY);
      return "refused";
    });
    expect(q.storage.getItem(QUEUE_KEY)).toBeNull();
  });

  it("a send that throws counts as no answer", async () => {
    const q = setup(1);
    await q.flush(() => Promise.reject(new Error("x")));
    expect(q.left()).toEqual(q.ids);
  });
});

describe("the queue's room", () => {
  it("keeps the newest within the count", () => {
    const q = setup(MAX_WAITING + 3);
    expect(q.left()).toEqual(q.ids.slice(3));
  });

  it("keeps the newest within the characters", () => {
    const storage = new FakeStorage();
    const long = { ...RECORD, actions: "E".repeat(12_000) };
    const ids = Array.from({ length: 30 }, () => newDocId());
    ids.forEach((id) => expect(enqueue(storage, id, long)).toBe(true));
    const text = storage.getItem(QUEUE_KEY) ?? "";
    expect(text.length).toBeLessThanOrEqual(MAX_QUEUE_CHARS);
    expect(text.length).toBeGreaterThan(MAX_QUEUE_CHARS - 13_000);
    expect(readQueue(storage).at(-1)?.id).toBe(ids.at(-1));
  });

  it("keeps just this battle when storage is nearly full", () => {
    const q = setup(1);
    // Room for one and a half.
    q.storage.room = (q.storage.getItem(QUEUE_KEY) ?? "").length * 1.5;
    const id = newDocId();
    expect(enqueue(q.storage, id, RECORD)).toBe(true);
    expect(q.left()).toEqual([id]);
    expect(enqueue(new FakeStorage(10), id, RECORD)).toBe(false);
    expect(enqueue(null, id, RECORD)).toBe(false);
  });

  it("reads past anything damaged", () => {
    const storage = new FakeStorage();
    for (const text of ["{", "{}", "null", "[1,null,{}]"]) {
      storage.setItem(QUEUE_KEY, text);
      expect(readQueue(storage)).toEqual([]);
    }
    const good = { id: newDocId(), record: RECORD, refused: 0, next: 0 };
    storage.setItem(
      QUEUE_KEY,
      JSON.stringify([
        { ...good, id: "../x" },
        { ...good, record: { ...RECORD, mode: "x" } },
        { ...good, refused: "2", next: -1 },
      ])
    );
    expect(readQueue(storage)).toEqual([good]);
  });

  it("gives way to the game's save", () => {
    const text = JSON.stringify(emptySave());
    const q = setup(5, text.length + 100);
    q.storage.room = text.length + 100;
    q.storage.setItem(QUEUE_KEY, q.storage.getItem(QUEUE_KEY) ?? "[]");
    expect(q.left().length).toBeGreaterThan(0);
    expect(writeSave(emptySave(), q.storage)).toBe(true);
    expect(q.storage.getItem(SAVE_KEY)).toBe(text);
    expect(q.left()).toEqual([]);
    // Nothing left to give: refused as before.
    q.storage.room = 10;
    expect(writeSave(emptySave(), q.storage)).toBe(false);
  });
});
