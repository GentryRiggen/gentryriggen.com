import { fireEvent, render, screen } from "@testing-library/react";
import PartsTray, { TRAY, TRAY_GROUPS } from "../hangar/PartsTray";

const mockRequest = jest.fn();
jest.mock("../look/partThumbs", () => ({
  thumbsVersion: () => 0,
  onThumbs: () => () => {},
  partThumb: () => null,
  requestPartThumbs: (ids: readonly string[]) => mockRequest(ids),
}));

const noop = () => {};

beforeEach(() => mockRequest.mockReset());

describe("PartsTray", () => {
  it("only the open group's pictures are asked for", () => {
    const { rerender } = render(
      <PartsTray
        group="body"
        onGroup={noop}
        onPartDown={noop}
        onPartKey={noop}
        holding={null}
      />
    );
    expect(mockRequest).toHaveBeenCalledWith(TRAY.body);
    mockRequest.mockClear();
    rerender(
      <PartsTray
        group="wings"
        onGroup={noop}
        onPartDown={noop}
        onPartKey={noop}
        holding={null}
      />
    );
    expect(mockRequest).toHaveBeenCalledTimes(1);
    expect(mockRequest).toHaveBeenCalledWith(TRAY.wings);
  });

  it("Enter on a tile picks the part up", () => {
    const onPartKey = jest.fn();
    render(
      <PartsTray
        group="wings"
        onGroup={noop}
        onPartDown={noop}
        onPartKey={onPartKey}
        holding={null}
      />
    );
    const id = TRAY.wings[0];
    fireEvent.keyDown(screen.getByTestId(`tile-${id}`), { key: "Enter" });
    expect(onPartKey).toHaveBeenCalledWith(id);
  });

  it("arrow keys move between group tabs", () => {
    const onGroup = jest.fn();
    render(
      <PartsTray
        group={TRAY_GROUPS[0]}
        onGroup={onGroup}
        onPartDown={noop}
        onPartKey={noop}
        holding={null}
      />
    );
    const tabs = screen.getAllByRole("tab");
    expect(tabs[0]).toHaveAttribute("tabindex", "0");
    expect(tabs[1]).toHaveAttribute("tabindex", "-1");
    fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
    expect(onGroup).toHaveBeenLastCalledWith(TRAY_GROUPS[1]);
    fireEvent.keyDown(tabs[0], { key: "ArrowLeft" });
    expect(onGroup).toHaveBeenLastCalledWith(
      TRAY_GROUPS[TRAY_GROUPS.length - 1]
    );
    fireEvent.keyDown(tabs[0], { key: "End" });
    expect(onGroup).toHaveBeenLastCalledWith(
      TRAY_GROUPS[TRAY_GROUPS.length - 1]
    );
  });
});
