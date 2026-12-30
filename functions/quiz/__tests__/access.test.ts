import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ADMIN_UID } from "../src/auth";
import { family, sha256 } from "../src/db";
import { ROUTES } from "../src/routes";
import { ADMIN_TOKEN, db, home, KID, NAME, newBench, READER } from "./support";

const t = newBench();

const paths = (who: string) =>
  ROUTES.filter((route) => route.who === who).map((route): [string, string] => [
    route.method,
    route.path.replace(":id", "some-id-0001"),
  ]);

describe("who may call what", () => {
  it.each([...paths("ipad"), ...paths("parent")])(
    "%s %s: nobody without a key",
    async (method, path) => {
      const wrong = `home.${"x".repeat(43)}`;
      for (const token of [undefined, "", "nonsense", wrong]) {
        const { status, body } = await t.bench.call(method, path, { token });
        expect([status, body]).toEqual([401, { error: "sign_in" }]);
      }
    }
  );

  it.each(paths("parent"))("%s %s: not for an iPad", async (method, path) => {
    const { status } = await t.bench.ipad(method, path);
    expect(status).toBe(403);
  });

  it.each(paths("ipad"))("%s %s: not with the parent's token", async (m, p) => {
    const { status } = await t.bench.parent(m, p);
    expect(status).toBe(401);
  });

  it("turns a removed iPad away at once, everywhere", async () => {
    const { body } = await t.bench.parent("GET", "/parent/devices");
    expect(body.devices).toHaveLength(1);
    expect(body.devices[0].id).toBe(sha256(t.bench.key));
    await t.bench.parent("DELETE", `/parent/devices/${body.devices[0].id}`);
    expect((await t.bench.ipad("GET", "/kids")).status).toBe(401);
    expect((await t.bench.ipad("GET", "/parent/kids")).status).toBe(401);
  });

  it("never stores an iPad's key", async () => {
    const stored = await home.devices.get();
    const all = JSON.stringify(stored.docs.map((d) => [d.id, d.data()]));
    expect(all).not.toContain(t.bench.key.split(".")[1]);
  });

  it("gives an iPad names and colours, and nothing more", async () => {
    const { body } = await t.bench.ipad("GET", "/kids");
    expect(body).toEqual({ kids: [{ id: KID, name: NAME, color: "teal" }] });
  });

  it("lets an iPad change a child's colour, and nothing else about them", async () => {
    const path = `/kids/${KID}/color`;
    const before = (await home.kids.doc(KID).get()).data();
    const { status } = await t.bench.ipad("POST", path, { color: "midnight" });
    expect(status).toBeLessThan(300);
    expect((await home.kids.doc(KID).get()).data()).toEqual({
      ...before,
      focus: [],
      color: "midnight",
    });
    const { body } = await t.bench.parent("GET", "/parent/kids");
    expect(body.kids[0].color).toBe("midnight");
    for (const wrong of [
      {},
      { color: "beige" },
      { color: "red", name: "Wren" },
      { color: "red", levels: {} },
    ]) {
      const reply = await t.bench.ipad("POST", path, wrong);
      expect([reply.status, reply.body]).toEqual([
        400,
        { error: "bad_request" },
      ]);
    }
    const nobody = await t.bench.ipad("POST", "/kids/nobody-0001/color", {
      color: "red",
    });
    expect([nobody.status, nobody.body]).toEqual([404, { error: "no_kid" }]);
    expect((await home.kids.doc(KID).get()).data()?.color).toBe("midnight");
  });

  it("keeps one family's iPad out of another's", async () => {
    const round = await t.bench.openRound(["add-subtract-1-001"]);
    const key = `other.${"k".repeat(43)}`;
    await family(db, "other").devices.doc(sha256(key)).set({ pairedAt: 1 });
    const call = (method: string, path: string, json?: object) =>
      t.bench.call(method, path, { token: key, json });
    expect((await call("GET", "/kids")).body).toEqual({ kids: [] });
    expect((await call("GET", `/kids/${KID}/round`)).status).toBe(404);
    const answer = `/rounds/${round.id}/answers?turn=0&clientId=abcdefghijklmnop`;
    const reply = await call("POST", answer, { typed: "3" });
    expect([reply.status, reply.body]).toEqual([404, { error: "no_round" }]);
    // The secret half of one family's key is no use with another's name.
    const mixed = `home.${"k".repeat(43)}`;
    expect((await t.bench.call("GET", "/kids", { token: mixed })).status).toBe(
      401
    );
  });
});

