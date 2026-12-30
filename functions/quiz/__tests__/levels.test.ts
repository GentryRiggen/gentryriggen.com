import type { ParentKid } from "@/lib/quiz/api";
import type { GrownBoat, KidBoat } from "@/lib/quiz/boat/view";
import { QUESTIONS } from "@/lib/quiz/curriculum";
import type { Level, SkillId } from "@/lib/quiz/types";
import type { KidDoc, RoundDoc, StoredItem } from "../src/db";
import { home, KID, levelsAt, newBench, newItem } from "./support";

const t = newBench();

const ZONE = "America/Denver";
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

type Done = "knew" | "learned" | "not_yet" | "needs_parent";

const idsOf = (skill: SkillId, grade = 1) =>
  QUESTIONS.filter(
    (one) => one.skill === skill && Math.ceil(one.level / 2) === grade
  ).map(({ id }) => id);

const kid = async () => (await home.kids.doc(KID).get()).data()!;
const change = (fields: Partial<KidDoc>) => home.kids.doc(KID).update(fields);
const level = async (skill: SkillId = "main-idea") =>
  (await kid()).levels[skill];

/** A round that waits, played just now. */
async function waiting(
  results: [id: string, result: Done][],
  more: Partial<RoundDoc> = {}
) {
  const items = results.map(([id, result]) =>
    newItem(id, { stage: { at: "done", result }, isRedo: false })
  );
  const ref = home.rounds.doc();
  await ref.set({
    kidId: KID,
    status: "waiting",
    items,
    playing: items.map((_, place) => place),
    go: 0,
    turn: items.length,
    lessons: 0,
    feedback: null,
    lead: null,
    asked: null,
    pending: null,
    changed: {},
    concerns: [],
    listens: [],
    seenFlags: [],
    createdAt: t.bench.time,
    sentAt: t.bench.time,
    approvedAt: null,
    ...more,
  });
  return ref.id;
}

const send = async (id: string, then: object, results: object = {}) =>
  t.bench.parent("POST", `/parent/rounds/${id}/review`, {
    turn: (await home.rounds.doc(id).get()).data()!.turn,
    results,
    seenFlags: [],
    then,
  });
const approve = async (id: string, results?: object) => {
  const { status } = await send(id, { approve: true }, results);
  expect(status).toBeLessThan(300);
};

/** The next evening's round, approved an hour later. */
async function evening(...results: [string, Done][]) {
  t.bench.pass(DAY - HOUR);
  const id = await waiting(results);
  t.bench.pass(HOUR);
  await approve(id);
  return id;
}

const [A, B] = idsOf("main-idea");
const patch = (levels: Partial<Record<SkillId, Level | null>>) =>
  t.bench.parent("PATCH", `/parent/kids/${KID}`, { levels });

/** Home is known, and the first approval with these rules is behind them. */
async function begin(at: Level = 1) {
  await home.doc.set({ zone: ZONE }, { merge: true });
  await change({ levels: levelsAt(at) });
  await evening([A, "learned"]);
}

