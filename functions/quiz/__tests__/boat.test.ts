import type { GrownBoat, KidBoat } from "@/lib/quiz/boat/view";
import { pageOf, questionById, QUESTIONS, SKILLS } from "@/lib/quiz/curriculum";
import type { SkillId } from "@/lib/quiz/types";
import type { AnswerDoc, RoundDoc, StoredItem } from "../src/db";
import { dbCounts } from "./counts";
import { home, KID, levelsAt, newBench, newItem } from "./support";

const t = newBench();

const A = "main-idea-1-001";
const B = "main-idea-1-002";
const SUM = "add-subtract-1-001";
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
/** Noon in Denver, which is seven hours behind. */
const NOON = Date.UTC(2030, 0, 1, 19);
const on = (day: number, hour = 12) =>
  NOON + (day - 1) * DAY + (hour - 12) * HOUR;
const ZONE = "America/Denver";

type Done = "knew" | "learned" | "not_yet" | "needs_parent";
const done = (
  id: string,
  result: Done,
  change: Partial<StoredItem> = {}
): StoredItem =>
  newItem(id, { stage: { at: "done", result }, isRedo: false, ...change });

async function round(
  items: StoredItem[],
  createdAt: number,
  change: Partial<RoundDoc> = {}
) {
  const sentAt = createdAt + 10 * 60 * 1000;
  const ref = home.rounds.doc();
  await ref.set({
    kidId: KID,
    status: "approved",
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
    createdAt,
    sentAt,
    approvedAt: sentAt + HOUR,
    ...change,
  });
  return ref.id;
}

const answered = (
  roundId: string,
  questionId: string,
  at: number,
  go = 0,
  stage = "ask"
) =>
  home.answers.add({
    roundId,
    kidId: KID,
    questionId,
    stage,
    go,
    at,
    words: "a secret they told",
  } as unknown as AnswerDoc);

const seen = (questionId: string, result: Done, at: number, dueAt: number) =>
  home
    .seen(KID)
    .doc(questionId)
    .set({ questionId, result, wording: 0, at, dueAt });

const theirs = async (zone = ZONE): Promise<KidBoat> =>
  (await t.bench.ipad("GET", `/kids/${KID}/boat?zone=${zone}`)).body;
const grown = async (zone = ZONE): Promise<GrownBoat> =>
  (await t.bench.parent("GET", `/parent/kids/${KID}/boat?zone=${zone}`)).body;
const mainIdea = async () => (await theirs()).rooms["main-idea"];

it("shows a child who has just come an empty boat", async () => {
  const { rooms, next } = await theirs();
  expect(Object.values(rooms)).toHaveLength(14);
  expect(Object.values(rooms).every(({ ink }) => ink === "none")).toBe(true);
  expect(next).toBe("word-reading");
});

it("never says that a room is next when nothing about it can be asked", async () => {
  const has = new Set(
    QUESTIONS.filter(({ level }) => level <= 2).map(({ skill }) => skill)
  );
  const all = Object.keys(SKILLS) as SkillId[];
  for (const focus of all) {
    await home.kids.doc(KID).update({ levels: levelsAt(1), focus: [focus] });
    const { next } = await theirs();
    expect(next === focus).toBe(has.has(focus));
    expect((await grown()).skills[focus].isEmpty).toBe(!has.has(focus));
  }
});

it("knows nobody who isn't there", async () => {
  for (const id of ["nobody-00000001", "deleted-0000001"]) {
    if (id.startsWith("deleted")) {
      const kid = (await home.kids.doc(KID).get()).data()!;
      await home.kids.doc(id).set({ ...kid, isDeleting: true });
    }
    const iPad = await t.bench.ipad("GET", `/kids/${id}/boat`);
    expect([iPad.status, iPad.body]).toEqual([404, { error: "no_kid" }]);
    const parent = await t.bench.parent("GET", `/parent/kids/${id}/boat`);
    expect(parent.status).toBe(404);
  }
});

