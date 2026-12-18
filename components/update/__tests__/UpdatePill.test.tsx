import { fireEvent, render, screen } from "@testing-library/react";
import UpdatePill from "../UpdatePill";

describe("UpdatePill", () => {
  it("says an update is ready, and Update now updates", () => {
    const onUpdate = jest.fn();
    render(<UpdatePill onUpdate={onUpdate} title="New orders arrived" />);
    expect(screen.getByRole("status")).toHaveTextContent("New orders arrived");
    expect(screen.getByRole("status")).toHaveTextContent(/progress is saved/);
    fireEvent.click(screen.getByRole("button", { name: "Update now" }));
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it("Later puts it away without updating", () => {
    const onUpdate = jest.fn();
    render(<UpdatePill onUpdate={onUpdate} testId="x-update" />);
    fireEvent.click(screen.getByTestId("x-update-later"));
    expect(screen.queryByTestId("x-update")).toBeNull();
    expect(onUpdate).not.toHaveBeenCalled();
  });
});
