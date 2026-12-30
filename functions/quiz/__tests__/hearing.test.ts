import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GOOGLE_MODEL, googleShort } from "../src/google";
import { isLooped } from "../src/loops";
import { TRANSCRIBER, unlessSilent } from "../src/transcribe";
import { isSilent, loudness, samplesOf } from "../src/wav";
import { whisper } from "../src/whisper";
import { tone, wav } from "./support";

it("is Whisper unless somebody changes it here too", () => {
  expect(TRANSCRIBER).toBe("whisper");
});

describe("silence", () => {
  const transcribe = jest.fn(async () => " You ");
  const ears = unlessSilent({ transcribe, warm: async () => {} });

  it("isn't sent to be heard", async () => {
    const click = tone(2, 0.9, 0.03);
    for (const quiet of [wav(3), tone(3, 0.0003), click]) {
      expect(await ears.transcribe(quiet)).toBe("");
    }
    expect(transcribe).not.toHaveBeenCalled();
  });

  it("isn't somebody speaking softly, or one short word", async () => {
    for (const sound of [
      tone(3, 0.02),
      tone(3, 0.3, 0.2),
      // A quiet child: peaks of -48 dB, with softer sound around them.
      tone(3, 0.004, 0.2),
      tone(3, 0.001),
    ]) {
      // Exactly as it came, spaces and all.
      expect(await ears.transcribe(sound)).toBe(" You ");
    }
  });
});

it("says how loud a recording is", () => {
  const level = (sound: Buffer) => loudness(samplesOf(sound));
  // A hum's own level is 3 dB below its peaks.
  expect(level(tone(2, 0.1))).toBe(-23);
  expect(level(tone(2, 0.01, 0.2))).toBe(-43);
  expect(level(tone(2, 0.9, 0.03))).toBe(-100);
  expect(level(wav(2))).toBe(-100);
  expect(level(wav(0.01))).toBe(-100);
  expect(isSilent(samplesOf(tone(2, 0.001)))).toBe(false);
});

describe("isLooped", () => {
  it.each([
    "no no no no no no no no",
    "I'm going to go, I'm going to go, I'm going to go, I'm going to go",
    "the bear ran and and and and and and and",
    "it is a big, it is a big, it is a big, it is a big, it is a big dog",
  ])("sees one in: %s", (words) => expect(isLooped(words)).toBe(true));

  it.each([
    "",
    "three",
    "no no no",
    "I don't know, I don't know, I don't know",
    "run, Sam, run, run, run",
    "2 4 6 8 10 12 14 16 18 20",
    "the cat sat down the cat sat down",
  ])("sees none in: %s", (words) => expect(isLooped(words)).toBe(false));
});

