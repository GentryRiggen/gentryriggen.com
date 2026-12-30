import { screen, waitFor, within } from "@testing-library/react";
import type { TryState, TryView } from "@/lib/quiz/api";
import type { LessonStep, Question } from "@/lib/quiz/types";
import { button, calls, open, press, setUp, world } from "./parentHarness";

jest.mock("@/lib/firebase/client");
jest.mock("@/lib/firebase/config", () => ({
  isFirebaseConfigured: () => true,
}));
jest.mock("next/font/local", () => ({
  __esModule: true,
  default: () => ({ variable: "font" }),
}));

const step: LessonStep = {
  ask: { say: "What is 3 and 1?", expected: { kind: "number", value: 4 } },
  hint: "Count one more.",
  answer: "3 and 1 is 4.",
};
const made = (n: number): Question => ({
  id: `add-subtract-1-90${n}`,
  skill: "add-subtract",
  level: 1,
  say: `What is ${n} and 1?`,
  expected: { kind: "number", value: n + 1 },
  otherWay: "Again?",
  hint: "Count on.",
  answer: `It is ${n + 1}.`,
  lesson: { open: "Count.", openAgain: "Again.", steps: [step, step, step] },
  checks: [step.ask, step.ask],
});
const ALL = [1, 2, 3, 4].map(made);

/** The function's part, as far as the page can tell. */
function view(state: TryState): TryView {
  const index = state.items.findIndex(
    ({ stage, isSkipped }) => stage.at !== "done" && !isSkipped
  );
  const question = ALL.find(({ id }) => id === state.items[index]?.questionId);
  return {
    state,
    round: {
      id: state.id,
      status: question ? "open" : "waiting",
      total: state.items.length,
      index: Math.max(0, index),
      turn: state.turn,
      ask: question
        ? { say: question.say, isReadAloud: false, isTap: false }
        : null,
      readPassageToThem: false,
      canType: true,
      offerTyping: false,
    },
  };
}

beforeEach(() => {
  setUp();
  world.questions = ALL;
  world.more = (call, body) => {
    switch (call) {
      case "POST /parent/try/deal":
        return { questionIds: [ALL[0].id, ALL[1].id] };
      case "POST /parent/try/show":
        return view(body as TryState);
      case "POST /parent/try/pretend": {
        const { state } = body as { state: TryState };
        const items = state.items.map((item, i) =>
          i === 0
            ? { ...item, stage: { at: "done", result: "knew" } as const }
            : item
        );
        return {
          ...view({ ...state, turn: state.turn + 1, items }),
          heard: null,
        };
      }
    }
  };
});
afterEach(() => jest.restoreAllMocks());

const lines = () =>
  within(screen.getByRole("list"))
    .getAllByRole("listitem")
    .map((one) => one.textContent);

async function openTry() {
  await open();
  await press("Try it");
  await screen.findByRole("button", { name: "Play as Robin" });
  await waitFor(() => expect(button("Play as Robin")).toBeEnabled());
}

describe("trying it out", () => {
  it("deals a round, rolls one, takes one out, and adds another", async () => {
    await openTry();
    expect(lines()).toHaveLength(2);
    await press("Roll another for question 1");
    expect(lines()[0]).toMatch(/What is [34] and 1/);
    await press("Take out question 2");
    expect(lines()).toHaveLength(1);
    await press("Choose questions");
    const add = within(screen.getAllByRole("listitem").at(-1)!).getByRole(
      "button",
      { name: "Play just this" }
    );
    expect(add).toBeEnabled();
  });

  it("plays as them, pretends, goes about, and says how that went", async () => {
    await openTry();
    await press("Play as Robin");
    const tools = await screen.findByRole("complementary", {
      name: "For the grown-up",
    });
    expect(
      within(screen.getByTestId("dunno-try")).getByText("What is 1 and 1?")
    ).toBeVisible();
    expect(tools).toHaveTextContent("Right answer: 2");
    await waitFor(() => expect(within(tools).getByText("Right")).toBeEnabled());
    await press("Right");
    expect(calls("POST /parent/try/pretend")[0].body).toMatchObject({
      as: "right",
    });
    await waitFor(() => expect(tools).toHaveTextContent("Question 2 of 2"));
    await press("Lesson, part 2");
    // The screen begins afresh there.
    expect(calls("POST /parent/try/show").at(-1)!.body).toMatchObject({
      items: [
        { stage: { at: "done" } },
        { stage: { at: "lesson", step: 1, tries: 0 } },
      ],
    });
    await screen.findByRole("button", { name: "Stop for now" });
    await press("Stop for now");
    expect(
      await screen.findByRole("heading", { name: "How that went" })
    ).toBeVisible();
    expect(screen.getByText("Knew it")).toBeVisible();
    expect(screen.getByText("Not finished")).toBeVisible();
    // Nothing of a child's was touched.
    const changed = world.sent.filter(
      ({ call }) => !/^GET |\/parent\/try\//.test(call)
    );
    expect(changed).toEqual([]);
  });

  it("opens at one question, from the list of all of them", async () => {
    await open();
    await press("Set up");
    await press("See all questions");
    await press(/What is 3 and 1/);
    await press("Try this question");
    expect(await screen.findByText("Your questions")).toBeVisible();
    expect(lines()).toEqual([expect.stringContaining("What is 3 and 1?")]);
    expect(calls("POST /parent/try/deal")).toHaveLength(0);
  });
});
