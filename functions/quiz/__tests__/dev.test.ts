import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { join } from "node:path";
import type { RoundView } from "@/lib/quiz/api";
import { clearDb, close, tone, wav, type Reply } from "./support";

// quiz:dev, which the pages are built and tested against.

const ROOT = join(__dirname, "../../..");
const PORT = "8797";
const URL = `http://127.0.0.1:${PORT}`;
const RUN = [join(ROOT, "scripts/quiz/run.mjs"), "dev"];
const env = (more: Record<string, string>) =>
  ({
    ...process.env,
    NODE_ENV: "development",
    QUIZ_DEV_PORT: PORT,
    ...more,
  }) as NodeJS.ProcessEnv;

let dev: ChildProcess | undefined;
afterAll(async () => {
  // It runs in a process of its own under run.mjs, so the group goes.
  if (dev?.pid) process.kill(-dev.pid, "SIGKILL");
  await clearDb();
  await close();
});

const call = async (
  method: string,
  path: string,
  token = "",
  body?: object | Buffer
) => {
  const isSound = Buffer.isBuffer(body);
  const reply = await fetch(URL + path, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Origin: "http://localhost:3000",
      "Content-Type": isSound ? "audio/wav" : "application/json",
    },
    body: isSound ? new Uint8Array(body) : body && JSON.stringify(body),
  });
  return { status: reply.status, body: await reply.json() } as Reply;
};

it("won't start at Google, or beside an emulator elsewhere", () => {
  const wrong: Record<string, string>[] = [
    { K_SERVICE: "quiz" },
    { FIRESTORE_EMULATOR_HOST: "" },
    { FIRESTORE_EMULATOR_HOST: "firestore.googleapis.com:443" },
  ];
  for (const more of wrong) {
    const { status, stderr } = spawnSync(process.execPath, RUN, {
      env: env(more),
      encoding: "utf8",
    });
    expect(status).toBe(1);
    expect(stderr).toContain("Only for this machine");
  }
}, 60_000);

it("pairs, plays a whole round by voice and tap, and hears a script", async () => {
  await clearDb();
  let output = "";
  dev = spawn(process.execPath, RUN, { env: env({}), detached: true });
  dev.stdout!.on("data", (text) => (output += text));
  dev.stderr!.on("data", (text) => (output += text));
  for (let i = 0; i < 300 && !output.includes("Pairing code"); i += 1) {
    await new Promise((r) => setTimeout(r, 100));
  }
  const code = /Pairing code.*?(\d{6})/.exec(output)![1];
  const { deviceKey } = (await call("POST", "/pair", "", { code })).body;
  const { kids } = (await call("GET", "/kids", deviceKey)).body;
  expect(kids.map(({ name }: { name: string }) => name)).toEqual([
    "Robin",
    "Sky",
  ]);
  const start = `/kids/${kids[1].id}/round`;
  let round: RoundView = (await call("POST", start, deviceKey)).body.round;
  let n = 0;
  const send = async (body: object | Buffer) => {
    n += 1;
    const path = `/rounds/${round.id}/answers?turn=${round.turn}&clientId=dev-test-answer-${n}`;
    const reply = await call("POST", path, deviceKey, body);
    expect(reply.status).toBe(200);
    round = reply.body.round;
  };
  let hasScripted = false;
  while (round.ask) {
    if (round.canType && !hasScripted) {
      hasScripted = true;
      await call("POST", "/dev/next", "", {
        heard: ["a purple elephant"],
        judged: [{ verdict: "close", tellGrownUp: true }],
      });
      await send(tone(1, 0.3));
      expect(round.feedback).toBe("hint");
      continue;
    }
    if (round.ask.isTap) {
      const { body } = await call("GET", `/dev/right/${round.id}`);
      await send({ tapped: body.tapped });
    } else {
      // Silence is still silence.
      if (!round.feedback) {
        await send(wav(1));
        expect(round.feedback).toBe("say_again");
      }
      await send(tone(1, 0.3));
    }
    expect(["yes", "prove"]).toContain(round.feedback);
  }
  expect(hasScripted).toBe(true);
  expect(round.status).toBe("waiting");
  const { body } = await call("GET", "/parent/rounds", "dev-admin");
  expect(body.rounds).toMatchObject([{ id: round.id, concerns: 1 }]);
}, 60_000);
