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
  return { place: new MeetingPlace(deps), calls, deps };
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
    const { place, calls } = server((c) => {
      const at = c.body.writes!.at(-1)!.update!.name;
      return [
        at.includes("/seats/") && taken.has(at.slice(-1)) ? 403 : 200,
        {},
      ];
    });
    const game = { host: "red", key: KEY };
    expect(await place.knock("482915", game, KEY, "box")).toBe(2);
    // Two minutes at most, as the rules have it.
    const [used, sat] = calls.at(-1)!.body.writes!;
    const { expireAt } = sat.update!.fields as {
      expireAt: { timestampValue: string };
    };
    expect(Date.parse(expireAt.timestampValue) - Date.now()).toBeLessThan(
      120_000
    );
    // In the same breath the try is used up, by that seat.
    expect(used.update!.fields).toEqual({ seat: { stringValue: "2" } });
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

  it("pays again when its own side of it was long in coming", async () => {
    const { place, calls } = server((c) =>
      c.to === "commit"
        ? [200, {}]
        : [
            200,
            doc("ttMeet/482915", {
              host: { stringValue: "red" },
              key: { stringValue: KEY },
            }),
          ]
    );
    const clock = jest.spyOn(Date, "now");
    const from = 1_800_000_000_000;
    clock.mockReturnValue(from);
    const game = await place.look("482915");
    if (typeof game === "string") throw new Error(game);
    clock.mockReturnValue(from + 5000);
    expect(await place.knock("482915", game, KEY, "box")).toBe(1);
    expect(calls).toHaveLength(3);
    await place.look("482915");
    clock.mockReturnValue(from + 27_000);
    expect(await place.knock("482915", game, KEY, "box")).toBe(1);
    // A try, a look, and then another try before the seat.
    expect(calls.slice(3).map((c) => c.to)).toEqual([
      "commit",
      "read",
      "commit",
      "commit",
    ]);
    clock.mockRestore();
  });

  it("leaves no account behind, whatever it was for", async () => {
    const gone: string[] = [];
    const at = () => {
      gone.length = 0;
      const { place, deps } = server((c) =>
        c.to === "commit"
          ? [200, {}]
          : [200, [{ missing: c.body.documents![0] }]]
      );
      deps.deleteAccount = ({ uid }) => void gone.push(uid);
      return place;
    };
    const unused = at();
    await unused.leave();
    expect(gone).toEqual([]);
    // Only opened "Find a game", and went home again.
    const opened = at();
    await opened.ready();
    await opened.leave();
    expect(gone).toEqual(["u0"]);
    // Out of tries.
    const tried = at();
    for (let i = 0; i < 21; i += 1) await tried.look("482915");
    expect(gone).toEqual(["u0"]);
    await tried.leave();
    expect(gone).toEqual(["u0", "u1"]);
    // In by the way back alone; and one that was still on its way.
    const back = at();
    await back.look("a".repeat(64));
    await back.leave();
    expect(gone).toEqual(["u0"]);
    const coming = at();
    void coming.ready();
    await coming.leave();
    expect(gone).toEqual(["u0"]);
  });

  it("never signs up again only to clear up", async () => {
    const { place, calls, deps } = server(() => [200, {}]);
    const gone: string[] = [];
    let asked = 0;
    const { getSession } = deps;
    deps.getSession = () => {
      asked += 1;
      return getSession!();
    };
    deps.deleteAccount = ({ uid }) => void gone.push(uid);
    await place.open("482915", KEY);
    await place.leave();
    const [was, were] = [asked, calls.length];
    await place.clearSeat("482915", 1);
    await place.close("482915");
    await place.answer("482915", 1, "box");
    expect(await place.open("482916", KEY)).toBe("error");
    expect(await place.ready()).toBe(false);
    expect([asked, calls.length]).toEqual([was, were]);
    expect(gone).toEqual(["u0"]);
  });

  it("shuts a number and leaves it there, so that nobody else takes it", async () => {
    const { place, calls } = server(() => [200, {}]);
    await place.open("482915", KEY);
    await place.close("482915");
    expect(calls.at(-1)!.body.writes).toEqual([
      {
        update: {
          name: `${at}ttMeet/482915`,
          fields: { host: { stringValue: "u0" } },
        },
        updateMask: { fieldPaths: ["host"] },
        updateTransforms: [
          { fieldPath: "expireAt", setToServerValue: "REQUEST_TIME" },
        ],
      },
    ]);
    const back = "a".repeat(64);
    await place.close(back);
    expect(calls.at(-1)!.body.writes).toEqual([
      { delete: `${at}ttMeet/${back}` },
    ]);
  });

  it("knows no internet from a server that won't have it", async () => {
    const { place, deps } = server(() => [403, {}]);
    expect(await place.open("482915", KEY)).toBe("error");
    expect(place.isReached).toBe(true);
    deps.fetchImpl = () => Promise.reject(new TypeError("Load failed"));
    expect(await place.open("482915", KEY)).toBe("error");
    expect(place.isReached).toBe(false);
  });

  it("takes a new account when the rules will soon not know the old", async () => {
    const { place, calls } = server((c) =>
      c.to === "commit" ? [200, {}] : [200, [{ missing: c.body.documents![0] }]]
    );
    const clock = jest.spyOn(Date, "now");
    clock.mockReturnValue(1_800_000_000_000);
    await place.open("482915", KEY);
    clock.mockReturnValue(1_800_000_000_000 + 50 * 60_000);
    // Coming back after a drop, late in a long evening.
    await place.look("a".repeat(64));
    await place.open("482916", KEY);
    clock.mockRestore();
    const names = calls
      .filter(isTry)
      .map((c) => c.body.writes![0].update!.name.split("/").pop());
    expect(names).toEqual(["u0", "u1"]);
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
