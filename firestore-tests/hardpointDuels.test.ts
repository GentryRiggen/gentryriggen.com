import { createHash } from "node:crypto";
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
  orderBy,
  query,
  setDoc,
  startAfter,
  type Firestore,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  banDuelDeck,
  deleteDuelDeck,
  readDuelDecks,
} from "@/lib/firebase/adminBoard";
import { ADMIN_UID } from "@/lib/analytics/admin";
import { poolOf } from "@/lib/hardpoint/battle/cards";
import { FACTION_IDS } from "@/lib/hardpoint/battle/factions";
import { COMMANDER_IDS } from "@/lib/hardpoint/commander/commanders";
import { LEADER_DECKS, STARTER_BY_FACTION } from "@/lib/hardpoint/deck/presets";
import { CARD_TIERS } from "@/lib/hardpoint/deck/tiers";
import { CALLSIGNS } from "@/lib/hardpoint/duel/callsigns";
import {
  SPOTS,
  collectResults,
  deckIdOf,
  findFoes,
  leaveResult,
  shareDeck,
  sweepDecks,
  unshareDeck,
} from "@/lib/hardpoint/duel/client";
import { fieldsOf, isLookOf, stagesAt } from "@/lib/hardpoint/duel/deck";
import { HOUSE_PILOTS, houseFoe } from "@/lib/hardpoint/duel/house";
import { TEST_DECK } from "@/lib/hardpoint/duel/testing";
import { PRESTIGE_IDS } from "@/lib/hardpoint/seasons/prestige";
import { COLOUR_IDS } from "@/lib/hardpoint/tree/catalog";
import { WALKER_STAGES } from "@/lib/hardpoint/walker/stages";

const PROJECT_ID = "demo-gentryriggen";
const [HOST, PORT] = (
  process.env.FIRESTORE_EMULATOR_HOST ?? "127.0.0.1:8080"
).split(":");

const daysAgo = (n: number) =>
  new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);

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

const ALICE = "alice-uid";
const BOB = "bob-uid";
const EVE = "eve-uid";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const idOf = (uid: string) => sha(`hardpoint:${uid}`);
const today = () => new Date().toISOString().slice(0, 10);
const yesterday = () =>
  new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
const resultOf = (uid: string, deckId: string, day = today()) =>
  sha(`${uid}:${deckId}:${day}`);

const as = (uid: string, provider: "anonymous" | "password" = "anonymous") =>
  env
    .authenticatedContext(uid, { firebase: { sign_in_provider: provider } })
    .firestore();
const signedOut = () => env.unauthenticatedContext().firestore();
const admin = () => as(ADMIN_UID, "password");

type Fields = Record<string, unknown>;

/** A first write: what the client sends. */
const deck = (patch: Fields = {}): Fields => ({
  ...fieldsOf(TEST_DECK),
  spot: TEST_DECK.rank * SPOTS + 123_456,
  day: today(),
  edits: 1,
  ...patch,
});

/** `deck` at another rank, with a Walker and spot to match. */
const deckAt = (rank: number, patch: Fields = {}): Fields =>
  deck({ rank, spot: rank * SPOTS, stage: stagesAt(rank)[0], ...patch });

const mine = (uid: string) => doc(as(uid), `hpDecks/${idOf(uid)}`);

async function seed(path: string, data: Fields) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), path), data);
  });
}
const seedDeck = (uid: string, patch: Fields = {}) =>
  seed(`hpDecks/${idOf(uid)}`, deck(patch));
const exists = async (path: string) => {
  let found = false;
  await env.withSecurityRulesDisabled(async (ctx) => {
    found = (await getDoc(doc(ctx.firestore(), path))).exists();
  });
  return found;
};

