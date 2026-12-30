import type { AskView, RoundView } from "../../api";
import type { Answer, QuizApi, Reply } from "../api";
import { MicError, type Clip, type Recorder } from "../recorder";
import {
  HOW_TO_TALK,
  MIC_NOTES,
  NEARLY_THERE,
  NEW_ONE,
  NEXT_STEP,
  NO_MIC,
  NOTICES,
  QUESTION_NEXT,
  READ_FIRST,
} from "../notes";
import { createRound } from "../roundStore";
import type { Said } from "../speech";
import { BARS } from "../wait";

// Each stage of a wait stays a moment. Only its own tests wait for that.
let staysAMoment = false;
jest.mock("../wait", () => {
  const real = jest.requireActual<typeof import("../wait")>("../wait");
  return {
    ...real,
    startWait: (options: Parameters<typeof real.startWait>[0]) => {
      const waiting = real.startWait(options);
      return {
        ...waiting,
        stop: () => {
          const left = waiting.stop();
          return staysAMoment ? left : 0;
        },
      };
    },
  };
});

const ASK: AskView = {
  say: "Why did the dog bark?",
  otherWay: "What got the dog excited?",
  passage: "Sam hid the bone.",
  isReadAloud: false,
  isTap: false,
};
const TAP: AskView = {
  say: "Which one says ship?",
  isReadAloud: false,
  isTap: true,
  choices: [
    { id: "0", label: "ship" },
    { id: "1", label: "shop" },
  ],
};

const view = (change: Partial<RoundView> = {}): RoundView => ({
  id: "r1",
  status: "open",
  total: 8,
  index: 0,
  turn: 0,
  ask: ASK,
  readPassageToThem: false,
  canType: true,
  offerTyping: false,
  ...change,
});

type Answered = Reply<{ round: RoundView }>;

/** A round with everything outside it faked, and a clock moved by hand. */
function setUp(
  start: RoundView,
  {
    voiceWorks = true,
    isNew = true,
    explains = false,
    introduces = false,
    /** They read a passage at once, unless it is what a test is about. */
    readsAtOnce = true,
  } = {}
) {
  const log: string[] = [];
  let line: ((how: Said) => void) | null = null;
  let followed: ((index: number) => void) | undefined;
  const voice = {
    say: (text: string, onWord?: (index: number) => void) => {
      line?.("stopped");
      followed = onWord;
      // Said before the first question. Only its own tests wait for it.
      const isIntro = [NEW_ONE, NEXT_STEP, NEARLY_THERE, READ_FIRST].includes(
        text
      );
      if ((text === HOW_TO_TALK && !explains) || (isIntro && !introduces)) {
        return Promise.resolve<Said>("finished");
      }
      log.push(`say: ${text}`);
      if (!voiceWorks) return Promise.resolve<Said>("silent");
      return new Promise<Said>((done) => {
        line = done;
      });
    },
    hush: () => {
      line?.("stopped");
      line = null;
    },
  };
  const recorder = {
    onLost: null as (() => void) | null,
    open: jest.fn(async () => {
      log.push("mic on");
    }),
    start: jest.fn(async () => {}),
    stop: jest.fn(async (): Promise<Clip> => ({
      wav: new Blob(["wav"]),
      ms: 900,
    })),
    level: () => 0.5,
    release: jest.fn(() => {
      if (log[log.length - 1] !== "mic off") log.push("mic off");
    }),
  } satisfies Recorder;
  const sent: Answer[] = [];
  const replies: Answered[] = [];
  /** How much of the last one has gone, told by hand. */
  let onSent: ((part: number) => void) | undefined;
  const answer = jest.fn(async (_id: string, given: Answer, tell) => {
    sent.push(given);
    onSent = tell;
    return replies.shift() ?? ({ ok: false, why: "offline" } as const);
  });
  const roundReplies: Reply<{ round: RoundView | null }>[] = [];
  const api: Pick<QuizApi, "answer" | "round"> = {
    answer,
    round: jest.fn(
      async () =>
        roundReplies.shift() ?? ({ ok: false, why: "offline" } as const)
    ),
  };
  const ended = {
    onOver: jest.fn(),
    onSignedOut: jest.fn(),
    onGone: jest.fn(),
  };
  const round = createRound({
    api,
    voice,
    recorder,
    kidId: "robin",
    view: start,
    isNew,
    ...ended,
  });
  if (readsAtOnce) {
    round.subscribe(() => {
      if (round.get().phase === "passage") queueMicrotask(round.haveRead);
    });
  }
  const settle = () => jest.advanceTimersByTimeAsync(0);
  return {
    answer,
    gone: (part: number) => onSent?.(part),
    round,
    log,
    recorder,
    sent,
    replies,
    roundReplies,
    ...ended,
    settle,
    wait: (ms: number) => jest.advanceTimersByTimeAsync(ms),
    /** The voice gets to this word, if anybody is following. */
    word: (index: number) => followed?.(index),
    /** The voice gets to the end of what it is saying. */
    async spoken() {
      line?.("finished");
      line = null;
      await settle();
    },
    at: () => round.get(),
  };
}

