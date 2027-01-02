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
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { ADMIN_UID } from "@/lib/analytics/admin";

/** Two devices finding each other, and everybody who shouldn't. */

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

const GAME = "482915";
const BACK = "0123456789abcdef".repeat(4);
const KEY = "B".repeat(87);
const KEY2 = "C".repeat(87);
const SEALED = "s".repeat(900);

type Db = ReturnType<ReturnType<typeof as>["firestore"]>;
const as = (uid: string, ageHours = 0, provider = "anonymous") =>
  env.authenticatedContext(uid, {
    auth_time: Math.floor(Date.now() / 1000 - ageHours * 3600),
    firebase: { sign_in_provider: provider as "anonymous" },
  });
const who = (uid: string, ageHours?: number, provider?: string): Db =>
  as(uid, ageHours, provider).firestore();
const nobody = () => env.unauthenticatedContext().firestore();

const minutes = (n: number) => Timestamp.fromMillis(Date.now() + n * 60_000);
const meeting = (host: string, patch: object = {}) => ({
  host,
  key: KEY,
  expireAt: minutes(9),
  ...patch,
});
const knock = (guest: string, patch: object = {}) => ({
  host: "maker",
  guest,
  key: KEY2,
  offer: SEALED,
  expireAt: minutes(1.5),
  ...patch,
});
const spend = (
  db: Db,
  uid: string,
  game: string,
  n: number,
  isMaker = false,
  patch: object = {}
) =>
  setDoc(doc(db, `ttTries/${uid}`), {
    game,
    isMaker,
    n,
    expireAt: minutes(24 * 60),
    ...patch,
  });
const past = (path: string, data: object) =>
  env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), path), data);
  });

/** A game is waiting at GAME, made by "maker". */
async function makeGame() {
  const maker = who("maker");
  await assertSucceeds(spend(maker, "maker", GAME, 4, true));
  await assertSucceeds(setDoc(doc(maker, `ttMeet/${GAME}`), meeting("maker")));
  return maker;
}
/** "brother" has typed the number. */
async function findGame(uid = "brother") {
  const db = who(uid);
  await assertSucceeds(spend(db, uid, GAME, 1));
  return db;
}

describe("two devices", () => {
  it("find each other, and leave nothing behind", async () => {
    const maker = await makeGame();
    const brother = await findGame();
    const seat = `ttMeet/${GAME}/seats/1`;
    await assertSucceeds(getDoc(doc(maker, seat)));
    const found = await assertSucceeds(getDoc(doc(brother, `ttMeet/${GAME}`)));
    expect(Object.keys(found.data()!).sort()).toEqual([
      "expireAt",
      "host",
      "key",
    ]);
    await assertSucceeds(setDoc(doc(brother, seat), knock("brother")));
    await assertSucceeds(getDoc(doc(maker, seat)));
    await assertSucceeds(updateDoc(doc(maker, seat), { answer: SEALED }));
    await assertSucceeds(getDoc(doc(brother, seat)));
    await assertSucceeds(deleteDoc(doc(brother, seat)));
    await assertSucceeds(deleteDoc(doc(maker, `ttMeet/${GAME}`)));
  });

  it("get back in by an id nobody could guess, with no tries spent", async () => {
    const maker = who("maker");
    const brother = who("brother");
    // Not there yet: an answer, not a refusal.
    await assertSucceeds(getDoc(doc(brother, `ttMeet/${BACK}`)));
    await assertSucceeds(
      setDoc(doc(maker, `ttMeet/${BACK}`), meeting("maker"))
    );
    await assertSucceeds(getDoc(doc(brother, `ttMeet/${BACK}`)));
    await assertSucceeds(
      setDoc(doc(brother, `ttMeet/${BACK}/seats/1`), knock("brother"))
    );
  });
});