describe("a level that moves by itself", () => {
  it("counts from the first approval on, and never what was before it", async () => {
    await home.doc.set({ zone: ZONE }, { merge: true });
    const before = [await waiting([[A, "knew"]])];
    t.bench.pass(DAY);
    before.push(await waiting([[B, "knew"]]));
    t.bench.pass(DAY);
    before.push(await waiting([[A, "knew"]]));
    expect((await kid()).paces).toBeUndefined();
    for (const id of before) await approve(id);
    expect(await level()).toBe(1);
    expect((await kid()).moves).toEqual([]);
    await evening([A, "knew"]);
    expect(await level()).toBe(1);
    await evening([B, "knew"]);
    expect(await level()).toBe(2);
    expect((await kid()).moves).toEqual([
      {
        skill: "main-idea",
        from: 1,
        to: 2,
        at: t.bench.time,
        by: "rule",
        days: ["2030-01-18", "2030-01-19"],
      },
    ]);
  });

  it("moves once, however often the round is approved", async () => {
    await begin();
    await evening([A, "knew"]);
    t.bench.pass(DAY);
    const id = await waiting([[B, "knew"]]);
    const all = await Promise.all([1, 2, 3].map(() => approve(id)));
    expect(all).toHaveLength(3);
    await approve(id);
    expect(await level()).toBe(2);
    expect((await kid()).moves).toHaveLength(1);
    // Nor for a result they would change afterwards.
    const late = await send(id, { approve: true }, { [B]: "not_yet" });
    expect(late.status).toBe(409);
    expect((await kid()).moves).toHaveLength(1);
  });

  it("goes by the grown-up's result", async () => {
    await begin();
    await evening([A, "knew"]);
    t.bench.pass(DAY);
    await approve(await waiting([[B, "knew"]]), { [B]: "learned" });
    expect(await level()).toBe(1);
    t.bench.pass(DAY);
    await approve(await waiting([[B, "needs_parent"]]), { [B]: "knew" });
    expect(await level()).toBe(1);
    t.bench.pass(DAY);
    await approve(await waiting([[A, "not_yet"]]), { [A]: "knew" });
    expect(await level()).toBe(2);
  });

  it("does nothing when a round is sent back, and then counts it once", async () => {
    await begin();
    await evening([A, "knew"]);
    const before = await kid();
    t.bench.pass(DAY);
    const id = await waiting([[B, "not_yet"]]);
    expect((await send(id, { redo: [B] })).status).toBeLessThan(300);
    expect((await kid()).paces).toEqual(before.paces);
    // They have another go, and it waits again.
    const { items } = (await home.rounds.doc(id).get()).data()!;
    const again: StoredItem[] = items.map((item) => ({
      ...item,
      stage: { at: "done", result: "learned" },
    }));
    await home.rounds.doc(id).update({
      status: "waiting",
      items: again,
      sentAt: t.bench.time,
    });
    await approve(id);
    const { went } = (await kid()).paces!["main-idea"]!;
    expect(went.filter(({ roundId }) => roundId === id)).toHaveLength(1);
    expect(await level()).toBe(1);
  });

  it("stays where it is when a round is deleted, and isn't counted twice", async () => {
    await begin();
    const first = await evening([A, "knew"]);
    await t.bench.parent("DELETE", `/parent/rounds/${first}`);
    const second = await evening([B, "knew"]);
    expect(await level()).toBe(2);
    const before = await kid();
    await t.bench.parent("DELETE", `/parent/rounds/${second}`);
    expect(await kid()).toEqual(before);
  });

  it("goes down in the same quiet way, and nothing tells the child", async () => {
    await begin(4);
    const [one, two] = idsOf("science", 2);
    await evening([one, "not_yet"]);
    await evening([two, "not_yet"]);
    expect(await level("science")).toBe(3);
    const { body } = await t.bench.ipad("GET", `/kids/${KID}/boat`);
    expect((body as KidBoat).up).toBeUndefined();
    expect(JSON.stringify(body)).not.toMatch(/level|down|moves|"from"/);
  });

  it("tells the child of one that went up, until their next round", async () => {
    await begin();
    await evening([A, "knew"]);
    await evening([B, "knew"]);
    const up = async () =>
      ((await t.bench.ipad("GET", `/kids/${KID}/boat`)).body as KidBoat).up;
    expect(await up()).toBe("main-idea");
    t.bench.pass(HOUR);
    await t.bench.ipad("POST", `/kids/${KID}/round`);
    expect(await up()).toBeUndefined();
  });

  it("leaves a set's questions out of it", async () => {
    await begin();
    const own = {
      set: { id: "lighthouse000001", title: "Lighthouses" },
    } as StoredItem["own"];
    const before = (await kid()).paces;
    t.bench.pass(DAY);
    const id = await waiting([[A, "knew"]]);
    const { items } = (await home.rounds.doc(id).get()).data()!;
    await home.rounds.doc(id).update({
      items: items.map((item) => ({ ...item, skill: null, own })),
    });
    await approve(id);
    expect((await kid()).paces).toEqual(before);
  });

  it("waits until an iPad has said where home is", async () => {
    await evening([A, "knew"]);
    await evening([B, "knew"]);
    await evening([A, "knew"]);
    expect(await level()).toBe(1);
    expect((await kid()).paces).toBeUndefined();
    await t.bench.ipad("GET", `/kids/${KID}/boat?zone=${ZONE}`);
    await evening([A, "learned"]);
    expect((await kid()).paces).toBeDefined();
  });

  it("goes by the day at home, and not in Greenwich", async () => {
    await begin();
    // Six in the evening there, and then half past eight: two days here.
    t.bench.pass(DAY + 13 * HOUR);
    const early = await waiting([[A, "knew"]]);
    t.bench.pass(2.5 * HOUR);
    const late = await waiting([[B, "knew"]]);
    await approve(early);
    await approve(late);
    expect(await level()).toBe(1);
  });
});

