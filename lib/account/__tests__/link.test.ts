import {
  LINK_DOMAIN,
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
      { ...request, from: "flamelings" },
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
      "flamelings"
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
