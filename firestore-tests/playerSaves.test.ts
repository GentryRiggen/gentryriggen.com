import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  collectionGroup,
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
import { CLOUD_SLUGS } from "@/lib/account/games";
import { PLAYER_TENANT } from "@/lib/account/link";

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
  data: '{"v":1,"keys":{}}',
  rev,
  build: 1033,
  wrote: "abcd1234 ",
  updatedAt: serverTimestamp(),
  ...patch,
});

async function seed(uid: string, slug = "shipwreck", rev = 1) {
  await env.withSecurityRulesDisabled((ctx) =>
    setDoc(doc(ctx.firestore(), `players/${uid}/saves/${slug}`), save(rev))
  );
}

describe("players/{uid}/saves", () => {
  it("keeps every game's save for its player", async () => {
    for (const slug of CLOUD_SLUGS) {
      const mine = doc(player("ann"), `players/ann/saves/${slug}`);
      await assertSucceeds(setDoc(mine, save(1)));
      await assertSucceeds(setDoc(mine, save(2)));
      await assertSucceeds(getDoc(mine));
    }
    await assertSucceeds(
      getDocs(query(collection(player("ann"), "players/ann/saves"), limit(50)))
    );
    await assertSucceeds(
      deleteDoc(doc(player("ann"), "players/ann/saves/flamelings"))
    );
  });

  it("is nobody else's: another player, an anonymous or unverified token, another pool", async () => {
    await seed("ann");
    for (const db of [
      player("bob"),
      player("ann", "another-pool"),
      player("ann", ""),
      player("ann", PLAYER_TENANT, false),
      anonymous("ann"),
      admin(),
      nobody(),
    ]) {
      const hers = doc(db, "players/ann/saves/shipwreck");
      await assertFails(getDoc(hers));
      await assertFails(setDoc(hers, save(2)));
      await assertFails(
        setDoc(doc(db, "players/ann/saves/flamelings"), save(1))
      );
      await assertFails(
        getDocs(query(collection(db, "players/ann/saves"), limit(1)))
      );
    }
    // Only the admin may delete someone else's.
    for (const db of [player("bob"), anonymous("ann"), nobody()])
      await assertFails(deleteDoc(doc(db, "players/ann/saves/shipwreck")));
  });

  it("can't be listed across players", async () => {
    await seed("ann");
    for (const db of [player("ann"), admin(), nobody()]) {
      await assertFails(getDocs(query(collectionGroup(db, "saves"), limit(1))));
      await assertFails(getDocs(query(collection(db, "players"), limit(1))));
    }
    await assertFails(
      getDocs(query(collection(player("ann"), "players/ann/saves"), limit(51)))
    );
  });

  it("refuses a list with no limit, even the player's own", async () => {
    await seed("ann");
    await assertFails(getDocs(collection(player("ann"), "players/ann/saves")));
  });

  it("never takes an anonymous account, inside the pool too", async () => {
    await seed("ann");
    for (const provider of ["anonymous"] as const) {
      const db = inPool("ann", provider);
      const hers = doc(db, "players/ann/saves/shipwreck");
      await assertFails(getDoc(hers));
      await assertFails(setDoc(hers, save(2)));
      await assertFails(deleteDoc(hers));
      await assertFails(
        getDocs(query(collection(db, "players/ann/saves"), limit(1)))
      );
    }
  });

  it("never takes the admin's id in the players' pool for the admin", async () => {
    await seed("ann");
    const db = player(ADMIN_UID);
    const hers = doc(db, "players/ann/saves/shipwreck");
    await assertFails(getDoc(hers));
    await assertFails(
      getDocs(query(collection(db, "players/ann/saves"), limit(1)))
    );
    // Deleting a save is the admin's; this is a player, so no.
    await assertFails(deleteDoc(hers));
    await assertFails(getDocs(query(collection(db, "pageviews"), limit(1))));
    // Their own save is theirs, like any player's.
    await assertSucceeds(
      setDoc(doc(db, `players/${ADMIN_UID}/saves/shipwreck`), save(1))
    );
  });

  it("lets the admin delete a save, and nothing more", async () => {
    await seed("ann");
    const hers = doc(admin(), "players/ann/saves/shipwreck");
    await assertFails(getDoc(hers));
    await assertSucceeds(deleteDoc(hers));
  });

  it("takes only the games there are", async () => {
    for (const slug of [
      "hardpoint",
      "chess",
      "Shipwreck",
      "shipwreck2",
      "Tattletale",
      "tattletales",
    ]) {
      const at = doc(player("ann"), `players/ann/saves/${slug}`);
      await assertFails(setDoc(at, save(1)));
    }
    await assertFails(
      setDoc(doc(player("ann"), "players/ann/other/shipwreck"), save(1))
    );
    await assertFails(setDoc(doc(player("ann"), "players/ann"), { a: 1 }));
  });

  it("goes up one revision at a time", async () => {
    const mine = doc(player("ann"), "players/ann/saves/shipwreck");
    await assertFails(setDoc(mine, save(2)));
    await seed("ann", "shipwreck", 4);
    await assertFails(setDoc(mine, save(1)));
    await assertFails(setDoc(mine, save(4)));
    await assertFails(setDoc(mine, save(6)));
    await assertSucceeds(setDoc(mine, save(5)));
  });

  it("is never written by an older build than the last", async () => {
    const mine = doc(player("ann"), "players/ann/saves/shipwreck");
    await seed("ann");
    await assertFails(setDoc(mine, save(2, { build: 1032 })));
    await assertSucceeds(setDoc(mine, save(2, { build: 1034 })));
    await assertFails(setDoc(mine, save(3, { build: 1033 })));
  });

  it("takes a save and nothing else", async () => {
    const mine = doc(player("ann"), "players/ann/saves/shipwreck");
    await assertFails(setDoc(mine, save(1, { email: "a@example.com" })));
    await assertFails(setDoc(mine, save(1, { name: "Ann" })));
    await assertFails(setDoc(mine, save(1, { data: 5 })));
    await assertFails(setDoc(mine, save(1, { data: "" })));
    await assertFails(setDoc(mine, save(1, { data: "x".repeat(900_001) })));
    await assertFails(setDoc(mine, save(1, { rev: "1" })));
    await assertFails(setDoc(mine, save(1, { build: "1033" })));
    await assertFails(setDoc(mine, save(1, { build: -1 })));
    await assertFails(setDoc(mine, save(1, { wrote: "x".repeat(401) })));
    await assertFails(setDoc(mine, save(1, { updatedAt: new Date(0) })));
    const missing: Record<string, unknown> = save(1);
    delete missing.wrote;
    await assertFails(setDoc(mine, missing));
    await assertSucceeds(setDoc(mine, save(1, { data: "x".repeat(900_000) })));
  });
});