describe("a level a grown-up sets", () => {
  it("wins, and what was counted is over", async () => {
    await begin();
    await evening([A, "knew"]);
    expect((await patch({ "main-idea": 3 })).status).toBeLessThan(300);
    const { paces, moves, levels } = await kid();
    expect(levels["main-idea"]).toBe(3);
    expect(paces!["main-idea"]).toMatchObject({
      went: [],
      since: t.bench.time,
      setAt: t.bench.time,
    });
    expect(moves!.map(({ from, to, by }) => [from, to, by])).toEqual([
      [1, 3, "grown_up"],
    ]);
    // It isn't changed by what else is saved about them.
    await t.bench.parent("PATCH", `/parent/kids/${KID}`, { name: "Marigold" });
    expect((await kid()).paces).toEqual(paces);
  });

  it("doesn't let a round from before it move it again", async () => {
    await begin();
    await evening([A, "knew"]);
    t.bench.pass(DAY);
    const waits = await waiting([[B, "knew"]]);
    await patch({ "main-idea": 2 });
    await patch({ "main-idea": 1 });
    await approve(waits);
    expect(await level()).toBe(1);
  });

  it("puts back one that moved, and tells the page of both", async () => {
    await begin();
    await evening([A, "knew"]);
    await evening([B, "knew"]);
    await patch({ "main-idea": 1 });
    expect(await level()).toBe(1);
    const { body } = await t.bench.parent("GET", "/parent/kids");
    const [{ moves }] = body.kids as ParentKid[];
    expect(moves!.map(({ from, to, by }) => [from, to, by])).toEqual([
      [1, 2, "rule"],
      [2, 1, "grown_up"],
    ]);
  });

  it("never moves one that is left out", async () => {
    await begin();
    await patch({ "main-idea": null });
    await evening([A, "knew"]);
    await evening([B, "knew"]);
    expect(await level()).toBeNull();
  });

  it("counts a new child's from the day they are added", async () => {
    const fields = { name: "Marigold", color: "pink", levels: levelsAt(2) };
    const { body } = await t.bench.parent("POST", "/parent/kids", fields);
    const added = (await home.kids.doc(body.id).get()).data()!;
    expect(added.paces!["main-idea"]).toMatchObject({
      since: t.bench.time,
      setAt: t.bench.time,
    });
  });
});

