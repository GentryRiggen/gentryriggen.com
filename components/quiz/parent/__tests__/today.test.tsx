import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ParentRound } from "@/lib/quiz/api";
import {
  answer,
  item,
  round,
} from "@/lib/quiz/client/__tests__/parentFixtures";
import {
  button,
  calls,
  HOUR,
  later,
  open,
  openQuestion,
  openRound,
  press,
  REVIEW,
  ROW,
  setUp,
  tap,
  world,
} from "./parentHarness";

jest.mock("@/lib/firebase/client");
jest.mock("@/lib/firebase/config", () => ({
  isFirebaseConfigured: () => true,
}));
jest.mock("next/font/local", () => ({
  __esModule: true,
  default: () => ({ variable: "font" }),
}));

/** As the function sends it now. The fixtures are as an older one did. */
const fresh = (change: Partial<ParentRound> = {}) =>
  round({
    toCheck: 0,
    best: { answerId: "a1", about: "why the dog barked" },
    tookMs: 9 * 60_000,
    items: [
      item({ about: "why the dog barked", page: "He smelled his bone." }),
      item({
        questionId: "q2",
        skill: "science",
        result: "learned",
        about: "why you can't see stars in the day",
        page: "The sun hides the stars.",
      }),
    ],
    ...change,
  });
const NOTE = "I heard you. Great explaining!";
const APPROVED = /^Robin's round is approved\./;

beforeEach(() => {
  setUp();
  world.stored = fresh();
});
afterEach(() => jest.restoreAllMocks());

const card = async () =>
  (await screen.findByRole("button", { name: ROW })).closest("li")!;

