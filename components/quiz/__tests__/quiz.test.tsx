import fs from "fs";
import path from "path";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { AskView, RoundView } from "@/lib/quiz/api";
import type { QuizApi } from "@/lib/quiz/client/api";
import { DEVICE_KEY, saveDeviceKey } from "@/lib/quiz/client/deviceKey";
import { MicError } from "@/lib/quiz/client/recorder";
import Quiz from "../Quiz";

jest.mock("next/font/local", () => ({
  __esModule: true,
  default: () => ({ variable: "font" }),
}));
jest.mock("@/components/game-kit/useGameUpdate", () => ({
  useGameUpdate: () => ({ isUpdateReady: false, update: () => {} }),
}));

const ASK: AskView = {
  say: "Why did the dog bark?",
  otherWay: "What got the dog excited?",
  passage: "Sam hid the bone.",
  isReadAloud: false,
  isTap: false,
};
const CLOCKS: AskView = {
  say: "Which clock shows 3 o'clock?",
  isReadAloud: false,
  isTap: true,
  choices: [3, 9, 12].map((hour, i) => ({
    id: String(i),
    picture: { kind: "clock", hour, minute: 0 },
  })),
};

const view = (change: Partial<RoundView> = {}): RoundView => ({
  id: "r1",
  status: "open",
  total: 8,
  index: 2,
  turn: 4,
  ask: ASK,
  readPassageToThem: false,
  canType: true,
  offerTyping: false,
  ...change,
});

const settle = () => act(() => jest.advanceTimersByTimeAsync(0));
const wait = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));

/** As long as anybody takes to see a new screen. No timer runs meanwhile. */
const look = () => jest.setSystemTime(Date.now() + 600);
const tap: typeof fireEvent.click = (...what) => {
  look();
  return fireEvent.click(...what);
};

async function open(round: RoundView | null, isPaired = true) {
  if (isPaired) saveDeviceKey("key");
  const api = {
    pair: jest.fn<ReturnType<QuizApi["pair"]>, [string]>(async (code) =>
      code === "246810"
        ? { ok: true, value: { deviceKey: "new-key" } }
        : { ok: false, why: "wrong_code" }
    ),
    kids: jest.fn<ReturnType<QuizApi["kids"]>, []>(async () => ({
      ok: true,
      value: {
        kids: [
          { id: "robin", name: "Robin", color: "orange" },
          { id: "sky", name: "Sky", color: "blue" },
        ],
      },
    })),
    round: jest.fn<ReturnType<QuizApi["round"]>, [string]>(async () => ({
      ok: true,
      value: { round },
    })),
    start: jest.fn<ReturnType<QuizApi["start"]>, [string]>(async () => ({
      ok: true,
      value: { round: view({ index: 0, turn: 0 }) },
    })),
    answer: jest.fn<
      ReturnType<QuizApi["answer"]>,
      Parameters<QuizApi["answer"]>
    >(async () => ({ ok: false, why: "offline" })),
    warm: jest.fn(),
  } satisfies QuizApi;
  const say = jest.fn(async () => "finished" as const);
  const forKid = jest.fn();
  const recorder = {
    onLost: null,
    open: jest.fn(async () => {}),
    start: jest.fn(async () => {}),
    stop: jest.fn(async () => ({ wav: new Blob(["wav"]), ms: 900 })),
    level: jest.fn((): number | null => null),
    release: jest.fn(),
  };
  const drawn = render(
    <Quiz
      services={{
        api,
        voice: { say, hush: jest.fn(), forKid },
        createRecorder: () => recorder,
      }}
    />
  );
  await settle();
  return { api, say, forKid, recorder, ...drawn };
}

async function play(round: RoundView) {
  const opened = await open(round);
  tap(screen.getByRole("button", { name: "Robin" }));
  await settle();
  await settle();
  return opened;
}

/** The last thing said aloud. */
const lastOf = (say: jest.Mock) => say.mock.lastCall?.[0];