describe("somebody trying numbers", () => {
  it("must spend a try on each, and learns nothing without", async () => {
    await makeGame();
    const stranger = who("stranger");
    await assertFails(getDoc(doc(stranger, `ttMeet/${GAME}`)));
    await assertFails(getDoc(doc(stranger, "ttMeet/123456")));
    await assertSucceeds(spend(stranger, "stranger", "123456", 1));
    // Nothing there; and the one that is there wasn't paid for.
    await assertSucceeds(getDoc(doc(stranger, "ttMeet/123456")));
    await assertFails(getDoc(doc(stranger, `ttMeet/${GAME}`)));
    await assertFails(
      setDoc(doc(stranger, `ttMeet/${GAME}/seats/1`), knock("stranger"))
    );
  });

  it("can't tell a game is there from the way a seat is refused", async () => {
    await makeGame();
    const brother = await findGame();
    await assertSucceeds(
      setDoc(doc(brother, `ttMeet/${GAME}/seats/1`), knock("brother"))
    );
    const stranger = who("stranger");
    for (const path of [
      `ttMeet/${GAME}/seats/1`,
      `ttMeet/${GAME}/seats/2`,
      "ttMeet/123456/seats/1",
    ])
      await assertFails(getDoc(doc(stranger, path)));
  });

  it("has twenty tries, one at a time, and can't wind them back", async () => {
    const db = who("stranger");
    await assertFails(spend(db, "stranger", "123456", 0));
    await assertFails(spend(db, "stranger", "123456", -5));
    await assertFails(spend(db, "stranger", "123456", 2));
    for (let n = 1; n <= 20; n += 1)
      await assertSucceeds(spend(db, "stranger", "123456", n));
    await assertFails(spend(db, "stranger", "123457", 21));
    await assertFails(spend(db, "stranger", "123457", 20));
    await assertFails(spend(db, "stranger", "123457", 1));
    await assertFails(deleteDoc(doc(db, "ttTries/stranger")));
    await assertFails(getDoc(doc(db, "ttTries/stranger")));
  });

  it("can't look without the try being kept", async () => {
    await makeGame();
    const db = who("stranger");
    // In one go with something that fails, the try would be undone with it.
    const both = writeBatch(db);
    both.set(doc(db, "ttTries/stranger"), {
      game: GAME,
      isMaker: false,
      n: 1,
      expireAt: minutes(24 * 60),
    });
    both.set(doc(db, `ttMeet/${GAME}/seats/1`), knock("stranger"));
    await assertFails(both.commit());
  });

  it("can't use another's tries, old accounts or other kinds", async () => {
    await makeGame();
    await findGame();
    await assertFails(spend(who("stranger"), "brother", "123456", 2));
    await assertFails(spend(who("saved-up", 3), "saved-up", GAME, 1));
    await past("ttTries/saved-up", { game: GAME, isMaker: false, n: 1 });
    await assertFails(getDoc(doc(who("saved-up", 3), `ttMeet/${GAME}`)));
    await past("ttTries/mail", { game: GAME, isMaker: false, n: 1 });
    await assertFails(
      getDoc(doc(who("mail", 0, "password"), `ttMeet/${GAME}`))
    );
    await assertFails(getDoc(doc(nobody(), `ttMeet/${GAME}`)));
  });

  it("pays four for making one, so can't fill the place up", async () => {
    const db = who("stranger");
    await assertFails(spend(db, "stranger", "123456", 1, true));
    await assertSucceeds(spend(db, "stranger", "123456", 4, true));
    await assertSucceeds(setDoc(doc(db, "ttMeet/123456"), meeting("stranger")));
    await assertFails(setDoc(doc(db, "ttMeet/123457"), meeting("stranger")));
    // A look is not a make.
    await assertSucceeds(spend(db, "stranger", "123457", 5));
    await assertFails(setDoc(doc(db, "ttMeet/123457"), meeting("stranger")));
  });

  it("writes a try and nothing else there", async () => {
    const db = who("stranger");
    await assertFails(spend(db, "stranger", "123456", 1, false, { x: 1 }));
    // Nor one that would be cleared away while it still counts, or never.
    for (const expireAt of [minutes(0), minutes(170), minutes(49 * 60), "no"])
      await assertFails(
        spend(db, "stranger", "123456", 1, false, { expireAt })
      );
    for (const game of ["12345", "1234567", "12345a", "123450", "12/456", BACK])
      await assertFails(spend(db, "stranger", game, 1));
  });
});

describe("nobody lists anything", () => {
  it("not the players, not the admin", async () => {
    const maker = await makeGame();
    const brother = await findGame();
    await setDoc(doc(brother, `ttMeet/${GAME}/seats/1`), knock("brother"));
    for (const db of [
      maker,
      brother,
      who("stranger"),
      who(ADMIN_UID, 0, "password"),
      nobody(),
    ]) {
      await assertFails(getDocs(query(collection(db, "ttMeet"), limit(1))));
      await assertFails(getDocs(query(collection(db, "ttTries"), limit(1))));
      await assertFails(
        getDocs(query(collection(db, `ttMeet/${GAME}/seats`), limit(1)))
      );
      await assertFails(getDocs(query(collectionGroup(db, "seats"), limit(1))));
    }
  });
});

