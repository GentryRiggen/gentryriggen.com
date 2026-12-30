import type { AnswerRecord, RoundView } from "@/lib/quiz/api";
import { questionById } from "@/lib/quiz/curriculum";
import { dbCounts } from "./counts";
import { home, KID, levelsAt, NAME, newBench, newItem, wav } from "./support";

const t = newBench();

const NUMBER = "add-subtract-1-001"; // 3
const OPEN = "science-2-001";
const READ = "word-reading-1-001";
const TAP = "word-reading-1-002";
const CLOCKS = "time-money-1-001";

const records = async (round: RoundView): Promise<AnswerRecord[]> =>
  (await t.bench.parent("GET", `/parent/rounds/${round.id}`)).body.round
    .answers;

/** A promise that waits to be told. */
function gate<T>() {
  let open!: (value: T) => void;
  const opened = new Promise<T>((resolve) => (open = resolve));
  return { open, opened };
}
const until = async (isTrue: () => boolean | Promise<boolean>) => {
  while (!(await isTrue())) await new Promise((r) => setTimeout(r, 10));
};

describe("a round", () => {
  it("is played to the end, and then waits while they play on", async () => {
    const start = await t.bench.ipad("POST", `/kids/${KID}/round`);
    let round: RoundView = start.body.round;
    expect(round).toMatchObject({
      status: "open",
      total: 5,
      index: 0,
      turn: 0,
    });
    const again = await t.bench.ipad("POST", `/kids/${KID}/round`);
    expect(again.body.round).toEqual(round);
    let turns = 0;
    while (round.status === "open") {
      expect(await t.bench.view()).toEqual(round);
      const how = (["right", "wrong", { dontKnow: true }] as const)[turns % 3];
      const next = await t.bench.play(round, how);
      expect(next.turn).toBe(round.turn + 1);
      expect(next.lead).toBeTruthy();
      round = next;
      turns += 1;
    }
    expect(round).toMatchObject({ status: "waiting", index: 5, ask: null });
    expect(await dbCounts()).toMatchObject({ answers: turns, seen: 0 });
    const more = await t.bench.ipad("POST", `/kids/${KID}/round`);
    expect(more.body.round).toMatchObject({ status: "open", turn: 0 });
    expect(more.body.round.id).not.toBe(round.id);
  });

  it("is one round when two iPads ask at the same moment", async () => {
    const ask = () => t.bench.ipad("POST", `/kids/${KID}/round`);
    const [one, other] = await Promise.all([ask(), ask()]);
    expect(one.body.round).toEqual(other.body.round);
    expect((await dbCounts()).rounds).toBe(1);
  });

  it("isn't there for a child with nothing to be asked", async () => {
    await home.kids.doc(KID).update({ levels: levelsAt(null) });
    const { status, body } = await t.bench.ipad("POST", `/kids/${KID}/round`);
    expect([status, body.error]).toEqual([409, "no_questions"]);
    expect(await t.bench.view()).toBeNull();
  });

  it("never shows an iPad what it mustn't have", async () => {
    // Everything a view may hold. Anything new has to be thought about here.
    const VIEW =
      "id status total index turn ask feedback lead readPassageToThem canType offerTyping";
    const ASK =
      "say otherWay passage picture choices quietChoices isReadAloud isTap";
    for (const id of [NUMBER, OPEN, READ, TAP, CLOCKS]) {
      let round = await t.bench.openRound([id]);
      const question = questionById(id)!;
      while (round.ask) {
        expect(VIEW.split(" ")).toEqual(
          expect.arrayContaining(Object.keys(round))
        );
        expect(ASK.split(" ")).toEqual(
          expect.arrayContaining(Object.keys(round.ask))
        );
        const text = JSON.stringify(round);
        for (const word of [
          "accept",
          "mustInclude",
          "commonMistakes",
          "samples",
          "expected",
          "answer",
          "reason",
          "sum",
          "targets",
          "verdict",
        ]) {
          expect(text).not.toContain(`"${word}"`);
        }
        if (round.turn === 0) expect(text).not.toContain(question.answer);
        round = await t.bench.play(round, "wrong");
      }
    }
  });
});

