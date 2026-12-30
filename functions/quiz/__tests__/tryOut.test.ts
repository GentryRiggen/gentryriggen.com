import type { TryAnswer, TryItem, TryState } from "@/lib/quiz/api";
import { questionById } from "@/lib/quiz/curriculum";
import { db, home, KID, NAME, newBench, wav } from "./support";

const t = newBench();

const NUMBER = "add-subtract-1-001"; // 3
const OPEN = "science-2-001";
const TAP = "word-reading-1-002";

const fresh = (questionId: string, change: Partial<TryItem> = {}): TryItem => ({
  questionId,
  wording: 0,
  stage: { at: "ask", tries: 0 },
  unclear: 0,
  failures: 0,
  listen: false,
  isRedo: false,
  ...change,
});
const tried = (...items: TryItem[]): TryState => ({
  id: "try-0001",
  turn: 0,
  lessons: 0,
  items,
});

const show = (state: TryState) =>
  t.bench.parent("POST", "/parent/try/show", state);
const pretend = (state: TryState, as: string) =>
  t.bench.parent("POST", "/parent/try/pretend", { state, as });
const deal = async (not: string[] = []): Promise<string[]> => {
  const reply = await t.bench.parent("POST", "/parent/try/deal", {
    kidId: KID,
    not,
  });
  expect(reply.status).toBe(200);
  return reply.body.questionIds;
};
function send(state: TryState, given: object | Buffer, turn = state.turn) {
  const query = new URLSearchParams({
    turn: String(turn),
    clientId: "abcdefghijklmnop",
    wording: "0",
    state: JSON.stringify(state),
  });
  return t.bench.call("POST", `/parent/try/answers?${query}`, {
    token: "header.admin.signature",
    ...(Buffer.isBuffer(given) ? { wav: given } : { json: given }),
  });
}

/** Everything in the family's part of the database, word for word. */
async function everything() {
  const list = [home.doc, ...(await home.kids.listDocuments())];
  const all: [string, unknown][] = [];
  for (const ref of list) {
    all.push([ref.path, (await ref.get()).data()]);
    for (const inside of await ref.listCollections()) {
      for (const doc of (await inside.get()).docs) {
        all.push([doc.ref.path, doc.data()]);
      }
    }
  }
  return JSON.stringify([all, (await db.listCollections()).length]);
}

