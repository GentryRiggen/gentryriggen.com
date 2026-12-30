import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { allAt } from "../KidForm";
import { item, round } from "@/lib/quiz/client/__tests__/parentFixtures";
import { button, calls, open, press, setUp, world } from "./parentHarness";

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

  it("opens every question from Set up, and goes back there", async () => {
    await open();
    await press("Set up");
    await press("See all questions");
    expect(await screen.findByText("0 questions")).toBeVisible();
    await press("Back to Set up");
    expect(button("See all questions")).toBeVisible();
  });

  it("adds one child however often it is tapped", async () => {
    await open();
    await press("Children");
    await press("Add a child");
    await userEvent.type(screen.getByLabelText(/^Name/), " Sky ");
    await userEvent.click(screen.getByRole("radio", { name: "Purple" }));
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

  it("deletes a child only when their name is typed", async () => {
    await open();
    await press("Children");
    await press("Change Robin");
    await press("Delete Robin");
    expect(screen.getByText(/every recording/)).toBeVisible();
    expect(button("Delete everything")).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/To be sure/), "robin");
    await press("Delete everything");
    expect(await screen.findByText("Deleted.")).toBeVisible();
    expect(calls("DELETE /parent/kids/robin")).toHaveLength(1);
  });

  it("shows the six digits and how long they last, and unpairs", async () => {
    await open();
    await press("Set up");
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