describe("the rounds they played before there was a boat", () => {
  it("count, on the days they were played", async () => {
    await round([done(A, "not_yet"), done(SUM, "knew")], on(1));
    await round([done(A, "learned")], on(3));
    await round([done(B, "knew")], on(5));
    const { rooms } = await theirs();
    expect(rooms["main-idea"]).toMatchObject({
      ink: "full",
      then: { about: pageOf(A)!.about, day: "2030-01-01" },
      now: { about: pageOf(A)!.about, day: "2030-01-03" },
    });
    expect(rooms["add-subtract"]).toMatchObject({
      ink: "line",
      rightOn: "2030-01-01",
    });
  });

  it("go by what the grown-up made of them", async () => {
    await round([done(A, "needs_parent")], on(1), { changed: { [A]: "knew" } });
    await round([done(A, "knew")], on(2), { changed: { [A]: "not_yet" } });
    expect((await mainIdea()).ink).toBe("line");
  });

  it("make a day the day it is at home, and not in Greenwich", async () => {
    // Afternoon and evening of one day: Greenwich has two.
    await round([done(A, "knew")], on(1, 15));
    await round([done(B, "knew")], on(1, 19));
    expect((await mainIdea()).ink).toBe("line");
    // Evening and the next morning.
    await round([done(B, "knew")], on(2, 8));
    expect((await mainIdea()).ink).toBe("full");
  });

  it("only make a room asked until they are approved", async () => {
    const items = [done(A, "knew"), newItem(SUM)];
    await round(items, on(1), { status: "waiting", approvedAt: null });
    await round([done(A, "knew")], on(2), { status: "redo" });
    const { rooms } = await theirs();
    expect(rooms["main-idea"]).toEqual({
      mayAsk: true,
      path: expect.any(Array),
      ink: "line",
      isTold: false,
      more: 0,
    });
    expect(rooms["add-subtract"].ink).toBe("none");
    expect((await grown()).skills["main-idea"].got).toEqual({
      is: "not_asked",
    });
  });

  it("are left alone, and so is everything else that is kept", async () => {
    await round([done(A, "knew")], on(1));
    const all = async () =>
      JSON.stringify(
        await Promise.all(
          [home.rounds, home.kids, home.answers, home.past(KID)].map(
            async (ref) =>
              (await ref.get()).docs.map((doc) => [doc.id, doc.data()])
          )
        )
      );
    const before = await all();
    await theirs();
    await grown();
    expect(await all()).toBe(before);
  });
});

describe("a round that took more than a day, or was sent back", () => {
  it("goes by when each question was answered", async () => {
    const id = await round([done(A, "knew"), done(B, "knew")], on(1), {
      sentAt: on(3),
    });
    await answered(id, A, on(1));
    await answered(id, B, on(3));
    expect((await grown()).skills["main-idea"]).toMatchObject({
      got: { is: "yes", day: "2030-01-01" },
      still: { is: "yes", day: "2030-01-03" },
    });
  });

  it("knows what stumped them the first time, and not what was turned down", async () => {
    const again = done(A, "learned", {
      isRedo: true,
      earlier: [{ result: "not_yet", changedTo: null }],
    });
    // It was right, they were told to do it again, and it went wrong.
    const worse = done(SUM, "not_yet", {
      isRedo: true,
      earlier: [{ result: "knew", changedTo: null }],
    });
    const id = await round([again, worse, done(B, "knew")], on(1), {
      go: 1,
      sentAt: on(4),
    });
    await answered(id, A, on(1));
    await answered(id, A, on(4), 1);
    await answered(id, SUM, on(1));
    await answered(id, SUM, on(4), 1);
    await answered(id, B, on(1));
    const { rooms } = await theirs();
    expect(rooms["main-idea"]).toMatchObject({
      // B was right on the 1st, for all that it was sent on the 4th.
      ink: "full",
      then: { day: "2030-01-01" },
      now: { day: "2030-01-04" },
    });
    expect(rooms["add-subtract"]).toEqual({
      mayAsk: true,
      path: expect.any(Array),
      ink: "line",
      isTold: false,
      more: 0,
      then: {
        about: pageOf(SUM)!.about,
        doodle: pageOf(SUM)!.doodle,
        day: "2030-01-04",
      },
    });
  });

  it("leaves out a day that nobody knows", async () => {
    await round([done(A, "knew")], on(1), { sentAt: on(3) });
    await round([done(B, "knew")], on(5));
    const { ink } = await mainIdea();
    expect(ink).toBe("line");
    const id = await round([done(B, "learned")], on(6), { go: 1 });
    // Two goes, and only one of them is written down as a result.
    await answered(id, B, on(6));
    await answered(id, B, on(7), 1);
    expect((await grown()).skills["main-idea"]).toMatchObject({
      got: { is: "yes", day: "2030-01-05" },
      still: { is: "not_asked" },
    });
  });
});