describe("the key for reading results", () => {
  const call = (method: string, path: string) =>
    t.bench.call(method, path, { token: READER });

  it("reads what the parent reads", async () => {
    const round = await t.bench.openRound(["add-subtract-1-001"]);
    const { status, body } = await call("GET", `/parent/rounds/${round.id}`);
    expect([status, body.round.id]).toEqual([200, round.id]);
    expect((await call("GET", "/parent/kids")).body.kids[0].name).toBe(NAME);
  });

  it.each([
    ...paths("parent").filter(([method]) => method !== "GET"),
    ...paths("ipad"),
  ])("%s %s: never", async (method, path) => {
    expect((await call(method, path)).status).toBe(401);
  });
});

describe("the parent's sign-in", () => {
  const get = async () => {
    const { status, body } = await t.bench.parent("GET", "/parent/kids");
    return status === 200 ? 200 : [status, body.error];
  };

  it("is the admin's own, and the same one as the site's", async () => {
    expect(await get()).toBe(200);
    const site = readFileSync(
      join(__dirname, "../../../lib/analytics/admin.ts"),
      "utf8"
    );
    expect(site).toContain(`ADMIN_UID = "${ADMIN_UID}"`);
  });

  it("refuses anybody else", async () => {
    t.bench.claims.uid = "somebody";
    expect(await get()).toEqual([401, "sign_in"]);
  });

  it("refuses a player's emailed sign-in, whoever they say they are", async () => {
    t.bench.claims.firebase.tenant = "players-fwbc1";
    expect(await get()).toEqual([401, "sign_in"]);
  });

  it("refuses any way in but the password", async () => {
    t.bench.claims.firebase.sign_in_provider = "google.com";
    expect(await get()).toEqual([401, "sign_in"]);
  });

  it("asks for the password again after 12 hours", async () => {
    const hour = 60 * 60;
    t.bench.claims.auth_time = t.bench.time / 1000 - 12 * hour + 5;
    expect(await get()).toBe(200);
    t.bench.claims.auth_time = t.bench.time / 1000 - 12 * hour;
    expect(await get()).toEqual([401, "sign_in_again"]);
    t.bench.claims.auth_time = undefined as never;
    expect(await get()).toEqual([401, "sign_in_again"]);
  });

  it("refuses a token Google didn't sign", async () => {
    const reply = await t.bench.call("GET", "/parent/kids", {
      token: `${ADMIN_TOKEN}x`,
    });
    expect(reply.status).toBe(401);
  });
});

describe("pairing", () => {
  const newCode = async (): Promise<string> =>
    (await t.bench.parent("POST", "/parent/pair-code")).body.code;
  const tryCode = async (code: string) => {
    const { status, body } = await t.bench.call("POST", "/pair", {
      json: { code },
    });
    return status === 200 ? "paired" : body.error;
  };
  const wrongOf = (code: string, n = 1) =>
    String((Number(code) + n) % 1_000_000).padStart(6, "0");

  it("works once", async () => {
    const code = await newCode();
    expect(code).toMatch(/^\d{6}$/);
    expect(await tryCode(code)).toBe("paired");
    expect(await tryCode(code)).toBe("wrong_code");
  });

  it("gives one of two iPads that type it at the same moment a key", async () => {
    const code = await newCode();
    const both = await Promise.all([tryCode(code), tryCode(code)]);
    expect(both.sort()).toEqual(["paired", "wrong_code"]);
  });

  it("dies after ten minutes", async () => {
    const code = await newCode();
    t.bench.time += 10 * 60 * 1000;
    expect(await tryCode(code)).toBe("wrong_code");
  });

  it("ends when a newer one is made", async () => {
    const old = await newCode();
    const code = await newCode();
    expect(await tryCode(old)).toBe("wrong_code");
    expect(await tryCode(code)).toBe("paired");
  });

  it("never takes over another family's live code", async () => {
    const theirs = db.doc(`pairCodes/${sha256("000111")}`);
    const live = { familyId: "other", expiresAt: t.bench.time + 1 };
    await theirs.set(live);
    const numbers = [111, 222];
    jest
      .spyOn(
        jest.requireActual<{ randomInt: () => number }>("node:crypto"),
        "randomInt"
      )
      .mockImplementation(() => numbers.shift()!);
    expect(await newCode()).toBe("000222");
    expect((await theirs.get()).data()).toEqual(live);
    // Once it is over, its number is as good as any.
    t.bench.time += 1;
    numbers.push(111);
    expect(await newCode()).toBe("000111");
    expect(await tryCode("000111")).toBe("paired");
  });

  it("allows ten wrong ones a minute, and keeps the live one", async () => {
    const code = await newCode();
    const guesses = Array.from({ length: 14 }, (_, n) => wrongOf(code, n + 1));
    const said: string[] = [];
    // At the same moment, as somebody guessing would. A busy emulator turns
    // some away unread: they try again.
    const guess = async (one: string): Promise<string> => {
      const reply = await tryCode(one);
      return reply === "broken" ? guess(one) : reply;
    };
    said.push(...(await Promise.all(guesses.map(guess))));
    expect(said.filter((s) => s === "wrong_code")).toHaveLength(10);
    expect(said.filter((s) => s === "too_many_tries")).toHaveLength(4);
    // Or guessing would go on, one right answer in a million.
    expect(await tryCode(code)).toBe("too_many_tries");
    t.bench.time += 60_000;
    expect(await tryCode(code)).toBe("paired");
  });

  it.each(["12345", "1234567", "12345a", "", 123456, null])(
    "refuses %p without counting it",
    async (code) => {
      const { status } = await t.bench.call("POST", "/pair", {
        json: { code },
      });
      expect(status).toBe(400);
      expect((await db.doc("limits/pairing").get()).exists).toBe(false);
    }
  );
});