describe("a game waiting", () => {
  it("holds a key and nothing else, for ten minutes at most", async () => {
    const db = who("maker");
    await spend(db, "maker", GAME, 4, true);
    const at = doc(db, `ttMeet/${GAME}`);
    for (const patch of [
      { expireAt: minutes(11) },
      { expireAt: minutes(-1) },
      { expireAt: "soon" },
      { key: "short" },
      { key: "B".repeat(86) + "!" },
      { key: 5 },
      { host: "somebody" },
      { name: "a name" },
    ])
      await assertFails(setDoc(at, meeting("maker", patch)));
    await assertFails(setDoc(at, { host: "maker", key: KEY }));
    await assertSucceeds(setDoc(at, meeting("maker")));
  });

  it("is its maker's: nobody takes it over, changes or removes it", async () => {
    await makeGame();
    const thief = who("thief");
    await spend(thief, "thief", GAME, 4, true);
    const at = doc(thief, `ttMeet/${GAME}`);
    await assertFails(setDoc(at, meeting("thief")));
    await assertFails(updateDoc(at, { key: KEY2 }));
    await assertFails(deleteDoc(at));
    await assertFails(deleteDoc(doc(nobody(), `ttMeet/${GAME}`)));
  });

  it("is over after its time: not seen, not joined, free again", async () => {
    await past(`ttMeet/${GAME}`, meeting("maker", { expireAt: minutes(-1) }));
    const brother = await findGame();
    await assertFails(getDoc(doc(brother, `ttMeet/${GAME}`)));
    await assertFails(
      setDoc(doc(brother, `ttMeet/${GAME}/seats/1`), knock("brother"))
    );
    const next = who("next");
    await spend(next, "next", GAME, 4, true);
    await assertSucceeds(setDoc(doc(next, `ttMeet/${GAME}`), meeting("next")));
  });

  it("can't be joined when it isn't there", async () => {
    const brother = await findGame();
    await assertFails(
      setDoc(doc(brother, `ttMeet/${GAME}/seats/1`), knock("brother"))
    );
  });
});

describe("a seat at the door", () => {
  const seat = `ttMeet/${GAME}/seats/1`;
  async function bothThere() {
    const maker = await makeGame();
    const brother = await findGame();
    await assertSucceeds(setDoc(doc(brother, seat), knock("brother")));
    return { maker, brother };
  }

  it("is read by its two sides alone, even by one who knows the number", async () => {
    await bothThere();
    const other = await findGame("other");
    await assertFails(getDoc(doc(other, seat)));
    await assertFails(getDoc(doc(nobody(), seat)));
    await assertFails(getDoc(doc(who(ADMIN_UID, 0, "password"), seat)));
  });

  it("is never written over, by another or by its own", async () => {
    const { maker, brother } = await bothThere();
    const other = await findGame("other");
    await assertFails(setDoc(doc(other, seat), knock("other")));
    await assertFails(deleteDoc(doc(other, seat)));
    await assertFails(updateDoc(doc(other, seat), { answer: SEALED }));
    await assertFails(setDoc(doc(brother, seat), knock("brother")));
    await assertFails(updateDoc(doc(brother, seat), { answer: SEALED }));
    await assertFails(
      updateDoc(doc(brother, seat), { offer: "t".repeat(900) })
    );
    await assertFails(updateDoc(doc(maker, seat), { offer: "t".repeat(900) }));
    await assertFails(
      updateDoc(doc(maker, seat), { answer: SEALED, expireAt: minutes(1.9) })
    );
    await assertSucceeds(updateDoc(doc(maker, seat), { answer: SEALED }));
    // Once.
    await assertFails(updateDoc(doc(maker, seat), { answer: "t".repeat(900) }));
    // And there is room for the other.
    await assertSucceeds(
      setDoc(doc(other, `ttMeet/${GAME}/seats/2`), knock("other"))
    );
  });

  it("takes two sealed halves and nothing else, two minutes at most", async () => {
    await makeGame();
    const brother = await findGame();
    const at = doc(brother, seat);
    for (const patch of [
      { expireAt: minutes(3) },
      { expireAt: minutes(-1) },
      { guest: "other" },
      { host: "brother" },
      { key: "k" },
      { offer: "s" },
      { offer: "s".repeat(8001) },
      { offer: "v=0 o=- 192.168.1.7 " + SEALED },
      { offer: { ip: "192.168.1.7" } },
      { answer: SEALED },
      { name: "a name" },
    ])
      await assertFails(setDoc(at, knock("brother", patch)));
    await assertFails(
      setDoc(doc(brother, `ttMeet/${GAME}/seats/4`), knock("brother"))
    );
    await assertFails(
      setDoc(doc(brother, `ttMeet/${GAME}/seats/01`), knock("brother"))
    );
    await assertSucceeds(setDoc(at, knock("brother")));
  });

  it("is not for the maker to take", async () => {
    const maker = await makeGame();
    await spend(maker, "maker", GAME, 5);
    await assertFails(setDoc(doc(maker, seat), knock("maker")));
  });

  it("is shut and free again after its time", async () => {
    const maker = await makeGame();
    const brother = await findGame();
    await past(seat, knock("gone", { expireAt: minutes(-0.1) }));
    await assertFails(getDoc(doc(maker, seat)));
    await assertFails(getDoc(doc(who("gone"), seat)));
    await assertFails(updateDoc(doc(maker, seat), { answer: SEALED }));
    await assertSucceeds(setDoc(doc(brother, seat), knock("brother")));
  });

  it("is still cleared away after the game is gone", async () => {
    const { maker, brother } = await bothThere();
    await assertSucceeds(deleteDoc(doc(maker, `ttMeet/${GAME}`)));
    await assertSucceeds(deleteDoc(doc(brother, seat)));
  });
});