describe("a skill that rests", () => {
  const answered = { answers: 9, since: 0, went: [], isSettling: false };
  const pace = { ...answered, setAt: null, awakeUntil: null };
  /** Main idea is two levels ahead of the rest of reading. */
  async function ahead() {
    const levels = { ...levelsAt(1), "main-idea": 3 as Level };
    const paces = Object.fromEntries(
      Object.keys(levels).map((id) => [id, pace])
    );
    await change({ levels, paces });
  }
  const boat = async (): Promise<KidBoat> =>
    (await t.bench.ipad("GET", `/kids/${KID}/boat`)).body;
  const grown = async (): Promise<GrownBoat> =>
    (await t.bench.parent("GET", `/parent/kids/${KID}/boat`)).body;
  const wake = (skill: string) =>
    t.bench.ipad("POST", `/kids/${KID}/wake`, { skill });

  it("isn't asked anything new about, and says so on both sides", async () => {
    await ahead();
    expect((await boat()).rooms["main-idea"].isResting).toBe(true);
    expect((await grown()).skills["main-idea"].nap).toEqual({ is: "resting" });
    const ids = new Set(idsOf("main-idea", 2));
    for (let n = 0; n < 10; n += 1) {
      await change({ roundId: null });
      const { body } = await t.bench.ipad("POST", `/kids/${KID}/round`);
      const { items } = (await home.rounds.doc(body.round.id).get()).data()!;
      expect(items.some(({ questionId }) => ids.has(questionId))).toBe(false);
      const deal = await t.bench.parent("POST", "/parent/try/deal", {
        kidId: KID,
        not: [],
      });
      const { questionIds } = deal.body as { questionIds: string[] };
      expect(questionIds.some((id) => ids.has(id))).toBe(false);
    }
  });

  it("is woken by the child for two weeks, and put to rest by the grown-up", async () => {
    await ahead();
    expect((await wake("main-idea")).status).toBeLessThan(300);
    const until = t.bench.time + 14 * DAY;
    expect((await boat()).rooms["main-idea"].isResting).toBeUndefined();
    expect((await grown()).skills["main-idea"].nap).toEqual({
      is: "awake",
      until,
    });
    // Twice is once, and doesn't make it longer.
    t.bench.pass(DAY);
    await wake("main-idea");
    expect((await grown()).skills["main-idea"].nap).toMatchObject({ until });
    const nap = (isAwake: boolean) =>
      t.bench.parent("POST", `/parent/kids/${KID}/wake`, {
        skill: "main-idea",
        isAwake,
      });
    expect((await nap(false)).status).toBeLessThan(300);
    expect((await boat()).rooms["main-idea"].isResting).toBe(true);
    await nap(true);
    expect((await boat()).rooms["main-idea"].isResting).toBeUndefined();
    t.bench.pass(14 * DAY);
    expect((await boat()).rooms["main-idea"].isResting).toBe(true);
  });

  it("lets an iPad wake one, and do nothing else with it", async () => {
    await ahead();
    await change({ levels: { ...(await kid()).levels, science: null } });
    const before = await kid();
    for (const [body, status] of [
      [{}, 400],
      [{ skill: "juggling" }, 400],
      [{ skill: "main-idea", isAwake: false }, 400],
      [{ skill: "main-idea", level: 6 }, 400],
      [{ skill: "science" }, 400],
      // It doesn't rest, so there is nothing to do.
      [{ skill: "vocabulary" }, 200],
    ] as const) {
      const reply = await t.bench.ipad("POST", `/kids/${KID}/wake`, body);
      expect(Math.floor(reply.status / 100) * 100).toBe(status);
    }
    expect(await kid()).toEqual(before);
    const nobody = await t.bench.ipad("POST", "/kids/nobody-0001/wake", {
      skill: "main-idea",
    });
    expect(nobody.status).toBe(404);
  });
});

describe("asking for one", () => {
  const ask = (skill: string) =>
    t.bench.ipad("POST", `/kids/${KID}/ask`, { skill });
  const start = async () => {
    const { body } = await t.bench.ipad("POST", `/kids/${KID}/round`);
    return (await home.rounds.doc(body.round.id).get()).data()!.items;
  };

  it("brings one in the next round, and then it is over", async () => {
    await ask("science");
    expect((await ask("time-money")).status).toBeLessThan(300);
    const boat = async (): Promise<KidBoat> =>
      (await t.bench.ipad("GET", `/kids/${KID}/boat`)).body;
    const { rooms, next } = await boat();
    expect(next).toBe("time-money");
    expect(rooms["time-money"].isAsked).toBe(true);
    // One at a time.
    expect(rooms.science.isAsked).toBeUndefined();
    expect(rooms.science.mayAsk).toBe(true);
    const skills = (await start()).map(({ skill }) => skill);
    expect(skills).toHaveLength(5);
    expect(skills.filter((one) => one === "time-money")).toHaveLength(1);
    expect((await kid()).askNext).toBeNull();
  });

  it("says no to what can't come", async () => {
    await change({ levels: { ...levelsAt(1), science: null } });
    expect((await ask("science")).status).toBe(400);
    const empty = await ask("multiply-divide");
    expect([empty.status, empty.body]).toEqual([
      409,
      { error: "no_questions" },
    ]);
    expect((await ask("juggling")).status).toBe(400);
    expect((await kid()).askNext).toBeUndefined();
  });

  it("is forgotten when the grown-up leaves it out", async () => {
    await ask("science");
    await patch({ science: null });
    expect((await kid()).askNext).toBeNull();
  });
});