const button = (name: RegExp | string) => screen.getByRole("button", { name });
/** jsdom has no PointerEvent: React only needs these. */
const finger = (type: "pointerDown" | "pointerUp") => {
  if (type === "pointerDown") look();
  return fireEvent[type](document.querySelector("[data-mic]")!, {
    pointerId: 1,
    isPrimary: true,
    button: 0,
  });
};

beforeEach(() => {
  jest.useFakeTimers();
  saveDeviceKey(null);
});
afterEach(() => jest.useRealTimers());

describe("getting in", () => {
  it("pairs with six numbers, and keeps only the key", async () => {
    const { api } = await open(null, false);
    for (const digit of "111111") tap(button(digit));
    await settle();
    expect(screen.getByRole("status")).toHaveTextContent("That’s not it");
    for (const digit of "246810") tap(button(digit));
    await settle();
    expect(api.pair).toHaveBeenLastCalledWith("246810");
    expect(button("Robin")).toBeInTheDocument();
    expect(api.warm).toHaveBeenCalled();
    expect(Object.entries({ ...localStorage })).toEqual([
      [DEVICE_KEY, "new-key"],
    ]);
  });

  it("goes back to pairing when the key is no good any more", async () => {
    saveDeviceKey("key");
    const { api } = await open(null);
    api.round.mockResolvedValueOnce({ ok: false, why: "sign_in" });
    tap(button("Robin"));
    await settle();
    expect(screen.getByRole("status")).toHaveTextContent("needs new numbers");
    expect(localStorage.getItem(DEVICE_KEY)).toBeNull();
  });

  it("says hello, and is honest about the computer before a round", async () => {
    const { api, say, forKid } = await open(null);
    tap(button("Robin"));
    // In the voice this child picked, and from the tap itself.
    expect(forKid).toHaveBeenLastCalledWith("robin");
    expect(say).toHaveBeenCalledWith("Hi there!");
    await settle();
    expect(
      screen.getByText(/A computer checks your answers. Sometimes/)
    ).toBeInTheDocument();
    tap(button("Let’s go"));
    await settle();
    expect(api.start).toHaveBeenCalledWith("robin");
    expect(screen.getByText(ASK.say)).toBeInTheDocument();
  });

  it("shows the grown-up's note, and reads it out", async () => {
    const { api, say } = await open(null);
    const text = "I heard you. Great explaining!";
    api.round.mockResolvedValue({
      ok: true,
      value: {
        round: view({ status: "approved", ask: null }),
        cheer: { text },
      },
    });
    tap(button("Robin"));
    await settle();
    expect(screen.getByText("A note from your grown-up")).toBeInTheDocument();
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(lastOf(say)).toMatch(/^Approved! Your grown-up says: I heard you/);
  });

  it("never puts the next child in the last one's round", async () => {
    const { api, say } = await open(null);
    for (const reply of [
      { ok: true, value: { round: view({ index: 0, turn: 0 }) } },
      { ok: false, why: "no_kid" },
      { ok: false, why: "offline" },
    ] as const) {
      let answerIt = () => {};
      api.start.mockReturnValueOnce(
        new Promise((done) => {
          answerIt = () => done(reply);
        })
      );
      tap(button("Robin"));
      await settle();
      tap(button("Let’s go"));
      tap(button("Not Robin?"));
      await settle();
      tap(button("Sky"));
      await settle();
      answerIt();
      await settle();
      expect(screen.getByText("Hi, Sky!")).toBeInTheDocument();
      expect(screen.queryByText(ASK.say)).toBeNull();
      expect(lastOf(say)).toMatch(/^I ask, you tell me/);
      tap(button("Not Sky?"));
      await settle();
    }
  });

  it("stays paired when it is only not allowed", async () => {
    const { api } = await open(null);
    api.round.mockResolvedValueOnce({ ok: false, why: "not_allowed" });
    tap(button("Robin"));
    await settle();
    expect(screen.getByText("I’m not quite awake")).toBeInTheDocument();
    await wait(4_100);
    api.start.mockResolvedValueOnce({ ok: false, why: "not_allowed" });
    tap(button("Let’s go"));
    await settle();
    expect(screen.getByRole("alert")).toHaveTextContent("I tripped over");
    api.start.mockResolvedValueOnce({ ok: false, why: "not_found" });
    tap(button("Let’s go"));
    await settle();
    expect(screen.getByText("Who’s this?")).toBeInTheDocument();
    expect(localStorage.getItem(DEVICE_KEY)).toBe("key");
  });

  it("reads the screen out again, and what went wrong", async () => {
    const { api, say } = await open(null);
    tap(button("Robin"));
    await settle();
    say.mockClear();
    tap(button("Hear it again"));
    // All but the name: it has no clip, and never gets one.
    expect(lastOf(say)).toMatch(/^I ask, you tell me.*that’s okay\.$/);
    api.start.mockResolvedValueOnce({ ok: false, why: "offline" });
    tap(button("Let’s go"));
    await settle();
    expect(lastOf(say)).toMatch(/can’t find the internet/);
  });

  it("never says a child's name aloud", async () => {
    const { say } = await play(view());
    tap(button("Hear it again"));
    await settle();
    const calls = say.mock.calls as unknown as [string][];
    expect(calls.length).toBeGreaterThan(1);
    for (const [text] of calls) expect(text).not.toMatch(/Robin|Sky/);
  });

  it("moves the focus to each new heading", async () => {
    const { api, say } = await open(null);
    const at = () => document.activeElement?.textContent;
    expect(at()).toBe("Who’s this?");
    tap(button("Robin"));
    await settle();
    expect(at()).toBe("Hi, Robin!");
    tap(button("Let’s go"));
    await settle();
    await settle();
    expect(at()).toBe(ASK.say);
    api.answer.mockResolvedValueOnce({
      ok: true,
      value: { round: view({ turn: 5, lead: "Dig in.", feedback: "lesson" }) },
    });
    say.mockReturnValue(new Promise(() => {}));
    tap(button(/I don.t know/));
    expect(at()).toBe("Hmm…");
    await settle();
    expect(at()).toBe("Let’s work it out");
    tap(button("Go on"));
    expect(at()).toBe(ASK.say);
  });

  it("waits for the internet by itself", async () => {
    const { api } = await open(null);
    api.round.mockResolvedValueOnce({ ok: false, why: "offline" });
    tap(button("Robin"));
    await settle();
    expect(screen.getByText("Waiting for the internet")).toBeInTheDocument();
    await wait(4_100);
    expect(screen.getByText("Hi, Robin!")).toBeInTheDocument();
  });
});

