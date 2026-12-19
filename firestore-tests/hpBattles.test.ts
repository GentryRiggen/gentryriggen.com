import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { newDocId } from "@/lib/analytics/gameSend";
import { logMove, NO_LOG } from "@/lib/hardpoint/battle/battleLog";
import { apply } from "@/lib/hardpoint/battle/engine";
import { aiBot } from "@/lib/hardpoint/battle/testing/bots";
import { STARTER_BY_FACTION } from "@/lib/hardpoint/deck/presets";
import { type Match, startMatch } from "@/lib/hardpoint/match";
import { MAX_ACTIONS_CHARS } from "@/lib/hardpoint/telemetry/codec";
import {
  type BattleRecord,
  buildRecord,
  RECORD_COMMANDERS,
  RECORD_MODES,
} from "@/lib/hardpoint/telemetry/record";
import { replaysTo } from "@/lib/hardpoint/telemetry/replay";
import { sendBattleRecord } from "@/lib/hardpoint/telemetry/send";

const PROJECT_ID = "demo-gentryriggen";
const [HOST, PORT] = (
  process.env.FIRESTORE_EMULATOR_HOST ?? "127.0.0.1:8080"
).split(":");
const ADMIN_UID = "nmt3n9sdfCX2NfzVlTdyXsWzHqm2";
const config = {
  apiKey: "emulator",
  authDomain: "x",
  projectId: PROJECT_ID,
  appId: "x",
};
const baseUrl = `http://${HOST}:${PORT}`;

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: readFileSync("firestore.rules", "utf8"),
      host: HOST,
      port: Number(PORT),
    },
  });
});
afterAll(async () => {
  await env.cleanup();
});
beforeEach(async () => {
  await env.clearFirestore();
});

const anon = () => env.unauthenticatedContext().firestore();
const admin = () =>
  env
    .authenticatedContext(ADMIN_UID, {
      email: "gentry.riggen@gmail.com",
      email_verified: true,
      firebase: { sign_in_provider: "password" },
    })
    .firestore();
const player = () =>
  env
    .authenticatedContext("some-kid", {
      firebase: { sign_in_provider: "anonymous" },
    })
    .firestore();
/** A signed-in player in the players' pool, even one with the admin's uid. */
const tenantAdmin = () =>
  env
    .authenticatedContext(ADMIN_UID, {
      email_verified: true,
      // The library's type leaves out `tenant`; Firebase's tokens don't.
      firebase: { sign_in_provider: "password", tenant: "players-fwbc1" } as {
        sign_in_provider: "password";
      },
    })
    .firestore();

const today = () => new Date().toISOString().slice(0, 10);
const midnight = () => new Date(`${today()}T00:00:00Z`);
const yearOn = () => new Date(midnight().getTime() + 365 * 86_400_000);

/** A real battle, played by bots and recorded as the game records it. */
function playedRecord(): BattleRecord {
  const start = startMatch(
    7,
    "rook",
    "brass",
    STARTER_BY_FACTION.brass.cards,
    "brass"
  );
  let m: Match = { ...start, log: NO_LOG };
  while (!m.battle.winner) {
    const before = m.battle;
    const action = aiBot(before);
    const result = apply(before, action);
    const log = logMove(m.log ?? NO_LOG, {
      best: null,
      hits: [],
      round: before.round,
      played: { before, action, events: result.events },
    });
    m = { ...m, log, battle: result.state };
  }
  const record = buildRecord(
    m,
    {
      mode: "practice",
      rank: -1,
      commander: "rook",
      build: "0.81.0",
      day: today(),
      owner: false,
    },
    replaysTo
  );
  if (!record?.ok) throw new Error("the test battle didn't record");
  return record;
}

let RECORD: BattleRecord;
beforeAll(() => {
  RECORD = playedRecord();
});

function docFor(patch: Record<string, unknown> = {}) {
  return {
    ...RECORD,
    createdAt: midnight(),
    expireAt: yearOn(),
    ...patch,
  };
}

function create(
  db: ReturnType<typeof anon>,
  data: Record<string, unknown>,
  id = newDocId()
) {
  return setDoc(doc(db, "hpBattles", id), data);
}

