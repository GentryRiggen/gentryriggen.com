import fs from "fs";
import path from "path";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { AskView, CurrentRound, RoundView } from "@/lib/quiz/api";
import type { QuizApi } from "@/lib/quiz/client/api";
import { DEVICE_KEY, saveDeviceKey } from "@/lib/quiz/client/deviceKey";
import { createKidInks, onThisIPad } from "@/lib/quiz/client/kidInks";
import { MicError } from "@/lib/quiz/client/recorder";
import { levelsBoat, monthBoat, newBoat } from "@/e2e/support/boats";
import type { KidBoat } from "@/lib/quiz/boat/view";
import { climbsOnThisIPad } from "@/lib/quiz/games/ledges/saved";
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
/** Each stage of the wait for an answer is there for a moment, at least. */
const seen = () => wait(450);
const wait = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));

/** As long as anybody takes to see a new screen. No timer runs meanwhile. */
const look = () => jest.setSystemTime(Date.now() + 600);
const tap: typeof fireEvent.click = (...what) => {
  look();
  return fireEvent.click(...what);
};

const INKS = "quiz:inks:v1";

interface Before {
  isPaired?: boolean;
  /** They have picked an ink on this iPad. */
  hasInk?: boolean;
  cheer?: CurrentRound["cheer"];
  /** Left out, the function is an older one. */
  boat?: KidBoat;
  sets?: CurrentRound["sets"];
}

async function open(
  round: RoundView | null,
  { isPaired = true, hasInk = isPaired, cheer, boat, sets }: Before = {}
) {
  if (isPaired) saveDeviceKey("key");
  if (hasInk) {
    const [robin, sky] = ["orange", "blue"];
    localStorage.setItem(
      INKS,
      JSON.stringify({
        robin: { color: robin, isSent: true },
        sky: { color: sky, isSent: true },
      })
    );
  }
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
      value: { round, cheer, sets },
    })),
    boat: jest.fn<ReturnType<QuizApi["boat"]>, [string]>(async () =>
      boat ? { ok: true, value: boat } : { ok: false, why: "not_found" }
    ),
    color: jest.fn<ReturnType<QuizApi["color"]>, Parameters<QuizApi["color"]>>(
      async () => ({ ok: true, value: {} })
    ),
    wake: jest.fn<ReturnType<QuizApi["wake"]>, Parameters<QuizApi["wake"]>>(
      async () => ({ ok: true, value: {} })
    ),
    ask: jest.fn<ReturnType<QuizApi["ask"]>, Parameters<QuizApi["ask"]>>(
      async () => ({ ok: true, value: {} })
    ),
    start: jest.fn<ReturnType<QuizApi["start"]>, [string, string?]>(
      async () => ({
        ok: true,
        value: { round: view({ index: 0, turn: 0 }) },
      })
    ),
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
        inks: createKidInks(api, onThisIPad()),
        voice: { say, hush: jest.fn(), forKid },
        createRecorder: () => recorder,
        climbs: climbsOnThisIPad(),
      }}
    />
  );
  await settle();
  return { api, say, forKid, recorder, ...drawn };
}

/** A passage comes before its question. */
async function haveRead() {
  const done = screen.queryByRole("button", { name: "I’ve read it" });
  if (!done) return;
  tap(done);
  await settle();
  await settle();
}

async function play(round: RoundView | null, before: Before = {}) {
  const opened = await open(round, before);
  tap(screen.getByRole("button", { name: "Robin" }));
  await settle();
  await settle();
  await haveRead();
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
  localStorage.clear();
  saveDeviceKey(null);
});
afterEach(() => jest.useRealTimers());