describe("before and after a round", () => {
  it.each([
    [view({ status: "waiting", ask: null, lead: "Yes!" }), "That’s a round!"],
    [view({ status: "approved", ask: null, lead: "Yes!" }), "Approved!"],
    [view({ status: "redo", index: 0 }), "Have another go at these"],
  ])("%#: %s", async (round, title) => {
    const { say } = await play(round);
    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    expect(say.mock.calls.flat()).not.toContain("Yes!");
  });

  it.each(["enough_for_today", "no_questions"] as const)(
    "%s: warm words, and nothing about limits or time",
    async (why) => {
      const { api, container } = await play(
        view({ status: "approved", ask: null })
      );
      api.start.mockResolvedValueOnce({ ok: false, why });
      tap(button("New questions"));
      await settle();
      expect(container).not.toHaveTextContent(
        /limit|today|tomorrow|minutes|too many/i
      );
      expect(button("Okay")).toBeInTheDocument();
    }
  );

  it("goes on to another round while the last one waits", async () => {
    const { api } = await play(view({ status: "waiting", ask: null }));
    tap(button("Another round"));
    await settle();
    expect(api.start).toHaveBeenCalledWith("robin");
    expect(screen.getByText(ASK.say)).toBeInTheDocument();
  });

  it("has had enough, warmly, when three of them wait", async () => {
    const waiting = view({ status: "waiting", ask: null });
    const { api, say } = await play(waiting);
    api.start.mockResolvedValueOnce({
      ok: false,
      why: "waiting",
      round: waiting,
    });
    tap(button("Another round"));
    await settle();
    const name = "That’s plenty for now";
    expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    expect(lastOf(say)).toMatch(/^That’s plenty for now/);
    expect(screen.queryByRole("button", { name: "Another round" })).toBeNull();
    expect(button("Okay")).toBeInTheDocument();
  });

  it("finds out about the approval by itself", async () => {
    const { api } = await play(view({ status: "waiting", ask: null }));
    api.round.mockResolvedValue({
      ok: true,
      value: { round: view({ status: "approved", ask: null }) },
    });
    await wait(20_100);
    expect(screen.getByText("Approved!")).toBeInTheDocument();
  });
});