describe("the edges", () => {
  it("lets only the site call from a browser", async () => {
    const site = "https://gentryriggen.com";
    const ask = (origin: string, method = "OPTIONS") =>
      t.bench.call(method, "/kids", { origin, token: t.bench.key });
    const preflight = await ask(site);
    expect(preflight.status).toBe(204);
    expect(preflight.headers).toMatchObject({
      "Access-Control-Allow-Origin": site,
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      Vary: "Origin",
    });
    for (const origin of [
      "http://gentryriggen.com",
      "https://gentryriggen.com.evil.example",
      "https://www.gentryriggen.com",
      "http://localhost:3000",
      "null",
    ]) {
      const { status, headers } = await ask(origin, "GET");
      expect(status).toBe(403);
      expect(headers["Access-Control-Allow-Origin"]).toBeUndefined();
    }
    t.bench.app.isLocal = true;
    expect((await ask("http://localhost:3000", "GET")).status).toBe(200);
    expect((await ask("http://localhost.evil.example", "GET")).status).toBe(
      403
    );
  });

  it("is never kept by a cache, right or wrong", async () => {
    for (const reply of [
      await t.bench.ipad("GET", "/kids"),
      await t.bench.call("GET", "/kids"),
      await t.bench.call("GET", "/nothing"),
    ]) {
      expect(reply.headers["Cache-Control"]).toBe("no-store");
    }
  });

  it.each([
    "/kids/a.b/round",
    "/kids/../round",
    "/kids//round",
    "/kids/__all__/round",
    "/kids/a%2Fb/round",
    `/kids/${"a".repeat(129)}/round`,
    "/",
    "/parent",
    "/kids/",
  ])("has nothing at %s", async (path) => {
    expect((await t.bench.ipad("GET", path)).status).toBe(404);
  });

  it("reads no more than a little JSON", async () => {
    const send = (spaces: number) =>
      t.bench.call("POST", "/pair", {
        wav: Buffer.from(`{"code":"123456"${" ".repeat(spaces)}}`),
        contentType: "application/json",
      });
    expect((await send(15_000)).body.error).toBe("wrong_code");
    expect((await send(16_000)).body.error).toBe("too_big");
  });

  it("says little when something breaks", async () => {
    t.bench.app.db = {
      doc() {
        throw new Error(`secret words from ${NAME}`);
      },
    } as never;
    const { status, body } = await t.bench.ipad("GET", "/kids");
    expect([status, body]).toEqual([500, { error: "broken" }]);
    expect(t.logged()).toContain('"code":"Error"');
    expect(t.logged()).not.toContain(NAME);
  });

  it.each(["{", "[]", "null", '{"name":""}', `"${"x".repeat(17_000)}"`])(
    "refuses a body like %.20s",
    async (text) => {
      const { status } = await t.bench.call("POST", "/parent/kids", {
        token: ADMIN_TOKEN,
        wav: Buffer.from(text),
        contentType: "application/json",
      });
      expect(status).toBe(400);
    }
  );
});