describe("tapped questions", () => {
  it("come mixed, the same each time, with ids that say nothing", async () => {
    const orders = new Set<string>();
    for (let i = 0; i < 6; i += 1) {
      const round = await t.bench.openRound([TAP]);
      expect(await t.bench.view()).toEqual(round);
      const labels = questionById(TAP)!.choices!.map((c) => c.label);
      const shown = round.ask!.choices!.map((c) =>
        "label" in c ? c.label : ""
      );
      expect(shown.slice().sort()).toEqual(labels.slice().sort());
      expect(round.ask!.choices!.map((c) => c.id)).toEqual(
        labels.map((_, i) => String(i))
      );
      expect(round.ask).toMatchObject({ isTap: true, quietChoices: true });
      orders.add(shown.join());
    }
    expect(orders.size).toBeGreaterThan(1);
  });

  it("send a picture without what it shows", async () => {
    const round = await t.bench.openRound([CLOCKS]);
    for (const choice of round.ask!.choices!) {
      expect(Object.keys(choice)).toEqual(["id", "picture"]);
    }
    expect(JSON.stringify(round)).not.toContain("3:00");
  });

  it("are judged with nothing heard and nobody asked", async () => {
    const first = await t.bench.openRound([TAP]);
    const second = await t.bench.play(first, "right");
    expect(second).toMatchObject({ feedback: "prove", index: 0 });
    const last = await t.bench.play(second, "right");
    expect(last).toMatchObject({ feedback: "yes", status: "waiting" });
    expect(t.bench.transcribe).not.toHaveBeenCalled();
    expect(t.bench.judge).not.toHaveBeenCalled();
    const [record] = await records(last);
    expect(record).toMatchObject({
      answeredBy: "tapped",
      tapped: "ship",
      words: null,
      verdict: "right",
      decidedBy: "code",
      clip: "none",
      thinkMs: 1500,
    });
    // The parent sees the choices as they were shown, words and all.
    expect(record.shown.choices!.map(({ id }) => id)).toEqual(
      first.ask!.choices!.map(({ id }) => id)
    );
    expect(record.shown.choices!.map(({ label }) => label)).toContain("ship");
  });

  it.each([
    { tapped: "9" },
    { tapped: "ship" },
    { typed: "ship" },
    { noMic: true },
    wav(1),
  ])("refuse %p, and take nothing for it", async (given) => {
    const round = await t.bench.openRound([TAP]);
    const { status, body } = await t.bench.answer(round, given);
    expect([status, body]).toEqual([400, { error: "wrong_kind", round }]);
    expect((await dbCounts()).answers).toBe(0);
    expect(t.bench.clips.files.size).toBe(0);
  });
});

describe("spoken questions", () => {
  it("are heard, judged by code first, and kept exactly as heard", async () => {
    t.bench.transcribe.mockResolvedValue(" Um, THREE seats. ");
    const round = await t.bench.openRound([NUMBER, OPEN]);
    const next = await t.bench.ok(t.bench.answer(round, wav(2)));
    expect(next).toMatchObject({ index: 1, turn: 1 });
    const [record] = await records(next);
    expect(record.words).toBe(" Um, THREE seats. ");
    expect(record).toMatchObject({ clipMs: 2000, clip: "here", go: 0 });
    expect(record.hearMs).toEqual(expect.any(Number));
    expect(t.bench.clips.files.size).toBe(1);
  });

  it("go to Claude when code can't tell, with the names to take out", async () => {
    t.bench.transcribe.mockResolvedValue("it is bright up there");
    t.bench.judge.mockResolvedValue({
      verdict: "close",
      reason: "Nearly there",
      tellGrownUp: true,
    });
    const round = await t.bench.openRound([OPEN]);
    const next = await t.bench.ok(
      t.bench.answer(round, wav(1), { query: "&wording=1&thinkMs=" })
    );
    const [ask, words, names] = t.bench.judge.mock.calls[0];
    expect(ask.say).toBe(questionById(OPEN)!.otherWay);
    expect([words, names]).toEqual(["it is bright up there", [NAME]]);
    expect(next.feedback).toBe("hint");
    expect(next.lead).toContain(questionById(OPEN)!.hint);
    // Never the reason, nor that a grown-up is told.
    expect(JSON.stringify(next)).not.toContain("Nearly there");
    const [record] = await records(next);
    expect(record).toMatchObject({
      decidedBy: "claude",
      reason: "Nearly there",
      isFlagged: true,
      thinkMs: null,
      shown: { say: questionById(OPEN)!.otherWay },
    });
  });

  it("can be typed, and say so", async () => {
    const round = await t.bench.openRound([NUMBER]);
    expect(round).toMatchObject({ canType: true, offerTyping: false });
    const next = await t.bench.ok(t.bench.answer(round, "3"));
    expect(t.bench.transcribe).not.toHaveBeenCalled();
    expect((await records(next))[0]).toMatchObject({
      answeredBy: "typed",
      words: "3",
      clip: "none",
      clipMs: null,
    });
  });

  it("offer typing after one that couldn't be made out, then go to the parent", async () => {
    t.bench.transcribe.mockResolvedValue("mumble");
    t.bench.judge.mockResolvedValue({
      verdict: "unclear",
      reason: "",
      tellGrownUp: false,
    });
    let round = await t.bench.openRound([NUMBER]);
    round = await t.bench.ok(t.bench.answer(round, wav(1)));
    expect(round).toMatchObject({ feedback: "say_again", offerTyping: true });
    round = await t.bench.ok(t.bench.answer(round, wav(1)));
    expect(round).toMatchObject({ feedback: "move_on", status: "waiting" });
    expect((await records(round)).map((r) => r.isFlagged)).toEqual([
      false,
      true,
    ]);
  });

  it("read aloud can't be typed, and with no microphone go to the parent", async () => {
    const round = await t.bench.openRound([READ, NUMBER]);
    expect(round).toMatchObject({ canType: false, offerTyping: false });
    const typed = await t.bench.answer(round, "A fish can shop on a ship.");
    expect([typed.status, typed.body.error]).toEqual([400, "wrong_kind"]);
    const next = await t.bench.ok(t.bench.answer(round, { noMic: true }));
    expect(next).toMatchObject({ index: 1, feedback: "move_on" });
    expect((await records(next))[0].answeredBy).toBe("no_mic");
  });

  it("read aloud keep how many words were heard", async () => {
    const round = await t.bench.openRound([READ]);
    const next = await t.bench.play(round, "right");
    const [record] = await records(next);
    expect(record.reading!.matched).toBe(record.reading!.total);
    expect(record.shown.isReadAloud).toBe(true);
  });

  it("read the passage to them in the lesson, and say so to the parent", async () => {
    const round = await t.bench.openRound([READ]);
    expect(round.readPassageToThem).toBe(false);
    const lesson = await t.bench.play(round, { dontKnow: true });
    expect(lesson).toMatchObject({
      feedback: "lesson",
      readPassageToThem: true,
    });
    expect(lesson.lead).toContain(questionById(READ)!.lesson.open);
    const after = await t.bench.play(lesson, "right");
    const read = (await records(after)).map((r) => r.shown.wasPassageRead);
    expect(read).toEqual([false, true]);
  });
});