describe("trying it out", () => {
  it("writes nothing down, whatever is done", async () => {
    // With a round of their own open, which has to stay as it is.
    await t.bench.openRound([NUMBER, OPEN]);
    const before = await everything();
    const save = jest.spyOn(t.bench.clips, "save");
    const ids = await deal();
    let state = tried(...ids.map((id) => fresh(id)));
    await show(state);
    state = tried(fresh(NUMBER), fresh(OPEN));
    ({ state } = (await send(state, wav(1))).body as TryAnswer);
    t.bench.judge.mockResolvedValue({
      verdict: "wrong",
      reason: "No",
      tellGrownUp: true,
    });
    ({ state } = (await send(state, { typed: "somebody hit me" })).body);
    ({ state } = (await pretend(state, "wrong")).body);
    ({ state } = (await send(state, { dontKnow: true })).body);
    expect(state.turn).toBe(4);
    expect(await everything()).toBe(before);
    expect(save).not.toHaveBeenCalled();
    expect(t.bench.clips.files.size).toBe(0);
  });

  it("hears and judges as it does a child, and says what it made of it", async () => {
    const { status, body } = await send(
      tried(fresh(NUMBER), fresh(OPEN)),
      wav(1)
    );
    expect(status).toBe(200);
    expect(body.heard).toMatchObject({
      questionId: NUMBER,
      stage: "ask",
      answeredBy: "said",
      words: "three",
      verdict: "right",
      decidedBy: "code",
      clip: "none",
    });
    expect(body.state.items[0].stage).toEqual({ at: "done", result: "knew" });
    expect(body.round).toMatchObject({ index: 1, total: 2, feedback: "yes" });
    expect(body.round.ask.say).toBe(questionById(OPEN)!.say);

    await send(body.state, { typed: `${NAME} thinks it is warm` });
    // The children's names are taken out for the parent's words too.
    expect(t.bench.judge.mock.calls[0][2]).toEqual([NAME]);
  });

  it("pretends an answer, with nothing heard or judged", async () => {
    let { body } = await pretend(tried(fresh(NUMBER)), "close");
    expect(body.heard).toBeNull();
    expect(body.round.feedback).toBe("hint");
    ({ body } = await pretend(body.state, "wrong"));
    expect(body.state.items[0].stage).toMatchObject({ at: "lesson", step: 2 });
    expect(t.bench.judge).not.toHaveBeenCalled();
    expect((await pretend(tried(fresh(TAP)), "close")).status).toBe(400);
    expect(
      (await pretend(tried(fresh(TAP)), "right")).body.round.feedback
    ).toBe("prove");
  });

  it("counts the steps of a question, from one answer to the next", async () => {
    let { body } = await show(tried(fresh(NUMBER), fresh(OPEN)));
    const parts = [body.round.part];
    for (const verdict of ["close", "wrong", "right"]) {
      ({ body } = await pretend(body.state, verdict));
      parts.push(body.round.part);
    }
    expect(parts).toEqual([
      { done: 0, left: 1 },
      { done: 1, left: 1 },
      { done: 2, left: 2 },
      { done: 3, left: 1 },
    ]);
    // The next one starts with none.
    ({ body } = await pretend(body.state, "right"));
    expect(body.round).toMatchObject({ index: 1, part: { done: 0, left: 1 } });
  });

  it("starts wherever it is told to, past the ones skipped", async () => {
    const state = tried(
      fresh(NUMBER, { isSkipped: true }),
      fresh(TAP, { stage: { at: "check", pass: 1 } })
    );
    const { body } = await show(state);
    expect(body.state).toEqual(state);
    expect(body.round).toMatchObject({ index: 1, total: 2 });
    expect(body.round.ask.say).toBe(questionById(TAP)!.checks[1].say);
    expect(body.round.ask).not.toHaveProperty("expected");
  });

  it("ends as a round does", async () => {
    const only = tried(fresh(NUMBER));
    const finale = { questionId: NUMBER, at: "done" } as const;
    const { body } = await send({ ...only, finale }, { typed: "3" });
    expect(body.round).toMatchObject({ ask: null, status: "waiting" });
    const late = await send(body.state, { typed: "3" });
    expect([late.status, late.body.error]).toEqual([409, "turn_taken"]);
  });

  it("deals what the child would get, and others when rolled again", async () => {
    const first = await deal();
    expect(first).toHaveLength(5);
    const second = await deal(first);
    expect(second).toHaveLength(5);
    expect(second.filter((id) => first.includes(id))).toEqual([]);
    // With none left it begins again.
    const all = (await t.bench.parent("GET", "/parent/questions")).body
      .questions as { id: string }[];
    expect(await deal(all.map(({ id }) => id))).toHaveLength(5);
  });

  it("refuses what isn't a try", async () => {
    const gone = await show(tried(fresh("add-subtract-1-999")));
    expect([gone.status, gone.body.error]).toEqual([404, "no_questions"]);
    expect((await show(tried())).status).toBe(400);
    expect((await send(tried(fresh(TAP)), { typed: "ship" })).status).toBe(400);
    expect((await send(tried(fresh(NUMBER)), { typed: "3" }, 4)).status).toBe(
      409
    );
    // A spoken question has no such check, so it is passed over.
    const none = tried(fresh(NUMBER, { stage: { at: "check", pass: 2 } }));
    expect((await show(none)).body.round.ask).toBeNull();
  });
});