it("inks in nothing from a set, which is no skill's", async () => {
  const own = {
    set: { id: "lighthouse000001", title: "Lighthouses" },
  } as StoredItem["own"];
  const before = { boat: await theirs(), grown: await grown() };
  const ofSet = (result: Done) =>
    done("set-lighthouse000001-1", result, { skill: null, own });
  const first = await round([ofSet("knew")], on(1));
  await round([ofSet("knew")], on(3));
  await round([ofSet("not_yet")], on(4), { go: 1 });
  await seen("set-lighthouse000001-1", "not_yet", on(4), on(5));
  expect(await theirs()).toEqual(before.boat);
  expect(await grown()).toEqual(before.grown);
  // Nor is anything kept of one that is deleted.
  await t.bench.parent("DELETE", `/parent/rounds/${first}`);
  expect((await home.past(KID).get()).size).toBe(0);
  expect(await theirs()).toEqual(before.boat);
});

describe("checking Dunno's work", () => {
  it("brings the bubble at once, and nothing else does", async () => {
    const finale = { questionId: A, at: "done" as const };
    const waiting = { status: "waiting" as const, approvedAt: null };
    await round([done(A, "knew")], on(1), {
      ...waiting,
      finale: { ...finale, result: "spotted" },
    });
    expect((await mainIdea()).isTold).toBe(false);
    expect((await grown()).skills["main-idea"].told).toEqual({ is: "not_yet" });
    await round([done(A, "knew")], on(2), {
      ...waiting,
      finale: { ...finale, result: "explained" },
    });
    expect(await mainIdea()).toMatchObject({
      ink: "line",
      isTold: true,
      told: { about: pageOf(A)!.about, day: "2030-01-02" },
    });
  });
});

describe("ink never comes off", () => {
  it("not when the rounds it is from are deleted", async () => {
    const first = await round([done(A, "not_yet")], on(1));
    const second = await round([done(A, "knew")], on(2));
    const third = await round([done(B, "knew")], on(3), {
      finale: { questionId: B, at: "done", result: "explained" },
    });
    for (const [id, question, day] of [
      [first, A, 1],
      [second, A, 2],
      [third, B, 3],
    ] as const) {
      await answered(id, question, on(day));
    }
    await answered(third, B, on(3), 0, "teach-1");
    await seen(A, "knew", on(2) + 10 * 60 * 1000, on(23));
    const before = [await theirs(), await grown()];
    expect(before[0]).toMatchObject({
      rooms: { "main-idea": { ink: "full", isTold: true } },
    });
    for (const id of [first, second, third]) {
      await t.bench.parent("DELETE", `/parent/rounds/${id}`);
    }
    expect(await dbCounts()).toMatchObject({ rounds: 0, answers: 0 });
    expect([await theirs(), await grown()]).toEqual(before);
    // What is kept has no word of theirs in it.
    const kept = (await home.past(KID).get()).docs.map((doc) => doc.data());
    expect(kept).toHaveLength(3);
    expect(JSON.stringify(kept)).not.toContain("secret");
    await t.bench.parent("DELETE", `/parent/kids/${KID}`);
    expect((await home.past(KID).get()).size).toBe(0);
  });

  it("not on a journey: home stays where the first iPad was", async () => {
    await round([done(A, "knew")], on(1, 19));
    await round([done(B, "knew")], on(2, 8));
    expect((await mainIdea()).ink).toBe("full");
    // In Tokyo both were on the second.
    const { rooms } = await theirs("Asia/Tokyo");
    expect(rooms["main-idea"].ink).toBe("full");
    expect((await home.doc.get()).data()).toMatchObject({ zone: ZONE });
  });

  it("nor is home where the grown-up is, or nowhere", async () => {
    await grown("Asia/Tokyo");
    await theirs("Not/AZone");
    expect((await home.doc.get()).data()?.zone).toBeUndefined();
    await theirs();
    expect((await home.doc.get()).data()?.zone).toBe(ZONE);
  });
});

it("knows of a round deleted before there was a boat, but not the day", async () => {
  await seen(A, "knew", on(1), on(22));
  await seen(B, "knew", on(4), on(25));
  expect(await mainIdea()).toMatchObject({ ink: "line" });
  expect((await grown()).skills["main-idea"]).toMatchObject({
    got: { is: "yes" },
    still: { is: "not_asked" },
  });
  expect((await grown()).skills["main-idea"].got).not.toHaveProperty("day");
});