describe("a right answer", () => {
  const LONG = "places-people-6-001";
  const first = (id: string) =>
    questionById(id)!.answer.match(/^.*?\.(?= |$)/)![0];

  it("hears why, in a sentence, on the question itself", async () => {
    const round = await t.bench.openRound([NUMBER, OPEN]);
    const next = await t.bench.ok(t.bench.answer(round, "3"));
    expect(next.lead).toMatch(/^(Yes|That's right|You got it)/);
    expect(next.lead).toContain(` ${first(NUMBER)}`);
    // After its hint too.
    const hint = await t.bench.play(next, "wrong");
    const last = await t.bench.play(hint, "right");
    expect(last.lead).toContain(` ${first(OPEN)}`);
  });

  it("hears only a short one", async () => {
    expect(first(LONG).split(" ").length).toBeGreaterThan(16);
    const next = await t.bench.play(await t.bench.openRound([LONG]), "right");
    expect(next).toMatchObject({ feedback: "yes" });
    expect(next.lead).toMatch(/^[^.]{1,20}$/);
  });

  it.each([
    ["a reading", READ, { at: "ask", tries: 0 }],
    ["a proof", TAP, { at: "prove" }],
    ["a lesson's step", NUMBER, { at: "lesson", step: 0, tries: 0 }],
    ["a check", NUMBER, { at: "check", pass: 0 }],
  ] as const)("hears no reason for %s", async (_, id, stage) => {
    const items = [newItem(id, { stage })];
    const round = await t.bench.openRound([id], { items });
    const next = await t.bench.play(round, "right");
    expect(next.feedback).toBe("yes");
    expect(next.lead).toMatch(/^[^.]{1,20}$/);
  });
});

describe("a lesson", () => {
  it("is all of it for I don't know, and one check", async () => {
    let round = await t.bench.openRound([NUMBER, OPEN]);
    const { lesson, checks, answer } = questionById(NUMBER)!;
    round = await t.bench.play(round, { dontKnow: true });
    for (const { ask, answer: why } of lesson.steps) {
      expect(round.ask!.say).toBe(ask.say);
      round = await t.bench.play(round, "wrong");
      expect(round).toMatchObject({ feedback: "step_answer", index: 0 });
      expect(round.lead).toContain(why);
    }
    expect(round.ask!.say).toBe(checks[0].say);
    round = await t.bench.play(round, "wrong");
    expect(round).toMatchObject({ feedback: "answer", index: 1 });
    expect(round.lead).toContain(answer);
  });

  it("is the last step for a miss, and the check of their wording", async () => {
    let round = await t.bench.openRound([NUMBER], {
      items: [newItem(NUMBER, { wording: 1 })],
    });
    const { lesson, checks } = questionById(NUMBER)!;
    round = await t.bench.play(round, "wrong");
    round = await t.bench.play(round, "wrong");
    expect(round).toMatchObject({ feedback: "lesson" });
    expect(round.ask!.say).toBe(lesson.steps[2].ask.say);
    round = await t.bench.play(round, "right");
    expect(round.ask!.say).toBe(checks[1].say);
    round = await t.bench.play(round, "right");
    expect(round.status).toBe("waiting");
    const { body } = await t.bench.parent("GET", `/parent/rounds/${round.id}`);
    expect(body.round.items).toMatchObject([{ result: "learned" }]);
  });
});

describe("one answer counts once", () => {
  it("sent twice, one after the other", async () => {
    const round = await t.bench.openRound([OPEN, NUMBER]);
    t.bench.transcribe.mockResolvedValue("it is bright up there");
    const clientId = "the-same-client-id";
    const one = await t.bench.answer(round, wav(1), { clientId });
    const two = await t.bench.answer(round, wav(1), { clientId });
    expect(two).toEqual(one);
    expect(one.status).toBe(200);
    expect(t.bench.transcribe).toHaveBeenCalledTimes(1);
    expect(t.bench.judge).toHaveBeenCalledTimes(1);
    expect((await home.doc.get()).data()!.answers).toBe(1);
    expect(t.bench.clips.files.size).toBe(1);
  });

  it("sent twice at the same moment", async () => {
    const round = await t.bench.openRound([OPEN, NUMBER]);
    const heard = gate<string>();
    t.bench.transcribe.mockReturnValue(heard.opened);
    const clientId = "the-same-client-id";
    const send = () => t.bench.answer(round, wav(1), { clientId });
    const both = Promise.all([send(), send(), send()]);
    await until(() => t.bench.transcribe.mock.calls.length > 0);
    await new Promise((r) => setTimeout(r, 400));
    heard.open("it is bright up there");
    const [one, two, three] = await both;
    expect(one.status).toBe(200);
    expect(two.body).toEqual(one.body);
    expect(three.body).toEqual(one.body);
    expect(t.bench.transcribe).toHaveBeenCalledTimes(1);
    expect(t.bench.judge).toHaveBeenCalledTimes(1);
    expect((await dbCounts()).answers).toBe(1);
  });

  it("and another answer for the same turn is told to catch up", async () => {
    const round = await t.bench.openRound([NUMBER, OPEN]);
    const heard = gate<string>();
    t.bench.transcribe.mockReturnValue(heard.opened);
    const first = t.bench.answer(round, wav(1));
    await until(() => t.bench.transcribe.mock.calls.length > 0);
    const during = await t.bench.answer(round, wav(1));
    expect([during.status, during.body]).toEqual([
      409,
      { error: "turn_taken", round },
    ]);
    heard.open("three");
    const next = await t.bench.ok(first);
    const after = await t.bench.answer(round, wav(1));
    expect(after.body).toEqual({ error: "turn_taken", round: next });
    expect(t.bench.transcribe).toHaveBeenCalledTimes(1);
    expect(t.bench.clips.files.size).toBe(1);
  });

  it("and an id used before is no use for another turn", async () => {
    const round = await t.bench.openRound([NUMBER, OPEN]);
    const clientId = "the-same-client-id";
    const next = await t.bench.ok(t.bench.answer(round, "3", { clientId }));
    const { status, body } = await t.bench.answer(next, "3", { clientId });
    expect([status, body.round]).toEqual([409, next]);
  });
});

describe("nothing leaves a child stuck", () => {
  /** An attempt whose server died: it holds the turn and never comes back. */
  async function crash(round: RoundView, clientId: string) {
    const { finish, given } = { finish: gate<string>(), given: wav(1) };
    t.bench.transcribe.mockReturnValueOnce(finish.opened);
    const lost = t.bench.answer(round, given, { clientId });
    await until(() => t.bench.clips.files.size === 1);
    return { lost, wake: finish.open };
  }

  it("when the function died: the same answer again takes over", async () => {
    const round = await t.bench.openRound([NUMBER, OPEN]);
    const clientId = "the-same-client-id";
    const { lost, wake } = await crash(round, clientId);
    t.bench.time += 54_000;
    const next = await t.bench.ok(t.bench.answer(round, wav(1), { clientId }));
    expect(next.index).toBe(1);
    // The dead one comes back after all. It changes nothing.
    wake("seventeen");
    expect((await lost).status).toBe(409);
    expect(await t.bench.view()).toEqual(next);
    expect(await records(next)).toMatchObject([{ words: "three" }]);
    expect(t.bench.clips.files.size).toBe(1);
    expect((await home.doc.get()).data()!.answers).toBe(1);
  });

  it("when the function died: a new answer takes over too", async () => {
    const round = await t.bench.openRound([NUMBER, OPEN]);
    const { lost, wake } = await crash(round, "the-first-client-id");
    t.bench.time += 54_000;
    const next = await t.bench.ok(t.bench.answer(round, "3"));
    expect(next.index).toBe(1);
    wake("seventeen");
    expect((await lost).body.round).toEqual(next);
    expect(await records(next)).toMatchObject([{ answeredBy: "typed" }]);
    expect(t.bench.clips.files.size).toBe(0);
  });

  it("when writing it down fails: the same answer works at once", async () => {
    const round = await t.bench.openRound([OPEN, NUMBER]);
    const clientId = "the-same-client-id";
    const real = t.bench.app.now;
    // The clock is read once to take the turn, and next to write it down.
    let reads = 0;
    t.bench.app.now = () => {
      reads += 1;
      if (reads === 2) throw new Error("the database is away");
      return real();
    };
    const broken = await t.bench.answer(round, wav(1), { clientId });
    expect([broken.status, broken.body]).toEqual([500, { error: "broken" }]);
    expect(t.bench.clips.files.size).toBe(0);
    t.bench.app.now = real;
    const next = await t.bench.ok(t.bench.answer(round, wav(1), { clientId }));
    expect(next.index).toBe(1);
  });

  it("when the machines fail: once more, then the parent", async () => {
    t.bench.transcribe.mockRejectedValue(new Error("down"));
    let round = await t.bench.openRound([OPEN, NUMBER]);
    round = await t.bench.ok(t.bench.answer(round, wav(1)));
    expect(round).toMatchObject({ feedback: "say_again", offerTyping: true });
    t.bench.judge.mockRejectedValue(new Error("down"));
    round = await t.bench.ok(t.bench.answer(round, "it is bright up there"));
    expect(round).toMatchObject({ feedback: "move_on", index: 1 });
    const [heard, judged] = await records(round);
    expect(heard).toMatchObject({ verdict: "failed", words: null });
    // The recording is kept, so the parent can still listen.
    expect(heard).toMatchObject({ decidedBy: "nobody", clip: "here" });
    expect(judged.words).toBe("it is bright up there");
  });

  it("never makes a quiet voice wrong: again, typing, then the parent", async () => {
    for (const words of ["", " you", " Thank you.", "[BLANK_AUDIO]"]) {
      t.bench.transcribe.mockResolvedValue(words);
      let round = await t.bench.openRound([OPEN, NUMBER]);
      round = await t.bench.ok(t.bench.answer(round, wav(1)));
      expect(round).toMatchObject({ feedback: "say_again", offerTyping: true });
      round = await t.bench.ok(t.bench.answer(round, wav(1)));
      expect(round).toMatchObject({ feedback: "move_on", index: 1 });
      const all = await records(round);
      expect(all.map(({ verdict }) => verdict)).toEqual(
        Array(2).fill("unclear")
      );
      // And there is the recording to listen to.
      expect(all[1]).toMatchObject({ isFlagged: true, clip: "here" });
      const { body } = await t.bench.parent(
        "GET",
        `/parent/rounds/${round.id}`
      );
      expect(body.round.items[0]).toMatchObject({
        result: "needs_parent",
        listen: true,
      });
    }
    expect(t.bench.judge).not.toHaveBeenCalled();
  });

  it("explains a step nobody could hear, and never says it was wrong", async () => {
    t.bench.transcribe.mockResolvedValue("");
    let round = await t.bench.openRound([NUMBER]);
    const { steps } = questionById(NUMBER)!.lesson;
    round = await t.bench.play(round, { dontKnow: true });
    round = await t.bench.ok(t.bench.answer(round, wav(1)));
    expect(round).toMatchObject({ feedback: "say_again" });
    for (const { answer } of steps) {
      round = await t.bench.ok(t.bench.answer(round, wav(1)));
      expect(round).toMatchObject({ feedback: "step_answer" });
      expect(round.lead).toContain(answer);
      expect(round.lead).not.toMatch(/not quite|not that one/i);
    }
    // The check still is the parent's.
    round = await t.bench.ok(t.bench.answer(round, wav(1)));
    expect(round).toMatchObject({ feedback: "move_on", status: "waiting" });
  });

  it("isn't stuck in silence: the typing it offers still counts", async () => {
    t.bench.transcribe.mockResolvedValue("");
    let round = await t.bench.openRound([NUMBER, OPEN]);
    round = await t.bench.ok(t.bench.answer(round, wav(1)));
    round = await t.bench.ok(t.bench.answer(round, "3"));
    expect(round).toMatchObject({ feedback: "yes", index: 1 });
  });

  it("logs a silent clip's level, and nothing else about it", async () => {
    t.bench.transcribe.mockResolvedValue("");
    const round = await t.bench.openRound([OPEN]);
    const next = await t.bench.ok(t.bench.answer(round, wav(1)));
    const [{ id }] = await records(next);
    expect(t.logged()).toContain(
      JSON.stringify({
        severity: "INFO",
        event: "clip-silent",
        answerId: id,
        level: -100,
      })
    );
  });

  it("when the transcriber gets stuck: not heard, and kept as it came", async () => {
    const loop = ` ${"I'm going to go. ".repeat(9)}`;
    t.bench.transcribe.mockResolvedValue(loop);
    t.bench.judge.mockResolvedValueOnce({
      verdict: "wrong",
      reason: "No",
      tellGrownUp: false,
    });
    const round = await t.bench.openRound([OPEN]);
    const next = await t.bench.ok(t.bench.answer(round, wav(1)));
    expect(next).toMatchObject({ feedback: "say_again", turn: 1 });
    expect(await records(next)).toMatchObject([
      { words: loop, verdict: "unclear", decidedBy: "code", reason: null },
    ]);
    // Right is right, though, stuck or not.
    const last = await t.bench.ok(t.bench.answer(next, wav(1)));
    expect(last).toMatchObject({ feedback: "yes" });
  });

  it("still tells of a worry said over and over", async () => {
    t.bench.transcribe.mockResolvedValue("he hits me ".repeat(4));
    t.bench.judge.mockResolvedValue({
      verdict: "wrong",
      reason: "They say somebody hits them.",
      tellGrownUp: true,
    });
    const round = await t.bench.openRound([OPEN]);
    const next = await t.bench.ok(t.bench.answer(round, wav(1)));
    expect(next).toMatchObject({ feedback: "say_again" });
    expect(await records(next)).toMatchObject([
      {
        verdict: "unclear",
        reason: "They say somebody hits them.",
        tellGrownUp: true,
        concern: "grown_up",
      },
    ]);
  });

  it("keeps a name in the words, and says which to take out", async () => {
    const words = ` ${NAME} thinks it is very bright. `;
    t.bench.transcribe.mockResolvedValue(words);
    const round = await t.bench.openRound([OPEN]);
    const next = await t.bench.ok(t.bench.answer(round, wav(1)));
    expect((await records(next))[0].words).toBe(words);
    expect(t.bench.judge.mock.calls[0].slice(1)).toEqual([words, [NAME]]);
  });

  it("never asks Claude what code can tell", async () => {
    for (const [id, words] of [
      [NUMBER, "Three."],
      [OPEN, "I don't know"],
      [OPEN, ""],
      [READ, "bananas and custard for tea"],
    ]) {
      t.bench.transcribe.mockResolvedValue(words);
      const round = await t.bench.openRound([id]);
      await t.bench.ok(t.bench.answer(round, wav(1)));
    }
    expect(t.bench.judge).not.toHaveBeenCalled();
  });

  it("when hearing it never ends", async () => {
    t.bench.app.deadlineMs = 50;
    t.bench.transcribe.mockReturnValue(gate<string>().opened);
    const kept = gate<void>();
    const { save } = t.bench.clips;
    const saved = jest.fn();
    t.bench.clips.save = async (path, clip) => {
      await kept.opened;
      await save(path, clip);
      saved();
    };
    const round = await t.bench.openRound([NUMBER]);
    const next = await t.bench.ok(t.bench.answer(round, wav(1)));
    expect(next).toMatchObject({ feedback: "say_again", turn: 1 });
    // Kept too late for the answer to know about it, so not kept at all.
    kept.open();
    await until(() => saved.mock.calls.length > 0);
    await until(() => t.bench.clips.files.size === 0);
  });

  it("when a recording can't be kept: the answer still counts", async () => {
    t.bench.clips.save = async () => {
      throw new Error("full");
    };
    const round = await t.bench.openRound([NUMBER]);
    const next = await t.bench.ok(t.bench.answer(round, wav(1)));
    expect((await records(next))[0]).toMatchObject({
      verdict: "right",
      clip: "none",
    });
  });

  it("when the round is deleted while they play", async () => {
    const round = await t.bench.openRound([NUMBER]);
    const { lost, wake } = await crash(round, "the-first-client-id");
    await t.bench.parent("DELETE", `/parent/rounds/${round.id}`);
    wake("three");
    const { status, body } = await lost;
    expect([status, body.error]).toEqual([404, "no_round"]);
    expect(t.bench.clips.files.size).toBe(0);
    expect(await dbCounts()).toMatchObject({ rounds: 0, answers: 0 });
    expect(await t.bench.view()).toBeNull();
    const fresh = await t.bench.ipad("POST", `/kids/${KID}/round`);
    expect(fresh.status).toBe(200);
  });

  it("when the child is deleted while they play", async () => {
    const round = await t.bench.openRound([NUMBER]);
    const { lost, wake } = await crash(round, "the-first-client-id");
    await t.bench.parent("DELETE", `/parent/kids/${KID}`);
    wake("three");
    expect((await lost).status).toBe(404);
    expect((await t.bench.answer(round, "3")).status).toBe(404);
    const get = await t.bench.ipad("GET", `/kids/${KID}/round`);
    expect([get.status, get.body.error]).toEqual([404, "no_kid"]);
    expect(t.bench.clips.files.size).toBe(0);
    expect(await dbCounts()).toEqual({
      kids: 0,
      rounds: 0,
      answers: 0,
      seen: 0,
    });
  });

  it("when a question has left the curriculum", async () => {
    const gone = "add-subtract-1-999";
    const round = await t.bench.openRound([gone, NUMBER, gone]);
    expect(round).toMatchObject({ index: 1, turn: 1, status: "open" });
    const last = await t.bench.ok(t.bench.answer(round, "3"));
    expect(last).toMatchObject({ status: "waiting", index: 3 });
    const { body } = await t.bench.parent("GET", `/parent/rounds/${round.id}`);
    // Never asked, so there is nothing for the parent to settle.
    expect(body.round.items).toMatchObject([
      { result: null, isGone: true },
      { result: "knew", isGone: false },
      { result: null, isGone: true },
    ]);
  });

  it("when it leaves half way through, or loses the step they were on", async () => {
    const lesson = { at: "lesson", step: 1, tries: 0 } as const;
    const round = await t.bench.openRound([NUMBER], {
      items: [
        newItem("add-subtract-1-999", { stage: lesson }),
        // A spoken question has two checks, never a third.
        newItem(NUMBER, { stage: { at: "check", pass: 2 } }),
        newItem(OPEN),
      ],
      playing: [0, 1, 2],
    });
    expect(round).toMatchObject({ index: 2 });
    const { body } = await t.bench.parent("GET", `/parent/rounds/${round.id}`);
    expect(body.round.items).toMatchObject([
      { result: "needs_parent", isGone: true },
      { result: "needs_parent", isGone: true },
      { result: null },
    ]);
  });

  it("when an answer comes for a question that has just gone", async () => {
    const round = await t.bench.openRound([NUMBER, OPEN]);
    const doc = (await home.rounds.doc(round.id).get()).data()!;
    doc.items[0].questionId = "add-subtract-1-999";
    // With somebody still at work on it.
    const hold = { answerId: "x", attempt: "y", clipPath: null };
    doc.pending = { ...hold, until: t.bench.time + 30_000 };
    await home.rounds.doc(round.id).set(doc);
    const { status, body } = await t.bench.answer(round, "3");
    expect(status).toBe(409);
    expect(body.round).toMatchObject({ index: 1, turn: 1 });
    expect(await t.bench.view()).toEqual(body.round);
    const next = await t.bench.answer(body.round, "the sun");
    expect(next.status).toBe(200);
  });
});

describe("300 answers a day", () => {
  const usedUp = () =>
    home.doc.set({ day: "2030-01-15", answers: 300 }, { merge: true });

  it("ends the round as it is, and says what was never asked", async () => {
    let round = await t.bench.openRound([NUMBER, OPEN, READ]);
    round = await t.bench.ok(t.bench.answer(round, "3"));
    round = await t.bench.play(round, "wrong");
    await usedUp();
    const { status, body } = await t.bench.answer(round, wav(1));
    expect(status).toBe(200);
    expect(body.round).toMatchObject({ status: "waiting", ask: null });
    expect(t.bench.transcribe).not.toHaveBeenCalled();
    const parent = await t.bench.parent("GET", `/parent/rounds/${round.id}`);
    expect(parent.body.round.items).toMatchObject([
      { result: "knew" },
      { result: "needs_parent" }, // begun, and not finished
      { result: null }, // never asked
    ]);
    expect(parent.body.round.answers).toHaveLength(2);
  });

  it("starts no new round, and is over the next day", async () => {
    await usedUp();
    const start = () => t.bench.ipad("POST", `/kids/${KID}/round`);
    const { status, body } = await start();
    expect([status, body.error]).toEqual([409, "enough_for_today"]);
    t.bench.time += 12 * 60 * 60 * 1000;
    const round = (await start()).body.round;
    await t.bench.play(round, "right");
    expect((await home.doc.get()).data()).toMatchObject({
      day: "2030-01-16",
      answers: 1,
    });
  });

  it("lets the 300th in", async () => {
    const round = await t.bench.openRound([NUMBER, OPEN]);
    await home.doc.set({ day: "2030-01-15", answers: 299 });
    const next = await t.bench.ok(t.bench.answer(round, "3"));
    expect(next.status).toBe("open");
    const last = await t.bench.ok(t.bench.answer(next, "3"));
    expect(last.status).toBe("waiting");
  });
});

describe("what is refused", () => {
  const notWav = wav(1);
  notWav.write("JUNK", 0);
  const cut = wav(1).subarray(0, 5000);
  const twice = Buffer.concat([wav(1), wav(1).subarray(36)]);
  const header = (at: number, value: number) => {
    const clip = wav(1);
    clip.writeUInt32LE(value, at);
    return clip;
  };
  it.each([
    ["not a WAV", notWav, "bad_audio"],
    ["cut short", cut, "bad_audio"],
    ["at another rate", wav(1, 44_100), "bad_audio"],
    ["in stereo", wav(1, 16_000, 2), "bad_audio"],
    ["with two lots of sound", twice, "bad_audio"],
    ["with another byte rate", header(28, 16_000), "bad_audio"],
    ["with another block size", header(32, 4 + (16 << 16)), "bad_audio"],
    ["with no sound", wav(0), "bad_audio"],
    ["over a minute", wav(62), "too_long"],
    ["over 3 MB", wav(95), "too_big"],
    ["only words", Buffer.from("hello there"), "bad_audio"],
  ])("a recording %s", async (_, clip, code) => {
    const round = await t.bench.openRound([NUMBER]);
    const { status, body } = await t.bench.answer(round, clip);
    expect([status, body.error]).toEqual([400, code]);
    expect(t.bench.transcribe).not.toHaveBeenCalled();
    expect((await dbCounts()).answers).toBe(0);
  });

  it("but not one with something after its sound", async () => {
    const extra = Buffer.from("LIST\x04\0\0\0INFO", "latin1");
    const round = await t.bench.openRound([NUMBER]);
    const clip = Buffer.concat([wav(1), extra]);
    expect((await t.bench.answer(round, clip)).status).toBe(200);
  });

  it("but not one that ran a moment over", async () => {
    const round = await t.bench.openRound([NUMBER]);
    expect((await t.bench.answer(round, wav(60.4))).status).toBe(200);
  });

  it.each([
    {},
    { typed: "3", dontKnow: true },
    { typed: " " },
    { typed: "x".repeat(501) },
    { dontKnow: false },
    { tapped: 1 },
    { other: 1 },
    [],
  ])("a body like %j", async (body) => {
    const round = await t.bench.openRound([NUMBER]);
    const reply = await t.bench.answer(round, body);
    expect([reply.status, reply.body.error]).toEqual([400, "bad_request"]);
  });

  it.each([
    "short",
    "has/a/slash/in/it-000",
    "has.a.dot.in.it.000000",
    "__reserved_by_it__",
  ])("a clientId like %s", async (clientId) => {
    const round = await t.bench.openRound([NUMBER]);
    const reply = await t.bench.answer(round, "3", {
      clientId: encodeURIComponent(clientId),
    });
    expect(reply.status).toBe(400);
  });

  it("but never an answer for its thinking time", async () => {
    let round = await t.bench.openRound([NUMBER, OPEN, READ]);
    for (const query of ["", "&thinkMs=", "&thinkMs=-5", "&thinkMs=soon"]) {
      round = await t.bench.ok(t.bench.answer(round, "three", { query }));
      if (!round.canType) break;
    }
    for (const { thinkMs } of await records(round)) {
      expect(thinkMs).toBeNull();
    }
  });
});

it("logs ids, times and codes, and never words or names", async () => {
  const words = "my secret banana story";
  t.bench.transcribe.mockResolvedValue(words);
  t.bench.judge.mockRejectedValueOnce(
    Object.assign(new Error(`could not judge ${words}`), { code: words })
  );
  let round = await t.bench.openRound([OPEN, OPEN, TAP]);
  round = await t.bench.ok(t.bench.answer(round, wav(1)));
  t.bench.judge.mockResolvedValue({
    verdict: "right",
    reason: "A banana reason",
    tellGrownUp: true,
  });
  round = await t.bench.ok(t.bench.answer(round, wav(1)));
  t.bench.transcribe.mockRejectedValueOnce(new Error(`${words} ${NAME}`));
  round = await t.bench.ok(t.bench.answer(round, wav(1)));
  await t.bench.ok(t.bench.answer(round, "banana typed"));
  await t.bench.parent("PATCH", `/parent/kids/${KID}`, { name: "Marigold" });
  const log = t.logged();
  expect(log).toContain('"event":"judge-failed","code":"Error"');
  expect(log).toContain('"event":"transcribe-failed"');
  expect(log).toContain('"route":"POST /rounds/:id/answers"');
  expect(log).not.toMatch(/banana|secret|Zebulon|Marigold/i);
});
