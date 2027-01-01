import { fireEvent, render, screen } from "@testing-library/react";
import Notices from "../Notices";

jest.mock("@/components/account/CloudInvite", () => ({
  __esModule: true,
  default: ({ isDue }: { isDue: boolean }) =>
    isDue ? <p data-testid="invite" /> : null,
}));

type On = "title" | "done" | null;
const at = (
  on: On,
  isUpdateReady = true,
  onUpdate = () => {},
  isCovered = false
) => (
  <Notices
    screen={on}
    isCovered={isCovered}
    isUpdateReady={isUpdateReady}
    onUpdate={onUpdate}
    isWorthKeeping
  />
);
const isShown = () =>
  screen.queryByTestId("update-pill-card")?.parentElement?.className !==
    "hidden" && screen.queryByTestId("update-pill-card") !== null;

it("waits for a round to end, and Later is for the whole visit", () => {
  const update = jest.fn();
  const { rerender } = render(at(null, true, update));
  expect(isShown()).toBe(false);
  rerender(at("done", true, update));
  expect(isShown()).toBe(true);
  fireEvent.click(screen.getByTestId("update-pill"));
  expect(update).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByTestId("update-pill-later"));
  for (const on of [null, "title", null, "done"] as On[]) {
    rerender(at(on, true, update));
    expect(isShown()).toBe(false);
  }
});

it("invites on the title only, one card at a time", () => {
  const { rerender } = render(at("title"));
  expect(screen.queryByTestId("invite")).toBeNull();
  for (const on of ["done", null] as On[]) {
    rerender(at(on, false));
    expect(screen.queryByTestId("invite")).toBeNull();
  }
  rerender(at("title", false));
  expect(screen.getByTestId("invite")).toBeVisible();
  // The menu over it hides it, and doesn't use it up.
  rerender(at("title", false, () => {}, true));
  expect(screen.getByTestId("invite").parentElement).toHaveClass("hidden");
});