describe("hpDecks: who may write", () => {
  it("lets a player share one deck, at the hash of their uid", async () => {
    await assertSucceeds(setDoc(mine(ALICE), deck()));
  });

  it("denies a signed-out visitor and other sign-ins", async () => {
    const path = `hpDecks/${idOf(ALICE)}`;
    await assertFails(setDoc(doc(signedOut(), path), deck()));
    await assertFails(setDoc(doc(as(ALICE, "password"), path), deck()));
    await assertFails(
      setDoc(doc(admin(), `hpDecks/${idOf(ADMIN_UID)}`), deck())
    );
  });

  it("denies a deck at anyone else's id, or at a made-up one", async () => {
    for (const id of [idOf(ALICE), EVE, sha(EVE), "x", idOf(EVE).toUpperCase()])
      await assertFails(setDoc(doc(as(EVE), `hpDecks/${id}`), deck()));
  });

  it("denies changing or deleting someone else's deck", async () => {
    await seedDeck(ALICE);
    const theirs = doc(as(EVE), `hpDecks/${idOf(ALICE)}`);
    await assertFails(setDoc(theirs, deck({ edits: 2 })));
    await assertFails(updateDoc(theirs, { callsign: 3, edits: 2 }));
    await assertFails(deleteDoc(theirs));
    await assertFails(deleteDoc(doc(signedOut(), `hpDecks/${idOf(ALICE)}`)));
  });

  it("lets any player clear away a stale deck, but not change it", async () => {
    const theirs = doc(as(EVE), `hpDecks/${idOf(ALICE)}`);
    for (const day of [today(), daysAgo(29), daysAgo(30)]) {
      await seedDeck(ALICE, { day });
      await assertFails(deleteDoc(theirs));
    }
    await seedDeck(ALICE, { day: daysAgo(31) });
    await assertFails(deleteDoc(doc(signedOut(), `hpDecks/${idOf(ALICE)}`)));
    await assertFails(
      deleteDoc(doc(as(EVE, "password"), `hpDecks/${idOf(ALICE)}`))
    );
    await assertFails(setDoc(theirs, deck()));
    await assertSucceeds(deleteDoc(theirs));
  });

  it("lets the owner delete it, even twice", async () => {
    await seedDeck(ALICE);
    await assertSucceeds(deleteDoc(mine(ALICE)));
    await assertSucceeds(deleteDoc(mine(ALICE)));
  });

  it("denies any document under a deck but a result", async () => {
    await seedDeck(ALICE);
    await assertFails(
      setDoc(doc(as(ALICE), `hpDecks/${idOf(ALICE)}/notes/hi`), { a: 1 })
    );
  });
});

describe("hpDecks: every legal value is accepted", () => {
  it("takes every faction's starter, house deck and leader deck", async () => {
    for (const [i, f] of FACTION_IDS.entries()) {
      const look = { paint: null, trim: null };
      const base = { ...TEST_DECK, ...look, faction: f };
      await assertSucceeds(
        setDoc(
          mine(`s${i}`),
          deck(fieldsOf({ ...base, cards: [...STARTER_BY_FACTION[f].cards] }))
        )
      );
      await assertSucceeds(
        setDoc(
          mine(`l${i}`),
          deckAt(5, {
            ...fieldsOf({ ...base, cards: [...LEADER_DECKS[f]] }),
            rank: 5,
            stage: "armed",
            clearance: 6,
          })
        )
      );
    }
    for (const [i, p] of HOUSE_PILOTS.entries()) {
      for (let rank = 0; rank <= 9; rank += 1) {
        await assertSucceeds(
          setDoc(
            mine(`h${i}-${rank}`),
            deckAt(rank, fieldsOf(houseFoe(p, rank)))
          )
        );
      }
    }
  });

  it("takes every card of every faction's pool", async () => {
    for (const f of FACTION_IDS) {
      const light = deckAt(9, {
        faction: f,
        paint: "none",
        clearance: 10,
        trophy: "none",
      });
      for (const [i, card] of poolOf(f).entries()) {
        // Nine pairs and two singles, the card among them.
        const others = poolOf(f).filter((c) => c !== card);
        const heavy = new Set([
          "cathedral",
          "allIn",
          "blackout",
          "orbitalLance",
        ]);
        // Light cards first: a pool's tier 2 cards no longer all fit the
        // C10 cap as pairs (0.88.0 added some).
        const plain = others
          .filter((c) => !heavy.has(c))
          .sort((x, y) => CARD_TIERS[x] - CARD_TIERS[y]);
        await assertSucceeds(
          setDoc(mine(`${f}-${i}`), {
            ...light,
            singles: [card, ...plain.slice(0, 3)],
            pairs: plain.slice(3, 11),
          })
        );
      }
    }
  });

  it("takes every paint, trim, trophy, stage and callsign there is", async () => {
    let n = 0;
    const ok = (patch: Fields, rank = 2) =>
      assertSucceeds(setDoc(mine(`v${n++}`), deckAt(rank, patch)));
    for (const f of FACTION_IDS) {
      const cards = fieldsOf({
        ...TEST_DECK,
        faction: f,
        paint: null,
        cards: [...STARTER_BY_FACTION[f].cards],
      });
      for (const id of [...COLOUR_IDS, ...PRESTIGE_IDS]) {
        if (isLookOf(id, f, "paint")) await ok({ ...cards, paint: id });
        if (isLookOf(id, f, "trim")) await ok({ ...cards, trim: id });
      }
    }
    for (const trophy of ["none", ...COMMANDER_IDS]) await ok({ trophy });
    for (const callsign of [0, CALLSIGNS.length - 1]) await ok({ callsign });
    for (let rank = 0; rank <= 9; rank += 1) {
      for (const stage of stagesAt(rank)) await ok({ stage }, rank);
      await ok({ spot: rank * SPOTS }, rank);
      await ok({ spot: (rank + 1) * SPOTS - 1 }, rank);
    }
  });
});

