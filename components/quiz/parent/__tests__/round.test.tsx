import { act, screen, within, waitFor } from "@testing-library/react";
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
  openRound,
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
    const card = screen.getByRole("article");
    expect(card).toHaveTextContent("“he smelled it”");
    expect(card).toHaveTextContent("Nearly, checked by Claude");
    expect(card).toHaveTextContent("thinking 6 s");
    expect(card).toHaveTextContent("Why: Names the bone.");
    expect(card).toHaveTextContent("Right answer: he smelled the bone");
    expect(within(card).getByRole("button", { name: /^Play/ })).toBeVisible();
  });

  it("draws what a child says as text", async () => {
    const words = '<img src=x onerror="alert(1)"><b>hi</b>';
    world.stored = round({
      items: [item({ result: "not_yet" })],
      answers: [answer({ words, reason: words })],
    });
    await openRound();
    const card = screen.getByRole("article");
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
    expect(
      screen.getByText(/5 of 8 words matched \(an estimate\)/)
    ).toBeVisible();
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
    expect(
      screen.getByText(/skipped.*microphone wasn’t working or.*understand/)
    ).toBeVisible();
    expect(screen.queryByText(/thinking/)).toBeNull();
  });

  it("folds what went well and opens what needs a look, worries first", async () => {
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
    expect(
      screen
        .getAllByRole("article")
        .map((card) => [
          card.id,
          card.querySelector("button")?.getAttribute("aria-expanded"),
        ])
    ).toEqual([
      ["question-q3", "true"],
      ["question-q2", "true"],
      ["question-q1", "false"],
    ]);
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
    expect(button("2 still need you")).toBeVisible();
    await press(/^Knew it/);
    await press("I’ve looked at this");
    expect(
      await screen.findByRole("button", { name: "Approve" })
    ).toBeVisible();
    expect(calls("POST /parent/rounds/r1/seen")[0].body).toEqual({
      seenFlags: ["a3"],
    });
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
  expect(await screen.findByText("Nobody has checked this one")).toBeVisible();
  expect(screen.getByText(/isn't finished/)).toBeVisible();
  expect(await screen.findByText("1 to look at first")).toBeVisible();
  await press("I’ve looked at this");
  // It stays where it is, with nothing left to press.
  expect(
    await screen.findByRole("button", { name: "Looked at" })
  ).toBeVisible();
  expect(screen.getByText("Nobody has checked this one")).toBeVisible();
  // Its row below says so too.
  await waitFor(() =>
    expect(screen.queryByText("1 to look at first")).toBeNull()
  );
  await press("Looked at");
  expect(calls("POST /parent/rounds/r1/seen")).toHaveLength(1);
  await press("Past");
  await press("Waiting");
  expect(await screen.findByText("Playing now")).toBeVisible();
  expect(screen.queryByText("Nobody has checked this one")).toBeNull();
});

it("still shows a second worry after the first, and when they come back", async () => {
  const worry = (id: string, words: string) =>
    answer({ id, words, isFlagged: true, concern: "grown_up" });
  world.stored = round({
    concerns: 2,
    answers: [worry("a1", "my tummy hurts"), worry("a2", "I fell over")],
  });
  await open();
  await screen.findByText(/my tummy hurts/);
  const [first, second] = screen.getAllByRole("button", { name: /looked at/ });
  await tap(first);
  await screen.findByRole("button", { name: "Looked at" });
  // The second tap of a double one, wherever it lands.
  await userEvent.click(second);
  expect(calls("POST /parent/rounds/r1/seen").map(({ body }) => body)).toEqual([
    { seenFlags: ["a1"] },
  ]);
  expect(screen.getByText(/my tummy/)).toBeVisible();
  // Something else was opened on the phone meanwhile, and one more came in.
  world.stored = {
    ...world.stored,
    concerns: 2,
    answers: [...world.stored.answers, worry("a3", "are you there")],
  };
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  expect(await screen.findByText(/are you there/)).toBeVisible();
  expect(screen.getByText(/I fell over/)).toBeVisible();
  // New ones come last, so nothing that was there has moved.
  expect(
    screen
      .getAllByRole("article")
      .map(({ textContent }) =>
        ["tummy", "fell", "there"].find((word) => textContent!.includes(word))
      )
  ).toEqual(["tummy", "fell", "there"]);
  expect(screen.getByText("Please look at this first")).toBeVisible();
});

it("lists what is being played or was sent back last, to open and delete", async () => {
  world.stored = round({ status: "redo", sentAt: null });
  await open();
  expect(await screen.findByText("Sent back")).toBeVisible();
  expect(screen.queryByText("Playing now")).toBeNull();
  await press(/Robin.*Open$/);
  expect(await screen.findByText(/is still playing this round/)).toBeVisible();
  await press("Delete this round");
  await press("Delete it");
  expect(await screen.findByText("The round is deleted.")).toBeVisible();
});

it("says on its card what a round holds", async () => {
  world.stored = round({ concerns: 1, toListen: 2 });
  await open();
  const card = await screen.findByRole("button", { name: /Open$/ });
  expect(card).toHaveTextContent("1 to look at first");
  expect(card).toHaveTextContent("2 to listen to");
  expect(card).not.toHaveTextContent("decide");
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
  const [cut, gone] = screen.getAllByRole("article");
  expect(cut).toHaveTextContent(/day’s answers ran out/);
  expect(gone).toHaveTextContent(/the answer is lost/);
  expect(gone).toHaveTextContent(/nothing to decide/);
  expect(button("1 still needs you")).toBeVisible();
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
  expect(screen.getByText(/^First go/)).toHaveTextContent("First go: not yet");
  expect(screen.getByText(/^Second go/)).toHaveTextContent(
    "Second go: learned"
  );
  expect(screen.getByText(/^Third go/)).toHaveTextContent(/^Third go$/);
});
