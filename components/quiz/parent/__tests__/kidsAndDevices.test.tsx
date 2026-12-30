import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Children from "../Children";
import { allAt } from "../KidForm";
import type { ParentKid } from "@/lib/quiz/api";
import type { KidChange, ParentApi } from "@/lib/quiz/client/parentApi";
import type { LessonStep, Question } from "@/lib/quiz/types";
import { item, round } from "@/lib/quiz/client/__tests__/parentFixtures";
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
const HENS: Question = {
  id: "add-subtract-1-900",
  skill: "add-subtract",
  level: 1,
  say: "3 hens and 4 more. How many hens?",
  expected: { kind: "number", value: 7 },
  otherWay: "What is 3 and 4?",
  hint: "Start at 4 and count on 3.",
  answer: "3 and 4 is 7.",
  lesson: {
    open: "Let's count.",
    openAgain: "Again.",
    steps: [step, step, step],
  },
  checks: [step.ask, step.ask],
};

beforeEach(setUp);
afterEach(() => jest.restoreAllMocks());

describe("children and iPads", () => {
  it("shows how each skill has gone, and what needs practice", async () => {
    world.stored = round({
      status: "approved",
      items: [
        item({ skill: "science", result: "knew" }),
        item({ questionId: "q2", skill: "science", result: "learned" }),
        item({ questionId: "q3", skill: "fractions", result: "not_yet" }),
      ],
    });
    await open();
    await press("Children");
    const card = await screen.findByRole("article");
    expect(await within(card).findByText(/Needs practice/)).toBeVisible();
    expect(card).toHaveTextContent("Needs practice: Fractions");
    const rows = within(card).getAllByRole("listitem");
    expect(rows.map(({ textContent }) => textContent)).toEqual([
      "FractionsNot yet",
      "ScienceKnew it, then Learned it",
    ]);
    expect(card).toHaveTextContent(/Not asked yet: Word reading/);
  });

  it("opens every question from More, and goes back there", async () => {
    await open();
    await press("More");
    await press("See all questions");
    expect(await screen.findByText("0 questions")).toBeVisible();
    await press("Back to More");
    expect(button("See all questions")).toBeVisible();
  });

  it("lists each question with its right answer, and the rest inside", async () => {
    world.questions = [HENS];
    await open();
    await press("More");
    await press("See all questions");
    const row = await screen.findByRole("button", { name: /How many hens/ });
    expect(row).toHaveTextContent("Right answer: 7");
    expect(screen.queryByText(HENS.hint)).toBeNull();
    await tap(row);
    await press("Hint, lesson and new questions");
    expect(screen.getByText(HENS.hint)).toBeVisible();
  });

  it("shows how a skill has gone where its level is chosen", async () => {
    world.stored = round({
      status: "approved",
      items: [item({ skill: "fractions", result: "not_yet" })],
    });
    await open();
    await press("Children");
    await screen.findByText(/Needs practice/);
    await press("Change Robin");
    await press(/^Math/);
    expect(screen.getByLabelText(/^Fractions.*Not yet/)).toHaveValue("1");
  });

  it("adds one child however often it is tapped", async () => {
    await open();
    await press("Children");
    await press("Add a child");
    await userEvent.type(screen.getByLabelText(/^Name/), " Sky ");
    await userEvent.click(screen.getByRole("radio", { name: "Grape" }));
    await press(/^The world/);
    await userEvent.selectOptions(screen.getByLabelText(/^Science/), "");
    await userEvent.dblClick(button("Add them"));
    expect(await screen.findByText(/Sky is added/)).toBeVisible();
    expect(calls("POST /parent/kids").map(({ body }) => body)).toEqual([
      { name: "Sky", color: "purple", levels: { ...allAt(1), science: null } },
    ]);
  });

  it("sends only what changed", async () => {
    await open();
    await press("Children");
    await press("Change Robin");
    await press(/^Math/);
    await userEvent.selectOptions(
      screen.getByLabelText(/^Fractions/),
      "Grade 3"
    );
    await press("Save");
    expect(await screen.findByText("Saved.")).toBeVisible();
    expect(calls("PATCH /parent/kids/robin")[0].body).toEqual({
      levels: { fractions: 5 },
    });
  });

  it("never takes back what moved while they were changing something else", async () => {
    const changeKid = jest.fn<Promise<object>, [string, KidChange]>();
    changeKid.mockResolvedValue({ ok: true, value: {} });
    const never = () => new Promise(() => undefined);
    const api = {
      questions: never,
      rounds: never,
      boat: never,
      changeKid,
    } as unknown as ParentApi;
    const robin = world.kids[0] as ParentKid;
    const page = (kid: ParentKid) => (
      <Children api={api} kids={[kid]} onChanged={async () => undefined} />
    );
    const { rerender } = render(page(robin));
    await press("Change Robin");
    await press(/^Math/);
    await userEvent.selectOptions(
      screen.getByLabelText(/^Fractions/),
      "Grade 3"
    );
    // A round is approved meanwhile, and another phone picks a color.
    const levels = { ...robin.levels, science: 2 as const };
    rerender(page({ ...robin, color: "pink", levels }));
    await press("Save");
    expect(changeKid.mock.calls).toEqual([
      ["robin", { levels: { fractions: 5 } }],
    ]);
  });

  it("deletes a child only when their name is typed", async () => {
    const theirs = { id: "a", title: "Lighthouses", kidIds: ["robin"] };
    const both = { id: "b", title: "Sharks", kidIds: ["robin", "sky"] };
    world.more = (call) =>
      call === "GET /parent/sets" ? { sets: [theirs, both] } : undefined;
    await open();
    await press("Children");
    await press("Change Robin");
    await press("Delete Robin");
    expect(screen.getByText(/every recording/)).toBeVisible();
    expect(button("Delete everything")).toBeDisabled();
    // What goes with them, by name, and what doesn't.
    expect(
      await screen.findByText("the set only they have: “Lighthouses”")
    ).toBeVisible();
    expect(screen.getByText(/Your other sets stay/)).toBeVisible();
    expect(screen.queryByText(/“Sharks”/)).toBeNull();
    await userEvent.type(screen.getByLabelText(/To be sure/), "robin");
    await press("Delete everything");
    expect(await screen.findByText("Deleted.")).toBeVisible();
    expect(calls("DELETE /parent/kids/robin")).toHaveLength(1);
  });

  it("shows the six digits and how long they last, and unpairs", async () => {
    await open();
    await press("More");
    await userEvent.click(
      await screen.findByRole("button", { name: "Pair an iPad" })
    );
    expect(await screen.findByLabelText("2 4 6 8 1 0")).toBeVisible();
    expect(screen.getByText(/^10 minutes left/)).toBeVisible();
    await press(/^Unpair the iPad/);
    expect(calls("DELETE /parent/devices/d1")).toHaveLength(0);
    await press("Unpair it");
    expect(await screen.findByText(/^Unpaired/)).toBeVisible();
  });
});