describe("hpDecks: nothing else is", () => {
  const bad: [string, Fields][] = [
    // Anything typed, or that says who it is.
    ["a typed name", { name: "Sam" }],
    ["a Walker's name", { walkerName: "Sam's robot" }],
    ["a uid", { uid: ALICE }],
    ["a time", { updatedAt: new Date() }],
    // The faction.
    ["an unknown faction", { faction: "pirates" }],
    ["no faction", { faction: null }],
    ["a faction that isn't the cards'", { faction: "quiet", paint: "none" }],
    // Numbers.
    ["a rank below 0", { rank: -1, spot: -1 }],
    ["a rank above 9", { rank: 10, spot: 10 * SPOTS, stage: "warlord" }],
    ["a rank that isn't whole", { rank: 2.5 }],
    ["a rank as text", { rank: "2" }],
    ["Clearance 0", { clearance: 0 }],
    ["Clearance 11", { clearance: 11, rank: 9 }],
    ["a Clearance past the rank's", { clearance: 6 }],
    ["a Clearance that isn't whole", { clearance: 2.5 }],
    ["a spot in another rank", { spot: 3 * SPOTS }],
    ["a spot below its rank", { spot: 2 * SPOTS - 1 }],
    ["a spot that isn't whole", { spot: 2 * SPOTS + 0.5 }],
    ["a spot that is NaN", { spot: NaN }],
    ["a callsign below 0", { callsign: -1 }],
    ["a callsign past the list", { callsign: CALLSIGNS.length }],
    ["a callsign as text", { callsign: "Sam" }],
    ["a callsign that isn't whole", { callsign: 1.5 }],
    ["edits that don't start at 1", { edits: 2 }],
    ["edits of 0", { edits: 0 }],
    ["edits as text", { edits: "1" }],
    ["edits that aren't an int", { edits: 1.5 }],
    ["yesterday", { day: yesterday() }],
    ["a day as anything else", { day: `${today()} 12:34` }],
    ["a day as a time", { day: new Date() }],
    // Looks.
    ["a wreck", { stage: "wreck" }],
    ["a stage behind the rank", { stage: "standing" }],
    ["an unknown stage", { stage: "golden" }],
    ["another faction's paint", { paint: "quiet-paint-bone" }],
    ["a trim as a paint", { paint: "brass-trim-gilt" }],
    ["a paint as a trim", { trim: "brass-paint-ivory" }],
    ["a typed paint", { paint: "my name is Sam" }],
    ["a banner as a trim", { trim: "brass-banner" }],
    ["an unknown trophy", { trophy: "sam" }],
    ["a missing look", { trophy: null }],
    // The deck: the test deck has 8 pairs and 4 singles.
    ["cards as text", { pairs: "bulwark" }],
    ["cards as a map", { pairs: { a: "bulwark" } }],
    ["an unknown card", { singles: ["artillery", "breacher", "flare", "sam"] }],
    ["a number for a card", { singles: ["artillery", "breacher", "flare", 7] }],
    [
      "a list in a list",
      { singles: ["artillery", "breacher", "flare", { a: ["x"] }] },
    ],
    [
      "another faction's card",
      { singles: ["artillery", "breacher", "flare", "scout"] },
    ],
    ["19 cards", { singles: ["artillery", "breacher", "flare"] }],
    [
      "21 cards",
      {
        singles: [
          "artillery",
          "breacher",
          "flare",
          "rangingShot",
          "holdTheLine",
        ],
      },
    ],
    ["no cards", { pairs: [], singles: [] }],
    [
      "the same pair twice (four copies)",
      {
        pairs: [
          "bulwark",
          "bulwark",
          "brawler",
          "mortar",
          "militia",
          "loader",
          "grudge",
          "barrage",
        ],
      },
    ],
    [
      "the same single twice",
      { singles: ["artillery", "artillery", "flare", "rangingShot"] },
    ],
    [
      "a pair and a single of one card (three copies)",
      { singles: ["bulwark", "breacher", "flare", "rangingShot"] },
    ],
    [
      "a tier 3 card at Clearance 2",
      { singles: ["cathedral", "breacher", "flare", "rangingShot"] },
    ],
    [
      "a tier 2 card over the cap",
      {
        // Two each of three tier 2 cards and one more is 8; C2 allows 7.
        pairs: [
          "brawler",
          "breacher",
          "grudge",
          "artillery",
          "militia",
          "loader",
          "barrage",
          "mortar",
        ],
        singles: ["bulwark", "fieldRepair", "flare", "rangingShot"],
      },
    ],
    [
      "a very long list",
      { singles: Array.from({ length: 5000 }, () => "flare") },
    ],
  ];

  it.each(bad)("denies %s", async (_what, patch) => {
    await assertFails(setDoc(mine(ALICE), deck(patch)));
  });

  it.each(Object.keys(deck()))("denies a deck without %s", async (key) => {
    const data = deck();
    delete data[key];
    await assertFails(setDoc(mine(ALICE), data));
  });
});

