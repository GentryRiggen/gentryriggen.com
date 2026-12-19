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
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";

// The nightly roll-up's daily totals (0.83.0): written only by its job's
// service account (which bypasses the rules), read only by the admin.

const PROJECT_ID = "demo-gentryriggen";
const [HOST, PORT] = (
  process.env.FIRESTORE_EMULATOR_HOST ?? "127.0.0.1:8080"
).split(":");
const ADMIN_UID = "nmt3n9sdfCX2NfzVlTdyXsWzHqm2";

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
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "hpStats", DAY), STATS);
  });
});

const DAY = "2026-12-19";
const STATS = {
  v: 1,
  day: DAY,
  cells: "[]",
  records: 0,
  skipped: 0,
  capped: false,
  ranAt: 1,
  by: "0.83.0",
};

const anon = () => env.unauthenticatedContext().firestore();
const admin = () =>
  env
    .authenticatedContext(ADMIN_UID, {
      firebase: { sign_in_provider: "password" },
    })
    .firestore();
const player = () =>
  env
    .authenticatedContext("some-kid", {
      firebase: { sign_in_provider: "anonymous" },
    })
    .firestore();
/** A player in the players' pool, even one with the admin's uid. */
const tenantAdmin = () =>
  env
    .authenticatedContext(ADMIN_UID, {
      firebase: { sign_in_provider: "password", tenant: "players-fwbc1" } as {
        sign_in_provider: "password";
      },
    })
    .firestore();

describe("hpStats", () => {
  it("the admin reads a day and lists a range", async () => {
    await assertSucceeds(getDoc(doc(admin(), "hpStats", DAY)));
    await assertSucceeds(
      getDocs(
        query(
          collection(admin(), "hpStats"),
          where("day", ">=", "2026-12-01"),
          orderBy("day", "desc")
        )
      )
    );
  });

  it("nobody else reads them", async () => {
    for (const db of [anon(), player(), tenantAdmin()]) {
      await assertFails(getDoc(doc(db, "hpStats", DAY)));
      await assertFails(getDocs(collection(db, "hpStats")));
    }
  });

  it("no client writes, the admin included", async () => {
    for (const db of [anon(), player(), tenantAdmin(), admin()]) {
      await assertFails(setDoc(doc(db, "hpStats", "2026-12-20"), STATS));
      await assertFails(updateDoc(doc(db, "hpStats", DAY), { records: 9 }));
      await assertFails(deleteDoc(doc(db, "hpStats", DAY)));
    }
  });
});