describe("Google", () => {
  let server: Server;
  let reply: { status: number; body: unknown } | null;
  let asked: { url?: string; authorization?: string; body: unknown }[];
  let url: string;
  beforeAll(async () => {
    server = createServer((request, response) => {
      let text = "";
      request.on("data", (chunk) => (text += chunk));
      request.on("end", () => {
        const { authorization } = request.headers;
        asked.push({ authorization, body: JSON.parse(text) });
        if (!reply) return;
        response.statusCode = reply.status;
        response.end(JSON.stringify(reply.body));
      });
    });
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  beforeEach(() => (asked = []));
  afterAll(() => {
    server.closeAllConnections();
    server.close();
  });
  const google = (timeoutMs = 2000) =>
    googleShort({ token: async () => "t0ken", timeoutMs, url });

  it("is asked for the model short and nothing else, with no hints", async () => {
    const part = (transcript: string) => ({ alternatives: [{ transcript }] });
    reply = { status: 200, body: { results: [part("Forty"), part("two")] } };
    const clip = tone(1, 0.3);
    expect(await google().transcribe(clip)).toBe("Forty two");
    expect(asked).toEqual([
      {
        authorization: "Bearer t0ken",
        body: {
          config: {
            model: "short",
            languageCodes: ["en-US"],
            autoDecodingConfig: {},
          },
          content: clip.toString("base64"),
        },
      },
    ]);
    expect(GOOGLE_MODEL).toBe("short");
  });

  it("hears nothing, fails, or is late", async () => {
    reply = { status: 200, body: {} };
    expect(await google().transcribe(tone(1, 0.3))).toBe("");
    reply = { status: 403, body: { error: { message: "secret" } } };
    const refused = google().transcribe(tone(1, 0.3));
    await expect(refused).rejects.toMatchObject({ message: "http_403" });
    reply = null;
    const late = google(100).transcribe(tone(1, 0.3));
    await expect(late).rejects.toMatchObject({ code: "late" });
    // Nor does it wait for ever to be let in.
    asked = [];
    const stuck = googleShort({
      token: () => new Promise(() => {}),
      timeoutMs: 100,
      url,
    }).transcribe(tone(1, 0.3));
    await expect(stuck).rejects.toMatchObject({ code: "late" });
    expect(asked).toEqual([]);
  });
});

describe("Whisper's process", () => {
  // Stands in for whisperWorker.ts: it "hears" how many samples there are.
  // An odd length kills it, and one divisible by 1000 never comes back.
  const dir = mkdtempSync(join(tmpdir(), "quiz-worker-"));
  const worker = join(dir, "worker.js");
  writeFileSync(
    worker,
    `const fs = require("node:fs");
     const model = process.argv[2];
     if (Object.keys(process.env).some((k) => /KEY|PATH/.test(k))) process.exit(8);
     process.on("disconnect", () => process.exit());
     fs.appendFileSync(model, "loaded ");
     if (fs.existsSync(model + ".stuck")) setInterval(() => {}, 1000);
     else {
     if (fs.existsSync(model + ".broken")) process.exit(1);
     let busy = false;
     process.on("message", async (samples) => {
       if (busy) process.exit(9);
       if (samples.length % 2) process.exit(1);
       if (samples.length % 1000 === 0) for (;;);
       if (samples.length === 22) return process.send({ is: "failed" });
       busy = true;
       await new Promise((r) => setTimeout(r, 20));
       busy = false;
       process.send({ is: "heard", words: " " + samples.length });
     });
     setTimeout(() => process.send({ is: "ready" }), 50);
     }`
  );
  let count = 0;
  function start(timeoutMs = 3000, loadMs = 2000) {
    count += 1;
    const model = join(dir, String(count));
    writeFileSync(model, "");
    const it = whisper({ worker, model, threads: 1, timeoutMs, loadMs });
    const hear = (samples: number) =>
      it.transcribe(wav(samples / 16_000)).catch((e) => e.code);
    const { readFileSync } =
      jest.requireActual<typeof import("node:fs")>("node:fs");
    const loads = () => readFileSync(model, "utf8").split(" ").length - 1;
    return { it, model, hear, loads };
  }
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it("loads once, and hears one at a time in order", async () => {
    const { it: ears, hear, loads } = start();
    await Promise.all([ears.warm(), ears.warm()]);
    await ears.warm();
    const order: string[] = [];
    const all = [2, 4, 6].map((n) => hear(n).then((w) => order.push(w)));
    await Promise.all(all);
    expect(order).toEqual([" 2", " 4", " 6"]);
    expect(loads()).toBe(1);
  });

  it("doesn't need warming", async () => {
    expect(await start().hear(8)).toBe(" 8");
  });

  it("says when it couldn't, and goes on", async () => {
    const { hear, loads } = start();
    expect(await Promise.all([hear(22), hear(4)])).toEqual(["whisper", " 4"]);
    expect(loads()).toBe(1);
  });

  it("comes back after the process dies, for whoever still waits", async () => {
    const { hear, loads } = start();
    const all = [hear(2), hear(3), hear(4)];
    expect(await Promise.all(all)).toEqual([" 2", "stopped", " 4"]);
    expect(loads()).toBe(2);
  });

  it("gives up on one that never ends, and hears the next", async () => {
    const { it: ears, hear } = start(400);
    await ears.warm();
    const stuck = hear(1000);
    await new Promise((r) => setTimeout(r, 200));
    const after = hear(2);
    expect(await stuck).toBe("late");
    expect(await after).toBe(" 2");
  });

  it("counts the wait, and forgets who gave up waiting", async () => {
    const { it: ears, hear } = start(400);
    await ears.warm();
    const all = [hear(1000), hear(2)];
    expect(await Promise.all(all)).toEqual(["late", "late"]);
    expect(await hear(4)).toBe(" 4");
  });

  it("starts afresh after a load that hangs, and /warm ends", async () => {
    const { it: ears, model, hear, loads } = start(3000, 300);
    writeFileSync(`${model}.stuck`, "");
    const warm = ears.warm();
    const heard = hear(2);
    await expect(warm).rejects.toMatchObject({ code: "not_loaded" });
    expect(await heard).toBe("not_loaded");
    rmSync(`${model}.stuck`);
    expect(await hear(2)).toBe(" 2");
    expect(loads()).toBe(2);
    // One that loaded in time is left alone.
    await new Promise((r) => setTimeout(r, 500));
    expect(await hear(4)).toBe(" 4");
    expect(loads()).toBe(2);
  });

  it("doesn't go round and round when the model won't load", async () => {
    const { it: ears, model, hear, loads } = start();
    writeFileSync(`${model}.broken`, "");
    await expect(ears.warm()).rejects.toMatchObject({ code: "not_loaded" });
    expect(await Promise.all([hear(2), hear(4)])).toEqual([
      "not_loaded",
      "not_loaded",
    ]);
    expect(loads()).toBe(2);
    rmSync(`${model}.broken`);
    expect(await hear(2)).toBe(" 2");
  });
});