describe("hpDecks: changing it", () => {
  it("counts each write of a day and stops at 40", async () => {
    await assertSucceeds(setDoc(mine(ALICE), deck()));
    await assertSucceeds(setDoc(mine(ALICE), deck({ edits: 2, callsign: 1 })));
    for (const edits of [1, 2, 4, 0, -1, 1000])
      await assertFails(setDoc(mine(ALICE), deck({ edits })));
    await seedDeck(ALICE, { edits: 39 });
    await assertSucceeds(setDoc(mine(ALICE), deck({ edits: 40 })));
    await assertFails(setDoc(mine(ALICE), deck({ edits: 41 })));
    await assertFails(setDoc(mine(ALICE), deck({ edits: 1 })));
  });

  // Known, and no worse than a new account: App Check is the answer to it.
  it("can't stop an owner deleting and sharing again", async () => {
    await seedDeck(ALICE, { edits: 40 });
    await assertSucceeds(deleteDoc(mine(ALICE)));
    await assertSucceeds(setDoc(mine(ALICE), deck()));
  });

  it("starts the count again on a new day", async () => {
    await seedDeck(ALICE, { day: yesterday(), edits: 40 });
    await assertFails(setDoc(mine(ALICE), deck({ edits: 41 })));
    await assertSucceeds(setDoc(mine(ALICE), deck({ edits: 1 })));
  });

  it("checks an update as strictly as a create", async () => {
    await seedDeck(ALICE);
    const ref = mine(ALICE);
    await assertFails(updateDoc(ref, { edits: 2, name: "Sam" }));
    await assertFails(updateDoc(ref, { edits: 2, singles: ["flare"] }));
    await assertFails(updateDoc(ref, { edits: 2, rank: 3 }));
    await assertSucceeds(updateDoc(ref, { edits: 2, trophy: "none" }));
  });
});

describe("hpDecks: who may read", () => {
  beforeEach(async () => {
    await seedDeck(ALICE);
    await seedDeck(BOB);
  });

  it("lets anyone read one, signed in or not", async () => {
    await assertSucceeds(getDoc(doc(signedOut(), `hpDecks/${idOf(ALICE)}`)));
  });

  it("lists at most 10, with no offset", async () => {
    const all = collection(signedOut(), "hpDecks");
    await assertSucceeds(getDocs(query(all, orderBy("spot"), limit(10))));
    await assertFails(getDocs(query(all, orderBy("spot"), limit(11))));
    await assertFails(getDocs(all));
    await assertFails(getDocs(query(all, where("rank", "==", 2))));
  });

  it("holds nothing that says whose a deck is", async () => {
    const found = await getDocs(
      query(collection(signedOut(), "hpDecks"), limit(10))
    );
    const text = JSON.stringify(found.docs.map((d) => [d.id, d.data()]));
    expect(found.size).toBe(2);
    expect(text).not.toContain(ALICE);
    expect(text).not.toContain(BOB);
  });

  it("lets the admin list, delete and ban, as /admin does", async () => {
    const db = admin() as unknown as Firestore;
    const rows = await readDuelDecks(db);
    expect(rows.map((r) => r.id).sort()).toEqual(
      [idOf(ALICE), idOf(BOB)].sort()
    );
    await deleteDuelDeck(db, idOf(BOB));
    await banDuelDeck(db, idOf(ALICE));
    expect(await readDuelDecks(db)).toEqual([]);
    await assertSucceeds(setDoc(mine(BOB), deck()));
    await assertFails(setDoc(mine(ALICE), deck()));
    const theirs = as(EVE) as unknown as Firestore;
    await assertFails(readDuelDecks(theirs));
    await assertFails(deleteDuelDeck(theirs, idOf(BOB)));
    await assertFails(banDuelDeck(theirs, idOf(BOB)));
  });
});