describe("a spoken question", () => {
  it("answers a press at once, and says it is listening only when it is", async () => {
    const { recorder } = await play(view());
    let isRunning = () => {};
    recorder.start.mockReturnValueOnce(
      new Promise<void>((done) => {
        isRunning = done;
      })
    );
    finger("pointerDown");
    expect(screen.getByText("Getting ready…")).toBeInTheDocument();
    await wait(1_600);
    expect(screen.getByText("Nearly there…")).toBeInTheDocument();
    expect(screen.queryByText("I’m listening!")).toBeNull();
    isRunning();
    await settle();
    expect(screen.getByText("I’m listening!")).toBeInTheDocument();
  });

  it("shows that it hears them, and says so when it doesn't", async () => {
    const { recorder } = await play(view());
    recorder.level.mockReturnValue(0.05);
    finger("pointerDown");
    await settle();
    await wait(200);
    expect(screen.getByText("I’m listening!")).toBeInTheDocument();
    await wait(3_200);
    expect(screen.getByText("I can’t hear you yet")).toBeInTheDocument();
    recorder.level.mockReturnValue(0.7);
    await wait(300);
    expect(screen.getByText("I can hear you!")).toBeInTheDocument();
    const bars = document.querySelectorAll<HTMLElement>("[data-wave] > *");
    expect(bars[bars.length - 1].style.transform).toBe("scaleY(0.700)");
    expect(bars[0].style.transform).toBe("scaleY(0.080)");
  });

  it("never says it can't hear them when it can't tell", async () => {
    await play(view());
    finger("pointerDown");
    await settle();
    await wait(6_000);
    expect(screen.getByText("I’m listening!")).toBeInTheDocument();
    expect(document.querySelector("[data-wave]")).toBeNull();
  });

  it("lets them type instead, from question to question", async () => {
    const { api } = await play(view());
    expect(screen.queryByRole("textbox")).toBeNull();
    tap(button("Type it"));
    expect(screen.getByRole("textbox")).toHaveFocus();
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "the bone" },
    });
    api.answer.mockResolvedValueOnce({
      ok: true,
      value: { round: view({ turn: 5 }) },
    });
    tap(button("Send"));
    await settle();
    expect(api.answer.mock.calls[0][1].given).toEqual({ typed: "the bone" });
    // Still typing, but no keyboard comes up over the next question.
    expect(screen.getByRole("textbox")).not.toHaveFocus();
    tap(button("Talk instead"));
    expect(document.querySelector("[data-mic]")).not.toBeNull();
  });

  it("offers no typing for a reading", async () => {
    await play(view({ ask: { ...ASK, isReadAloud: true }, canType: false }));
    expect(screen.queryByRole("button", { name: "Type it" })).toBeNull();
    expect(button(/Read it to me/)).toBeInTheDocument();
  });

  it("gives the button back after five seconds", async () => {
    const { recorder } = await play(view());
    recorder.start.mockReturnValueOnce(new Promise(() => {}));
    finger("pointerDown");
    finger("pointerUp");
    await wait(5_100);
    expect(button(/Try again/)).toBeInTheDocument();
  });

  it("asks for a grown-up without a microphone, and offers typing", async () => {
    const { api, recorder } = await play(view());
    act(() => recorder.release());
    tap(button("Hear it again"));
    recorder.open.mockRejectedValue(new MicError("denied"));
    await settle();
    finger("pointerDown");
    await settle();
    expect(screen.getByText(/Ask your grown-up to help/)).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "the bone" },
    });
    tap(button("Send"));
    await settle();
    expect(api.answer.mock.calls[0][1].given).toEqual({ typed: "the bone" });
  });

  it("lets them past a reading they can't be heard at", async () => {
    const { api, recorder } = await play(
      view({ ask: { ...ASK, isReadAloud: true }, canType: false })
    );
    tap(button("Hear it again"));
    recorder.open.mockRejectedValue(new MicError("none"));
    await settle();
    expect(screen.queryByRole("button", { name: /Skip it/ })).toBeNull();
    finger("pointerDown");
    await settle();
    expect(screen.queryByRole("textbox")).toBeNull();
    tap(button(/Skip it/));
    await settle();
    expect(api.answer.mock.calls[0][1].given).toEqual({ noMic: true });
  });

  it("takes no tap for a screen that has only just come under the finger", async () => {
    const twice = (name: RegExp | string) => {
      tap(button(name));
      const again = screen.queryByRole("button", { name });
      if (again) fireEvent.click(again);
    };
    const { api, say } = await open(null);
    twice("Robin");
    await settle();
    fireEvent.click(button("Let’s go"));
    expect(api.start).not.toHaveBeenCalled();
    api.answer.mockResolvedValueOnce({
      ok: true,
      value: {
        round: view({ turn: 1, index: 1, feedback: "lesson", lead: "Look." }),
      },
    });
    tap(button("Let’s go"));
    await settle();
    await settle();
    fireEvent.click(button(/I don.t know/));
    finger("pointerUp");
    expect(api.answer).not.toHaveBeenCalled();
    say.mockReturnValue(new Promise(() => {}));
    tap(button(/I don.t know/));
    await settle();
    // The lesson is there now, and "Go on" where that button was.
    fireEvent.click(button("Go on"));
    expect(button("Go on")).toBeInTheDocument();
    tap(button("Go on"));
    fireEvent.click(button(/I don.t know/));
    await settle();
    expect(api.answer).toHaveBeenCalledTimes(1);
  });

  it("ignores a palm that came down while the button was held", async () => {
    const { api } = await play(view());
    const dontKnow = button(/I don.t know/);
    finger("pointerDown");
    await settle();
    fireEvent.pointerDown(dontKnow);
    fireEvent.click(dontKnow, { detail: 1 });
    // Talk was let go first, the palm after it.
    fireEvent.pointerDown(dontKnow);
    finger("pointerUp");
    fireEvent.click(dontKnow, { detail: 1 });
    await settle();
    expect(api.answer).not.toHaveBeenCalled();
    // It listens on after a short press, and now they mean it.
    look();
    fireEvent.pointerDown(dontKnow);
    tap(dontKnow, { detail: 1 });
    await settle();
    expect(api.answer.mock.calls[0][1].given).toEqual({ dontKnow: true });
  });

  it("offers the explanation again when it is opened again in a lesson", async () => {
    const { say } = await play(
      view({ feedback: "lesson", lead: "Follow the bone." })
    );
    expect(say.mock.calls.flat()).not.toContain("Follow the bone.");
    tap(button("Hear that again"));
    expect(lastOf(say)).toBe("Follow the bone.");
  });

  it("keeps an answer safe with no internet", async () => {
    await play(view());
    tap(button(/I don.t know/));
    expect(screen.getByText("Hmm…")).toBeInTheDocument();
    await settle();
    expect(
      screen.getByText(/I’ve still got your answer. Keep me open/)
    ).toBeInTheDocument();
    expect(button("Try now")).toBeInTheDocument();
  });
});

