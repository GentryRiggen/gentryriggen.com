import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { ADMIN_UID } from "@/lib/analytics/admin";
import { PLAYER_TENANT, newLinkId } from "@/lib/account/link";
import { deckIdOf } from "@/lib/hardpoint/duel/client";
import { fieldsOf } from "@/lib/hardpoint/duel/deck";
import { SPOTS } from "@/lib/hardpoint/duel/client";
import { TEST_DECK } from "@/lib/hardpoint/duel/testing";

const [HOST, PORT] = (
  process.env.FIRESTORE_EMULATOR_HOST ?? "127.0.0.1:8080"
).split(":");

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-gentryriggen",
    firestore: {
      rules: readFileSync("firestore.rules", "utf8"),
      host: HOST,
      port: Number(PORT),
    },
  });
});
afterAll(() => env.cleanup());
beforeEach(() => env.clearFirestore());

/** As Firebase signs in by emailed link: it calls that "password". */
const player = (uid: string, tenant: string = PLAYER_TENANT, verified = true) =>
  env
    .authenticatedContext(uid, {
      email: `${uid}@example.com`,
      email_verified: verified,
      // The library's type leaves out `tenant`; Firebase's tokens don't.
      firebase: { sign_in_provider: "password", tenant } as {
        sign_in_provider: "password";
      },
    })
    .firestore();
const anonymous = (uid: string) =>
  env
    .authenticatedContext(uid, { firebase: { sign_in_provider: "anonymous" } })
    .firestore();
const admin = () =>
  env
    .authenticatedContext(ADMIN_UID, {
      firebase: { sign_in_provider: "password" },
    })
    .firestore();
/** A token from the players' pool that didn't come from an emailed link. */
const inPool = (
  uid: string,
  provider: "anonymous" | "custom" | "google.com" | "phone"
) =>
  env
    .authenticatedContext(uid, {
      email: `${uid}@example.com`,
      email_verified: true,
      firebase: { sign_in_provider: provider, tenant: PLAYER_TENANT } as {
        sign_in_provider: typeof provider;
      },
    })
    .firestore();
const nobody = () => env.unauthenticatedContext().firestore();

const save = (rev: number, patch: object = {}) => ({
  save: "{}",
  duels: "{}",
  rev,
  build: 53,
  wrote: "abcd1234 ",
  updatedAt: serverTimestamp(),
  ...patch,
});
async function seedSave(uid: string, rev = 1) {
  await env.withSecurityRulesDisabled((ctx) =>
    setDoc(doc(ctx.firestore(), `hpSaves/${uid}`), save(rev))
  );
}

describe("hpSaves", () => {
  it("is the player's own to keep and delete", async () => {
    const mine = doc(player("ann"), "hpSaves/ann");
    await assertSucceeds(setDoc(mine, save(1)));
    await assertSucceeds(setDoc(mine, save(2)));
    await assertSucceeds(getDoc(mine));
    await assertSucceeds(deleteDoc(mine));
  });

  it("is nobody else's, the admin's included", async () => {
    await seedSave("ann");
    for (const db of [
      player("bob"),
      player("ann", "another-pool"),
      player("ann", PLAYER_TENANT, false),
      anonymous("ann"),
      admin(),
      nobody(),
    ]) {
      const hers = doc(db, "hpSaves/ann");
      await assertFails(getDoc(hers));
      await assertFails(setDoc(hers, save(2)));
      await assertFails(deleteDoc(hers));
      await assertFails(getDocs(query(collection(db, "hpSaves"), limit(1))));
    }
  });

  it("is only for a sign-in by emailed link, inside the pool too", async () => {
    await seedSave("ann");
    for (const provider of ["anonymous", "custom", "google.com"] as const) {
      const hers = doc(inPool("ann", provider), "hpSaves/ann");
      await assertFails(getDoc(hers));
      await assertFails(setDoc(hers, save(2)));
      await assertFails(deleteDoc(hers));
    }
  });

  it("never lets the admin's id in the players' pool read another's", async () => {
    await seedSave("ann");
    const hers = doc(player(ADMIN_UID), "hpSaves/ann");
    await assertFails(getDoc(hers));
    await assertFails(deleteDoc(hers));
  });

  it("goes up one revision at a time", async () => {
    const mine = doc(player("ann"), "hpSaves/ann");
    await assertFails(setDoc(mine, save(2)));
    await seedSave("ann", 4);
    await assertFails(setDoc(mine, save(4)));
    await assertFails(setDoc(mine, save(6)));
    await assertSucceeds(setDoc(mine, save(5)));
  });

  it("is never written by an older build than the last", async () => {
    const mine = doc(player("ann"), "hpSaves/ann");
    await seedSave("ann");
    await assertFails(setDoc(mine, save(2, { build: 52 })));
    await assertSucceeds(setDoc(mine, save(2, { build: 54 })));
    await assertFails(setDoc(mine, save(3, { build: 53 })));
  });

  it("takes a game and nothing else", async () => {
    const mine = doc(player("ann"), "hpSaves/ann");
    await assertFails(setDoc(mine, save(1, { email: "a@example.com" })));
    await assertFails(setDoc(mine, save(1, { save: 5 })));
    await assertFails(setDoc(mine, save(1, { save: "x".repeat(200_001) })));
    await assertFails(setDoc(mine, save(1, { duels: "x".repeat(20_001) })));
    await assertFails(setDoc(mine, save(1, { build: "53" })));
    await assertFails(setDoc(mine, save(1, { wrote: "x".repeat(401) })));
    await assertFails(setDoc(mine, save(1, { updatedAt: new Date(0) })));
    await assertSucceeds(setDoc(mine, save(1, { save: "x".repeat(200_000) })));
  });
});