describe("hpBans", () => {
  it("shuts a banned account out, but lets it clean up", async () => {
    await seed(`hpBans/${idOf(EVE)}`, { day: today() });
    await assertFails(setDoc(mine(EVE), deck()));
    await seedDeck(EVE);
    await seedDeck(ALICE);
    await assertFails(setDoc(mine(EVE), deck({ edits: 2 })));
    const id = idOf(ALICE);
    await assertFails(
      setDoc(doc(as(EVE), `hpDecks/${id}/results/${resultOf(EVE, id)}`), {
        held: true,
      })
    );
    await assertSucceeds(deleteDoc(mine(EVE)));
  });

  it("is the admin's alone", async () => {
    const path = `hpBans/${idOf(EVE)}`;
    await seed(path, { day: today() });
    for (const db of [as(EVE), signedOut(), as(ADMIN_UID)]) {
      await assertFails(getDoc(doc(db, path)));
      await assertFails(deleteDoc(doc(db, path)));
      await assertFails(setDoc(doc(db, `hpBans/${idOf(ALICE)}`), {}));
    }
  });
});

describe("results", () => {
  const A = idOf(ALICE);
  const at = (uid: string, deckId = A, day = today()) =>
    doc(as(uid), `hpDecks/${deckId}/results/${resultOf(uid, deckId, day)}`);

  beforeEach(async () => {
    await seedDeck(ALICE);
    await seedDeck(BOB);
  });

  it("takes one result a day from a player who shares a deck", async () => {
    await assertSucceeds(setDoc(at(BOB), { held: true }));
    await assertFails(setDoc(at(BOB), { held: true }));
    await assertFails(setDoc(at(BOB), { held: false }));
  });

  it("denies one from a player who doesn't share, or isn't signed in", async () => {
    await assertFails(setDoc(at(EVE), { held: true }));
    await assertFails(
      setDoc(doc(signedOut(), `hpDecks/${A}/results/${resultOf(BOB, A)}`), {
        held: true,
      })
    );
  });

  it("denies one for your own deck, or for a deck that isn't there", async () => {
    await assertFails(setDoc(at(ALICE), { held: true }));
    await assertFails(setDoc(at(BOB, idOf("nobody")), { held: true }));
  });

  it("denies any id but the fighter's own for today", async () => {
    await assertFails(setDoc(at(BOB, A, yesterday()), { held: true }));
    for (const id of ["1", BOB, resultOf(EVE, A), resultOf(BOB, idOf(BOB))])
      await assertFails(
        setDoc(doc(as(BOB), `hpDecks/${A}/results/${id}`), { held: true })
      );
  });

  it.each([
    ["nothing", {}],
    ["text", { held: "Sam was here" }],
    ["a number", { held: 1 }],
    ["who it was", { held: true, from: BOB }],
    ["a message", { held: true, note: "hi" }],
  ])("denies a result that holds %s", async (_what, data) => {
    await assertFails(setDoc(at(BOB), data));
  });

  it("is read and deleted by the deck's owner alone", async () => {
    await assertSucceeds(setDoc(at(BOB), { held: true }));
    const path = `hpDecks/${A}/results`;
    const id = resultOf(BOB, A);
    for (const db of [as(BOB), as(EVE), signedOut()]) {
      await assertFails(getDoc(doc(db, `${path}/${id}`)));
      await assertFails(getDocs(query(collection(db, path), limit(10))));
      await assertFails(deleteDoc(doc(db, `${path}/${id}`)));
    }
    await assertFails(getDocs(collection(as(ALICE), path)));
    await assertFails(getDocs(query(collection(as(ALICE), path), limit(101))));
    await assertFails(
      getDocs(query(collectionGroup(as(ALICE), "results"), limit(10)))
    );
    const found = await getDocs(query(collection(as(ALICE), path), limit(100)));
    expect(JSON.stringify(found.docs.map((d) => [d.id, d.data()]))).toBe(
      JSON.stringify([[id, { held: true }]])
    );
    await assertSucceeds(deleteDoc(doc(as(ALICE), `${path}/${id}`)));
  });

  it("can still be cleaned up by the owner once the deck is gone", async () => {
    await assertSucceeds(setDoc(at(BOB), { held: true }));
    await assertSucceeds(deleteDoc(mine(ALICE)));
    await assertSucceeds(
      deleteDoc(doc(as(ALICE), `hpDecks/${A}/results/${resultOf(BOB, A)}`))
    );
    await assertFails(setDoc(at(BOB), { held: true }));
  });
});