describe("a round on the front page", () => {
  it("is all there: how it went, their voice, and what to ask about", async () => {
    await open();
    expect(button("Today")).toHaveAttribute("aria-current", "page");
    const it = await card();
    expect(it).toHaveTextContent("2 questions · 9 min");
    expect(it).toHaveTextContent("1 knew it1 learned it");
    expect(
      within(it).getByRole("button", {
        name: "Hear Robin explain why the dog barked",
      })
    ).toBeVisible();
    expect(it).toHaveTextContent(
      "Ask tonight aboutwhy you can’t see stars in the dayThe sun hides the stars."
    );
    expect(within(it).getByRole("button", { name: "Approve" })).toBeVisible();
  });

  it("says when they put Dunno right, and nothing when they didn't", async () => {
    const check = {
      questionId: "q2",
      about: "why you can't see stars in the day",
      result: "explained",
    } as const;
    world.stored = fresh({ check });
    const { unmount } = await open();
    expect(await card()).toHaveTextContent(
      "Put Dunno right about why you can’t see stars in the day"
    );
    unmount();
    world.stored = fresh({ check: { ...check, result: "missed" } });
    await open();
    expect(await card()).not.toHaveTextContent(/Dunno/);
  });

  it("plays their voice right there", async () => {
    const audio = {
      play: jest.fn(async () => {}),
      pause: jest.fn(),
      load: jest.fn(),
      addEventListener: jest.fn(),
      removeAttribute: jest.fn(),
    };
    jest.spyOn(window, "Audio").mockImplementation(() => audio as never);
    await open();
    await tap(await screen.findByRole("button", { name: /^Hear Robin/ }));
    await waitFor(() => expect(calls("GET /parent/audio/a1")).toHaveLength(1));
    // It isn't there after all, and says so.
    expect(await screen.findByRole("button", { name: /^Hear/ })).toBeVisible();
  });

  it("says when the recording is gone", async () => {
    jest.spyOn(window, "Audio").mockImplementation(
      () =>
        ({
          play: async () => {},
          pause: () => {},
          load: () => {},
          addEventListener: () => {},
          removeAttribute: () => {},
        }) as never
    );
    world.refuse["GET /parent/audio/a1"] = {
      status: 410,
      body: { error: "gone" },
    };
    await open();
    await tap(await screen.findByRole("button", { name: /^Hear Robin/ }));
    expect(await screen.findByText(/recording isn’t there/)).toBeVisible();
  });

  it("goes without what there isn't", async () => {
    world.stored = fresh({ best: null, tookMs: null, items: [item()] });
    await open();
    const it = await card();
    expect(it).toHaveTextContent("1 question");
    expect(it).not.toHaveTextContent(/Hear Robin|Ask tonight| min/);
  });

  it("opens the round when something in it has to be checked", async () => {
    world.stored = fresh({
      toCheck: 2,
      items: [item({ result: "needs_parent" })],
    });
    await open();
    await tap(
      await screen.findByRole("button", { name: "2 for you to check" })
    );
    expect(
      await screen.findByRole("heading", { name: "Robin’s round" })
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
  });

  it("is only opened, with a function too old to take a yes from here", async () => {
    world.stored = round();
    delete (world.stored as Partial<ParentRound>).turn;
    await open();
    await tap(await screen.findByRole("button", { name: "Look through it" }));
    expect(
      await screen.findByRole("heading", { name: "Robin’s round" })
    ).toBeVisible();
  });

  it("never approves over what they chose in it and didn't send", async () => {
    await openRound();
    await openQuestion();
    await press(/^Not yet/);
    await press("Robin’s round");
    await press("Back to Today");
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
    await press("Go on with this round");
    expect(
      await screen.findByRole("button", { name: "Approve" })
    ).toBeVisible();
  });
});

describe("approving from the front page", () => {
  const review = () => calls(REVIEW).map(({ body }) => body);
  const yes = (more: object = {}) => ({
    turn: 9,
    results: {},
    seenFlags: [],
    then: { approve: true, ...more },
  });

  it("takes one more tap without a note, and never a double one", async () => {
    await open();
    await screen.findByText("Ready to review");
    later();
    await userEvent.dblClick(button("Approve"));
    expect(screen.getByText(/Dunno reads it out to them/)).toBeVisible();
    // The second half may land on a ready one.
    await userEvent.click(button(NOTE));
    expect(button(NOTE)).toHaveAttribute("aria-pressed", "false");
    expect(review()).toEqual([]);
    later();
    await userEvent.dblClick(button("Just approve"));
    expect(await screen.findByText(APPROVED)).toHaveTextContent(
      "Robin's round is approved. Tonight, ask about why you can’t see stars in the day."
    );
    expect(review()).toEqual([yes()]);
    expect(await screen.findByText(/all caught up/)).toBeVisible();
  });

  it("sends a ready note, or their own words, or neither", async () => {
    await open();
    await screen.findByText("Ready to review");
    await press("Approve");
    await press(NOTE);
    expect(button(NOTE)).toHaveAttribute("aria-pressed", "true");
    await press(NOTE);
    expect(button("Just approve")).toBeVisible();
    await press(NOTE);
    // Their own takes its place.
    const own = screen.getByLabelText("Or your own words");
    await userEvent.type(own, "  Well{Enter}done! ");
    expect(button(NOTE)).toHaveAttribute("aria-pressed", "false");
    await press("Go back");
    await press("Approve");
    expect(screen.getByLabelText("Or your own words")).toHaveValue(
      "  Well done! "
    );
    await press("Approve and send it");
    expect(await screen.findByText(APPROVED)).toHaveTextContent(
      /will read them your note/
    );
    expect(review()).toEqual([yes({ cheer: "Well done!" })]);
  });

  it("takes 140 letters and says when it gets full", async () => {
    await open();
    await screen.findByText("Ready to review");
    await press("Approve");
    const own = screen.getByLabelText("Or your own words");
    await userEvent.click(own);
    await userEvent.paste("a".repeat(120));
    expect(screen.getByText("Room for 20 more")).toBeVisible();
    await userEvent.paste("a".repeat(50));
    expect((own as HTMLTextAreaElement).value).toHaveLength(140);
    expect(screen.getByText(/as long as it can be/)).toBeVisible();
  });

  it("keeps the note when it doesn't get there", async () => {
    await open();
    await screen.findByText("Ready to review");
    await press("Approve");
    await press(NOTE);
    world.refuse[REVIEW] = { status: 503, body: { error: "busy" } };
    await press("Approve and send it");
    expect(await screen.findByText(/Dunno is busy/)).toBeVisible();
    world.refuse = {};
    await press("Approve and send it");
    await screen.findByText(APPROVED);
    expect(review()[1]).toEqual(yes({ cheer: NOTE }));
  });

  it("says that nothing was sent when it has changed since", async () => {
    await open();
    await screen.findByText("Ready to review");
    await press("Approve");
    world.refuse[REVIEW] = { status: 409, body: { error: "round_changed" } };
    world.stored = fresh({ turn: 12 });
    await press("Just approve");
    expect(await screen.findByText(/nothing was sent/)).toBeVisible();
    world.refuse = {};
    await waitFor(() =>
      expect(calls("GET /parent/rounds?status=waiting")).toHaveLength(2)
    );
    await press("Approve");
    await press("Just approve");
    await screen.findByText(APPROVED);
    expect(review()[1]).toMatchObject({ turn: 12 });
  });
});

describe("a note from inside the round", () => {
  it("goes with the yes, and is shown with the round after", async () => {
    await openRound();
    await press("Approve");
    expect(screen.getByText(/can’t change it after/)).toBeVisible();
    await press(NOTE);
    await press("Approve and send it");
    expect(await screen.findByText(APPROVED)).toHaveTextContent(
      "Robin's round is approved. Dunno will read them your note."
    );
    expect(calls(REVIEW)[0].body).toMatchObject({
      then: { approve: true, cheer: NOTE },
    });
    world.stored = { ...world.stored, cheer: NOTE };
    await press(ROW);
    expect(await screen.findByText(NOTE)).toHaveTextContent(
      `Your note: ${NOTE}`
    );
  });

  it("may go with another go, when they ask for it", async () => {
    world.stored = fresh({ items: [item({ result: "not_yet" })] });
    await openRound();
    await press("Send some back");
    expect(screen.queryByText(/Dunno reads it out/)).toBeNull();
    await press("Add a note");
    await press(/one together tomorrow/);
    await press("Send back 1 question");
    expect(await screen.findByText(/^Sent back\./)).toHaveTextContent(
      /read them your note/
    );
    expect(calls(REVIEW)[0].body).toMatchObject({
      then: { redo: ["q1"], cheer: "Let’s do one together tomorrow." },
    });
  });

  it("isn't taken for sent when another phone approved without it", async () => {
    await openRound();
    await press("Approve");
    await press(NOTE);
    world.refuse[REVIEW] = { status: 409, body: { error: "not_waiting" } };
    world.stored = { ...world.stored, status: "approved", cheer: null };
    await press("Approve and send it");
    expect(await screen.findByText(/nothing was sent/)).toBeVisible();
    expect(screen.queryByText(APPROVED)).toBeNull();
  });

  it("isn't offered by a function too old for it", async () => {
    world.stored = round({ answers: [answer()] });
    await openRound();
    await press("Send some back");
    expect(screen.queryByRole("button", { name: "Add a note" })).toBeNull();
    await press("Cancel");
    await press("Approve");
    expect(button("Yes, approve")).toBeVisible();
    expect(screen.queryByText(/Dunno reads it out/)).toBeNull();
  });
});

describe("working on", () => {
  const PATCH = "PATCH /parent/kids/robin";
  const work = (skill: string) => button(`Work on this: ${skill}`);
  const kid = (change: object) => {
    world.kids = world.kids.map((one) => ({ ...one, ...change }));
  };
  /** The function keeps what it is sent. */
  const keeps = () => {
    world.more = (call, body) => {
      if (call === PATCH) kid(body as object);
      return undefined;
    };
  };
  const openKid = async () => {
    await open();
    await press("Children");
    await screen.findByRole("article");
    await tap(await screen.findByRole("button", { name: "Not asked yet" }));
  };

  it("is picked and dropped with a tap, and listed at the top", async () => {
    kid({ focus: [] });
    keeps();
    await openKid();
    expect(screen.getByText(/^Pick up to three/)).toBeVisible();
    await press("Work on this: Time and money");
    await press("Work on this: Main idea");
    expect(screen.getByText("Working on:").parentElement).toHaveTextContent(
      "Working on: time and money, main idea"
    );
    expect(screen.getByText(/two of every five/)).toBeVisible();
    expect(work("Main idea")).toHaveAttribute("aria-pressed", "true");
    await press("Work on this: Time and money");
    await waitFor(() => expect(calls(PATCH)).toHaveLength(3));
    expect(calls(PATCH).map(({ body }) => body)).toEqual([
      { focus: ["time-money"] },
      { focus: ["time-money", "main-idea"] },
      { focus: ["main-idea"] },
    ]);
  });

  it("is three at most, and says so where the fourth was tapped", async () => {
    kid({ focus: ["science", "fractions", "inference"] });
    await openKid();
    await press("Work on this: Main idea");
    expect(work("Main idea").closest("li")).toHaveTextContent(
      "Three at most. Take one off first."
    );
    expect(work("Main idea")).toHaveAttribute("aria-pressed", "false");
    expect(calls(PATCH)).toHaveLength(0);
    keeps();
    await press("Work on this: Science");
    expect(screen.queryByText(/^Three at most/)).toBeNull();
    await press("Work on this: Main idea");
    await waitFor(() => expect(calls(PATCH)).toHaveLength(2));
    expect(calls(PATCH)[1].body).toEqual({
      focus: ["fractions", "inference", "main-idea"],
    });
  });

  it("isn't for a skill that is left out", async () => {
    const [{ levels }] = world.kids as { levels: object }[];
    kid({ focus: [], levels: { ...levels, science: null } });
    await openKid();
    expect(screen.queryByRole("button", { name: /Science/ })).toBeNull();
    expect(screen.getByText("Science").closest("li")).toHaveTextContent(
      "Left out"
    );
  });

  it("goes back to what is saved when it couldn't be", async () => {
    kid({ focus: ["science"] });
    await openKid();
    world.refuse[PATCH] = { status: 503, body: { error: "busy" } };
    await press("Work on this: Main idea");
    expect(await screen.findByText(/Dunno is busy/)).toBeVisible();
    expect(work("Main idea")).toHaveAttribute("aria-pressed", "false");
    expect(work("Science")).toHaveAttribute("aria-pressed", "true");
  });

  it("sends the last of two quick taps, once the first has got there", async () => {
    kid({ focus: [] });
    keeps();
    await openKid();
    const real = globalThis.fetch;
    let go = () => {};
    const held = new Promise<void>((resolve) => (go = resolve));
    globalThis.fetch = jest.fn(async (...args: Parameters<typeof fetch>) => {
      if (args[1]?.method === "PATCH") await held;
      return real(...args);
    }) as never;
    await userEvent.click(work("Science"));
    await userEvent.click(work("Fractions"));
    await userEvent.click(work("Main idea"));
    expect(work("Main idea")).toHaveAttribute("aria-pressed", "true");
    await act(async () => go());
    await waitFor(() => expect(calls(PATCH)).toHaveLength(2));
    expect(calls(PATCH)[1].body).toEqual({
      focus: ["science", "fractions", "main-idea"],
    });
  });

  it("isn't there with a function too old for it", async () => {
    await open();
    await press("Children");
    await screen.findByText(/shows here after the first round/);
    expect(screen.queryByText(/Pick up to three|Work on this/)).toBeNull();
  });
});

describe("levels that moved", () => {
  const move = (change: object) => ({
    skill: "main-idea",
    from: 2,
    to: 3,
    at: Date.now() - HOUR,
    by: "rule",
    days: ["2026-11-20", "2026-11-27"],
    ...change,
  });
  const down = move({ skill: "science", from: 2, to: 1, at: 0 });
  const UNDO = "POST /parent/kids/robin/undo";
  const heading = () =>
    screen.queryByRole("heading", { name: "Levels that moved" });
  const lines = () =>
    within(heading()!.parentElement!)
      .getAllByRole("listitem")
      .map(({ textContent }) => textContent);
  const give = (...moves: ReturnType<typeof move>[]) => {
    world.kids = world.kids.map((kid) => ({
      ...kid,
      levels: {
        ...(kid as { levels: object }).levels,
        ...Object.fromEntries(moves.map(({ skill, to }) => [skill, to])),
      },
      moves,
    }));
  };

  it("say what moved and why, up and down alike", async () => {
    give({ ...down, at: Date.now() - 2 * HOUR }, move({}));
    await open();
    await screen.findByRole("heading", { name: "Levels that moved" });
    expect(lines()).toEqual([
      expect.stringMatching(
        /^RobinMain idea: up to grade 2Was grade 1, harder. “Knew it” on the last 2 days it came up: Nov 20/
      ),
      expect.stringMatching(
        /^RobinScience: down to grade 1Was grade 1, harder. “Not yet” on the last 2 days it came up: Nov 20/
      ),
    ]);
  });

  it("go back with one press, naming the very move", async () => {
    const at = Date.now() - HOUR;
    give(move({ at }));
    await open();
    await screen.findByRole("heading", { name: "Levels that moved" });
    give({
      ...move({ from: 3, to: 2, at: Date.now(), by: "grown_up" }),
    });
    await press("Undo Main idea for Robin");
    expect(calls(UNDO).map(({ body }) => body)).toEqual([
      { skill: "main-idea", at, from: 2, to: 3 },
    ]);
    await waitFor(() => expect(heading()).toBeNull());
    expect(
      screen.getByText("Main idea is back at grade 1, harder for Robin.")
    ).toBeVisible();
  });

  it("stay, and say so, when going back failed", async () => {
    give(move({}));
    world.refuse[UNDO] = { status: 500, body: { error: "broken" } };
    await open();
    await screen.findByRole("heading", { name: "Levels that moved" });
    await press("Undo Main idea for Robin");
    expect(await screen.findByRole("alert")).toBeVisible();
    expect(lines()).toHaveLength(1);
  });

  it("say what happened when it was changed since, and look again", async () => {
    give(move({}));
    world.refuse[UNDO] = { status: 409, body: { error: "level_changed" } };
    await open();
    await screen.findByRole("heading", { name: "Levels that moved" });
    give(move({ from: 3, to: 5, by: "grown_up", at: Date.now() }));
    await press("Undo Main idea for Robin");
    expect(
      await screen.findByText(
        "Main idea was changed again for Robin since you opened this, so nothing was undone. It’s at grade 3 now."
      )
    ).toBeVisible();
    expect(heading()).toBeNull();
  });

  it("are asked for again once a round is approved", async () => {
    await open();
    const it = await card();
    expect(heading()).toBeNull();
    give(move({}));
    await tap(within(it).getByRole("button", { name: "Approve" }));
    await press("Just approve");
    expect(
      await screen.findByRole("heading", { name: "Levels that moved" })
    ).toBeVisible();
  });

  it("are not there with a function that knows none", async () => {
    await open();
    await card();
    expect(heading()).toBeNull();
  });
});