const next = (change: Partial<RoundView>): Answered => ({
  ok: true,
  value: { round: view({ turn: 1, ...change }) },
});

beforeEach(() => {
  jest.useFakeTimers();
  staysAMoment = false;
});
afterEach(() => jest.useRealTimers());

describe("reading out", () => {
  it("says the question and never the passage, then opens the microphone", async () => {
    const t = setUp(view());
    await t.settle();
    expect(t.recorder.open).not.toHaveBeenCalled();
    await t.spoken();
    expect(t.log).toEqual(["mic off", `say: ${ASK.say}`, "mic on"]);
    expect(t.at().mic.at).toBe("ready");
  });

  it("turns from the passage to the question before it reads that", async () => {
    const t = setUp(view({ readPassageToThem: true }));
    const lines = () => t.log.filter((l) => l.startsWith("say"));
    await t.settle();
    t.word(2);
    expect(t.at().reading).toEqual({ what: "passage", word: 2 });
    await t.spoken();
    // A breath first, with the screen already at the question.
    expect(t.at().reading).toEqual({ what: "say", word: -1 });
    expect(lines()).toHaveLength(1);
    await t.wait(700);
    t.word(0);
    expect(t.at().reading).toEqual({ what: "say", word: -1 });
    await t.spoken();
    t.word(1);
    expect(t.at().reading).toEqual({ what: "say", word: 1 });
    expect(lines()).toEqual([
      `say: ${ASK.passage}`,
      `say: ${QUESTION_NEXT}`,
      `say: ${ASK.say}`,
    ]);
  });

  it("tells them to read it themselves, and only once", async () => {
    const t = setUp(view(), { introduces: true, readsAtOnce: false });
    await t.settle();
    await t.spoken();
    t.round.haveRead();
    await t.settle();
    await t.spoken();
    t.round.listen();
    await t.settle();
    expect(t.log.filter((l) => l.startsWith("say"))).toEqual([
      `say: ${READ_FIRST}`,
      `say: ${ASK.say}`,
      `say: ${ASK.say}`,
    ]);
  });

  it("says when it asks something else, and not when it asks again", async () => {
    const other = { ...ASK, say: "Who hid it?" };
    const t = setUp(view({ readPassageToThem: true }), { introduces: true });
    await t.settle();
    expect(t.at().isNewAsk).toBe(false);
    for (const [turn, ask, isNew] of [
      [1, ASK, false],
      [2, other, true],
      [3, other, false],
    ] as const) {
      t.log.length = 0;
      t.replies.push(next({ turn, ask, readPassageToThem: true }));
      t.round.dontKnow();
      await t.settle();
      expect(t.at().isNewAsk).toBe(isNew);
      expect(t.log.includes(`say: ${NEW_ONE}`)).toBe(isNew);
    }
  });

  it("counts the steps of a question, and calls none of them a new one", async () => {
    const t = setUp(view({ readPassageToThem: true }), { introduces: true });
    await t.settle();
    for (const [turn, part, says] of [
      [1, { done: 1, left: 4 }, NEXT_STEP],
      [2, { done: 2, left: 1 }, NEARLY_THERE],
      [3, { done: 0, left: 1 }, NEW_ONE],
    ] as const) {
      t.log.length = 0;
      const ask = { ...ASK, say: `Question ${turn}?` };
      t.replies.push(next({ turn, ask, part, readPassageToThem: true }));
      t.round.dontKnow();
      await t.settle();
      expect(t.log.filter((l) => l.startsWith("say"))[0]).toBe(`say: ${says}`);
    }
  });

  it("reads nothing more when they answer in the breath between", async () => {
    const t = setUp(view({ readPassageToThem: true }));
    await t.settle();
    await t.spoken();
    t.round.press();
    await t.wait(2_000);
    expect(t.log.filter((l) => l.startsWith("say"))).toHaveLength(1);
    expect(t.at().reading).toBeNull();
  });

  it("reads it after, when it is to be read back", async () => {
    const t = setUp(
      view({ readPassageToThem: true, ask: { ...ASK, isReadAloud: true } })
    );
    await t.settle();
    await t.spoken();
    expect(t.at().reading?.what).toBe("passage");
    expect(t.recorder.open).not.toHaveBeenCalled();
  });

  it("closes the microphone before anything is read again", async () => {
    const t = setUp(view());
    await t.settle();
    await t.spoken();
    t.round.anotherWay();
    await t.settle();
    expect(t.log.slice(-2)).toEqual(["mic off", `say: ${ASK.otherWay}`]);
    expect(t.at()).toMatchObject({ wording: 1, mic: { at: "closed" } });
  });

  it("doesn't say what was said last time when it is opened again", async () => {
    const t = setUp(view({ lead: "That's right!", feedback: "yes" }));
    await t.settle();
    expect(t.log).toContain(`say: ${ASK.say}`);
    expect(t.log).not.toContain("say: That's right!");
    const over = setUp(
      view({ status: "waiting", ask: null, lead: "That's right!" })
    );
    await over.settle();
    expect(over.onOver).toHaveBeenCalled();
    expect(over.log.join()).not.toContain("right");
  });

  it("carries on without a voice", async () => {
    const t = setUp(view(), { voiceWorks: false });
    await t.wait(1);
    await t.settle();
    expect(t.at().mic.at).toBe("ready");
    t.replies.push(next({ lead: "Not quite.", feedback: "hint" }));
    t.round.dontKnow();
    await t.wait(5_000);
    // It is on the screen, until they have read it.
    expect(t.at().phase).toBe("lead");
    t.round.goOn();
    expect(t.at().phase).toBe("asking");
  });
});

