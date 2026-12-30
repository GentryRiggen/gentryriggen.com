import {
  execFileSync,
  spawn,
  spawnSync,
  type ChildProcess,
} from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { once } from "node:events";
import { request } from "node:http";
import { connect, createServer, type AddressInfo } from "node:net";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { scoreReading } from "@/lib/quiz/judge/readAloud";
import { BODY_MS } from "../src/budget";
import { sha256 } from "../src/db";
import { whisper } from "../src/whisper";
import { clearDb, close, home, tone } from "./support";

// Builds what scripts/quiz/deploy.sh sends to Google, the way Google does:
// functions/quiz at the top with lib/quiz as lib/quiz, npm ci, gcp-build, then
// without the development packages. Then it is started and asked something.
//
// The speech model (1.1 GB) is fetched once and kept in ~/.cache/quiz-model.

const ROOT = join(__dirname, "../../..");
const NPM =
  process.env.npm_execpath ??
  join(dirname(process.execPath), "../lib/node_modules/npm/bin/npm-cli.js");
const KEY = `home.${"k".repeat(43)}`;

let folder: string;
let server: ChildProcess | undefined;
let output = "";

const npm = (...args: string[]) =>
  execFileSync(process.execPath, [NPM, ...args], {
    cwd: folder,
    stdio: "pipe",
    env: {
      ...process.env,
      NODE_ENV: "development",
      QUIZ_MODEL_CACHE:
        process.env.QUIZ_MODEL_CACHE ?? join(homedir(), ".cache/quiz-model"),
    },
  });

/** The files git has, or would take: no node_modules and no dist. */
function copy(from: string, to: string) {
  const args = ["ls-files", "-co", "--exclude-standard", "-z", from];
  const files = execFileSync("git", args, { cwd: ROOT, encoding: "utf8" });
  for (const file of files.split("\0").filter(Boolean)) {
    if (!existsSync(join(ROOT, file))) continue;
    cpSync(join(ROOT, file), join(folder, to, file.slice(from.length + 1)));
  }
}

const freePort = () =>
  new Promise<number>((resolve) => {
    const probe = createServer().listen(0, "127.0.0.1", () => {
      const { port } = probe.address() as AddressInfo;
      probe.close(() => resolve(port));
    });
  });

async function start(env: Record<string, string>): Promise<string> {
  const port = await freePort();
  const framework = "node_modules/@google-cloud/functions-framework";
  // As Google starts it, not as jest does.
  const inherited: Record<string, string | undefined> = { ...process.env };
  delete inherited.NODE_ENV;
  output = "";
  server = spawn(
    process.execPath,
    [join(folder, framework, "build/src/main.js"), "--target=quiz"],
    {
      cwd: folder,
      env: { ...inherited, PORT: String(port), ...env } as NodeJS.ProcessEnv,
    }
  );
  server.stdout!.on("data", (text) => (output += text));
  server.stderr!.on("data", (text) => (output += text));
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 400; i += 1) {
    if (await fetch(url).catch(() => null)) return url;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`It didn't start: ${output}`);
}

beforeAll(() => {
  folder = realpathSync(mkdtempSync(join(tmpdir(), "quiz-build-")));
  copy("functions/quiz", "");
  copy("lib/quiz", "lib/quiz");
  npm("ci", "--no-audit", "--no-fund");
  npm("run", "gcp-build");
  npm("prune", "--omit=dev", "--no-audit", "--no-fund");
}, 600_000);
afterEach(() => server?.kill());
afterAll(async () => {
  rmSync(folder, { recursive: true, force: true });
  await close();
});

it("is what deploy.sh takes: no lib of its own in functions/quiz", () => {
  expect(existsSync(join(ROOT, "functions/quiz/lib"))).toBe(false);
});

