import http from "node:http";
import type { AddressInfo } from "node:net";
import { MAX_CLIP_BYTES } from "@/lib/quiz/api";
import { bodyOf, gated, installGate } from "../src/gate";
import type { LogLine } from "../src/log";

const SITE = "https://gentryriggen.com";
let server: http.Server;
let url: string;
let got: Buffer[];
let lines: LogLine[];

beforeEach(async () => {
  got = [];
  lines = [];
  const log = (_: string, line: LogLine) => void lines.push(line);
  server = http.createServer(
    gated({ isLocal: false, log }, (request, response) => {
      got.push(bodyOf(request));
      response.end("in");
    })
  );
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterEach(() => {
  server.closeAllConnections();
  server.close();
});

interface Reply {
  status: number;
  origin?: string;
  body: string;
}

/**
 * Sends the pieces as they are, with no length given in advance unless a header
 * says so. Left open, it stops there, as somebody cut off while still sending
 * may never see the refusal.
 */
const chunked = (pieces: Buffer[], { headers = {}, isLeftOpen = false } = {}) =>
  new Promise<Reply>((resolve, reject) => {
    const options = { method: "POST", headers };
    const request = http.request(url, options, (response) => {
      let body = "";
      response.on("data", (text) => (body += text));
      response.on("end", () =>
        resolve({
          status: response.statusCode!,
          origin: response.headers["access-control-allow-origin"],
          body,
        })
      );
      response.on("error", reject);
    });
    request.on("error", reject);
    request.flushHeaders();
    for (const piece of pieces) request.write(piece);
    if (!isLeftOpen) request.end();
  });

it("hands on a body exactly as it was sent", async () => {
  const sound = Buffer.alloc(MAX_CLIP_BYTES, "sound");
  await fetch(url, { method: "POST", body: sound });
  await chunked([
    Buffer.from("a"),
    Buffer.alloc(70_000, "b"),
    Buffer.from("c"),
  ]);
  await fetch(url);
  expect(got[0].equals(sound)).toBe(true);
  expect(got[1].toString()).toBe(`a${"b".repeat(70_000)}c`);
  expect(got[2]).toHaveLength(0);
});

it.each(["gzip", "br", "identity", ""])(
  "refuses a body with the encoding %j",
  async (encoding) => {
    const reply = await fetch(url, {
      method: "POST",
      headers: { "Content-Encoding": encoding, Origin: SITE },
      body: "x",
    });
    expect([reply.status, await reply.json()]).toEqual([
      400,
      { error: "bad_request" },
    ]);
    expect(reply.headers.get("access-control-allow-origin")).toBe(SITE);
    expect(reply.headers.get("cache-control")).toBe("no-store");
    expect(got).toEqual([]);
    expect(lines).toMatchObject([{ status: 400, code: "bad_request" }]);
  }
);

it("cuts off a body that is too big, told in advance or not", async () => {
  const big = Buffer.alloc(MAX_CLIP_BYTES + 1);
  const refusal = {
    status: 400,
    origin: undefined,
    body: '{"error":"too_big"}',
  };
  const headers = {
    Origin: "https://elsewhere.example",
    "Content-Length": big.length,
  };
  expect(await chunked([], { headers, isLeftOpen: true })).toEqual(refusal);
  const pieces = [big.subarray(0, 2_000_000), big.subarray(2_000_000)];
  expect(await chunked(pieces, { isLeftOpen: true })).toEqual(refusal);
  expect(got).toEqual([]);
});

it("lets go of a body that never ends, and not of one that is only slow", async () => {
  const log = (_: string, line: LogLine) => void lines.push(line);
  const quick = http.createServer(
    gated({ isLocal: false, log, bodyMs: 400 }, (request, response) => {
      got.push(bodyOf(request));
      // Working on it may take longer than sending it did.
      setTimeout(() => response.end("in"), 600);
    })
  );
  await new Promise<void>((done) => quick.listen(0, "127.0.0.1", done));
  const { port } = quick.address() as AddressInfo;
  /** A byte every 50 ms, that many times. */
  const drip = (times: number) =>
    new Promise<{ status?: number; closed: Promise<unknown> }>((resolve) => {
      const request = http.request({ port, host: "127.0.0.1", method: "POST" });
      request.on("error", () => undefined);
      const closed = new Promise((done) => request.once("close", done));
      request.on("response", (response) => {
        response.resume();
        resolve({ status: response.statusCode, closed });
      });
      let sent = 0;
      const timer = setInterval(() => {
        sent += 1;
        if (sent <= times) request.write("x");
        else request.end();
        if (sent > times || request.destroyed) clearInterval(timer);
      }, 50);
      void closed.then(() => clearInterval(timer));
    });
  const [slow, endless] = await Promise.all([drip(3), drip(1000)]);
  expect(slow.status).toBe(200);
  expect(got.map(String)).toEqual(["xxx"]);
  expect(endless.status).toBe(408);
  expect(lines).toMatchObject([{ status: 408, code: "busy" }]);
  await endless.closed;
  // Nothing is still open, or this would never end.
  await new Promise((done) => quick.close(done));
});

it("answers a broken address itself", async () => {
  const reply = await fetch(`${url}/%zz`);
  expect([reply.status, await reply.json()]).toEqual([
    404,
    { error: "not_found" },
  ]);
});

it("stands before the next server made, and only that one", () => {
  const { createServer } = http;
  installGate({ isLocal: false, log: () => undefined });
  expect(http.createServer).not.toBe(createServer);
  http.createServer(() => undefined).close();
  expect(http.createServer).toBe(createServer);
  // Anything that came another way has no body, and so gets no answer.
  expect(() => bodyOf({} as never)).toThrow("gate");
});
