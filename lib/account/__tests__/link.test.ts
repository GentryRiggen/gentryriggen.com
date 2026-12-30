import {
  clearHandOver,
  handOver,
  LINK_DOMAIN,
  matchNumber,
  pickUp,
  maySend,
  recentSends,
  SEND_GAP_MS,
  SENDS_PER_HOUR,
  sendLink,
} from "../link";

const NOW = 1_800_000_000_000;

describe("asking for links", () => {
  it("allows one a minute", () => {
    expect(maySend([], NOW)).toBe(true);
    expect(maySend([NOW - SEND_GAP_MS + 1], NOW)).toBe(false);
    expect(maySend([NOW - SEND_GAP_MS], NOW)).toBe(true);
  });

  it("allows a handful an hour", () => {
    const sent = Array.from(
      { length: SENDS_PER_HOUR },
      (_, i) => NOW - (i + 2) * SEND_GAP_MS
    );
    expect(maySend(sent, NOW)).toBe(false);
    expect(maySend(sent.slice(1), NOW)).toBe(true);
  });

  it("forgets sends over an hour old and anything unreadable", () => {
    const raw = JSON.stringify([NOW - 61 * 60_000, NOW - 5_000, "x", NOW + 1]);
    expect(recentSends(raw, NOW)).toEqual([NOW - 5_000]);
    expect(recentSends("{bad", NOW)).toEqual([]);
    expect(recentSends(null, NOW)).toEqual([]);
  });
});

describe("sendLink", () => {
  const request = { id: "a".repeat(64), email: "kid@example.com", at: NOW };

  it("asks for a link on gentryriggen.com, with App Check when it has one", async () => {
    const fetchImpl = jest.fn<Promise<Response>, Parameters<typeof fetch>>(
      async () =>
        ({ ok: true, status: 200, json: async () => ({}) }) as Response
    );
    const result = await sendLink(
      { ...request, from: "planet-smasher" },
      {
        fetchImpl: fetchImpl as unknown as typeof fetch,
        getAppCheckHeaders: async () => ({ "X-Firebase-AppCheck": "t" }),
      }
    );
    expect(result).toBe("ok");
    const [, init] = fetchImpl.mock.calls[0];
    const body = JSON.parse(String(init?.body));
    expect(body).toMatchObject({
      requestType: "EMAIL_SIGNIN",
      linkDomain: LINK_DOMAIN,
      canHandleCodeInApp: true,
    });
    expect(new URL(body.continueUrl).host).toBe("gentryriggen.com");
    expect(new URL(body.continueUrl).searchParams.get("from")).toBe(
      "planet-smasher"
    );
    expect(init?.headers).toMatchObject({ "X-Firebase-AppCheck": "t" });
  });

  it("still sends when App Check fails", async () => {
    const fetchImpl = jest.fn<Promise<Response>, Parameters<typeof fetch>>(
      async () =>
        ({ ok: true, status: 200, json: async () => ({}) }) as Response
    );
    expect(
      await sendLink(
        { ...request, from: "account" },
        {
          fetchImpl: fetchImpl as unknown as typeof fetch,
          getAppCheckHeaders: async () => {
            throw new Error("no recaptcha");
          },
        }
      )
    ).toBe("ok");
  });
});

describe("handing a link over", () => {
  const ID = "c".repeat(64);
  const throwing = async (): Promise<Record<string, string>> => {
    throw new Error("no recaptcha");
  };

  it("still hands over, picks up and clears when App Check throws", async () => {
    const fetchImpl = jest.fn<Promise<Response>, Parameters<typeof fetch>>(
      async () =>
        ({
          ok: true,
          status: 200,
          json: async () => ({
            fields: { code: { stringValue: "code-0-abcdef" } },
          }),
        }) as Response
    );
    const deps = {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      getAppCheckHeaders: throwing,
    };
    expect(await handOver(ID, "code-0-abcdef", NOW, deps)).toBe(true);
    expect(await pickUp(ID, deps)).toBe("code-0-abcdef");
    await clearHandOver(ID, deps);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("sends the App Check header when there is one", async () => {
    const fetchImpl = jest.fn<Promise<Response>, Parameters<typeof fetch>>(
      async () =>
        ({ ok: true, status: 200, json: async () => ({}) }) as Response
    );
    await handOver(ID, "code-0-abcdef", NOW, {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      getAppCheckHeaders: async () => ({ "X-Firebase-AppCheck": "t" }),
    });
    expect(fetchImpl.mock.calls[0][1]?.headers).toMatchObject({
      "X-Firebase-AppCheck": "t",
    });
  });
});

describe("matchNumber", () => {
  it("is four digits from the link id, leading zeros kept", () => {
    expect(matchNumber("0".repeat(64))).toBe("0000");
    expect(matchNumber("00000007" + "0".repeat(56))).toBe("0007");
    expect(matchNumber("f".repeat(64))).toMatch(/^\d{4}$/);
  });
});