describe("answering", () => {
  it("records, sends the clip, and says what came of it", async () => {
    const t = setUp(view());
    await t.settle();
    await t.spoken();
    await t.wait(1_500);
    t.round.press();
    await t.settle();
    expect(t.at().mic.at).toBe("listening");
    await t.wait(1_000);
    t.replies.push(next({ index: 1, lead: "Yes!", feedback: "yes" }));
    t.round.lift();
    await t.settle();
    expect(t.sent[0]).toMatchObject({ turn: 0, wording: 0, thinkMs: 1_500 });
    expect("wav" in t.sent[0].given).toBe(true);
    expect(t.log[t.log.length - 1]).toBe("say: Yes!");
    await t.spoken();
    await t.wait(2_000);
    expect(t.at()).toMatchObject({ phase: "asking", view: { index: 1 } });
  });

  it("lets a press cut the question short, and then doesn't guess the time", async () => {
    const t = setUp(view());
    await t.settle();
    t.round.press();
    await t.settle();
    expect(t.at()).toMatchObject({ reading: null, mic: { at: "listening" } });
    t.replies.push(next({}));
    await t.wait(900);
    t.round.lift();
    await t.settle();
    expect(t.sent[0].thinkMs).toBeNull();
  });

  it("never opens the microphone for a question answered by tapping", async () => {
    const t = setUp(view({ ask: TAP, canType: false }));
    await t.settle();
    await t.spoken();
    t.round.press();
    t.round.confirm();
    expect(t.sent).toHaveLength(0);
    t.round.pick("1");
    await t.settle();
    expect(t.log[t.log.length - 1]).toBe("say: shop");
    t.round.pick("0");
    t.replies.push(next({}));
    t.round.confirm();
    await t.settle();
    expect(t.sent[0].given).toEqual({ tapped: "0" });
    expect(t.recorder.open).not.toHaveBeenCalled();
  });

  it("doesn't read out choices that are there to be read", async () => {
    const t = setUp(view({ ask: { ...TAP, quietChoices: true } }));
    await t.settle();
    await t.spoken();
    t.round.pick("0");
    await t.settle();
    expect(t.log.filter((l) => l.startsWith("say"))).toHaveLength(1);
    expect(t.at().picked).toBe("0");
  });

  it("takes one answer, however fast the taps", async () => {
    const t = setUp(view());
    await t.settle();
    t.round.dontKnow();
    t.round.dontKnow();
    t.round.type("a bone");
    await t.settle();
    expect(t.sent).toHaveLength(1);
  });

  it("drops the recording when they say they don't know after all", async () => {
    const t = setUp(view());
    await t.settle();
    t.round.press();
    await t.settle();
    t.round.lift();
    t.replies.push(next({ lead: "That's okay.", feedback: "lesson" }));
    t.round.dontKnow();
    await t.settle();
    expect(t.sent.map(({ given }) => given)).toEqual([{ dontKnow: true }]);
    expect(t.at().mic.at).toBe("closed");
  });
});