describe("a tapped question", () => {
  it("picks first and sends second, and never says what a picture is", async () => {
    const { api, say, recorder, container } = await play(
      view({ ask: CLOCKS, canType: false })
    );
    expect(button("Pick one")).toBeDisabled();
    say.mockClear();
    tap(button("Picture B"));
    expect(button("Picture B")).toHaveAttribute("aria-pressed", "true");
    expect(api.answer).not.toHaveBeenCalled();
    expect(say).not.toHaveBeenCalled();
    tap(button("That’s my answer"));
    await settle();
    expect(api.answer.mock.calls[0][1].given).toEqual({ tapped: "1" });
    expect(recorder.open).not.toHaveBeenCalled();
    expect(container.innerHTML).not.toMatch(/9:00|nine/i);
  });

  it("never shows words that are there to be listened for", async () => {
    const quiet: AskView = {
      say: "Which one says ship?",
      otherWay: "Find the word ship.",
      quietChoices: true,
      isReadAloud: false,
      isTap: true,
      choices: ["sip", "shop", "chip"].map((label, i) => ({
        id: String(i),
        label,
      })),
    };
    const { say, container, api } = await play(
      view({ ask: quiet, feedback: "hint", lead: "Look for the sh in ship." })
    );
    expect(lastOf(say)).toBe("Which one says ship?");
    expect(container.innerHTML).not.toMatch(/\bship\b/);
    tap(button("Another way"));
    await settle();
    expect(lastOf(say)).toBe("Find the word ship.");
    say.mockClear();
    tap(button("sip"));
    expect(say).not.toHaveBeenCalled();
    say.mockReturnValue(new Promise(() => {}));
    api.answer.mockResolvedValueOnce({
      ok: true,
      value: {
        round: view({
          turn: 5,
          ask: quiet,
          feedback: "step_answer",
          lead: "The word is ship.",
        }),
      },
    });
    tap(button("That’s my answer"));
    await settle();
    expect(lastOf(say)).toBe("The word is ship.");
    expect(container.innerHTML).not.toMatch(/\bship\b/);
  });
});