describe("getting in", () => {
  it("pairs with six numbers, and keeps only the key", async () => {
    const { api } = await open(null, { isPaired: false });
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
    await haveRead();
    expect(screen.getByText(ASK.say)).toBeInTheDocument();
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
      expect(lastOf(say)).toMatch(/^Don’t know\? Just say so\./);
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
    expect(lastOf(say)).toMatch(/^Don’t know\? Just say so\..*that’s okay\.$/);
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
    expect(at()).toBe("Read in your head");
    await haveRead();
    expect(at()).toBe(ASK.say);
    api.answer.mockResolvedValueOnce({
      ok: true,
      value: { round: view({ turn: 5, lead: "Dig in.", feedback: "lesson" }) },
    });
    say.mockReturnValue(new Promise(() => {}));
    tap(button(/I don.t know/));
    expect(at()).toMatch(/^Dunno is .*…$/);
    await seen();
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
    [view({ status: "waiting", ask: null, lead: "Yes!" }), "Hi, Robin!"],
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
    const { api, say } = await play(view({ status: "waiting", ask: null }));
    expect(lastOf(say)).toBe("Teach me some more?");
    tap(button("Let’s go"));
    await settle();
    expect(api.start).toHaveBeenCalledWith("robin");
    await haveRead();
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
    tap(button("Let’s go"));
    await settle();
    const name = "That’s plenty for now";
    expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    expect(lastOf(say)).toMatch(/^That’s plenty for now/);
    expect(screen.queryByRole("button", { name: "Let’s go" })).toBeNull();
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

describe("a round's end", () => {
  const known = [{ page: "7 and 3 more make 10.", doodle: "frame" }] as const;
  const later = [{ about: "why seeds need water", doodle: "drop" }] as const;
  const over = (recap: RoundView["recap"]) =>
    view({ status: "waiting", ask: null, turn: 5, lead: "Yes!", recap });
  const end = async (recap: RoundView["recap"]) => {
    const played = await play(view());
    played.api.answer.mockResolvedValueOnce({
      ok: true,
      value: { round: over(recap) },
    });
    played.api.round.mockResolvedValue({
      ok: true,
      value: { round: over(recap) },
    });
    tap(button(/I don.t know/));
    await seen();
    tap(button("Go on"));
    await settle();
    await settle();
    return played;
  };

  it("is what they taught him, and what is still to come", async () => {
    const { say, api } = await end({ known: [...known], later: [...later] });
    expect(
      screen.getByRole("heading", { name: "Today you taught me" })
    ).toBeInTheDocument();
    expect(screen.getByText("7 and 3 more make 10.")).toBeInTheDocument();
    expect(screen.getByText("Why seeds need water")).toBeInTheDocument();
    // All of it is for those who can't read it, too.
    expect(lastOf(say)).toMatch(
      /^Today you taught me\. 7 and 3 .*come back to these\. Why seeds.*grown-up can hear all of it\.$/
    );
    tap(button("Another round"));
    await settle();
    expect(api.start).toHaveBeenCalledWith("robin");
  });

  it("has kind words when nothing is dry yet", async () => {
    const { container } = await end({ known: [], later: [...later] });
    expect(container).toHaveTextContent("You dug into some tricky ones");
    expect(container).not.toHaveTextContent(/taught me|wrong|none|\b0\b/i);
    tap(button("That’s enough"));
    await settle();
    expect(screen.getByText("Who’s this?")).toBeInTheDocument();
  });

  it("is only a round when nobody says what came of it", async () => {
    await end(undefined);
    expect(
      screen.getByRole("heading", { name: "That’s a round!" })
    ).toBeInTheDocument();
    expect(button("Another round")).toBeInTheDocument();
  });
});

describe("a note from their grown-up", () => {
  const cheer = { text: "I loved your turtles." };

  it("is read out before anything else, and hangs there", async () => {
    const { say } = await play(view({ status: "approved", ask: null }), {
      cheer,
    });
    expect(
      screen.getByRole("heading", { name: "A note for you" })
    ).toBeInTheDocument();
    expect(screen.getByText(cheer.text)).toBeInTheDocument();
    expect(lastOf(say)).toMatch(
      /^Your grown-up says: I loved your turtles\. Approved!/
    );
  });

  it.each([null, undefined])("isn't there for %s", async (none) => {
    const { say } = await play(view({ status: "approved", ask: null }), {
      cheer: none,
    });
    expect(screen.queryByText("A note for you")).toBeNull();
    expect(lastOf(say)).toMatch(/^Approved!/);
  });
});

describe("sets from their grown-up", () => {
  const over = view({ status: "approved", ask: null });
  const sets = ["Lighthouses", "Sharks", "Bones", "Planets", "Fog"].map(
    (title, i) => ({ id: `set${i}`, title, left: i === 1 ? 0 : 3 })
  );
  const cards = () => screen.queryByLabelText("From your grown-up");

  it("hang there, three at most, and are read out", async () => {
    const { say } = await play(over, { sets });
    const shown = Array.from(cards()!.querySelectorAll("button"));
    // The one with nothing left to ask is off the line.
    expect(shown.map(({ textContent }) => textContent)).toEqual([
      "Lighthouses",
      "Bones",
      "Planets",
    ]);
    // His own voice as far as it goes, and then the titles, which have no clip.
    const all = [
      [expect.stringMatching(/Nice thinking\. From your grown-up:$/)],
      ["Lighthouses. Bones. Planets."],
    ];
    expect(say.mock.calls.slice(-2)).toEqual(all);
    say.mockClear();
    tap(button("Hear it again"));
    await settle();
    expect(say.mock.calls).toEqual(all);
    // And an ordinary round is still the way on.
    expect(button("New questions")).toBeEnabled();
  });

  it("start with a tap, once their title has been said", async () => {
    const { api, say } = await play(over, { sets });
    let said = () => {};
    say.mockReturnValueOnce(
      new Promise((done) => (said = () => done("finished")))
    );
    tap(button("Bones"));
    expect(lastOf(say)).toBe("Bones");
    expect(api.start).toHaveBeenCalledWith("robin", "set2");
    // Not twice, and not another one.
    expect(button("Planets")).toBeDisabled();
    await settle();
    expect(screen.queryByText("I’ve read it")).toBeNull();
    said();
    await settle();
    await haveRead();
    expect(screen.getByText(ASK.say)).toBeInTheDocument();
    expect(api.start).toHaveBeenCalledTimes(1);
  });

  it("start without a voice, too", async () => {
    const { say } = await play(over, { sets });
    say.mockReturnValueOnce(new Promise(() => {}));
    tap(button("Bones"));
    await wait(3_100);
    await haveRead();
    expect(screen.getByText(ASK.say)).toBeInTheDocument();
  });

  it("say so when one was taken back, and show what there is", async () => {
    const { api, say } = await play(over, { sets });
    api.start.mockResolvedValueOnce({ ok: false, why: "no_questions" });
    api.round.mockResolvedValue({
      ok: true,
      value: { round: over, sets: [sets[2]] },
    });
    tap(button("Lighthouses"));
    await settle();
    await settle();
    expect(say.mock.calls.flat()).toContain("That one isn’t here any more.");
    expect(screen.queryByRole("button", { name: "Lighthouses" })).toBeNull();
    expect(button("Bones")).toBeEnabled();
  });

  describe("at the end of the first part of one", () => {
    const recap = {
      known: [{ page: "It is high.", doodle: "boat" }],
      later: [],
    };
    const done = view({
      status: "waiting",
      ask: null,
      setId: "set0",
      recap,
    } as never);
    const finish = async (left: number) => {
      const played = await play(view({ setId: "set0" }), {
        sets: [],
      });
      const { api } = played;
      await haveRead();
      api.answer.mockResolvedValueOnce({ ok: true, value: { round: done } });
      api.round.mockResolvedValue({
        ok: true,
        value: { round: done, sets: [{ ...sets[0], left }, sets[2]] },
      });
      tap(button("I don’t know"));
      await seen();
      await wait(5_000);
      return played;
    };

    it("offers the rest of it, and an ordinary round", async () => {
      const { api, say } = await finish(3);
      expect(screen.getByText("Today you taught me")).toBeInTheDocument();
      expect(button("Another round")).toBeEnabled();
      expect(screen.queryByText("Bones")).toBeNull();
      expect(lastOf(say)).toBe("More of Lighthouses?");
      say.mockClear();
      tap(button("Hear it again"));
      await settle();
      expect(say.mock.calls).toEqual([
        [expect.stringMatching(/^Today/)],
        ["More of Lighthouses?"],
      ]);
      tap(button("More of Lighthouses"));
      await settle();
      expect(api.start).toHaveBeenCalledWith("robin", "set0");
    });

    it("doesn't when that was all", async () => {
      const { say } = await finish(0);
      expect(button("Another round")).toBeEnabled();
      expect(screen.queryByText(/More of/)).toBeNull();
      expect(lastOf(say)).toMatch(/^Today/);
    });
  });

  it("wait for the round there is to finish, and say so", async () => {
    const { api, say } = await play(view(), { sets });
    await haveRead();
    tap(button("Stop for now"));
    await settle();
    expect(cards()).toBeNull();
    const next = screen.getByLabelText("Next, from your grown-up");
    // Two of them: there are more words on this one.
    expect(next.querySelectorAll("button")).toHaveLength(2);
    expect(say.mock.calls.flat().at(-2)).toMatch(
      /left them\. Next, from your grown-up:$/
    );
    expect(lastOf(say)).toBe("Lighthouses. Bones.");
    tap(button("Lighthouses"));
    expect(lastOf(say)).toBe("First your questions. Then this one.");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "First your questions. Then Lighthouses."
    );
    expect(api.start).not.toHaveBeenCalled();
    tap(button("Carry on"));
    expect(screen.getByText(ASK.say)).toBeInTheDocument();
  });

  it("hang under a note, when there is one", async () => {
    const { say } = await play(over, { sets, cheer: { text: "Well done." } });
    expect(screen.getByText("Well done.")).toBeInTheDocument();
    expect(cards()).not.toBeNull();
    expect(say.mock.calls.flat().at(-2)).toMatch(
      /^Your grown-up says: Well done\. Approved!/
    );
  });

  it("aren't there while something else comes first, or an older function answers", async () => {
    const back = view({ status: "redo", index: 0 });
    const all: [RoundView, Before][] = [
      [back, { sets }],
      [over, {}],
      [over, { sets: [] }],
      [over, { sets: [sets[1]] }],
    ];
    for (const [round, before] of all) {
      const { unmount } = await play(round, before);
      expect(cards()).toBeNull();
      unmount();
    }
    const { api } = await play(over, { sets });
    api.start.mockResolvedValueOnce({ ok: false, why: "enough_for_today" });
    tap(button("Bones"));
    await settle();
    expect(screen.getByText("That’s all from me for now")).toBeInTheDocument();
    expect(cards()).toBeNull();
  });
});

describe("their ink", () => {
  const ink = () =>
    document
      .querySelector("[data-testid=dunno] > div")
      ?.getAttribute("data-ink");

  it("is theirs to pick the first time, and one tap keeps the one he is in", async () => {
    const { api } = await play(null as never, { hasInk: false });
    expect(screen.getByRole("heading", { name: "Pick a color" })).toHaveFocus();
    expect(button("Tangerine")).toHaveAttribute("aria-pressed", "true");
    tap(button("That’s the one"));
    await settle();
    expect(screen.getByText("Hi, Robin!")).toBeInTheDocument();
    expect(api.color).toHaveBeenCalledWith("robin", "orange");
    tap(button("Not Robin?"));
    await settle();
    tap(button("Robin"));
    await settle();
    expect(screen.getByText("Hi, Robin!")).toBeInTheDocument();
  });

  it("changes at once, all over the page, and is kept for that child", async () => {
    const { api, say } = await play(null as never);
    expect(ink()).toBe("orange");
    tap(button("Change my color"));
    tap(button("Grape"));
    expect(ink()).toBe("purple");
    expect(lastOf(say)).toBe("Grape");
    expect(api.color).not.toHaveBeenCalled();
    tap(button("That’s the one"));
    await settle();
    expect(ink()).toBe("purple");
    expect(api.color).toHaveBeenCalledWith("robin", "purple");
    expect(JSON.parse(localStorage.getItem(INKS)!).robin.color).toBe("purple");
    tap(button("Not Robin?"));
    await settle();
    tap(button("Sky"));
    await settle();
    expect(ink()).toBe("blue");
  });
});

describe("something to read first", () => {
  it("is alone on the screen, and the question comes after it", async () => {
    const { say } = await open(view());
    tap(button("Robin"));
    await settle();
    await settle();
    expect(screen.getByTestId("passage")).toHaveTextContent(
      "Sam hid the bone."
    );
    expect(screen.queryByText(ASK.say)).toBeNull();
    expect(document.querySelector("[data-mic]")).toBeNull();
    expect(screen.queryByRole("button", { name: /I don.t know/ })).toBeNull();
    tap(button("Read it to me"));
    expect(lastOf(say)).toBe("Sam hid the bone.");
    await settle();
    await haveRead();
    expect(screen.getByText(ASK.say)).toBeInTheDocument();
    expect(screen.getByTestId("passage")).toBeInTheDocument();
    expect(document.querySelector("[data-mic]")).not.toBeNull();
  });
});

describe("while an answer is worked on", () => {
  it("leaves the question where it is, and nothing else to press", async () => {
    const { api } = await play(view());
    api.answer.mockReturnValueOnce(new Promise(() => {}));
    finger("pointerDown");
    await wait(1_000);
    finger("pointerUp");
    await settle();
    const area = screen.getByTestId("wait");
    const stages = () =>
      [...area.querySelectorAll("[data-stage]")].map((one) =>
        one.getAttribute("data-stage")
      );
    expect(area).toHaveAttribute("role", "status");
    expect(area).toHaveTextContent("Sending your words…");
    expect(stages()).toEqual(["now", "next", "next"]);
    // What they were asked about is all still there.
    expect(screen.getByRole("heading", { name: ASK.say })).toBeInTheDocument();
    expect(screen.getByTestId("passage")).toBeVisible();
    // And where they answered is out of reach.
    expect(screen.queryByRole("button", { name: /I don.t know/ })).toBeNull();
    const talk = document.querySelector("[data-mic]");
    expect(talk?.closest("[inert]")).not.toBeNull();
    expect(button("Hear it again")).toBeDisabled();
    await wait(1_700);
    expect(area).toHaveTextContent("Dunno is listening…");
    expect(stages()).toEqual(["done", "now", "next"]);
    await wait(4_000);
    expect(area).toHaveTextContent(/thinking it over…|writing it down…/);
    expect(stages()).toEqual(["done", "done", "now"]);
    await wait(7_500);
    expect(area).toHaveTextContent(
      /This one’s taking a bit longer\.\s*I’ve still got your words\./
    );
    expect(screen.getByRole("heading", { name: ASK.say })).toBeInTheDocument();
    expect(api.answer).toHaveBeenCalledTimes(1);
  });
});

describe("a question that takes a few steps", () => {
  const drops = () => screen.queryByRole("img", { name: /^Step/ });

  it("shows how far they are through it, once they have done one", async () => {
    await play(view({ part: { done: 2, left: 3 } }));
    expect(drops()).toHaveAccessibleName("Step 3 of 5 of this question");
    expect(screen.getByText("3 to go")).toBeInTheDocument();
  });

  it("has nothing to count at the first ask", async () => {
    await play(view({ part: { done: 0, left: 1 } }));
    expect(drops()).toBeNull();
  });
});

describe("a right answer", () => {
  it("goes on by itself, or with a tap", async () => {
    const { api, say } = await play(view({ ask: CLOCKS, canType: false }));
    api.answer.mockResolvedValueOnce({
      ok: true,
      value: {
        round: view({
          index: 3,
          turn: 5,
          feedback: "yes",
          lead: "Yes! 7 and 3 make 10.",
          line: [null, null, { is: "known", doodle: "frame" }],
        }),
      },
    });
    tap(button("Picture B"));
    tap(button("That’s my answer"));
    await seen();
    expect(lastOf(say)).toBe("Yes! 7 and 3 make 10.");
    expect(screen.getByRole("heading", { name: "Yes!" })).toBeInTheDocument();
    expect(screen.getByText("7 and 3 make 10.")).toBeInTheDocument();
    await wait(2_000);
    expect(screen.queryByText("7 and 3 make 10.")).toBeNull();
    expect(button("I’ve read it")).toBeInTheDocument();
  });
});

describe("Dunno's own work", () => {
  const claim = "A robot has 5 rows of 3. I got 8.";
  const check = view({
    total: 6,
    index: 5,
    ask: {
      say: `${claim} Am I right?`,
      isReadAloud: false,
      isTap: true,
      choices: ["Yes", "No"].map((label, i) => ({ id: String(i), label })),
    },
    check: { claim, says: "Now you check me." },
  });
  const then = view({
    ...check,
    turn: 5,
    ask: { say: "Where did I go wrong?", isReadAloud: false, isTap: false },
    lead: "Oh no. Show me.",
    check: { claim, says: "Oh no. Show me." },
  });
  const end = (wasRight: boolean, feedback: RoundView["feedback"]) =>
    view({
      ...then,
      status: "waiting",
      total: 5,
      turn: 6,
      ask: null,
      feedback,
      lead: "Oh! 15. 5 rows of 3 is 15.",
      check: {
        claim,
        says: "Oh! 15.",
        end: { look: "5 rows of 3 is 15.", wasRight },
      },
    });
  const paper = () => screen.getByTestId("working");

  it("stays up from yes or no until he has put it right", async () => {
    const { api } = await play(check);
    expect(screen.getByRole("img", { name: "Question 6 of 6" })).toBeVisible();
    // Each step of it on a line of its own.
    expect(
      Array.from(paper().children, ({ textContent }) => textContent)
    ).toEqual(["A robot has 5 rows of 3.", "I got 8."]);
    expect(screen.getByRole("heading")).toHaveTextContent("Am I right?");
    expect(screen.getByText("Now you check me.")).toBeInTheDocument();
    api.answer.mockResolvedValueOnce({ ok: true, value: { round: then } });
    tap(button("No"));
    tap(button("That’s my answer"));
    await seen();
    expect(screen.getByRole("heading")).toHaveTextContent(
      "Where did I go wrong?"
    );
    expect(paper()).toHaveTextContent("I got 8.");
    await wait(1_000);
    expect(screen.getByText("Teach me!")).toBeInTheDocument();
    api.answer.mockResolvedValueOnce({
      ok: true,
      value: { round: end(false, "yes") },
    });
    tap(button(/I don’t know/));
    await seen();
    expect(screen.getByRole("heading")).toHaveTextContent("Oh! 15.");
    expect(screen.getByText("5 rows of 3 is 15.")).toBeInTheDocument();
    expect(paper()).toHaveClass("line-through");
    // It is still the last on the line.
    expect(screen.getByRole("img", { name: "Question 6 of 6" })).toBeVisible();
  });

  it.each([
    [true, "yes"],
    [true, "answer"],
    [false, "answer"],
  ] as const)(
    "never tells a child they were wrong (he was right: %s, %s)",
    async (wasRight, feedback) => {
      const { api } = await play(then);
      api.answer.mockResolvedValueOnce({
        ok: true,
        value: { round: end(wasRight, feedback) },
      });
      tap(button(/I don’t know/));
      await seen();
      expect(document.body).not.toHaveTextContent(/wrong|the answer/i);
      expect(screen.getByText("5 rows of 3 is 15.")).toBeInTheDocument();
      expect(screen.queryByTestId("working") === null).toBe(wasRight);
    }
  );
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
    await seen();
    await haveRead();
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
    await haveRead();
    fireEvent.click(button(/I don.t know/));
    finger("pointerUp");
    expect(api.answer).not.toHaveBeenCalled();
    say.mockReturnValue(new Promise(() => {}));
    tap(button(/I don.t know/));
    await seen();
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
    expect(screen.getByTestId("wait")).toHaveTextContent(/^Dunno is .*…$/);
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
    await seen();
    expect(lastOf(say)).toBe("The word is ship.");
    expect(container.innerHTML).not.toMatch(/\bship\b/);
  });
});

describe("on the screen", () => {
  it("lights each word of the question, and rests the passage meanwhile", async () => {
    const { say } = await play(view());
    // The voice stays at the second word of whatever it is given to follow.
    say.mockImplementation(((_text: string, onWord?: (at: number) => void) => {
      onWord?.(1);
      return onWord ? new Promise(() => {}) : Promise.resolve("finished");
    }) as never);
    tap(button("Hear it again"));
    await settle();
    await settle();
    const lit = document.querySelectorAll("[data-lit]");
    expect([...lit].map((word) => word.textContent)).toEqual(["did"]);
    expect(screen.getByRole("heading", { name: ASK.say })).toContainElement(
      lit[0] as HTMLElement
    );
    expect(screen.getByRole("figure").className).toContain("opacity-60");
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
    const has = (name: RegExp | string, ground: string) =>
      button(name).querySelector(`.${ground}`) !== null;
    expect(has("He won’t.", "bg-dunno-ear")).toBe(true);
    expect(has("He won’t.", "bg-dunno-sun")).toBe(false);
    expect(has(/I don.t know/, "bg-dunno-sun")).toBe(true);
    tap(button("That’s my answer"));
    await settle();
    expect(api.answer.mock.calls[0][1].given).toEqual({ tapped: "1" });
  });

  it("has none of the other kind in its own words", () => {
    const folder = path.join(__dirname, "..");
    const files = ["", "ink", "round"].flatMap((part) =>
      fs
        .readdirSync(path.join(folder, part))
        .map((file) => path.join(part, file))
    );
    expect(files).toContain("round/Asked.tsx");
    for (const file of files) {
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

describe("my boat", () => {
  const over = view({ status: "waiting", ask: null, line: [] });
  const board = async (boat = monthBoat(), round: RoundView | null = over) => {
    const opened = await play(round, { boat });
    tap(button("My boat"));
    await settle();
    look();
    return opened;
  };

  it("isn't there when the function has never heard of it", async () => {
    await play(over);
    expect(screen.queryByRole("button", { name: "My boat" })).toBeNull();
    expect(button("Let’s go")).toBeInTheDocument();
  });

  it("is theirs, with what is next said aloud and shown", async () => {
    const { api, say } = await board();
    expect(api.boat).toHaveBeenCalledWith("robin");
    expect(screen.getByRole("heading", { name: "My boat" })).toHaveFocus();
    expect(screen.getByText(/Next up: Main idea\./)).toBeInTheDocument();
    expect(lastOf(say)).toMatch(/^You got one .+\. Next up: Main idea\.$/);
    expect(button(/^Main idea\. Getting there, Next$/)).toBeInTheDocument();
    expect(button(/^Fractions\. Not yet$/)).toBeInTheDocument();
    // No climbs on this iPad, so nothing about them.
    expect(screen.queryByRole("button", { name: /climb/ })).toBeNull();
  });

  it("opens a room: what stumped them, and the same one now", async () => {
    const { say } = await board();
    tap(button(/^Multiplying and dividing/));
    const card = within(screen.getByRole("dialog"));
    expect(card.getByText("How many seeds in 3 rows of 4.")).toBeVisible();
    expect(card.getByText("3 rows of 4 is 12. Count every row!")).toBeVisible();
    expect(lastOf(say)).toMatch(
      /^Multiplying and dividing\. .*Next\. Tell if groups are equal\. .*How many seeds .* Now you’ve got it! .* Count every row!$/
    );
    tap(card.getByRole("button", { name: "Hear it again" }));
    expect(say.mock.calls.slice(-2)[0]).toEqual(say.mock.lastCall);
    tap(card.getByRole("button", { name: "Back to my boat" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(lastOf(say)).toMatch(/Next up/);
  });

  it("opens with a keyboard too, and shuts with Escape", async () => {
    await board();
    fireEvent.keyDown(button(/^Fractions/), { key: "Enter" });
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "I haven’t asked you about this yet."
    );
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("tells what the looks mean", async () => {
    const { say } = await board(newBoat());
    expect(lastOf(say)).toMatch(/^This is our boat!/);
    tap(button("What do the rooms mean?"));
    const card = screen.getByRole("dialog");
    for (const look of ["Not yet", "Getting there", "You got it"]) {
      expect(card).toHaveTextContent(look);
      expect(lastOf(say)).toContain(`${look}.`);
    }
    // Nobody has any harder ones yet.
    expect(card).not.toHaveTextContent("Harder");
  });

  describe("with a room that naps, and one to ask for", () => {
    const text = () => screen.getByRole("dialog").textContent;

    it("says which one got harder, and only that", async () => {
      const { say } = await board(levelsBoat());
      const line = "You’re ready for harder ones: Word meaning!";
      expect(screen.getByText(line)).toBeInTheDocument();
      expect(lastOf(say)).toBe(`${line} Next up: Main idea.`);
    });

    it("wakes it when they want it to, and never says it is locked", async () => {
      const { api, say } = await board(levelsBoat());
      tap(button(/^Place value\. You got it, Having a nap$/));
      expect(text()).toContain(
        "This room is having a nap while the others catch up."
      );
      tap(button("Wake it up"));
      await settle();
      expect(api.wake).toHaveBeenCalledWith("robin", "place-value");
      expect(text()).toContain("It’s awake! I’ll ask you about it again.");
      expect(lastOf(say)).toBe("It’s awake! I’ll ask you about it again.");
      expect(screen.queryByRole("button", { name: "Wake it up" })).toBeNull();
      tap(button("Back to my boat"));
      expect(button(/^Place value\. You got it$/)).toBeInTheDocument();
      // The games are where they were.
      tap(button("Back"));
      await settle();
      expect(button("Play")).toBeEnabled();
    });

    it("asks for one next time, and says so on the boat", async () => {
      const { api, say } = await board(levelsBoat());
      tap(button(/^Working it out/));
      tap(button("Ask me one next time"));
      await settle();
      expect(api.ask).toHaveBeenCalledWith("robin", "inference");
      expect(lastOf(say)).toBe("I’ll ask you one next time.");
      tap(button("Back to my boat"));
      expect(screen.getByText(/Next up: Working it out\./)).toBeVisible();
      tap(button(/^Working it out\. Not yet, Next$/));
      expect(text()).toContain("I’ll ask you one next time.");
      expect(
        screen.queryByRole("button", { name: "Ask me one next time" })
      ).toBeNull();
    });

    it("says why it didn't work, and may be pressed again", async () => {
      const { api, say } = await board(levelsBoat());
      api.wake.mockResolvedValueOnce({ ok: false, why: "offline" });
      tap(button(/^Place value/));
      tap(button("Wake it up"));
      await settle();
      expect(text()).toContain("I can’t find the internet.");
      expect(lastOf(say)).toContain("internet");
      tap(button("Wake it up"));
      await settle();
      expect(text()).toContain("It’s awake!");
    });

    it("says so when there is no new one to ask, and promises nothing", async () => {
      const { api, say } = await board(levelsBoat());
      api.ask.mockResolvedValueOnce({ ok: false, why: "no_questions" });
      const { rooms, ...rest } = levelsBoat();
      const inference = { ...rooms.inference, mayAsk: undefined };
      api.boat.mockResolvedValueOnce({
        ok: true,
        value: { ...rest, rooms: { ...rooms, inference } },
      });
      tap(button(/^Working it out/));
      tap(button("Ask me one next time"));
      await settle();
      const line = "I don’t have a new one about this right now.";
      expect(text()).toContain(line);
      expect(lastOf(say)).toBe(line);
      expect(
        screen.queryByRole("button", { name: "Ask me one next time" })
      ).toBeNull();
      tap(button("Back to my boat"));
      expect(screen.queryByText(/Next up: Working it out/)).toBeNull();
    });

    it("offers nothing on a boat from an older function", async () => {
      await board(monthBoat());
      tap(button(/^Fractions/));
      expect(
        within(screen.getByRole("dialog")).getAllByRole("button")
      ).toHaveLength(2);
    });

    it("tells what a nap looks like, once there is one", async () => {
      await board(levelsBoat());
      tap(button("What do the rooms mean?"));
      expect(text()).toContain("Having a nap");
      expect(text()).toContain("You can wake it up.");
    });
  });

  it("knows of the ledges what this iPad knows", async () => {
    localStorage.setItem(
      "quiz:ledges:v1",
      JSON.stringify({
        robin: {
          best: 24,
          rung: 9,
          facts: { "×6,7": { right: 3, ms: 2000, firstMs: 9000, at: 5 } },
        },
        sky: { best: 99 },
      })
    );
    const { say } = await board();
    tap(button("Your highest climb: 24"));
    expect(lastOf(say)).toMatch(/24\sledges/);
    expect(screen.getByText(/24\sledges/)).toBeInTheDocument();
    tap(button(/^Multiplying/));
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "6 × 7 isn’t slow any more."
    );
  });

  it("starts an ordinary round", async () => {
    const { api } = await board();
    tap(button("Let’s go"));
    await settle();
    expect(api.start).toHaveBeenCalledWith("robin");
    expect(screen.queryByRole("heading", { name: "My boat" })).toBeNull();
  });

  it("says why there is none, and is still a boat", async () => {
    const { api, say } = await board();
    api.start.mockResolvedValueOnce({ ok: false, why: "offline" });
    tap(button("Let’s go"));
    await settle();
    expect(screen.getByRole("alert")).toHaveTextContent("internet");
    expect(lastOf(say)).toContain("internet");
    // Home has the words for this one.
    api.start.mockResolvedValueOnce({ ok: false, why: "waiting" });
    tap(button("Let’s go"));
    await settle();
    expect(
      screen.getByRole("heading", { name: "That’s plenty for now" })
    ).toBeInTheDocument();
    expect(button("My boat")).toBeInTheDocument();
  });

  it("goes back home, and is fetched again after a round", async () => {
    const { api } = await board();
    tap(button("Back"));
    await settle();
    expect(screen.getByRole("heading", { name: "Hi, Robin!" })).toBeVisible();
    const before = api.boat.mock.calls.length;
    api.round.mockResolvedValue({
      ok: true,
      value: { round: { ...over, status: "approved" } },
    });
    await wait(20_000);
    expect(api.boat).toHaveBeenCalledTimes(before + 1);
  });
});
