import { render, screen } from "@testing-library/react";
import SaveNotice from "../SaveNotice";

describe("SaveNotice", () => {
  it("shows nothing until a save fails", () => {
    const { container } = render(<SaveNotice show={false} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("sits below the phone-portrait gauge row (which starts at 7.25rem)", () => {
    render(<SaveNotice show />);
    const cls = screen.getByTestId("save-notice").className;
    const top =
      /top-\[calc\(max\(0\.75rem,env\(safe-area-inset-top\)\)\+([\d.]+)rem\)\]/.exec(
        cls
      );
    expect(top).not.toBeNull();
    // The gauges are about 3.3rem tall, so clear them by their whole height.
    expect(Number(top![1])).toBeGreaterThanOrEqual(7.25 + 3.3);
  });
});
