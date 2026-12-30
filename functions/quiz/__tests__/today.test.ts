import type { ParentRound, RoundView } from "@/lib/quiz/api";
import { pageOf } from "@/lib/quiz/curriculum";
import { home, KID, levelsAt, newBench, wav } from "./support";

// What the grown-up's front page shows, the note they send, and what a child is
// working on.

const t = newBench();

const NUMBER = "add-subtract-1-001"; // 3
const STARS = "science-2-001";
const NEWS = "places-people-1-001";
const READ = "word-reading-1-001";
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

const read = async (id: string): Promise<ParentRound> =>
  (await t.bench.parent("GET", `/parent/rounds/${id}`)).body.round;
const listed = async (): Promise<ParentRound> =>
  (await t.bench.parent("GET", "/parent/rounds")).body.rounds[0];

const judged = (verdict: "right" | "wrong", tellGrownUp = false) =>
  t.bench.judge.mockResolvedValue({ verdict, reason: "", tellGrownUp });

/** Said out loud, and heard as these words. */
async function say(round: RoundView, words: string): Promise<RoundView> {
  t.bench.transcribe.mockResolvedValueOnce(words);
  return t.bench.ok(t.bench.answer(round, wav(1)));
}

const heardId = async (id: string, words: string) =>
  (await read(id)).answers.find((one) => one.words === words)!.id;

const send = async (id: string, then: object, results: object = {}) =>
  t.bench.parent("POST", `/parent/rounds/${id}/review`, {
    turn: (await read(id)).turn,
    results,
    seenFlags: [],
    then,
  });

describe("their best explaining", () => {
  it("is the longest that was said out loud and right", async () => {
    judged("right");
    let round = await t.bench.openRound([NEWS, STARS, NUMBER]);
    round = await say(round, "they sent some letters");
    const long = "because the big sun is so very bright up there";
    round = await say(round, long);
    round = await say(round, "it is three because I counted them all up now");
    expect(round.status).toBe("waiting");
    const best = {
      answerId: await heardId(round.id, long),
      about: pageOf(STARS)!.about,
    };
    expect((await listed()).best).toEqual(best);
    expect((await read(round.id)).best).toEqual(best);
    // Its recording is gone by then, so there is nothing to play.
    t.bench.pass(31 * DAY);
    expect((await listed()).best).toBeNull();
  });

  it.each([
    ["typed", async (round: RoundView) => t.bench.answer(round, "it is hot")],
    [
      "wrong",
      async (round: RoundView) => {
        judged("wrong");
        await say(round, "it went to bed for a sleep");
      },
    ],
    [
      "with a worry in it",
      async (round: RoundView) => {
        judged("right", true);
        await say(round, "too bright and somebody hurt me");
      },
    ],
    [
      "not kept",
      async (round: RoundView) => {
        t.bench.clips.save = async () => {
          throw new Error("the bucket is away");
        };
        await say(round, "it is hidden by all of the light");
      },
    ],
    [
      "the same over and over",
      async (round: RoundView) =>
        void (await say(round, "the big sun, ".repeat(8))),
    ],
  ])("is never one that was %s", async (_, play) => {
    judged("right");
    const round = await t.bench.openRound([STARS]);
    await play(round);
    expect((await read(round.id)).answers).toHaveLength(1);
    expect((await read(round.id)).best).toBeNull();
  });

  it("is dropped when that question is sent back", async () => {
    judged("right");
    let round = await t.bench.openRound([STARS, NEWS]);
    round = await say(round, "the sun is so bright it hides them");
    round = await say(round, "a letter");
    await send(round.id, { redo: [NEWS] });
    expect((await read(round.id)).best).not.toBeNull();
    await say(await t.bench.view(), "in a letter");
    await send(round.id, { redo: [STARS] });
    expect((await read(round.id)).best).toBeNull();
  });
});

describe("a round on the front page", () => {
  it("says what each question is about, and how long it took", async () => {
    let round = await t.bench.openRound([STARS, NUMBER], { firstAt: null });
    judged("right");
    round = await t.bench.ok(t.bench.answer(round, "too bright"));
    expect((await read(round.id)).tookMs).toBeNull();
    t.bench.pass(9 * MINUTE);
    round = await t.bench.ok(t.bench.answer(round, "3"));
    const { items, tookMs, turn } = await listed();
    const { about, page } = pageOf(STARS)!;
    expect(items[0]).toMatchObject({ about, page });
    expect(items[0]).not.toHaveProperty("doodle");
    expect([tookMs, turn]).toEqual([9 * MINUTE, round.turn]);
    // From one go to the next is no time anybody played.
    t.bench.pass(DAY);
    await send(round.id, { redo: [NUMBER] });
    await t.bench.ok(t.bench.answer(await t.bench.view(), "3"));
    expect((await listed()).tookMs).toBeNull();
  });

  it("times a round that is started the real way", async () => {
    const { body } = await t.bench.ipad("POST", `/kids/${KID}/round`);
    await t.bench.play(body.round, "right");
    t.bench.pass(MINUTE);
    await t.bench.play(await t.bench.view(), "right");
    expect((await read(body.round.id)).tookMs).toBe(MINUTE);
  });

  it("counts a question with two things to do once", async () => {
    let round = await t.bench.openRound([READ, STARS, NUMBER]);
    round = await t.bench.ok(t.bench.answer(round, { noMic: true }));
    judged("right", true);
    round = await t.bench.ok(t.bench.answer(round, "bright and I am sad"));
    round = await t.bench.ok(t.bench.answer(round, "3"));
    expect(await listed()).toMatchObject({ toCheck: 2, concerns: 1 });
    // A worry at the very question that is still to decide.
    const ref = home.rounds.doc(round.id);
    const [worry] = (await ref.get()).data()!.concerns;
    await ref.update({ concernsAt: { [worry]: READ } });
    expect((await listed()).toCheck).toBe(1);
    await ref.update({ concernsAt: {} });
    expect((await listed()).toCheck).toBeNull();
    await t.bench.parent("POST", `/parent/rounds/${round.id}/seen`, {
      seenFlags: [worry],
    });
    expect((await listed()).toCheck).toBe(1);
  });
});