describe("the way through a room", () => {
  it("has what they can do, what is next and where it goes", async () => {
    await round([done(A, "knew")], on(1));
    await round([done(B, "learned"), done(SUM, "not_yet")], on(2));
    const { rooms, fresh } = await theirs();
    expect(rooms["main-idea"].path).toEqual([
      {
        can: "Say what a little story is about",
        is: "done",
        day: "2030-01-02",
      },
      { can: "Pick a good name for a story", is: "next" },
      { can: "Pick what a whole story is about", is: "later" },
      { can: "Spot a sentence that doesn't belong", is: "far" },
    ]);
    expect(rooms["add-subtract"].path![0]).toEqual({
      can: "Tell how many more make 10",
      is: "next",
    });
    // The newest round had nothing in it that they couldn't do before.
    expect(fresh).toBeUndefined();
  });

  it("tells of what is new once a grown-up has approved it, and not before", async () => {
    await round([done(A, "knew")], on(1));
    await round([done(SUM, "knew")], on(2), {
      status: "waiting",
      approvedAt: null,
    });
    expect((await theirs()).fresh).toEqual([
      "Say what a little story is about",
    ]);
    await round([done("science-1-002", "knew")], on(3));
    expect((await theirs()).fresh).toEqual(["Explain how a shadow is made"]);
  });
});

describe("what an iPad is told", () => {
  it("is only this child's, with no level and no result", async () => {
    const other = "kid-two-00000002";
    const kid = (await home.kids.doc(KID).get()).data()!;
    await home.kids.doc(other).set({ ...kid, name: "Marigold" });
    await round([done(SUM, "knew")], on(1), { kidId: other });
    await round([done(SUM, "knew")], on(2), { kidId: other });
    await round([done(A, "not_yet")], on(1));
    const boat = await theirs();
    expect(boat.rooms["add-subtract"].ink).toBe("none");
    expect(Object.keys(boat).sort()).toEqual(["next", "rooms"]);
    const sheets = ["then", "now", "told"];
    const may = ["mayAsk", "isAsked", "isResting"];
    const known = ["ink", "isTold", "more", "rightOn", "path"];
    known.push(...sheets, ...may);
    const inSheet = ["about", "doodle", "day", "page"];
    for (const room of Object.values(boat.rooms)) {
      expect(known).toEqual(expect.arrayContaining(Object.keys(room)));
      for (const sheet of [room.then, room.now, room.told]) {
        expect(inSheet).toEqual(
          expect.arrayContaining(Object.keys(sheet ?? {}))
        );
      }
    }
    expect(JSON.stringify(boat)).not.toMatch(
      /knew|learned|not_yet|level|Marigold/
    );
  });

  it("holds no answer to a question that may come up", async () => {
    await round([done(A, "not_yet")], on(1));
    await round([done(A, "knew")], on(2));
    await round([done(SUM, "learned")], on(2));
    const page = async (skill: "main-idea" | "add-subtract") =>
      (await theirs()).rooms[skill].now?.page;
    t.bench.time = on(5);
    await seen(A, "knew", on(2), on(23));
    await seen(SUM, "learned", on(2), on(6));
    // Known, and not back for weeks. The other was only learned.
    expect(await page("main-idea")).toBe(pageOf(A)!.page);
    expect(await page("add-subtract")).toBeUndefined();
    // Somebody else's question is being asked, and then this one.
    const open = await round([newItem(A)], on(5), {
      status: "open",
      sentAt: null,
      approvedAt: null,
    });
    expect(await page("main-idea")).toBeUndefined();
    await home.rounds.doc(open).delete();
    t.bench.time = on(24);
    expect(await page("main-idea")).toBeUndefined();
    const { answer } = questionById(A)!;
    expect(JSON.stringify(await theirs())).not.toContain(answer);
  });
});

it("goes by the answers of any number of rounds", async () => {
  // More than Firestore looks for at once, and each of them needs its answers.
  for (let day = 1; day <= 32; day += 1) {
    const id = await round([done(A, "knew")], on(day), { sentAt: on(day + 1) });
    await answered(id, A, on(day));
  }
  expect((await grown()).skills["main-idea"].got).toEqual({
    is: "yes",
    day: "2030-01-01",
  });
});