describe("a battle record", () => {
  it("is accepted from a signed-out player and from a signed-in one", async () => {
    await assertSucceeds(create(anon(), docFor()));
    await assertSucceeds(create(player(), docFor()));
  });

  it("is accepted from the real REST sender", async () => {
    const ok = await sendBattleRecord(RECORD, {
      config,
      baseUrl,
      getAppCheckHeaders: async () => ({}),
    });
    expect(ok).toBe(true);
    const snap = await getDocs(collection(admin(), "hpBattles"));
    expect(snap.size).toBe(1);
    expect(snap.docs[0].data().actions).toBe(RECORD.actions);
  });

  it("accepts every mode, commander and the edges of every number", async () => {
    for (const mode of RECORD_MODES)
      await assertSucceeds(create(anon(), docFor({ mode })));
    for (const commander of RECORD_COMMANDERS)
      await assertSucceeds(create(anon(), docFor({ commander })));
    for (const patch of [
      { rank: -1 },
      { rank: 9 },
      { seed: 0 },
      { seed: 4294967295 },
      { foe: "none" },
      { youHull: 1, foeHull: 99 },
      { youLeft: 0, foeLeft: 99 },
      { rounds: 999 },
      { youDeck: [] },
      { foeDeck: Array(40).fill("brawler") },
      { actions: "" },
      { actions: "E".repeat(MAX_ACTIONS_CHARS) },
      { owner: true, ok: false, givenUp: true, winner: "foe" },
    ]) {
      await assertSucceeds(create(anon(), docFor(patch)));
    }
  });

  it("refuses an id that isn't a random UUIDv4", async () => {
    for (const id of [
      "my-battle",
      "00000000-0000-1000-8000-000000000000",
      RECORD.seed.toString(),
    ]) {
      await assertFails(create(anon(), docFor(), id));
    }
  });

  it("refuses anything about the player, or any extra key", async () => {
    for (const extra of [
      { uid: "some-kid" },
      { email: "kid@example.com" },
      { walkerName: "Old Thunder" },
      { deckName: "My deck" },
      { callsign: 7 },
      { ts: serverTimestamp() },
    ]) {
      await assertFails(create(anon(), docFor(extra)));
    }
  });

  it("refuses a record missing any key", async () => {
    for (const key of Object.keys(docFor())) {
      const data: Record<string, unknown> = docFor();
      delete data[key];
      await assertFails(create(anon(), data));
    }
  });

  it("refuses a time finer than the day, another day, or a longer life", async () => {
    for (const patch of [
      { createdAt: new Date() },
      { createdAt: new Date(midnight().getTime() - 86_400_000) },
      { day: "2020-01-01" },
      { day: `${today()} ` },
      { expireAt: new Date(yearOn().getTime() + 86_400_000) },
      { expireAt: new Date(yearOn().getTime() + 1) },
      { expireAt: today() },
    ]) {
      await assertFails(create(anon(), docFor(patch)));
    }
  });

  it("refuses free text or the wrong type in every field", async () => {
    const illegal: Record<string, unknown[]> = {
      v: [2, 0, "1", 1.5],
      build: ["0.81", "latest", "0.81.0-jane", "1000.0.0", 81],
      mode: ["drill", "Ranked", "", 1],
      rank: [-2, 10, 1.5, "3"],
      you: ["none", "Brass", "jane", null],
      foe: ["neutral", "", 0],
      commander: ["Jane", "lieutenant", "", 1],
      youHull: [0, 100, 16.5, "16"],
      foeHull: [0, 100],
      seed: [-1, 4294967296, 1.5, "7"],
      steady: ["true", 1, null],
      ordered: [0],
      evenStart: ["no"],
      noOverdrive: [null],
      winner: ["player", "enemy", "draw", ""],
      givenUp: ["false"],
      rounds: [0, 1000],
      youLeft: [-1, 100],
      foeLeft: [-1],
      ok: [1],
      owner: ["yes"],
      actions: [
        "E E",
        "hello",
        "Dzz9",
        "E\n",
        "E".repeat(MAX_ACTIONS_CHARS + 1),
        ["E"],
        5,
      ],
      youDeck: [
        ["brawler", "jane"],
        Array(41).fill("brawler"),
        "brawler",
        [{ id: "brawler" }],
        [1],
      ],
      foeDeck: [["notACard"], null],
    };
    for (const [key, values] of Object.entries(illegal)) {
      for (const value of values) {
        await assertFails(create(anon(), docFor({ [key]: value })));
      }
    }
  });
});

describe("who may read or change records", () => {
  const id = "0f8fad5b-d9cb-469f-a165-70867728950e";
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), "hpBattles", id), docFor());
    });
  });

  it("only the admin reads, lists and deletes", async () => {
    await assertSucceeds(getDoc(doc(admin(), "hpBattles", id)));
    await assertSucceeds(
      getDocs(
        query(
          collection(admin(), "hpBattles"),
          where("day", ">=", "2026-01-01")
        )
      )
    );
    await assertSucceeds(deleteDoc(doc(admin(), "hpBattles", id)));
  });

  it("nobody else reads, lists, changes or deletes one", async () => {
    for (const db of [anon(), player(), tenantAdmin()]) {
      await assertFails(getDoc(doc(db, "hpBattles", id)));
      await assertFails(getDocs(collection(db, "hpBattles")));
      await assertFails(updateDoc(doc(db, "hpBattles", id), { ok: true }));
      await assertFails(deleteDoc(doc(db, "hpBattles", id)));
    }
  });

  it("nobody may write over one, not even with the same fields", async () => {
    await assertFails(create(anon(), docFor(), id));
    await assertFails(updateDoc(doc(admin(), "hpBattles", id), { ok: false }));
  });
});
