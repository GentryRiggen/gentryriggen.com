import { type MeetDeps, MeetingPlace } from "../meet";

interface Call {
  to: string;
  body: {
    writes?: {
      update?: { name: string; fields: Record<string, unknown> };
      delete?: string;
    }[];
    documents?: string[];
  };
}

/** A server that says what the test tells it to. */
function server(say: (call: Call, n: number) => [number, unknown]) {
  const calls: Call[] = [];
  let n = 0;
  const deps: MeetDeps = {
    config: {
      apiKey: "k",
      projectId: "demo",
      authDomain: "",
      appId: "",
    },
    getAppCheckHeaders: () => Promise.resolve({}),
    getSession: () => Promise.resolve({ uid: `u${n}`, idToken: "t" }),
    renew: () => void (n += 1),
    fetchImpl: ((url: string, init: RequestInit) => {
      const call = {
        to: url.includes(":commit") ? "commit" : "read",
        body: JSON.parse(String(init.body)) as Call["body"],
      };
      calls.push(call);
      const [status, json] = say(call, calls.length);
      return Promise.resolve({
        ok: status === 200,
        status,
        json: () => Promise.resolve(json),
      });
    }) as unknown as typeof fetch,
  };
  return { place: new MeetingPlace(deps), calls };
}
const KEY = "B".repeat(87);
const at = "projects/demo/databases/(default)/documents/";
const doc = (path: string, fields: object) => [
  { found: { name: at + path, fields }, readTime: new Date().toISOString() },
];
const isTry = (c: Call) =>
  c.body.writes?.[0].update?.name.includes("/ttTries/") ?? false;

describe("the meeting place", () => {
  it("pays for a look before it looks, and not for a way back", async () => {
    const { place, calls } = server((c) =>
      c.to === "commit" ? [200, {}] : [200, [{ missing: c.body.documents![0] }]]
    );
    expect(await place.look("482915")).toBe("none");
    expect(calls.map((c) => c.to)).toEqual(["commit", "read"]);
    expect(calls[0].body.writes![0].update!.fields).toMatchObject({
      game: { stringValue: "482915" },
      n: { integerValue: "1" },
    });
    expect(await place.look("a".repeat(64))).toBe("none");
    expect(calls.map((c) => c.to)).toEqual(["commit", "read", "read"]);
  });

  it("takes a new account when the old one has had its twenty", async () => {
    const { place, calls } = server((c) =>
      c.to === "commit" ? [200, {}] : [200, [{ missing: c.body.documents![0] }]]
    );
    for (let i = 0; i < 21; i += 1) await place.look("482915");
    const names = calls
      .filter(isTry)
      .map((c) => c.body.writes![0].update!.name.split("/").pop());
    expect(names.slice(0, 20)).toEqual(Array(20).fill("u0"));
    expect(names[20]).toBe("u1");
  });

  it("reads only what has the shape of a game", async () => {
    let fields: object = {
      host: { stringValue: "red" },
      key: { stringValue: KEY },
    };
    const { place } = server((c) =>
      c.to === "commit" ? [200, {}] : [200, doc("ttMeet/482915", fields)]
    );
    expect(await place.look("482915")).toEqual({ host: "red", key: KEY });
    fields = { host: { stringValue: "red" }, key: { stringValue: "<b>" } };
    expect(await place.look("482915")).toBe("none");
    fields = { host: { integerValue: "3" }, key: { stringValue: KEY } };
    expect(await place.look("482915")).toBe("none");
  });

  it("sits down at the first free seat, and says when there is none", async () => {
    const taken = new Set(["1"]);
    const { place, calls } = server((c) => [
      taken.has(c.body.writes![0].update!.name.slice(-1)) ? 403 : 200,
      {},
    ]);
    const game = { host: "red", key: KEY };
    expect(await place.knock("482915", game, KEY, "box")).toBe(2);
    // Two minutes at most, as the rules have it.
    const { expireAt } = calls[1].body.writes![0].update!.fields as {
      expireAt: { timestampValue: string };
    };
    expect(Date.parse(expireAt.timestampValue) - Date.now()).toBeLessThan(
      120_000
    );
    taken.add("2").add("3");
    expect(await place.knock("482915", game, KEY, "box")).toBe("full");
  });

  it("never throws, whatever comes back", async () => {
    for (const [status, json] of [
      [500, null],
      [200, null],
      [200, [{ found: null }]],
      [200, { error: "x" }],
      [0, null],
    ] as [number, unknown][]) {
      const { place } = server(() => [status, json]);
      await expect(place.look("482915")).resolves.toBe("error");
      await expect(place.knocks("482915")).resolves.toBeNull();
      await expect(place.answered("482915", 1)).resolves.toBeNull();
      await expect(place.clearSeat("482915", 1)).resolves.toBeUndefined();
    }
  });

  it("goes by the server's clock, not by an iPad that is an hour out", async () => {
    const { place, calls } = server(() => [
      200,
      { commitTime: new Date(Date.now() + 3_600_000).toISOString() },
    ]);
    expect(await place.open("482915", KEY)).toBe("ok");
    const { expireAt } = calls[1].body.writes![0].update!.fields as {
      expireAt: { timestampValue: string };
    };
    const ahead = Date.parse(expireAt.timestampValue) - Date.now();
    expect(ahead).toBeGreaterThan(3_600_000);
    expect(ahead).toBeLessThan(3_600_000 + 600_000);
  });

  it("makes no account outside a real browser", async () => {
    const was = global.fetch;
    const reach = jest.fn();
    global.fetch = reach as unknown as typeof fetch;
    const place = new MeetingPlace();
    expect(await place.ready()).toBe(false);
    expect(await place.look("482915")).toBe("error");
    expect(await place.open("482915", KEY)).toBe("error");
    await place.leave();
    expect(reach).not.toHaveBeenCalled();
    global.fetch = was;
  });
});