describe("an attacker reading everything", () => {
  it("can page through decks, which is all there is to see", async () => {
    for (let i = 0; i < 12; i += 1)
      await seedDeck(`p${i}`, { spot: 2 * SPOTS + i });
    const all = collection(signedOut(), "hpDecks");
    const first = await getDocs(query(all, orderBy("spot"), limit(10)));
    const next = await getDocs(
      query(
        all,
        orderBy("spot"),
        startAfter(first.docs[first.size - 1]),
        limit(10)
      )
    );
    expect(first.size + next.size).toBe(12);
  });
});

describe("the game's own client, through the rules", () => {
  /** An unsigned token the emulator accepts as an anonymous player's. */
  const tokenFor = (uid: string) => {
    const part = (o: object) =>
      Buffer.from(JSON.stringify(o)).toString("base64url");
    const now = Math.floor(Date.now() / 1000);
    return `${part({ alg: "none", typ: "JWT" })}.${part({
      iss: `https://securetoken.google.com/${PROJECT_ID}`,
      aud: PROJECT_ID,
      sub: uid,
      user_id: uid,
      iat: now,
      exp: now + 3600,
      firebase: { sign_in_provider: "anonymous", identities: {} },
    })}.`;
  };
  const deps = (uid: string | null) => ({
    config: {
      apiKey: "emulator",
      authDomain: "x",
      projectId: PROJECT_ID,
      appId: "x",
    },
    baseUrl: `http://${HOST}:${PORT}`,
    fetchImpl: fetch,
    getSession: async () => (uid ? { uid, idToken: tokenFor(uid) } : null),
    getAppCheckHeaders: async () => ({}),
  });

  const keep = () => true;

  it("shares, updates, meets, reports, collects and deletes", async () => {
    expect(await deckIdOf(ALICE)).toBe(idOf(ALICE));
    expect(await shareDeck(TEST_DECK, 5, null, keep, deps(ALICE))).toBe("ok");
    expect(
      await shareDeck({ ...TEST_DECK, callsign: 9 }, 5, null, keep, deps(ALICE))
    ).toBe("ok");
    expect(await shareDeck(TEST_DECK, 999_999, null, keep, deps(BOB))).toBe(
      "ok"
    );
    expect(await shareDeck(TEST_DECK, 5, null, keep, deps(null))).toBe("error");

    // From one rank below and above, wherever it starts, signed out.
    for (const rank of [1, 2, 3]) {
      for (const at of [0, 0.3, 0.99]) {
        const foes = (await findFoes(rank, () => at, deps(null)))?.foes;
        expect(foes?.map((f) => f.id).sort()).toEqual(
          [idOf(ALICE), idOf(BOB)].sort()
        );
        expect(foes?.find((f) => f.id === idOf(ALICE))).toEqual({
          ...TEST_DECK,
          callsign: 9,
          id: idOf(ALICE),
          cards: expect.arrayContaining(TEST_DECK.cards),
        });
      }
    }
    expect(await findFoes(4, () => 0, deps(null))).toEqual({
      foes: [],
      stale: [],
    });

    expect(await leaveResult(idOf(ALICE), true, deps(BOB))).toBe("ok");
    expect(await leaveResult(idOf(ALICE), true, deps(BOB))).not.toBe("ok");
    expect(await leaveResult(idOf(ALICE), true, deps(EVE))).toBe("refused");
    expect(await collectResults(deps(BOB))).toEqual({ held: 0, lost: 0 });
    expect(await collectResults(deps(ALICE))).toEqual({ held: 1, lost: 0 });
    expect(await collectResults(deps(ALICE))).toEqual({ held: 0, lost: 0 });

    expect(await leaveResult(idOf(BOB), false, deps(ALICE))).toBe("ok");
    expect(await unshareDeck(idOf(BOB), deps(BOB))).toBe("ok");
    expect(await exists(`hpDecks/${idOf(BOB)}`)).toBe(false);
    expect(
      await exists(`hpDecks/${idOf(BOB)}/results/${resultOf(ALICE, idOf(BOB))}`)
    ).toBe(false);
    expect(await unshareDeck(idOf(BOB), deps(BOB))).toBe("ok");
    expect(await exists(`hpDecks/${idOf(ALICE)}`)).toBe(true);
  });

  it("collects and deletes more results than one page holds", async () => {
    await seedDeck(ALICE);
    for (let i = 0; i < 130; i += 1)
      await seed(`hpDecks/${idOf(ALICE)}/results/${sha(`r${i}`)}`, {
        held: i % 2 === 0,
      });
    const page = await collectResults(deps(ALICE));
    expect((page?.held ?? 0) + (page?.lost ?? 0)).toBe(100);
    expect(await unshareDeck(idOf(ALICE), deps(ALICE))).toBe("ok");
    expect(await collectResults(deps(ALICE))).toEqual({ held: 0, lost: 0 });
  });

  it("goes by the server's day, whatever this device's clock says", async () => {
    const late = { ...deps(ALICE), now: () => Date.now() + 3 * 86_400_000 };
    expect(await shareDeck(TEST_DECK, 5, null, keep, late)).toBe("ok");
    expect(await shareDeck(TEST_DECK, 5, idOf(ALICE), keep, late)).toBe("ok");
  });

  it("sends nothing it couldn't remember, or that isn't its own", async () => {
    expect(await shareDeck(TEST_DECK, 5, null, () => false, deps(ALICE))).toBe(
      "error"
    );
    expect(await shareDeck(TEST_DECK, 5, idOf(BOB), keep, deps(ALICE))).toBe(
      "gone"
    );
    expect(await exists(`hpDecks/${idOf(ALICE)}`)).toBe(false);
    await seedDeck(BOB);
    expect(await unshareDeck(idOf(BOB), deps(ALICE))).toBe("gone");
    expect(await exists(`hpDecks/${idOf(BOB)}`)).toBe(true);
  });

  it("never offers a stale deck, and clears it away", async () => {
    await seedDeck(ALICE, { day: daysAgo(31) });
    await seedDeck(BOB, { day: daysAgo(30) });
    const found = await findFoes(2, () => 0, deps(null));
    expect(found?.foes.map((f) => f.id)).toEqual([idOf(BOB)]);
    expect(found?.stale).toEqual([idOf(ALICE)]);
    await sweepDecks([idOf(BOB), idOf(ALICE)], deps(EVE));
    expect(await exists(`hpDecks/${idOf(ALICE)}`)).toBe(false);
    expect(await exists(`hpDecks/${idOf(BOB)}`)).toBe(true);
  });

  it("is refused past the day's writes", async () => {
    await seedDeck(ALICE, { edits: 40 });
    expect(await shareDeck(TEST_DECK, 5, null, keep, deps(ALICE))).toBe(
      "refused"
    );
  });

  it("drops whatever isn't a legal deck, and keeps the rest", async () => {
    await seedDeck(ALICE);
    await seedDeck("odd-1", { faction: "pirates", spot: 2 * SPOTS + 1 });
    await seedDeck("odd-2", { singles: ["sam"], spot: 2 * SPOTS + 2 });
    await seedDeck("odd-3", { pairs: 12, spot: 2 * SPOTS + 3 });
    await seedDeck("odd-4", { callsign: 1e9, spot: 2 * SPOTS + 4 });
    await seed(`hpDecks/${idOf("odd-5")}`, { spot: 2 * SPOTS + 5 });
    await seed("hpDecks/not-a-hash", deck({ spot: 2 * SPOTS + 6 }));
    const foes = (await findFoes(2, () => 0, deps(null)))?.foes;
    expect(foes?.map((f) => f.id)).toEqual([idOf(ALICE)]);
  });
});

it("knows every stage the game has", () => {
  expect(stagesAt(0)).toEqual(WALKER_STAGES.slice(1));
});