it("doesn't time an answer begun before the question was over", async () => {
  const t = setUp(view({ ask: TAP, canType: false }));
  await t.settle();
  t.round.pick("0");
  await t.wait(500);
  t.round.listen();
  await t.spoken();
  await t.wait(500);
  t.round.confirm();
  await t.settle();
  expect(t.sent[0].thinkMs).toBeNull();
});

it("doesn't time a question they came back to", async () => {
  const t = setUp(view(), { isNew: false });
  await t.settle();
  await t.spoken();
  await t.wait(1_000);
  t.round.dontKnow();
  await t.settle();
  expect(t.sent[0].thinkMs).toBeNull();
});

describe("when something goes wrong", () => {
  it("keeps the clip and sends it again as the same answer", async () => {
    const t = setUp(view());
    await t.settle();
    t.replies.push({ ok: false, why: "offline" }, { ok: false, why: "busy" });
    t.round.dontKnow();
    await t.settle();
    expect(t.at()).toMatchObject({
      phase: "checking",
      waitingFor: "internet",
    });
    t.round.tryNow();
    await t.settle();
    expect(t.at().waitingFor).toBe("server");
    t.replies.push(next({}));
    await t.wait(20_000);
    expect(t.sent).toHaveLength(3);
    expect(t.sent[1]).toBe(t.sent[0]);
    expect(t.sent[2]).toBe(t.sent[0]);
    expect(t.at().view.turn).toBe(1);
  });

  it("shows what another iPad did, without saying it all again", async () => {
    const t = setUp(view());
    await t.settle();
    t.replies.push({
      ok: false,
      why: "turn_taken",
      round: view({ turn: 4, index: 2, lead: "Yes!", feedback: "yes" }),
    });
    t.round.dontKnow();
    await t.settle();
    expect(t.at()).toMatchObject({ phase: "asking", view: { turn: 4 } });
    expect(t.log).not.toContain("say: Yes!");
  });

  it("says so when another iPad is at the same question", async () => {
    const t = setUp(view());
    await t.settle();
    t.replies.push({ ok: false, why: "turn_taken", round: view() });
    t.round.dontKnow();
    await t.settle();
    expect(t.at()).toMatchObject({ phase: "asking", notice: "other_ipad" });
  });

  it("asks once more when the recording was no use", async () => {
    const t = setUp(view());
    await t.settle();
    t.replies.push({ ok: false, why: "bad_audio" });
    t.round.dontKnow();
    await t.settle();
    expect(t.at()).toMatchObject({ phase: "asking", notice: "say_it_again" });
  });

  it("asks what is so when it is told no more than no", async () => {
    const t = setUp(view());
    await t.settle();
    t.replies.push({ ok: false, why: "bad_request" });
    t.roundReplies.push({ ok: true, value: { round: view({ turn: 7 }) } });
    t.round.dontKnow();
    await t.settle();
    expect(t.at().view.turn).toBe(7);
  });

  it("keeps trying, and stays paired, when it is only not allowed", async () => {
    const t = setUp(view());
    await t.settle();
    t.replies.push({ ok: false, why: "not_allowed" }, next({}));
    t.round.dontKnow();
    await t.settle();
    expect(t.at()).toMatchObject({ waitingFor: "server" });
    expect(t.onSignedOut).not.toHaveBeenCalled();
    await t.wait(2_000);
    expect(t.at().view.turn).toBe(1);
  });

  it("goes back to pairing, or to the names, when it must", async () => {
    const t = setUp(view());
    await t.settle();
    t.replies.push({ ok: false, why: "sign_in" });
    t.round.dontKnow();
    await t.settle();
    expect(t.onSignedOut).toHaveBeenCalled();
    const gone = setUp(view());
    await gone.settle();
    gone.replies.push({ ok: false, why: "no_round" });
    gone.round.dontKnow();
    await gone.settle();
    expect(gone.onGone).toHaveBeenCalled();
  });

  it("counts how often the microphone let them down, for that question", async () => {
    const t = setUp(view());
    t.recorder.open.mockRejectedValue(new MicError("broken"));
    await t.settle();
    for (let i = 0; i < 2; i += 1) {
      t.round.press();
      await t.settle();
    }
    expect(t.at()).toMatchObject({ micFailures: 2, mic: { note: "broken" } });
    t.replies.push(next({}));
    t.round.dontKnow();
    await t.settle();
    expect(t.at().micFailures).toBe(0);
  });
});

