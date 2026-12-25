import type { BattleRecord } from "../record";
import {
  buildBattleCommitBody,
  canRecordBattles,
  dayPlus,
  isOwnerBrowser,
  sendBattleRecord,
} from "../send";

const RECORD: BattleRecord = {
  v: 1,
  build: "0.81.0",
  day: "2026-12-19",
  mode: "ranked",
  rank: 3,
  you: "brass",
  foe: "quiet",
  commander: "okoro",
  youDeck: ["brawler", "militia"],
  foeDeck: [],
  youHull: 16,
  foeHull: 14,
  seed: 4294967295,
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
  owner: false,
};

const config = {
  apiKey: "KEY",
  authDomain: "x",
  projectId: "proj",
  appId: "1:2:web:3",
};

const env = {
  hostname: "gentryriggen.com",
  userAgent: "Mozilla/5.0 (iPhone)",
  webdriver: false,
  isProduction: true,
  isE2E: false,
  storage: null,
};

describe("the hpBattles write", () => {
  const write = buildBattleCommitBody("proj", "d1", RECORD).writes[0];

  it("creates one doc, typed, with the day's midnight and a year's TTL", () => {
    expect(write.update.name).toBe(
      "projects/proj/databases/(default)/documents/hpBattles/d1"
    );
    expect(write.currentDocument).toEqual({ exists: false });
    const f = write.update.fields;
    expect(f.youDeck).toEqual({
      arrayValue: {
        values: [{ stringValue: "brawler" }, { stringValue: "militia" }],
      },
    });
    expect(f.foeDeck).toEqual({ arrayValue: {} });
    expect(f.seed).toEqual({ integerValue: "4294967295" });
    expect(f.ok).toEqual({ booleanValue: true });
    expect(f.createdAt).toEqual({ timestampValue: "2026-12-19T00:00:00Z" });
    expect(f.expireAt).toEqual({
      timestampValue: "2027-12-19T00:00:00.000Z",
    });
    expect(Object.keys(f)).toHaveLength(27);
  });

  it("counts days across months and leap years", () => {
    expect(dayPlus("2027-03-01", 365)).toBe("2028-02-29T00:00:00.000Z");
  });

  it("sends with the App Check header and never throws", async () => {
    const fetchImpl = jest.fn(
      async () => ({ ok: true, status: 200 }) as Response
    );
    const ok = await sendBattleRecord(RECORD, {
      config,
      fetchImpl: fetchImpl as unknown as typeof fetch,
      docId: "d1",
      getAppCheckHeaders: async (action) => ({ "X-Firebase-AppCheck": action }),
    });
    expect(ok).toBe("sent");
    const [, init] = fetchImpl.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(init.headers).toMatchObject({ "X-Firebase-AppCheck": "hp_battle" });
    const failing = jest.fn(async () => {
      throw new Error("offline");
    });
    await expect(
      sendBattleRecord(RECORD, {
        config,
        fetchImpl: failing as unknown as typeof fetch,
        getAppCheckHeaders: async () => ({}),
      })
    ).resolves.toBe("unknown");
  });
});

describe("what became of a write", () => {
  const send = (fetchImpl: () => Promise<unknown>, timeoutMs?: number) =>
    sendBattleRecord(RECORD, {
      config,
      fetchImpl: fetchImpl as unknown as typeof fetch,
      getAppCheckHeaders: async () => ({}),
      timeoutMs,
    });
  const reply = (status: number, code?: string) => async () => ({
    ok: status < 300,
    status,
    json: async () => ({ error: { status: code } }),
  });

  it.each([
    [200, undefined, "sent"],
    [409, "ALREADY_EXISTS", "sent"],
    [409, "ABORTED", "busy"],
    [429, undefined, "busy"],
    [503, undefined, "busy"],
    [403, "PERMISSION_DENIED", "refused"],
    [400, undefined, "refused"],
  ])("%s %s is %s", async (status, code, outcome) => {
    await expect(send(reply(status, code))).resolves.toBe(outcome);
  });

  it("no answer in time is unknown, not refused", async () => {
    const hang = jest.fn(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) =>
          init.signal?.addEventListener("abort", () => reject(new Error("x")))
        )
    );
    await expect(
      send(hang as unknown as () => Promise<unknown>, 5)
    ).resolves.toBe("unknown");
  });
});

describe("whose battles are recorded", () => {
  it("a real browser's, the owner's included", () => {
    expect(canRecordBattles(env)).toBe(true);
    const storage = { getItem: () => "1", setItem: () => {} };
    expect(canRecordBattles({ ...env, storage })).toBe(true);
    expect(isOwnerBrowser(storage)).toBe(true);
    expect(isOwnerBrowser(null)).toBe(false);
  });

  it.each([
    { isProduction: false },
    { isE2E: true },
    { hostname: "localhost" },
    { webdriver: true },
    { userAgent: "Mozilla/5.0 (compatible; Googlebot/2.1)" },
  ])("never with %j", (patch) => {
    expect(canRecordBattles({ ...env, ...patch })).toBe(false);
  });
});
