import { fireEvent, render, screen } from "@testing-library/react";
import Notices from "../Notices";

jest.mock("@/components/account/CloudInvite", () => ({
  __esModule: true,
  default: ({ isDue }: { isDue: boolean }) =>
    isDue ? <p data-testid="invite" /> : null,
}));

// jsdom has none.
let measure: () => void = () => {};
beforeAll(() => {
  window.ResizeObserver = class {
    constructor(then: ResizeObserverCallback) {
      measure = () => then([], this);
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

type On = "title" | "nights" | "done" | null;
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
    onTall={() => {}}
  />
);
const isShown = () =>
  screen.queryByTestId("update-pill-card") !== null &&
  !screen.getByTestId("update-pill-card").closest(".hidden");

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

it("invites over the lit house only, one card at a time", () => {
  const { rerender } = render(at("nights"));
  expect(screen.queryByTestId("invite")).toBeNull();
  for (const on of ["title", "done", null] as On[]) {
    rerender(at(on, false));
    expect(screen.queryByTestId("invite")).toBeNull();
  }
  rerender(at("nights", false));
  expect(screen.getByTestId("invite")).toBeVisible();
  // The menu over it hides it, and doesn't use it up.
  rerender(at("nights", false, () => {}, true));
  expect(screen.getByTestId("invite").parentElement).toHaveClass("hidden");
});

it("can be measured once more after it has gone", () => {
  const { unmount } = render(at("title"));
  unmount();
  expect(measure).not.toThrow();
});