describe("with the talk button", () => {
  it("says how it works once a round, before the first spoken question", async () => {
    const t = setUp(view({ ask: TAP, canType: false }), { explains: true });
    await t.settle();
    expect(t.log).not.toContain(`say: ${HOW_TO_TALK}`);
    t.replies.push(next({}), next({ turn: 2, index: 1 }));
    t.round.dontKnow();
    await t.settle();
    expect(t.log[t.log.length - 1]).toBe(`say: ${HOW_TO_TALK}`);
    await t.spoken();
    expect(t.log[t.log.length - 1]).toBe(`say: ${ASK.say}`);
    await t.spoken();
    t.round.listen();
    t.round.dontKnow();
    await t.settle();
    expect(t.log.filter((l) => l === `say: ${HOW_TO_TALK}`)).toHaveLength(1);
  });

  it("doesn't tell somebody who is already using it", async () => {
    const t = setUp(view(), { explains: true });
    await t.settle();
    t.round.press();
    await t.settle();
    t.round.lift();
    t.round.listen();
    await t.settle();
    expect(t.log[t.log.length - 1]).toBe(`say: ${ASK.say}`);
  });

  it("ignores a palm on anything else while it is held", async () => {
    const t = setUp(view());
    await t.settle();
    await t.spoken();
    t.round.press();
    t.round.dontKnow();
    await t.settle();
    t.round.dontKnow();
    t.round.noMic();
    t.round.listen();
    t.round.anotherWay();
    await t.settle();
    expect(t.sent).toHaveLength(0);
    expect(t.at()).toMatchObject({ wording: 0, mic: { at: "listening" } });
  });

  it.each([-5, 5])(
    "keeps the recording from a palm that came down %i ms into the hold",
    async (into) => {
      const t = setUp(view());
      await t.settle();
      await t.spoken();
      await t.wait(100);
      const touched = Date.now() + into;
      t.round.press();
      await t.wait(1_000);
      t.recorder.stop.mockReturnValueOnce(new Promise(() => {}));
      t.round.lift();
      expect(t.at().mic.at).toBe("finishing");
      await t.wait(50);
      // The palm leaves last, and that is a click.
      t.round.dontKnow(touched);
      await t.settle();
      expect(t.sent).toHaveLength(0);
      expect(t.at().mic.at).toBe("finishing");
      t.round.dontKnow(Date.now());
      await t.settle();
      expect(t.sent.map(({ given }) => given)).toEqual([{ dontKnow: true }]);
    }
  );

  it("keeps it too when the time runs out under the finger", async () => {
    const t = setUp(view());
    await t.settle();
    await t.spoken();
    t.round.press();
    await t.wait(1_000);
    const touched = Date.now();
    t.recorder.stop.mockReturnValueOnce(new Promise(() => {}));
    await t.wait(60_000);
    expect(t.at().mic.at).toBe("finishing");
    t.round.dontKnow(touched);
    await t.settle();
    expect(t.sent).toHaveLength(0);
  });

  it.each([
    ["silent", MIC_NOTES.silent],
    ["too_short", MIC_NOTES.too_short],
    ["broken", MIC_NOTES.broken],
  ] as const)("says %s aloud, with the microphone off", async (why, words) => {
    const t = setUp(view());
    await t.settle();
    await t.spoken();
    t.recorder.stop.mockRejectedValue(new MicError(why));
    t.round.press();
    await t.settle();
    await t.wait(900);
    t.round.lift();
    await t.settle();
    expect(t.log.slice(-2)).toEqual(["mic off", `say: ${words}`]);
    // And it is there to be read until the next go.
    await t.spoken();
    expect(t.at().mic).toMatchObject({ at: "closed", note: why });
    // A press cuts it short.
    t.round.press();
    expect(t.at()).toMatchObject({ reading: null, mic: { at: "opening" } });
  });

  it("asks for a grown-up aloud, and trying again records nothing", async () => {
    const t = setUp(view());
    t.recorder.open.mockRejectedValueOnce(new MicError("denied"));
    await t.settle();
    t.round.press();
    await t.settle();
    expect(t.at().mic.at).toBe("refused");
    expect(t.log.slice(-2)).toEqual([
      "mic off",
      `say: ${NO_MIC.title}. ${NO_MIC.detail}`,
    ]);
    t.round.retryMic();
    await t.wait(10_000);
    expect(t.at().mic.at).toBe("ready");
    expect(t.recorder.start).not.toHaveBeenCalled();
  });
});

