import { monthGrown } from "@/e2e/support/boats";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Note, TryState, TryView } from "@/lib/quiz/api";
import { ownCard } from "@/lib/quiz/sets";
import type { LessonStep, Question } from "@/lib/quiz/types";
import { button, calls, open, press, setUp, tap, world } from "./parentHarness";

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

/** One a grown-up made, in a set. */
const OWN = {
  ...ownCard("Why is the light up high?", "So ships can see it."),
  id: "set-a-1",
  otherWay: "What good is a tall tower?",
};

let notes: Note[] = [];

/** The function's part, as far as the page can tell. */
function view(state: TryState): TryView {
  const index = state.items.findIndex(
    ({ stage, isSkipped }) => stage.at !== "done" && !isSkipped
  );
  const question = [...ALL, OWN].find(
    ({ id }) => id === state.items[index]?.questionId
  );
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
  notes = [];
  world.questions = ALL;
  world.more = (call, body) => {
    switch (call) {
      case "POST /parent/try/deal":
        return { questionIds: [ALL[0].id, ALL[1].id] };
      case "POST /parent/try/show":
        return view(body as TryState);
      case "GET /parent/notes":
        return { notes };
      case "POST /parent/notes":
        return { id: "n9" };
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
  within(screen.getAllByRole("list")[0])
    .getAllByRole("listitem")
    .map((one) => one.textContent);

async function openTry() {
  await open();
  await press("Practice");
  await screen.findByRole("button", { name: "Play as Robin" });
  await waitFor(() => expect(button("Play as Robin")).toBeEnabled());
}

/** As they do the first time: he is dressed, and then he is at home. */
async function playAsRobin() {
  await press("Play as Robin");
  const ink = await screen.findByRole("button", {
    name: /That’s the one|Let’s go/,
  });
  if (ink.textContent?.includes("the one")) await press("That’s the one");
}

describe("practice", () => {
  it("has the game in it, and a climb there leaves nothing behind", async () => {
    await openTry();
    await playAsRobin();
    const kept = JSON.stringify(localStorage);
    await press("Play");
    const ledges = within(await screen.findByRole("group", { name: "Ledges" }));
    const [first] = ledges.getAllByRole("button");
    await userEvent.click(first);
    await press("Stop for now");
    expect(await screen.findByText("Hi, Robin!")).toBeVisible();
    expect(JSON.stringify(localStorage)).toBe(kept);
    expect(localStorage.getItem("quiz:ledges:v1")).toBeNull();
  });

  it("has their boat, just as they see it, and leaves nothing behind", async () => {
    const more = world.more;
    world.more = (call, body) =>
      call.startsWith("GET /parent/kids/robin/boat?")
        ? monthGrown()
        : more(call, body);
    await openTry();
    await playAsRobin();
    const kept = JSON.stringify(localStorage);
    await tap(await screen.findByRole("button", { name: "My boat" }));
    const app = within(screen.getByTestId("dunno-practice"));
    expect(app.getByRole("heading", { name: "My boat" })).toBeVisible();
    const room = app.getByRole("button", { name: /^Adding/ });
    expect(room).not.toHaveAccessibleName(/level/);
    await tap(room);
    expect(app.getByRole("dialog")).toHaveTextContent("7 and 3 more make 10.");
    await press("Back to my boat");
    await press("Let’s go");
    expect(await app.findByText("What is 1 and 1?")).toBeVisible();
    expect(JSON.stringify(localStorage)).toBe(kept);
  });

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

  it("is the children's own app, from their first screen to the last", async () => {
    await openTry();
    await playAsRobin();
    const app = within(screen.getByTestId("dunno-practice"));
    expect(await app.findByText("Hi, Robin!")).toBeVisible();
    await press("Let’s go");
    expect(await app.findByText("What is 1 and 1?")).toBeVisible();

    await press("Your tools and notes");
    const tools = screen.getByRole("complementary", {
      name: "For the grown-up",
    });
    expect(tools).toHaveTextContent("Right answer: 2");
    await waitFor(() => expect(button("Right")).toBeEnabled());
    await press("Right");
    expect(calls("POST /parent/try/pretend")[0].body).toMatchObject({
      as: "right",
    });
    await press("Your tools and notes");
    await waitFor(() => expect(tools).toHaveTextContent("Question 2 of 2"));
    await press("Lesson, part 2");
    expect(calls("POST /parent/try/show").at(-1)!.body).toMatchObject({
      items: [
        { stage: { at: "done" } },
        { stage: { at: "lesson", step: 1, tries: 0 } },
      ],
    });
    await press("Your tools and notes");
    await waitFor(() => expect(button("Skip it")).toBeEnabled());
    await press("Skip it");
    expect(await app.findByText("That’s a round!")).toBeVisible();
    await press("Your tools and notes");
    await press("Approve it");
    expect(await app.findByText("Approved!")).toBeVisible();

    await press("Your tools and notes");
    await press("Leave practice");
    expect(
      await screen.findByRole("heading", { name: "How that went" })
    ).toBeVisible();
    expect(screen.getByText("Knew it")).toBeVisible();
    // Nothing of a child's was touched.
    const changed = world.sent.filter(
      ({ call }) => !/^GET |\/parent\/try\//.test(call)
    );
    expect(changed).toEqual([]);
  });

  it.each(["Stop for now", "Not Robin?"])(
    "goes back to the grown-up's page from the app's own %s",
    async (name) => {
      await openTry();
      await press("Play as Robin");
      const app = within(screen.getByTestId("dunno-practice"));
      await app.findByText("Hi, Robin!");
      if (name === "Stop for now") {
        await press("Let’s go");
        await app.findByText("What is 1 and 1?");
      }
      await press(name);
      expect(screen.queryByTestId("dunno-practice")).toBeNull();
      expect(button("Play as Robin")).toBeVisible();
      expect(screen.queryByText("Who’s this?")).toBeNull();
    }
  );

  it("plays a set of theirs, which has no lesson", async () => {
    const more = world.more;
    const set = { id: "a", title: "Lighthouses", kidIds: [], questions: [OWN] };
    world.more = (call, body) =>
      call === "GET /parent/sets"
        ? { sets: [set] }
        : call === "POST /parent/try/deal" && (body as { set?: string }).set
          ? { questionIds: [OWN.id] }
          : more(call, body);
    await openTry();
    await press("Lighthouses");
    await waitFor(() => expect(lines()).toHaveLength(1));
    expect(lines()[0]).toBe("Why is the light up high?Lighthouses");
    await press("Play as Robin");
    await press("Let’s go");
    const app = within(screen.getByTestId("dunno-practice"));
    expect(await app.findByText(OWN.say)).toBeVisible();
    await press("Your tools and notes");
    const tools = screen.getByRole("complementary", {
      name: "For the grown-up",
    });
    expect(tools).toHaveTextContent("Right answer: So ships can see it");
    expect(within(tools).queryByText(/Lesson/)).toBeNull();
    await press("Once more");
    expect(calls("POST /parent/try/show").at(-1)!.body).toMatchObject({
      items: [{ questionId: OWN.id, stage: { at: "recall" } }],
    });
  });

  it("takes a note of where they are", async () => {
    await openTry();
    await playAsRobin();
    await press("Let’s go").catch(() => undefined);
    await screen.findByText("What is 1 and 1?");
    await press("Your tools and notes");
    await userEvent.type(
      screen.getByRole("textbox", { name: "What should be better?" }),
      "Too easy"
    );
    await press("This question");
    await press("Save note");
    expect(await screen.findByText("Saved. Thank you.")).toBeVisible();
    expect(calls("POST /parent/notes")[0].body).toMatchObject({
      text: "Too easy",
      kind: "question",
      about: {
        screen: "round asking",
        kidId: "robin",
        questionId: ALL[0].id,
        stage: "ask",
        say: "What is 1 and 1?",
        last: null,
      },
    });
  });

  it("lists the notes, and lets one go", async () => {
    notes = [
      {
        id: "n1",
        at: Date.now(),
        hasClip: false,
        text: "The letters are small",
        kind: "screen",
        about: {
          screen: "kids",
          kidId: null,
          questionId: null,
          stage: null,
          say: null,
          last: null,
          version: "1",
          width: 1,
          height: 1,
          browser: "",
        },
      },
    ];
    await openTry();
    expect(await screen.findByText("The letters are small")).toBeVisible();
    await press("Delete");
    expect(calls("DELETE /parent/notes/n1")).toHaveLength(1);
  });

  it("opens at one question, from the list of all of them", async () => {
    await open();
    await press("More");
    await press("See all questions");
    await press(/What is 3 and 1/);
    await press("Try this question");
    expect(await screen.findByText("Your questions")).toBeVisible();
    expect(lines()).toEqual([expect.stringContaining("What is 3 and 1?")]);
    expect(calls("POST /parent/try/deal")).toHaveLength(0);
  });
});
