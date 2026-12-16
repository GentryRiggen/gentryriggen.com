import { createHash } from "node:crypto";
import { TextEncoder } from "node:util";
import { mulberry32 } from "@/lib/hardpoint/battle/rng";
import type { DuelDeps } from "@/lib/hardpoint/duel/client";
import { fieldsOf } from "@/lib/hardpoint/duel/deck";
import { DUELS_KEY, parseDuels } from "@/lib/hardpoint/duel/record";
import { TEST_DECK } from "@/lib/hardpoint/duel/testing";
import { emptySave, withFirstFaction } from "@/lib/hardpoint/save";
import {
  beginDuel,
  collectNews,
  currentDuels,
  duelsSettled,
  endDuel,
  loadDuels,
  requestSync,
  resetDuelStore,
  setDuelDeps,
  setSharing,
  someoneElse,
  startDuelsOver,
  wantFoe,
} from "../duelStore";
import { renderHook, waitFor } from "@testing-library/react";
import { useDuels } from "../duelStore";

// jsdom has neither, and Node's own won't take jsdom's arrays.
Object.defineProperty(globalThis, "crypto", {
  value: {
    subtle: {
      digest: async (_name: string, data: Uint8Array) =>
        Uint8Array.from(createHash("sha256").update(Buffer.from(data)).digest())
          .buffer,
    },
  },
});
Object.assign(globalThis, { TextEncoder });

const fresh = withFirstFaction(emptySave(), "brass", mulberry32(1));
const save = { ...fresh, drills: { ...fresh.drills, skipped: true } };
const ID = "b".repeat(64);

const value = (v: unknown): object =>
  typeof v === "number"
    ? { integerValue: String(v) }
    : typeof v === "boolean"
      ? { booleanValue: v }
      : Array.isArray(v)
        ? { arrayValue: { values: v.map(value) } }
        : { stringValue: v };
const row = (id: string, data: object) => ({
  document: {
    name: `projects/x/databases/(default)/documents/hpDecks/${id}`,
    fields: Object.fromEntries(
      Object.entries(data).map(([k, v]) => [k, value(v)])
    ),
  },
});

interface Call {
  url: string;
  body: Record<string, unknown>;
}

/** A service that answers what `answer` says, and keeps what it was asked. */
function serve(answer: (call: Call) => unknown, status = () => 200) {
  const calls: Call[] = [];
  const sessions = jest.fn(async () => ({ uid: "me", idToken: "t" }));
  const deps: DuelDeps = {
    config: { apiKey: "k", authDomain: "x", projectId: "x", appId: "x" },
    baseUrl: "https://test.invalid",
    getSession: sessions,
    getAppCheckHeaders: async () => ({}),
    fetchImpl: (async (url: string, init?: RequestInit) => {
      const call = {
        url: String(url),
        body: init?.body ? JSON.parse(String(init.body)) : {},
      };
      calls.push(call);
      const json = answer(call);
      const code = json === undefined ? 404 : status();
      return { ok: code === 200, status: code, json: async () => json };
    }) as unknown as typeof fetch,
  };
  setDuelDeps(deps);
  return { calls, sessions };
}

const writesOf = (calls: Call[]) =>
  calls.flatMap((c) => (c.body.writes as object[] | undefined) ?? []);

beforeEach(() => {
  localStorage.clear();
  resetDuelStore();
  loadDuels();
});