describe("a recording that is never any use", () => {
  it.each(["bad_audio", "too_big", "too_long", "bad_request"] as const)(
    "%s: says so, opens the microphone again, and then offers another way",
    async (why) => {
      const t = setUp(view());
      await t.settle();
      await t.spoken();
      for (let go = 1; go <= 2; go += 1) {
        t.replies.push({ ok: false, why });
        t.roundReplies.push({ ok: true, value: { round: view() } });
        t.round.press();
        await t.settle();
        await t.wait(900);
        t.round.lift();
        await t.settle();
        expect(t.at()).toMatchObject({
          phase: "asking",
          notice: "say_it_again",
          micFailures: go,
          mic: { at: "closed" },
        });
        expect(t.log[t.log.length - 1]).toBe(`say: ${NOTICES.say_it_again}`);
        await t.spoken();
        await t.spoken();
        expect(t.at().mic.at).toBe("ready");
      }
      // Said once, not with every "Hear it again".
      t.round.listen();
      await t.settle();
      expect(t.log[t.log.length - 1]).toBe(`say: ${ASK.say}`);
    }
  );
});

describe("leaving the app", () => {
  it("throws the recording away, and gives the microphone back after", async () => {
    const t = setUp(view());
    await t.settle();
    await t.spoken();
    t.round.press();
    await t.settle();
    t.round.hidden();
    expect(t.at().mic).toMatchObject({ at: "closed", note: "lost" });
    t.round.visible();
    await t.settle();
    expect(t.log[t.log.length - 1]).toBe(`say: ${MIC_NOTES.lost}`);
    await t.spoken();
    expect(t.at().mic.at).toBe("ready");
    t.replies.push(next({}));
    t.round.dontKnow();
    await t.settle();
    // They were away, so nobody knows how long they thought.
    expect(t.sent[0].thinkMs).toBeNull();
  });

  it("starts the question over if it was being read", async () => {
    const t = setUp(view());
    await t.settle();
    t.round.hidden();
    await t.settle();
    expect(t.recorder.open).not.toHaveBeenCalled();
    t.round.visible();
    await t.settle();
    expect(t.log.filter((l) => l === `say: ${ASK.say}`)).toHaveLength(2);
  });

  it("says nothing while it is hidden, and all of it on the way back", async () => {
    const t = setUp(view());
    await t.settle();
    t.replies.push({ ok: false, why: "offline" });
    t.round.dontKnow();
    await t.settle();
    t.round.hidden();
    t.replies.push(next({ lead: "That's okay.", feedback: "lesson" }));
    await t.wait(2_000);
    expect(t.at().phase).toBe("lead");
    expect(t.log).not.toContain("say: That's okay.");
    t.round.visible();
    await t.settle();
    expect(t.log).toContain("say: That's okay.");
  });

  it("lets go of everything when the screen closes", async () => {
    const t = setUp(view());
    await t.settle();
    await t.spoken();
    t.round.dispose();
    expect(t.log[t.log.length - 1]).toBe("mic off");
    const { length } = t.log;
    await t.wait(10_000);
    expect(t.log).toHaveLength(length);
  });
});