describe("hpLinks", () => {
  const minutes = (n: number) => Timestamp.fromMillis(Date.now() + n * 60_000);
  const link = (patch: object = {}) => ({
    code: "abcDEF_123-xyz",
    expireAt: minutes(50),
    ...patch,
  });

  it("hands a code to whoever knows the id, once", async () => {
    const at = doc(nobody(), `hpLinks/${newLinkId()}`);
    await assertSucceeds(setDoc(at, link()));
    await assertSucceeds(getDoc(at));
    await assertFails(setDoc(at, link({ code: "another-code-1" })));
    await assertSucceeds(deleteDoc(at));
  });

  it("gives no code that is too old, and says when there is none", async () => {
    const id = newLinkId();
    await assertSucceeds(getDoc(doc(nobody(), `hpLinks/${id}`)));
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(
        doc(ctx.firestore(), `hpLinks/${id}`),
        link({ expireAt: minutes(-1) })
      );
    });
    await assertFails(getDoc(doc(nobody(), `hpLinks/${id}`)));
  });

  it("can't be listed, by the admin either", async () => {
    for (const db of [nobody(), player("ann"), admin()])
      await assertFails(getDocs(query(collection(db, "hpLinks"), limit(1))));
  });

  it("takes only a code and two hours at most", async () => {
    const put = (id: string, data: object) =>
      setDoc(doc(nobody(), `hpLinks/${id}`), data);
    await assertFails(put("short", link()));
    await assertFails(put(newLinkId(), link({ code: "<b>hello there</b>" })));
    await assertFails(put(newLinkId(), link({ code: "x".repeat(201) })));
    await assertFails(put(newLinkId(), link({ expireAt: minutes(121) })));
    await assertFails(put(newLinkId(), link({ expireAt: minutes(-1) })));
    await assertFails(put(newLinkId(), link({ email: "a@example.com" })));
  });
});

describe("the admin", () => {
  it("is never a player, even with the admin's own id", async () => {
    await assertSucceeds(
      getDocs(query(collection(admin(), "pageviews"), limit(1)))
    );
    await assertFails(
      getDocs(query(collection(player(ADMIN_UID), "pageviews"), limit(1)))
    );
    await assertFails(
      getDocs(query(collection(player("ann"), "pageviews"), limit(1)))
    );
  });
});

describe("a signed-in player's deck", () => {
  const deck = {
    ...fieldsOf(TEST_DECK),
    spot: TEST_DECK.rank * SPOTS,
    day: new Date().toISOString().slice(0, 10),
    edits: 1,
  };
  it("is shared as their account, and only from the players' pool", async () => {
    const path = `hpDecks/${await deckIdOf("ann")}`;
    await assertFails(setDoc(doc(player("bob"), path), deck));
    await assertFails(setDoc(doc(player("ann", "another-pool"), path), deck));
    await assertSucceeds(setDoc(doc(player("ann"), path), deck));
    await assertSucceeds(deleteDoc(doc(player("ann"), path)));
  });
});