describe("sharing", () => {
  it("writes nothing and signs nobody in until it is switched on", async () => {
    const { calls, sessions } = serve(() => []);
    requestSync(save);
    collectNews();
    wantFoe(0);
    await duelsSettled();
    await waitFor(() => expect(calls.length).toBeGreaterThan(0));
    expect(writesOf(calls)).toEqual([]);
    expect(sessions).not.toHaveBeenCalled();
  });

  it("puts the deck up once, again when it changes, and takes it down", async () => {
    const { calls } = serve(({ url }) =>
      url.endsWith(":commit?key=k")
        ? {}
        : url.includes("runQuery")
          ? []
          : undefined
    );
    expect(setSharing(true)).toBe(true);
    requestSync(save);
    requestSync(save);
    await duelsSettled();
    expect(writesOf(calls)).toHaveLength(1);
    expect(currentDuels().isUp).toBe(true);
    expect(JSON.stringify(calls)).not.toContain(save.walkerName || "Thunder");

    setSharing(false);
    requestSync(save);
    await duelsSettled();
    expect(writesOf(calls)).toHaveLength(2);
    expect(writesOf(calls)[1]).toHaveProperty("delete");
    expect(currentDuels().isUp).toBe(false);
  });

  it("remembers a deck it couldn't take down", async () => {
    serve(({ url }) => (url.includes("commit") ? {} : undefined));
    setSharing(true);
    requestSync(save);
    await duelsSettled();
    expect(currentDuels().pushed).not.toBeNull();

    // Offline: Start over clears the rest but not that.
    const offline = serve(() => {
      throw new Error("offline");
    });
    startDuelsOver();
    requestSync(save);
    await duelsSettled();
    expect(offline.calls.length).toBeGreaterThan(0);
    const kept = parseDuels(localStorage.getItem(DUELS_KEY));
    expect(kept).toMatchObject({
      isUp: true,
      isLeaving: true,
      isSharing: false,
      callsign: null,
    });

    const back = serve(({ url }) => (url.includes("runQuery") ? [] : {}));
    requestSync(emptySave());
    await duelsSettled();
    expect(writesOf(back.calls)).toHaveLength(1);
    expect(currentDuels()).toMatchObject({ isUp: false, isLeaving: false });
  });

  it("isn't switched on when the device can't remember it", () => {
    const spy = jest
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("full");
      });
    expect(setSharing(true)).toBe(false);
    expect(currentDuels().isSharing).toBe(false);
    spy.mockRestore();
  });

  it("stops trying a deck that was refused", async () => {
    const { calls } = serve(
      ({ url }) => (url.includes("commit") ? {} : undefined),
      () => 403
    );
    setSharing(true);
    requestSync(save);
    await duelsSettled();
    requestSync(save);
    await duelsSettled();
    expect(writesOf(calls)).toHaveLength(1);
  });
});

describe("opponents", () => {
  it("puts real decks first, then house decks, and drops bad ones", async () => {
    serve(() => [
      row(ID, fieldsOf(TEST_DECK)),
      row("c".repeat(64), { ...fieldsOf(TEST_DECK), faction: "pirates" }),
      { document: { name: 4 } },
      null,
    ]);
    const { result } = renderHook(() => useDuels());
    wantFoe(2);
    await waitFor(() => expect(result.current.foe?.id).toBe(ID));
    expect(result.current.isOffline).toBe(false);
    someoneElse(2);
    await waitFor(() => expect(result.current.foe?.id).toBeNull());
  });

  it.each([
    ["offline", () => Promise.reject(new Error("offline"))],
    ["an error", async () => ({ ok: false, status: 500 })],
    ["nonsense", async () => ({ ok: true, json: async () => ({ a: 1 }) })],
    [
      "a web page",
      async () => ({
        ok: true,
        json: async () => {
          throw new SyntaxError("<");
        },
      }),
    ],
  ])("has a house deck with %s", async (_what, fetchImpl) => {
    serve(() => []);
    setDuelDeps({
      config: { apiKey: "k", authDomain: "x", projectId: "x", appId: "x" },
      getAppCheckHeaders: async () => ({}),
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    const { result } = renderHook(() => useDuels());
    wantFoe(2);
    await waitFor(() => expect(result.current.foe).not.toBeNull());
    expect(result.current.foe?.id).toBeNull();
    expect(result.current.isOffline).toBe(true);
  });

  it("never reaches the live service from a test, dev or e2e", async () => {
    const live = jest.fn();
    Object.assign(globalThis, { fetch: live });
    const { result } = renderHook(() => useDuels());
    setSharing(true);
    requestSync(save);
    wantFoe(2);
    await duelsSettled();
    await waitFor(() => expect(result.current.foe).not.toBeNull());
    expect(live).not.toHaveBeenCalled();
  });
});

it("tells the other player only if you share too", async () => {
  const foe = { ...TEST_DECK, id: ID };
  const done = { save, foe, isWin: true, scrap: 0 };
  const { calls } = serve(({ url }) =>
    url.includes("commit") ? {} : undefined
  );
  beginDuel(1, foe);
  endDuel({ ...done, duels: currentDuels() });
  await duelsSettled();
  expect(writesOf(calls)).toEqual([]);

  setSharing(true);
  requestSync(save);
  await duelsSettled();
  endDuel({ ...done, duels: currentDuels() });
  await waitFor(() => expect(writesOf(calls)).toHaveLength(2));
  expect(writesOf(calls)[1]).toMatchObject({
    update: { fields: { held: { booleanValue: false } } },
  });
});