describe("something to read first", () => {
  const said = (t: ReturnType<typeof setUp>) =>
    t.log.filter((l) => l.startsWith("say"));

  it("is all there is, with no microphone, until they say they have", async () => {
    const t = setUp(view(), { readsAtOnce: false });
    await t.settle();
    expect(t.at().phase).toBe("passage");
    t.round.press();
    t.round.dontKnow();
    await t.wait(5_000);
    expect(t.recorder.open).not.toHaveBeenCalled();
    expect(t.sent).toHaveLength(0);
    expect(said(t)).toEqual([]);
    t.round.haveRead();
    await t.settle();
    expect(t.at().phase).toBe("asking");
    expect(said(t)).toEqual([`say: ${ASK.say}`]);
    // Reading isn't thinking: that is from the end of the question.
    await t.spoken();
    await t.wait(800);
    t.round.dontKnow();
    await t.settle();
    expect(t.sent[0].thinkMs).toBe(800);
  });

  it("is read to them if they would rather, and nothing is made of it", async () => {
    const t = setUp(view(), { readsAtOnce: false });
    await t.settle();
    t.round.readToMe();
    t.word(2);
    expect(t.at()).toMatchObject({
      phase: "passage",
      reading: { what: "passage", word: 2 },
    });
    await t.spoken();
    expect(t.at().phase).toBe("passage");
    t.round.haveRead();
    await t.settle();
    expect(t.log.slice(-1)).toEqual([`say: ${ASK.say}`]);
  });

  it("isn't there again for a hint, and is for the next one", async () => {
    const t = setUp(view(), { readsAtOnce: false });
    await t.settle();
    t.round.haveRead();
    t.replies.push(
      next({ lead: "Dig.", feedback: "hint" }),
      next({ turn: 2, ask: { ...ASK, passage: "The cat sat." } })
    );
    t.round.dontKnow();
    await t.settle();
    t.round.goOn();
    expect(t.at().phase).toBe("asking");
    t.round.dontKnow();
    await t.settle();
    expect(t.at().phase).toBe("passage");
  });

  it.each([
    [{ readPassageToThem: true }],
    [{ ask: { ...ASK, isReadAloud: true } }],
    [{ ask: TAP }],
    [{ feedback: "hint", lead: "Dig." }],
  ] as [Partial<RoundView>][])("isn't a step by itself: %j", async (change) => {
    const t = setUp(view(change), { readsAtOnce: false });
    await t.settle();
    expect(t.at().phase).toBe("asking");
  });
});

describe("a right answer", () => {
  const right = next({ index: 1, lead: "Yes! Ten.", feedback: "yes" });

  it("goes up on the line, and then on by itself", async () => {
    const t = setUp(view({ ask: TAP }));
    await t.settle();
    t.replies.push(right);
    t.round.dontKnow();
    await t.settle();
    expect(t.at()).toMatchObject({ phase: "lead", finished: 0 });
    await t.spoken();
    // Never before he has jumped for it, however fast the voice is.
    await t.wait(1_300);
    expect(t.at().isHangingUp).toBe(false);
    await t.wait(150);
    expect(t.at()).toMatchObject({ phase: "lead", isHangingUp: true });
    await t.wait(400);
    expect(t.at()).toMatchObject({
      phase: "asking",
      finished: null,
      isHangingUp: false,
    });
  });

  it("goes on sooner with a tap", async () => {
    const t = setUp(view({ ask: TAP }));
    await t.settle();
    t.replies.push(right);
    t.round.dontKnow();
    await t.settle();
    t.round.goOn();
    await t.settle();
    expect(t.at()).toMatchObject({ phase: "asking", finished: null });
  });

  it("stays long enough to be read when there is no voice", async () => {
    const t = setUp(view({ ask: TAP }), { voiceWorks: false });
    await t.settle();
    t.replies.push(right);
    t.round.dontKnow();
    await t.wait(2_500);
    expect(t.at().phase).toBe("lead");
    await t.wait(1_500);
    expect(t.at().phase).toBe("asking");
  });
});

