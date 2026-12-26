import { act, fireEvent, render, screen } from "@testing-library/react";
import PartsTray, { TRAY, TRAY_GROUPS } from "../hangar/PartsTray";

const mockRequest = jest.fn();
jest.mock("../look/partThumbs", () => ({
  thumbsVersion: () => 0,
  onThumbs: () => () => {},
  partThumb: () => null,
  requestPartThumbs: (ids: readonly string[]) => mockRequest(ids),
}));

const noop = () => {};

beforeEach(() => {
  mockRequest.mockReset();
  localStorage.clear();
});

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

describe("PartsTray cockpits", () => {
  it("Body shows both cockpits, the one in use dimmed and inert", () => {
    expect(TRAY.body).toEqual(
      expect.arrayContaining(["cockpit", "cockpit-big"])
    );
    const onPartKey = jest.fn();
    const onPartDown = jest.fn();
    render(
      <PartsTray
        group="body"
        onGroup={noop}
        onPartDown={onPartDown}
        onPartKey={onPartKey}
        holding={null}
        inUse="cockpit"
      />
    );
    const mine = screen.getByTestId("tile-cockpit");
    const other = screen.getByTestId("tile-cockpit-big");
    expect(mine.className).toContain("opacity-40");
    expect(other.className).not.toContain("opacity-40");
    fireEvent.keyDown(mine, { key: "Enter" });
    fireEvent.pointerDown(mine);
    expect(onPartKey).not.toHaveBeenCalled();
    expect(onPartDown).not.toHaveBeenCalled();
    fireEvent.keyDown(other, { key: "Enter" });
    expect(onPartKey).toHaveBeenCalledWith("cockpit-big");
  });

  it("Enter on the other cockpit when the swap is refused shakes its tile", () => {
    jest.useFakeTimers();
    const onPartKey = jest.fn(() => false);
    render(
      <PartsTray
        group="body"
        onGroup={noop}
        onPartDown={noop}
        onPartKey={onPartKey}
        holding={null}
        inUse="cockpit"
      />
    );
    const other = screen.getByTestId("tile-cockpit-big");
    expect(other).not.toHaveAttribute("data-refused");
    fireEvent.keyDown(other, { key: "Enter" });
    expect(onPartKey).toHaveBeenCalledWith("cockpit-big");
    expect(other).toHaveAttribute("data-refused", "true");
    expect(other.className).toContain("ww-shake");
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(other).not.toHaveAttribute("data-refused");
    jest.useRealTimers();
  });

  it("the Clever tab is in the tray", () => {
    expect(TRAY_GROUPS).toContain("clever");
    expect(TRAY.clever).toEqual(
      expect.arrayContaining(["balloon", "booster", "parachute", "floats"])
    );
  });
});

describe("PartsTray touch", () => {
  function rowSizes(scroll: number, client: number) {
    const sw = jest
      .spyOn(HTMLElement.prototype, "scrollWidth", "get")
      .mockImplementation(function (this: HTMLElement) {
        return this.dataset.testid === "tray-row" ? scroll : 0;
      });
    const cw = jest
      .spyOn(HTMLElement.prototype, "clientWidth", "get")
      .mockImplementation(function (this: HTMLElement) {
        return this.dataset.testid === "tray-row" ? client : 0;
      });
    return () => {
      sw.mockRestore();
      cw.mockRestore();
    };
  }
  const tray = () => (
    <PartsTray
      group="wings"
      onGroup={noop}
      onPartDown={noop}
      onPartKey={noop}
      holding={null}
    />
  );

  it("tiles take every touch when the row fits", () => {
    const restore = rowSizes(400, 600);
    render(tray());
    const tile = screen.getByTestId(`tile-${TRAY.wings[0]}`);
    expect(tile.className).toContain("touch-none");
    expect(tile.className).not.toContain("touch-pan-x");
    expect(tile).not.toHaveAttribute("data-pan");
    restore();
  });

  it("tiles let a sideways swipe scroll a row that overflows", () => {
    const restore = rowSizes(900, 300);
    render(tray());
    const tile = screen.getByTestId(`tile-${TRAY.wings[0]}`);
    expect(tile.className).toContain("touch-pan-x");
    expect(tile).toHaveAttribute("data-pan", "x");
    restore();
  });

  it("re-checks on resize", () => {
    let client = 600;
    const sw = jest
      .spyOn(HTMLElement.prototype, "scrollWidth", "get")
      .mockImplementation(function (this: HTMLElement) {
        return this.dataset.testid === "tray-row" ? 400 : 0;
      });
    const cw = jest
      .spyOn(HTMLElement.prototype, "clientWidth", "get")
      .mockImplementation(function (this: HTMLElement) {
        return this.dataset.testid === "tray-row" ? client : 0;
      });
    render(tray());
    const tile = () => screen.getByTestId(`tile-${TRAY.wings[0]}`);
    expect(tile()).not.toHaveAttribute("data-pan");
    client = 200;
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(tile()).toHaveAttribute("data-pan", "x");
    sw.mockRestore();
    cw.mockRestore();
  });
});

describe("every part is open from the start", () => {
  it.each(TRAY_GROUPS)("a new player can pick up every %s tile", (group) => {
    const onPartDown = jest.fn();
    render(
      <PartsTray
        group={group}
        onGroup={noop}
        holding={null}
        onPartDown={onPartDown}
        onPartKey={noop}
      />
    );
    for (const part of TRAY[group]) {
      const tile = screen.getByTestId(`tile-${part}`);
      expect(tile).not.toHaveAttribute("aria-disabled");
      fireEvent.pointerDown(tile);
      expect(onPartDown).toHaveBeenLastCalledWith(part, expect.anything());
    }
    expect(onPartDown).toHaveBeenCalledTimes(TRAY[group].length);
  });
});