describe("on the screen", () => {
  it("lights each word of the question, and rests the passage meanwhile", async () => {
    const { say } = await open(view());
    // The voice stays at the second word of whatever it is given to follow.
    say.mockImplementation(((_text: string, onWord?: (at: number) => void) => {
      onWord?.(1);
      return onWord ? new Promise(() => {}) : Promise.resolve("finished");
    }) as never);
    tap(button("Robin"));
    await settle();
    await settle();
    const lit = document.querySelectorAll("[data-lit]");
    expect([...lit].map((word) => word.textContent)).toEqual(["did"]);
    expect(screen.getByRole("heading", { name: ASK.say })).toContainElement(
      lit[0] as HTMLElement
    );
    expect(screen.getByRole("figure").className).toContain("opacity-40");
  });

  it("has one kind of apostrophe, and sends what it was sent", async () => {
    const ask: AskView = {
      say: "What's the captain's plan?",
      passage: "The captain’s hat is Sam's.",
      isReadAloud: false,
      isTap: true,
      choices: ["He'll sail.", "He won't."].map((label, i) => ({
        id: String(i),
        label,
      })),
    };
    const { api, say, container } = await play(
      view({ ask, canType: false, feedback: "hint", lead: "It isn't a joke." })
    );
    expect(container.textContent).not.toContain("'");
    for (const text of [
      "What’s the captain’s plan?",
      "The captain’s hat is Sam’s.",
      "He’ll sail.",
      "It isn’t a joke.",
    ]) {
      expect(container).toHaveTextContent(text);
    }
    // The voice gets the words as they came.
    expect(lastOf(say)).toBe("What's the captain's plan?");
    tap(button("He won’t."));
    expect(lastOf(say)).toBe("He won't.");
    // Picked is one colour, and "I don't know" another.
    expect(button("He won’t.").className).toContain("bg-dunno-ear");
    expect(button("He won’t.").className).not.toContain("bg-dunno-sun");
    expect(button(/I don.t know/).className).toContain("bg-dunno-sun");
    tap(button("That’s my answer"));
    await settle();
    expect(api.answer.mock.calls[0][1].given).toEqual({ tapped: "1" });
  });

  it("has none of the other kind in its own words", () => {
    const folder = path.join(__dirname, "..");
    for (const file of fs.readdirSync(folder)) {
      if (!file.endsWith(".tsx")) continue;
      const source = fs
        .readFileSync(path.join(folder, file), "utf8")
        .replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
      expect([file, source.match(/\w+(?:'|&apos;)\w+/g)]).toEqual([file, null]);
    }
  });
});

it("never draws a time, a speed or a score", async () => {
  const { container } = await play(view());
  await wait(60_000);
  expect(container).not.toHaveTextContent(
    /second|minute|score|faster|\d+\s*\/\s*\d+/i
  );
});