describe("Dunno's own work", () => {
  const claim = "I did 5 and 3. I got 8.";
  const check = view({
    total: 2,
    index: 1,
    turn: 1,
    ask: { ...TAP, say: `${claim} Am I right?` },
    lead: "Yes! Ten.",
    feedback: "yes",
    check: { claim, says: "Now you check me." },
  });
  const then = view({
    ...check,
    turn: 2,
    ask: { say: "Where did I go wrong?", isReadAloud: false, isTap: false },
    lead: "Oh no. Show me.",
    check: { claim, says: "Oh no. Show me." },
  });
  const says = (t: ReturnType<typeof setUp>) =>
    t.log.filter((l) => l.startsWith("say")).map((l) => l.slice(5));

  it("comes after what is said about the last question", async () => {
    const t = setUp(view({ total: 1, ask: TAP }), { introduces: true });
    await t.settle();
    t.log.length = 0;
    t.replies.push({ ok: true, value: { round: check } });
    t.round.dontKnow();
    await t.settle();
    expect(t.at().phase).toBe("lead");
    t.round.goOn();
    await t.settle();
    await t.spoken();
    await t.wait(700);
    // "A new question!" would be one too many.
    expect(says(t)).toEqual([
      "Yes! Ten.",
      "Now you check me.",
      `${claim} Am I right?`,
    ]);
  });

  it("goes from yes or no to the question about it with no screen between", async () => {
    const t = setUp(check);
    await t.settle();
    t.log.length = 0;
    t.replies.push({ ok: true, value: { round: then } });
    t.round.pick("1");
    t.round.confirm();
    await t.settle();
    expect(t.at().phase).toBe("asking");
    await t.spoken();
    await t.wait(700);
    await t.spoken();
    expect(t.at().mic.at).toBe("ready");
    expect(says(t).slice(-2)).toEqual([
      "Oh no. Show me.",
      "Where did I go wrong?",
    ]);
  });

  it("says his work again too when they want the question again", async () => {
    const t = setUp(then);
    await t.settle();
    await t.spoken();
    await t.wait(700);
    await t.spoken();
    t.log.length = 0;
    t.round.listen();
    await t.settle();
    await t.spoken();
    await t.wait(700);
    expect(says(t)).toEqual([claim, "Where did I go wrong?"]);
  });

  it.each(["yes", "answer"] as const)(
    "ends by itself, with or without a voice (%s)",
    async (feedback) => {
      const t = setUp(then, { voiceWorks: false });
      await t.settle();
      const over = view({
        ...then,
        status: "waiting",
        turn: 3,
        ask: null,
        feedback,
        lead: "Oh! 15. 5 rows of 3 is 15.",
        check: {
          claim,
          says: "Oh! 15.",
          end: { look: "5 rows of 3 is 15.", wasRight: false },
        },
      });
      t.replies.push({ ok: true, value: { round: over } });
      t.round.dontKnow();
      await t.wait(2_000);
      expect(t.at().phase).toBe("lead");
      await t.wait(3_000);
      expect(t.at().phase).toBe("over");
    }
  );
});

describe("the wait for what came of it", () => {
  async function told() {
    const t = setUp(view());
    await t.settle();
    await t.spoken();
    t.round.press();
    await t.settle();
    await t.wait(1_000);
    let answerIt: (reply: Answered) => void = () => {};
    t.answer.mockImplementationOnce(async (_id, given, tell) => {
      t.sent.push(given);
      tell?.(0.4);
      setTimeout(() => tell?.(1), 900);
      return new Promise<Answered>((done) => {
        answerIt = done;
      });
    });
    t.round.lift();
    await t.settle();
    return { t, reply: (what: Answered) => answerIt(what) };
  }

  it("goes from sending to listening to thinking, and says when it is long", async () => {
    const { t, reply } = await told();
    expect(t.at()).toMatchObject({
      phase: "checking",
      view: { turn: 0 },
      wait: { at: "sending", isLong: false },
    });
    // Their own voice, in the shape it had.
    expect(t.at().wait?.voice).toHaveLength(BARS);
    await t.wait(800);
    expect(t.at().wait?.at).toBe("sending");
    await t.wait(150);
    expect(t.at().wait?.at).toBe("listening");
    // Nothing else can be sent meanwhile.
    t.round.press();
    t.round.dontKnow();
    t.round.type("a bone");
    await t.wait(4_000);
    expect(t.at().wait).toMatchObject({ at: "thinking", isLong: false });
    await t.wait(7_100);
    expect(t.at().wait).toMatchObject({ at: "thinking", isLong: true });
    expect(t.sent).toHaveLength(1);
    reply(next({ ask: TAP }));
    await t.settle();
    expect(t.at()).toMatchObject({ phase: "asking", wait: null });
  });

  it("lets a stage be seen, and no longer, when the answer is quick", async () => {
    staysAMoment = true;
    const { t, reply } = await told();
    reply(next({ ask: TAP }));
    await t.wait(350);
    expect(t.at().phase).toBe("checking");
    await t.wait(100);
    expect(t.at().phase).toBe("asking");
  });

  it("only thinks about what was tapped or typed", async () => {
    const t = setUp(view({ ask: TAP }));
    await t.settle();
    t.answer.mockReturnValueOnce(new Promise(() => {}));
    t.round.dontKnow();
    await t.settle();
    expect(t.at().wait).toMatchObject({ stages: ["thinking"], voice: null });
  });
});
