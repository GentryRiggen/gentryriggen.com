import { render } from "@testing-library/react";
import { useReturnFocus } from "../useReturnFocus";

function Popup() {
  useReturnFocus("#back");
  return <button type="button">in the pop-up</button>;
}

describe("useReturnFocus", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("hands focus back after the pop-up closes", () => {
    const back = document.createElement("button");
    back.id = "back";
    document.body.append(back);
    const { unmount } = render(<Popup />);
    unmount();
    jest.runAllTimers();
    expect(document.activeElement).toBe(back);
    back.remove();
  });

  it("cancels the hand-back when another pop-up opens first", () => {
    const back = document.createElement("button");
    back.id = "back";
    document.body.append(back);
    const first = render(<Popup />);
    first.unmount();
    // A second pop-up opens before the first's hand-back has run.
    const second = render(<Popup />);
    const inside = second.getByText("in the pop-up");
    inside.focus();
    jest.runAllTimers();
    expect(document.activeElement).toBe(inside);
    second.unmount();
    back.remove();
  });
});
