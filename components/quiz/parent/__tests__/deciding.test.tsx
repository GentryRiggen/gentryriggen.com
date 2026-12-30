import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  answer,
  item,
  round,
} from "@/lib/quiz/client/__tests__/parentFixtures";
import {
  HOUR,
  REVIEW,
  ROW,
  button,
  calls,
  later,
  openQuestion,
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

describe("deciding", () => {
  it("keeps the app's result beside a changed one, and approves once", async () => {
    await openRound();
    await openQuestion();
    await press(/^Not yet/);
    expect(screen.getByText(/The app had it as knew it/)).toBeVisible();
    later();
    await userEvent.dblClick(button("Approve"));
    expect(calls(REVIEW)).toHaveLength(0);
    later();
    await userEvent.dblClick(button("Yes, approve"));
    expect(await screen.findByText("Robin's round is approved.")).toBeVisible();
    expect(calls(REVIEW).map(({ body }) => body)).toEqual([
      {
        turn: 9,
        results: { q1: "not_yet" },
        seenFlags: [],
        then: { approve: true },
      },
    ]);
  });

  it("starts another go with what is not yet", async () => {
    world.stored = round({
      items: [item(), item({ questionId: "q2", result: "not_yet" })],
      answers: [
        answer(),
        answer({
          id: "a2",
          questionId: "q2",
          shown: { ...answer().shown, say: "What is a boat for?" },
        }),
      ],
    });
    await openRound();
    await press("Send some back");
    expect(
      screen.getByRole("checkbox", { name: /What is a boat for/ })
    ).toBeChecked();
    const other = screen.getByRole("checkbox", { name: /dog bark/ });
    expect(other).not.toBeChecked();
    await userEvent.click(other);
    later();
    await press("Send back 2 questions");
    expect(await screen.findByText(/^Sent back\. Robin has 2/)).toBeVisible();
    expect(calls(REVIEW)[0].body).toMatchObject({
      then: { redo: ["q2", "q1"] },
    });
  });

  it("takes them to what the function finds unsettled, and keeps the choices", async () => {
    world.stored = round({
      items: [item(), item({ questionId: "q2" })],
      answers: [answer(), answer({ id: "a2", questionId: "q2" })],
    });
    await openRound();
    await tap(screen.getAllByRole("button", { name: /Why did the dog/ })[0]);
    await press(/^Learned it/);
    // It came in from somewhere else since this was opened.
    world.stored = {
      ...world.stored,
      items: [
        world.stored.items[0],
        { ...world.stored.items[1], result: "needs_parent" },
      ],
    };
    world.refuse[REVIEW] = {
      status: 409,
      body: { error: "unsettled", questions: ["q2"], answers: [] },
    };
    await press("Approve");
    later();
    await press("Yes, approve");
    expect(
      await screen.findByText(/Something here still needs you/)
    ).toBeVisible();
    await waitFor(() =>
      expect(document.querySelector("#question-q2")).toBeInTheDocument()
    );
    await press("The question before");
    expect(screen.getByText(/The app had it as knew it/)).toBeVisible();
  });

  it("takes a yes whose answer got lost for a yes", async () => {
    await openRound();
    world.refuse[REVIEW] = { status: 409, body: { error: "not_waiting" } };
    await press("Approve");
    later();
    world.stored = { ...world.stored, status: "approved" };
    await press("Yes, approve");
    expect(await screen.findByText("Robin's round is approved.")).toBeVisible();
  });

  it("isn't theirs if it was approved with other results", async () => {
    await openRound();
    await openQuestion();
    await press(/^Not yet/);
    world.refuse[REVIEW] = { status: 409, body: { error: "not_waiting" } };
    await press("Approve");
    later();
    world.stored = { ...world.stored, status: "approved" };
    await press("Yes, approve");
    expect(await screen.findByText(/^This round has changed/)).toBeVisible();
    expect(screen.queryByText(/is approved/)).not.toBeInTheDocument();
  });

  it.each(["Yes, approve", "Send back 1 question"])(
    "loads a round that was played again since: %s",
    async (last) => {
      const say = (n: string) => ({ ...answer().shown, say: n });
      const one = answer({ shown: say("One?") });
      const two = answer({ id: "a2", questionId: "q2", shown: say("Two?") });
      world.stored = round({
        items: [
          item({ result: "needs_parent" }),
          item({ questionId: "q2", result: "needs_parent" }),
        ],
        answers: [one, two],
      });
      await openRound();
      await openQuestion(/One\?/);
      await press(/^Not yet/);
      await press("Next one that needs you");
      await press(/^Not yet/);
      await press("Robin’s round");
      if (last === "Yes, approve") await press("Approve");
      else {
        await press("Send some back");
        await userEvent.click(screen.getByRole("checkbox", { name: /One/ }));
      }
      later();
      // The second question was asked again meanwhile.
      const now = world.stored;
      world.stored = {
        ...now,
        turn: 14,
        sentAt: now.sentAt! + HOUR,
        items: [
          now.items[0],
          item({
            questionId: "q2",
            result: "needs_parent",
            earlier: [{ result: "needs_parent", changedTo: null }],
          }),
        ],
        answers: [one, two, answer({ ...two, id: "a3", go: 1, turn: 13 })],
      };
      world.refuse[REVIEW] = { status: 409, body: { error: "round_changed" } };
      await press(last);
      expect(
        await screen.findByText(/^This round has changed.*choose again/)
      ).toBeVisible();
      world.refuse = {};
      await press("Review 1 question");
      expect(document.querySelector("#question-q2")).toBeInTheDocument();
      await press(/^Learned it/);
      later();
      await press("Approve");
      later();
      await press("Yes, approve");
      await screen.findByText("Robin's round is approved.");
      expect(calls(REVIEW)[1].body).toMatchObject({
        turn: 14,
        results: { q1: "not_yet", q2: "learned" },
      });
    }
  );

  it("keeps a choice when the round is left and opened again", async () => {
    world.stored = round({ items: [item({ result: "needs_parent" })] });
    await openRound();
    await openQuestion();
    await press(/^Learned it/);
    await press("Robin’s round");
    await press("Back to Today");
    await userEvent.click(await screen.findByRole("button", { name: ROW }));
    expect(
      await screen.findByRole("button", { name: "Approve" })
    ).toBeVisible();
  });

  it("never sends back or decides with the second half of a double tap", async () => {
    const say = (n: string) => ({ ...answer().shown, say: n });
    world.stored = round({
      items: [
        item({ result: "needs_parent" }),
        item({ questionId: "q2", result: "needs_parent" }),
      ],
      answers: [
        answer({ shown: say("One?") }),
        answer({ id: "a2", questionId: "q2", shown: say("Two?") }),
      ],
    });
    await openRound();
    await openQuestion(/One\?/);
    // The tap that opened it may be the first half of a double one.
    await userEvent.click(button(/^Not yet/));
    expect(screen.getByText(/up to you/)).toBeVisible();
    await press(/^Not yet/);
    await press("Next one that needs you");
    await userEvent.click(button(/^Not yet/));
    expect(screen.getByText(/up to you/)).toBeVisible();
    await press("Robin’s round");
    expect(button("Review 1 question")).toBeVisible();
    await press("Send some back");
    await userEvent.click(button("Send back 1 question"));
    expect(calls(REVIEW)).toHaveLength(0);
    await press("Send back 1 question");
    expect(await screen.findByText(/^Sent back\./)).toBeVisible();
    expect(calls(REVIEW)).toHaveLength(1);
  });

  it("goes from question to question, and Back is the round", async () => {
    const say = (n: string) => ({ ...answer().shown, say: n });
    world.stored = round({
      items: [item(), item({ questionId: "q2" })],
      answers: [
        answer({ shown: say("One?") }),
        answer({ id: "a2", questionId: "q2", shown: say("Two?") }),
      ],
    });
    await openRound();
    await openQuestion(/One\?/);
    expect(button("The question before")).toBeDisabled();
    await press("The next question");
    expect(screen.getByRole("heading", { name: "Two?" })).toHaveFocus();
    expect(button("The next question")).toBeDisabled();
    await press("Robin’s round");
    expect(
      screen.getByRole("heading", { name: "Robin’s round" })
    ).toBeVisible();
    expect(screen.queryByRole("article")).toBeNull();
  });

  it("never deletes with the second half of a double tap", async () => {
    await openRound();
    await press("Delete this round");
    await userEvent.click(button("Delete it"));
    expect(calls("DELETE /parent/rounds/r1")).toHaveLength(0);
    await press("Delete it");
    expect(calls("DELETE /parent/rounds/r1")).toHaveLength(1);
  });

  it("settles an answer that was hard to hear by keeping the app's result", async () => {
    world.stored = round({
      items: [item({ listen: true })],
      answers: [answer({ isFlagged: true })],
    });
    await openRound();
    expect(button("Review 1 question")).toBeVisible();
    await openQuestion();
    expect(screen.getByText("Only this one still needs you")).toBeVisible();
    await press(/^Knew it/);
    expect(screen.getByText(/The app had it the same/)).toBeVisible();
    await press("Approve");
    await press("Yes, approve");
    await screen.findByText("Robin's round is approved.");
    expect(calls(REVIEW)[0].body).toMatchObject({ results: { q1: "knew" } });
  });

  it.each(["approved", "redo"] as const)(
    "says that nothing was sent when it is %s by now, and keeps saying it",
    async (status) => {
      await openRound();
      await openQuestion();
      await press(/^Not yet/);
      world.refuse[REVIEW] = { status: 409, body: { error: "not_waiting" } };
      await press("Approve");
      world.stored = { ...world.stored, status };
      await press("Yes, approve");
      expect(
        await screen.findByText(/^This round has changed.*nothing was sent/)
      ).toBeVisible();
      expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
    }
  );

  it("looks again when they come back to it, and keeps what still holds", async () => {
    world.stored = round({ items: [item({ result: "needs_parent" })] });
    const back = () =>
      act(() => void document.dispatchEvent(new Event("visibilitychange")));
    await openRound();
    await openQuestion();
    await press(/^Learned it/);
    back();
    await waitFor(() => expect(calls("GET /parent/rounds/r1")).toHaveLength(2));
    expect(button("Approve")).toBeVisible();
    expect(screen.queryByText(/has changed/)).toBeNull();
    // Sent back from another phone, and played.
    const { items, answers } = world.stored;
    world.stored = {
      ...world.stored,
      turn: 12,
      sentAt: world.stored.sentAt! + HOUR,
      items: [
        { ...items[0], earlier: [{ result: "needs_parent", changedTo: null }] },
      ],
      answers: [...answers, answer({ id: "a2", go: 1, turn: 11 })],
    };
    back();
    const said = await screen.findByText(/^This round has changed/);
    expect(said).toHaveTextContent(/Please choose again/);
    expect(said).not.toHaveTextContent(/nothing was sent/);
    expect(screen.getByText("Only this one still needs you")).toBeVisible();
  });

  it("says so when it can't find out which question is gone", async () => {
    world.stored = round({ items: [item({ result: "not_yet" })] });
    await openRound();
    await press("Send some back");
    world.refuse[REVIEW] = { status: 409, body: { error: "gone" } };
    world.refuse["GET /parent/questions"] = {
      status: 503,
      body: { error: "busy" },
    };
    await press("Send back 1 question");
    const said = await screen.findByText(/couldn't be found out which/);
    expect(said).toHaveTextContent(/^Nothing was sent.*Dunno is busy/);
    expect(button("Send back 1 question")).toBeEnabled();
  });

  it("drops only the picked question that Dunno no longer has", async () => {
    const say = (n: string) => ({ ...answer().shown, say: n });
    world.stored = round({
      items: [
        item({ result: "not_yet" }),
        item({ questionId: "q2", result: "not_yet" }),
      ],
      answers: [
        answer({ shown: say("One?") }),
        answer({ id: "a2", questionId: "q2", shown: say("Two?") }),
      ],
    });
    world.questions = [{ id: "q2" }];
    await openRound();
    await press("Send some back");
    world.refuse[REVIEW] = { status: 409, body: { error: "gone" } };
    later();
    await press("Send back 2 questions");
    expect(await screen.findByText(/isn't in Dunno any more/)).toBeVisible();
    expect(screen.getByRole("checkbox", { name: /One/ })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: /Two/ })).toBeChecked();
    expect(button("Send back 1 question")).toBeEnabled();
  });
});