it("starts from the uploaded files, and lets no stranger in", async () => {
  await clearDb();
  await home.devices.doc(sha256(KEY)).set({ pairedAt: 1 });
  const url = await start({});
  const get = (path: string, token?: string) =>
    fetch(url + path, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

  const stranger = await get("/kids");
  expect([stranger.status, await stranger.json()]).toEqual([
    401,
    { error: "sign_in" },
  ]);
  expect(stranger.headers.get("cache-control")).toBe("no-store");
  expect((await get("/quiz/kids")).status).toBe(401);

  // It reaches the database, and the packages it needs are there.
  const known = await get("/kids", KEY);
  expect([known.status, await known.json()]).toEqual([200, { kids: [] }]);

  // The first screen asks for this, and it ends when Whisper is loaded.
  expect((await get("/warm")).status).toBe(401);
  expect((await get("/warm", KEY)).status).toBe(200);

  // The real check of a token: this one says all the right things, unsigned.
  const part = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const claims = {
    iss: "https://securetoken.google.com/demo-quiz",
    aud: "demo-quiz",
    sub: "nmt3n9sdfCX2NfzVlTdyXsWzHqm2",
    auth_time: Math.floor(Date.now() / 1000),
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600,
    firebase: { sign_in_provider: "password" },
  };
  const forged = `${part({ alg: "none", typ: "JWT" })}.${part(claims)}.`;
  expect((await get("/parent/kids", forged)).status).toBe(401);

  const broken = await fetch(`${url}/pair`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{ not json",
  });
  expect([broken.status, await broken.json()]).toEqual([
    400,
    { error: "bad_request" },
  ]);
  // The framework used to log a line of it.
  expect(output).not.toContain("not json");
}, 60_000);

describe("a body that would fill the memory", () => {
  const MB = 1024 * 1024;
  /** What the server weighs now, in MB. */
  const weight = () =>
    Number(execFileSync("/bin/ps", ["-o", "rss=", "-p", String(server!.pid)])) /
    1024;

  /** Sends the pieces to /pair, and says how much heavier the server got. */
  async function send(
    headers: Record<string, string>,
    pieces: () => Iterable<Buffer>
  ) {
    const url = await start({});
    const before = weight();
    let most = before;
    const watch = setInterval(() => (most = Math.max(most, weight())), 50);
    const sent = new Promise<{ status?: number; text: string } | null>(
      (resolve, reject) => {
        const sending = request(
          `${url}/pair`,
          {
            method: "POST",
            headers: { Origin: "https://gentryriggen.com", ...headers },
          },
          (response) => {
            let text = `${response.headers["access-control-allow-origin"]} `;
            response.on("data", (more) => (text += more));
            response.on("end", () =>
              resolve({ status: response.statusCode, text })
            );
            response.on("error", reject);
          }
        );
        // It hangs up on us, which is the point.
        sending.on("error", () => undefined);
        const hungUp = new Promise((r) => sending.once("close", r));
        // Cut off while still pushing, they may never see the refusal. That is
        // their loss: what counts is that the server stays small, and up.
        void hungUp.then(() => setTimeout(() => resolve(null), 200));
        void (async () => {
          for (const piece of pieces()) {
            if (sending.destroyed) return;
            if (!sending.write(piece)) {
              await Promise.race([
                hungUp,
                once(sending, "drain").catch(() => undefined),
              ]);
            }
          }
          sending.end();
        })();
      }
    );
    // Whatever happens: a timer left behind asks after a server that is gone,
    // and takes the whole run down with it.
    const reply = await sent
      .then(async (answer) => {
        await new Promise((r) => setTimeout(r, 1500));
        return answer;
      })
      .finally(() => clearInterval(watch));
    // And it still answers.
    expect((await fetch(`${url}/kids`)).status).toBe(401);
    return { reply, grew: most - before };
  }
  const refusal = (error: string) => ({
    status: 400,
    text: `https://gentryriggen.com {"error":"${error}"}`,
  });

  it("isn't unzipped", async () => {
    // One after the other, they come out as a gigabyte.
    const part = gzipSync(Buffer.alloc(64 * MB));
    const { reply, grew } = await send(
      { "Content-Encoding": "gzip", "Content-Type": "application/json" },
      () => Array.from({ length: 16 }, () => part)
    );
    expect([null, refusal("bad_request")]).toContainEqual(reply);
    expect(grew).toBeLessThan(80);
  }, 60_000);

  it("is cut off, without its length being told", async () => {
    const piece = Buffer.alloc(MB, " ");
    const { reply, grew } = await send(
      { "Content-Type": "application/json" },
      () => Array.from({ length: 300 }, () => piece)
    );
    expect([null, refusal("too_big")]).toContainEqual(reply);
    expect(grew).toBeLessThan(80);
  }, 60_000);
});

it("lets go of bodies that never end, and answers others meanwhile", async () => {
  // The same time limit, only with a quicker clock for it.
  const clock = join(folder, "clock.js");
  writeFileSync(
    clock,
    `const wait = globalThis.setTimeout;
     globalThis.setTimeout = Object.assign(
       (run, ms, ...more) => wait(run, ms === ${BODY_MS} ? 1500 : ms, ...more),
       wait
     );`
  );
  const url = await start({ NODE_OPTIONS: `--require=${clock}` });
  const began = Date.now();
  const slow = Array.from({ length: 20 }, () => {
    const socket = connect(Number(new URL(url).port), "127.0.0.1");
    let told = "";
    socket.on("data", (text) => (told += text));
    socket.on("error", () => undefined);
    socket.write(
      "POST /pair HTTP/1.1\r\nHost: x\r\nContent-Type: application/json\r\nContent-Length: 1000\r\n\r\n"
    );
    const drip = setInterval(() => socket.write(" "), 100);
    return new Promise<string>((resolve) =>
      socket.on("close", () => {
        clearInterval(drip);
        resolve(told);
      })
    );
  });
  expect((await fetch(`${url}/kids`)).status).toBe(401);
  for (const told of await Promise.all(slow)) {
    expect(told).toMatch(/^HTTP\/1\.1 408 [^]*\{"error":"busy"\}/);
  }
  expect(Date.now() - began).toBeLessThan(10_000);
  expect((await fetch(`${url}/kids`)).status).toBe(401);
}, 60_000);

it("won't start at Google while told to use an emulator", () => {
  const load = (env: Record<string, string>) =>
    spawnSync(process.execPath, ["-e", 'require("./dist/index.js")'], {
      cwd: folder,
      encoding: "utf8",
      env: { PATH: process.env.PATH, ...env } as NodeJS.ProcessEnv,
    });
  for (const name of ["FIRESTORE", "FIREBASE_AUTH", "STORAGE"]) {
    const { status, stderr } = load({
      K_SERVICE: "quiz",
      [`${name}_EMULATOR_HOST`]: "127.0.0.1:1",
    });
    expect(status).not.toBe(0);
    expect(stderr).toContain(`Not at Google with ${name}_EMULATOR_HOST set`);
  }
  expect(load({}).status).toBe(0);
});

it("holds nothing of quiz:dev", () => {
  const built = readFileSync(join(folder, "dist/index.js"), "utf8");
  expect(built).not.toContain("dev-admin");
});

it("reaches for no real project when there is no emulator", async () => {
  const url = await start({ FIRESTORE_EMULATOR_HOST: "" });
  expect((await fetch(`${url}/kids`)).status).toBe(500);
}, 60_000);

describe("Whisper, as it is uploaded", () => {
  const start = (model = "model", timeoutMs = 60_000) =>
    whisper({
      worker: join(folder, "dist/whisperWorker.js"),
      model: join(folder, model),
      threads: 4,
      timeoutMs,
      loadMs: 60_000,
    });

  // Only a Mac has a voice. It is a grown-up's and a machine's: this shows that
  // sound goes in and words come out, and nothing about how well it hears.
  const itSpeaks = process.platform === "darwin" ? it : it.skip;
  itSpeaks(
    "hears a word, and a clip longer than its window",
    async () => {
      const clip = (words: string, rate: number) => {
        const [aiff, out] = ["said.aiff", "said.wav"].map((f) =>
          join(folder, f)
        );
        execFileSync("/usr/bin/say", ["-r", String(rate), "-o", aiff, words]);
        const format = ["-f", "WAVE", "-d", "LEI16@16000", "-c", "1"];
        execFileSync("/usr/bin/afconvert", [...format, aiff, out]);
        return readFileSync(out);
      };
      const ears = start();
      const long =
        "The river behind our house gets louder every spring. Snow melts high in the mountains, and cold water rushes down. We built a small boat out of bark and let it go. It bumped a rock and sailed under the old bridge. My brother ran along the bank until his boots were full of mud. We never found the boat again. I like to think it reached the sea, where gulls could stand on it and rest. This year we will build a bigger one, with a paper flag and a name painted on its side.";
      const wav = clip(long, 100);
      expect(wav.length / 32_000).toBeGreaterThan(30);
      const [word, story] = await Promise.all([
        ears.transcribe(clip("forty two", 150)),
        ears.transcribe(wav),
      ]);
      expect(word).toMatch(/42|forty.two/i);
      const { matched, total } = scoreReading(long, story);
      expect(matched / total).toBeGreaterThan(0.9);
    },
    120_000
  );

  it("comes back after being stopped half way", async () => {
    const ears = start("model", 300);
    await ears.warm();
    const late = ears.transcribe(tone(40, 0.3));
    await expect(late).rejects.toMatchObject({ code: "late" });
    await ears.warm();
  }, 60_000);

  it("never fetches a file it hasn't got", async () => {
    // Every way out of the process says so before it goes.
    const spy = join(folder, "spy.js");
    const told = join(folder, "told");
    writeFileSync(told, "");
    writeFileSync(
      spy,
      `const tell = () => { require("node:fs").appendFileSync(${JSON.stringify(told)}, "out "); throw new Error("no"); };
       globalThis.fetch = tell;
       require("node:net").Socket.prototype.connect = tell;
       require("node:dns").lookup = tell;
       require(${JSON.stringify(join(folder, "dist/whisperWorker.js"))});`
    );
    cpSync(join(folder, "model"), join(folder, "half"), { recursive: true });
    rmSync(join(folder, "half/onnx/encoder_model_quantized.onnx"));
    for (const model of ["half", "nothing"]) {
      const ears = whisper({
        worker: spy,
        model: join(folder, model),
        threads: 1,
        timeoutMs: 60_000,
        loadMs: 60_000,
      });
      await expect(ears.warm()).rejects.toMatchObject({ code: "not_loaded" });
    }
    // And the spy doesn't break one that has them all.
    const whole = whisper({
      worker: spy,
      model: join(folder, "model"),
      threads: 1,
      timeoutMs: 60_000,
      loadMs: 60_000,
    });
    await whole.warm();
    expect(readFileSync(told, "utf8")).toBe("");
  }, 60_000);

  it("won't be built with a file that isn't the right one", () => {
    const file = join(folder, "model/config.json");
    const right = readFileSync(file);
    const files = join(folder, "model-files.mjs");
    const list = readFileSync(files, "utf8");
    // A file that was spoiled is fetched again.
    writeFileSync(file, "{}");
    npm("run", "fetch-model");
    expect(readFileSync(file)).toEqual(right);
    // One that never matches stops the build.
    writeFileSync(files, list.replace(/"7ccc/, '"8ccc'));
    expect(() => npm("run", "fetch-model")).toThrow(/isn't the right file/);
    writeFileSync(files, list);
  }, 60_000);
});
