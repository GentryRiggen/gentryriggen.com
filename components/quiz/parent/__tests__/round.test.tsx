import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  answer,
  item,
  round,
} from "@/lib/quiz/client/__tests__/parentFixtures";
import {
  button,
  calls,
  open,
  openQuestion,
  openRound,
  ROW,
  press,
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

beforeEach(setUp);
afterEach(() => jest.restoreAllMocks());

describe("one round", () => {
  it("shows a try whole: the words, the result, who, why and how long", async () => {
    world.stored = round({
      items: [item({ result: "not_yet" })],
      answers: [answer({ verdict: "close" })],
    });
    await openRound();
    const card = await openQuestion();
    expect(card).toHaveTextContent("“he smelled it”");
    expect(card).toHaveTextContent("Nearly, 6 s to think");
    expect(card).toHaveTextContent("Claude: Names the bone.");
    expect(card).toHaveTextContent(/Right answer\s*he smelled the bone/);
    expect(card).toHaveTextContent("Question 1 of 1");
    expect(
      within(card).getByRole("heading", { name: "Why did the dog bark?" })
    ).toBeVisible();
    expect(within(card).getByRole("button", { name: /^Play/ })).toBeVisible();
  });

  it("says how checking Dunno's work went, and opens what was said", async () => {
    world.stored = round({
      check: {
        questionId: "q1",
        about: "why the dog barked",
        result: "missed",
      },
    });
    await openRound();
    expect(
      screen.getByRole("heading", { name: "Checking Dunno’s work" })
    ).toBeVisible();
    expect(screen.getByText(/nothing to worry about/)).toBeVisible();
    await press("See what was said");
    expect(
      await screen.findByRole("article", { name: "Question 1 of 1" })
    ).toBeVisible();
  });

  it("draws what a child says as text", async () => {
    const words = '<img src=x onerror="alert(1)"><b>hi</b>';
    world.stored = round({
      items: [item({ result: "not_yet" })],
      answers: [answer({ words, reason: words })],
    });
    await openRound();
    const card = await openQuestion();
    expect(card).toHaveTextContent(`“${words}”`);
    expect(card.querySelector("img, b")).toBeNull();
  });

  it("shows every choice of a tapped one, tapped and right", async () => {
    const choices = ["sip", "ship", "shop", "chip"].map((label, i) => ({
      id: String(i),
      label,
    }));
    world.stored = round({
      items: [item({ result: "not_yet" })],
      answers: [
        answer({
          answeredBy: "tapped",
          tapped: "shop",
          words: null,
          verdict: "wrong",
          decidedBy: "code",
          expected: { kind: "tap", answer: "ship" },
          shown: { ...answer().shown, choices },
          clip: "none",
          clipMs: null,
        }),
      ],
    });
    await openRound();
    await openQuestion();
    const list = screen.getByRole("list", { name: "The choices" });
    expect(
      within(list)
        .getAllByRole("listitem")
        .map(({ textContent }) => textContent)
    ).toEqual(["sip", "shipRight one", "shopTapped", "chip"]);
    expect(screen.queryByRole("button", { name: /^Play/ })).toBeNull();
  });

  it("calls a reading score an estimate, and says what was read to them", async () => {
    world.stored = round({
      items: [item({ result: "not_yet" })],
      answers: [
        answer({
          expected: { kind: "readAloud" },
          reading: { matched: 5, total: 8 },
          clip: "gone",
          shown: {
            say: "Read it back.",
            passage: "My pet bug is Zip.",
            isReadAloud: true,
            wasPassageRead: true,
          },
        }),
      ],
    });
    await openRound();
    await openQuestion(/Read it back/);
    expect(screen.getByText(/about 5 of 8 words matched/)).toBeVisible();
    expect(screen.getByText("Passage read to them")).toBeVisible();
    expect(screen.getByText(/recording is gone.*30 days/)).toBeVisible();
  });

  it.each(["said", "typed", "tapped"] as const)(
    "says that an answer was lost: %s",
    async (answeredBy) => {
      world.stored = round({
        items: [item({ result: "needs_parent" })],
        answers: [
          answer({
            answeredBy,
            verdict: "failed",
            decidedBy: "nobody",
            words: null,
            reason: null,
            clip: "none",
          }),
        ],
      });
      await openRound();
      await openQuestion();
      expect(screen.getByText(/the answer is lost/)).toBeVisible();
      expect(screen.getByText("Not checked")).toBeVisible();
    }
  );

  it("says when they skipped it, and nothing about an unknown time", async () => {
    world.stored = round({
      items: [item({ result: "needs_parent" })],
      answers: [
        answer({
          answeredBy: "no_mic",
          verdict: "no_mic",
          decidedBy: "nobody",
          words: null,
          reason: null,
          thinkMs: null,
          clip: "none",
        }),
      ],
    });
    await openRound();
    await openQuestion();
    expect(
      screen.getByText(/skipped.*microphone wasn’t working or.*understand/)
    ).toBeVisible();
    expect(screen.queryByText(/to think/)).toBeNull();
  });

  it("lists what needs them first, worries before anything, and why", async () => {
    world.stored = round({
      concerns: 1,
      items: [
        item(),
        item({ questionId: "q2", result: "needs_parent" }),
        item({ questionId: "q3", result: "learned" }),
      ],
      answers: [
        answer(),
        answer({ id: "a2", questionId: "q2" }),
        answer({
          id: "a3",
          questionId: "q3",
          isFlagged: true,
          tellGrownUp: true,
          concern: "grown_up",
        }),
      ],
    });
    await openRound();
    const list = screen
      .getAllByRole("listitem")
      .map(({ textContent }) => textContent);
    expect(list).toHaveLength(3);
    expect(list[0]).toMatch(/^3\. .*Learned it.*Please look at this first$/);
    expect(list[1]).toMatch(/^2\. .*You decide$/);
    expect(list[2]).toMatch(/^1\. .*Knew it.*dog bark\?“he smelled it”$/);
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
    await press("Review 2 questions");
    expect(document.querySelector("#question-q3")).toBeInTheDocument();
    await press("I’ve looked at this");
    expect(
      await screen.findByRole("button", { name: "Looked at" })
    ).toBeVisible();
    expect(calls("POST /parent/rounds/r1/seen")[0].body).toEqual({
      seenFlags: ["a3"],
    });
    await press("Next one that needs you");
    expect(document.querySelector("#question-q2")).toBeInTheDocument();
    await press(/^Knew it/);
    expect(button("Approve")).toBeVisible();
    // Seen to, they stay where they were in the list, and say so.
    await press("Robin’s round");
    expect(
      screen.getAllByRole("listitem").map(({ textContent }) => textContent)
    ).toEqual([
      expect.stringMatching(/^3\. .*Done$/),
      expect.stringMatching(/^2\. .*Done$/),
      expect.stringMatching(/^1\. /),
    ]);
  });

  it("puts the steps in a line each, and what was said inside", async () => {
    world.stored = round({
      items: [item({ result: "learned" })],
      answers: [
        answer({ verdict: "unclear", words: "bow" }),
        answer({ id: "a2", verdict: "wrong", words: "he was sad" }),
        answer({
          id: "a3",
          stage: "lesson-0",
          words: "a bone",
          shown: { ...answer().shown, say: "What did he smell?" },
        }),
        answer({
          id: "a4",
          stage: "check-0",
          shown: { ...answer().shown, say: "Why did the cat hide?" },
        }),
      ],
    });
    await openRound();
    const card = await openQuestion();
    // The answer to the question, not the last thing said.
    expect(card).toHaveTextContent(/Robin’s answer\s*“he was sad”/);
    expect(card).toHaveTextContent(/got a new question right after it/);
    expect(card).toHaveTextContent("How it went (4 answers)");
    expect(card).toHaveTextContent("The question, 2 tries");
    expect(card).not.toHaveTextContent("What did he smell?");
    await press(/^The lesson, part 1 of 3/);
    expect(card).toHaveTextContent("What did he smell?");
    expect(card).not.toHaveTextContent("Why did the cat hide?");
  });

  it("brings what must be listened to out of the lesson it was in", async () => {
    world.stored = round({
      toListen: 1,
      items: [item({ result: "learned", listen: true })],
      answers: [
        answer({ verdict: "wrong" }),
        answer({
          id: "a2",
          stage: "lesson-0",
          words: "a mud",
          verdict: "unclear",
          isFlagged: true,
          shown: { ...answer().shown, say: "What did he roll in?" },
        }),
      ],
    });
    await openRound();
    const card = await openQuestion();
    expect(card).toHaveTextContent("Please listen to this one");
    expect(card).toHaveTextContent(
      /The lesson, part 1 of 3: What did he roll in\?“a mud”/
    );
    await press("I’ve looked at this");
    expect(
      await screen.findByRole("button", { name: "Approve" })
    ).toBeVisible();
  });
});

it("shows a worry from a round that isn't finished, and lets it be marked", async () => {
  world.stored = round({
    status: "open",
    sentAt: null,
    concerns: 1,
    answers: [
      answer({
        isFlagged: true,
        concern: "not_judged",
        words: null,
        verdict: "failed",
        decidedBy: "nobody",
        reason: null,
      }),
    ],
  });
  await open();
  const worry = await screen.findByRole("button", {
    name: /Nobody has checked this one/,
  });
  expect(worry).toHaveTextContent(/isn’t finished/);
  await tap(worry);
  expect(await screen.findByRole("article")).toHaveTextContent(
    "Nobody has checked this one"
  );
  await press("I’ve looked at this");
  // It stays where it is, with nothing left to press.
  await press(/^Looked at$/);
  expect(screen.getByText("Nobody has checked this one")).toBeVisible();
  expect(calls("POST /parent/rounds/r1/seen")).toHaveLength(1);
  await press("Robin’s round");
  await press("Back to Today");
  expect(await screen.findByText("Still playing")).toBeVisible();
  expect(screen.queryByText("Nobody has checked this one")).toBeNull();
});

it("shows every worry in a round, and another when they come back", async () => {
  const worry = (id: string, words: string) =>
    answer({ id, words, isFlagged: true, concern: "grown_up" });
  world.stored = round({
    concerns: 2,
    answers: [worry("a1", "my tummy hurts"), worry("a2", "I fell over")],
  });
  await open();
  await screen.findByText(/my tummy hurts/);
  expect(screen.getByText(/I fell over/)).toBeVisible();
  // Something else was opened on the phone meanwhile, and one more came in.
  world.stored = {
    ...world.stored,
    concerns: 3,
    answers: [...world.stored.answers, worry("a3", "are you there")],
  };
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  await tap(await screen.findByText(/are you there/));
  // All three are in the one question, and each is marked by itself.
  await screen.findByRole("article");
  const [first, second] = screen.getAllByRole("button", { name: /looked at/ });
  await tap(first);
  await screen.findByRole("button", { name: "Looked at" });
  // The second tap of a double one, wherever it lands.
  await userEvent.click(second);
  expect(calls("POST /parent/rounds/r1/seen")).toHaveLength(1);
  expect(screen.getByText("Only this one still needs you")).toBeVisible();
});

it("lists what is being played or was sent back last, to open and delete", async () => {
  world.stored = round({ status: "redo", sentAt: null });
  await open();
  expect(await screen.findByText(/^Sent back/)).toBeVisible();
  await press(ROW);
  expect(await screen.findByText(/is still playing this round/)).toBeVisible();
  await press("Delete this round");
  await press("Delete it");
  expect(await screen.findByText("The round is deleted.")).toBeVisible();
});

it("says on its card what a round holds", async () => {
  world.stored = round({ concerns: 1, toListen: 2 });
  await open();
  const card = await screen.findByRole("button", { name: ROW });
  expect(card).toHaveTextContent("1 knew it");
  expect(button("Some for you to check")).toBeVisible();
});

it("says when the day's limit cut a question off, and when an answer was lost", async () => {
  const lost = answer({
    id: "a2",
    questionId: "q2",
    verdict: "failed",
    decidedBy: "nobody",
    words: null,
    reason: null,
    clip: "none",
  });
  world.stored = round({
    items: [
      item({ result: "needs_parent", isCutOff: true }),
      item({ questionId: "q2", result: null }),
    ],
    answers: [answer({ verdict: "wrong" }), lost],
  });
  await openRound();
  await press("Review 1 question");
  expect(screen.getByRole("article")).toHaveTextContent(
    /day’s answers ran out/
  );
  await press("The next question");
  const gone = screen.getByRole("article");
  expect(gone).toHaveTextContent(/the answer is lost/);
  expect(gone).toHaveTextContent(/nothing to decide/);
});

it("says what each go came to, for a question that sat one go out", async () => {
  world.stored = round({
    items: [
      item({
        result: "not_yet",
        isRedo: true,
        earlier: [
          { result: "not_yet", changedTo: null },
          { result: "needs_parent", changedTo: "learned" },
        ],
      }),
    ],
    answers: [
      answer({ id: "a1" }),
      answer({ id: "a2", go: 2, turn: 5 }),
      answer({ id: "a3", go: 3, turn: 9 }),
    ],
  });
  await openRound();
  await openQuestion();
  expect(screen.getByText(/^First go/)).toHaveTextContent("First go: not yet");
  expect(screen.getByText(/^Second go/)).toHaveTextContent(
    "Second go: learned"
  );
  expect(screen.getByText(/^Third go/)).toHaveTextContent(/^Third go$/);
});