describe("a note", () => {
  const NOTE = "I heard you. Great explaining!";
  const waiting = async () => {
    const start = await t.bench.openRound([NUMBER]);
    return t.bench.ok(t.bench.answer(start, "3"));
  };
  const onIpad = async () =>
    (await t.bench.ipad("GET", `/kids/${KID}/round`)).body;

  it("reaches the child, stays until a new round, and isn't logged", async () => {
    const round = await waiting();
    expect(await onIpad()).not.toHaveProperty("cheer");
    const { status } = await send(round.id, {
      approve: true,
      cheer: `  I heard you. \n Great\u2028explaining! `,
    });
    expect(status).toBe(200);
    expect((await read(round.id)).cheer).toBe(NOTE);
    // However often they open it.
    for (let i = 0; i < 2; i += 1) {
      const { cheer, round: shown } = await onIpad();
      expect(cheer).toEqual({ text: NOTE });
      expect(shown.status).toBe("approved");
    }
    expect((await home.kids.doc(KID).get()).data()!.cheer).toEqual({
      text: NOTE,
      at: t.bench.time,
    });
    await t.bench.ipad("POST", `/kids/${KID}/round`);
    expect(await onIpad()).not.toHaveProperty("cheer");
    expect(t.logged()).not.toMatch(/explaining/);
    expect(JSON.stringify(t.bench.judge.mock.calls)).not.toMatch(/explaining/);
  });

  it("goes with another go too, and a newer one takes its place", async () => {
    const round = await waiting();
    await send(round.id, { redo: [NUMBER], cheer: "Nearly!" });
    expect(await onIpad()).toMatchObject({
      round: { status: "redo" },
      cheer: { text: "Nearly!" },
    });
    await t.bench.ok(t.bench.answer(await t.bench.view(), "3"));
    // Going on with it isn't a new round, and saying nothing takes nothing back.
    await send(round.id, { approve: true });
    expect((await onIpad()).cheer).toEqual({ text: "Nearly!" });
    expect((await read(round.id)).cheer).toBeNull();
  });

  it("is written once, however often it is sent", async () => {
    const round = await waiting();
    const yes = { approve: true, cheer: NOTE };
    expect((await send(round.id, yes)).status).toBe(200);
    await t.bench.ipad("POST", `/kids/${KID}/round`);
    expect((await send(round.id, yes)).status).toBe(200);
    expect(await onIpad()).not.toHaveProperty("cheer");
    // Another one didn't go, and they are told so.
    for (const then of [
      { approve: true },
      { approve: true, cheer: "Something else" },
    ]) {
      const { status, body } = await send(round.id, then);
      expect([status, body.error]).toEqual([409, "not_waiting"]);
    }
  });

  it("is a line of 140 letters at most, in whole letters", async () => {
    const round = await waiting();
    for (const cheer of ["", " \n ", "a".repeat(141), 5]) {
      const { status } = await send(round.id, { approve: true, cheer });
      expect(status).toBe(400);
    }
    const cheer = ` ${"a".repeat(139)}\ud83d `;
    expect((await send(round.id, { approve: true, cheer })).status).toBe(200);
    expect((await onIpad()).cheer.text).toBe(`${"a".repeat(139)}\ufffd`);
  });
});

describe("what a child is working on", () => {
  const change = (fields: object) =>
    t.bench.parent("PATCH", `/parent/kids/${KID}`, fields);
  const kid = async () =>
    (await t.bench.parent("GET", "/parent/kids")).body.kids[0];

  it("is three skills at most, each of them asked", async () => {
    expect((await kid()).focus).toEqual([]);
    const three = ["science", "main-idea", "time-money"];
    expect((await change({ focus: three })).status).toBe(200);
    expect((await kid()).focus).toEqual(three);
    for (const focus of [
      [...three, "fractions"],
      ["science", "science"],
      ["juggling"],
      "science",
    ]) {
      expect((await change({ focus })).status).toBe(400);
    }
    // Left out from now on, so no longer worked on. The others stay.
    await change({ levels: { "main-idea": null } });
    expect((await kid()).focus).toEqual(["science", "time-money"]);
    expect((await change({ focus: ["main-idea"] })).status).toBe(400);
    const both = { focus: ["main-idea"], levels: { "main-idea": 2 } };
    expect((await change(both)).status).toBe(200);
    await change({ color: "pink" });
    expect((await kid()).focus).toEqual(["main-idea"]);
    expect(JSON.stringify(await t.bench.ipad("GET", "/kids"))).not.toMatch(
      /focus|main-idea/
    );
  });

  it("comes first in a round, and in one they try", async () => {
    await home.kids
      .doc(KID)
      .update({ levels: levelsAt(1), focus: ["time-money"] });
    const { body } = await t.bench.ipad("POST", `/kids/${KID}/round`);
    const { items } = (await home.rounds.doc(body.round.id).get()).data()!;
    const skills = items.map(({ skill }) => skill);
    expect(skills.filter((skill) => skill === "time-money")).toHaveLength(2);
    const { body: dealt } = await t.bench.parent("POST", "/parent/try/deal", {
      kidId: KID,
      not: [],
    });
    expect(
      dealt.questionIds.filter((id: string) => id.startsWith("time-money"))
    ).toHaveLength(2);
  });
});
