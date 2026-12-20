import { fireEvent, render, screen } from "@testing-library/react";
import SelectionBar from "../hangar/SelectionBar";

jest.mock("../look/partThumbs", () => ({
  partThumb: () => null,
  onThumbs: () => () => {},
  thumbsVersion: () => 0,
}));

const noop = () => {};

describe("SelectionBar", () => {
  it("rotates a part that can turn", () => {
    const onRotate = jest.fn();
    render(
      <SelectionBar
        part="fuselage"
        canRotate
        canRemove
        onRotate={onRotate}
        onRemove={noop}
        onClose={noop}
      />
    );
    const rotate = screen.getByRole("button", { name: "Rotate" });
    expect(rotate).toBeEnabled();
    fireEvent.click(rotate);
    expect(onRotate).toHaveBeenCalledTimes(1);
  });

  it("shows Rotate greyed out for a part with one way round", () => {
    const onRotate = jest.fn();
    render(
      <SelectionBar
        part="wing-small"
        canRotate={false}
        canRemove
        onRotate={onRotate}
        onRemove={noop}
        onClose={noop}
      />
    );
    const rotate = screen.getByRole("button", { name: "Rotate" });
    expect(rotate).toBeDisabled();
    fireEvent.click(rotate);
    expect(onRotate).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Remove" })).toBeEnabled();
  });

  it("has no Remove for the cockpit", () => {
    render(
      <SelectionBar
        part="cockpit"
        canRotate={false}
        canRemove={false}
        onRotate={noop}
        onRemove={noop}
        onClose={noop}
      />
    );
    expect(screen.queryByRole("button", { name: "Remove" })).toBeNull();
  });
});
