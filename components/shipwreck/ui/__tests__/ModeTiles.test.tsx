import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import ModeTiles from "../ModeTiles";

describe("the other ways to play", () => {
  it("have a picture and a word each", () => {
    const calls = {
      onBath: jest.fn(),
      onShipCrash: jest.fn(),
      onChallenges: jest.fn(),
      onStickers: jest.fn(),
      onLineUp: jest.fn(),
    };
    render(<ModeTiles {...calls} stickerCount={3} crashNew />);
    const tiles = within(
      screen.getByRole("navigation", { name: "Ways to play" })
    ).getAllByRole("button");
    expect(tiles.map((t) => t.dataset.testid)).toEqual([
      "shipwreck-bath-open",
      "shipwreck-crash-open",
      "shipwreck-challenges-open",
      "shipwreck-stickers-open-book",
      "shipwreck-lineup-open",
    ]);
    for (const t of tiles) {
      expect(t.querySelector("svg")).not.toBeNull();
      fireEvent.click(t);
    }
    for (const f of Object.values(calls)) expect(f).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("shipwreck-crash-new")).toHaveTextContent("New!");
    expect(
      screen.getByTestId("shipwreck-stickers-open-book")
    ).toHaveAccessibleName(/^Stickers: your sticker book, 3 of \d+$/);
  });

  it("drops New! from Ship crash once one has been played", () => {
    render(<ModeTiles onShipCrash={() => {}} crashNew={false} />);
    expect(screen.queryByTestId("shipwreck-crash-new")).toBeNull();
  });

  it("shows My photos with some photos, or when they can't be read", () => {
    const show = (photoCount: number | "failed") =>
      render(<ModeTiles photoCount={photoCount} onPhotos={() => {}} />);
    show(0);
    expect(screen.queryByTestId("shipwreck-photos-open")).toBeNull();
    cleanup();
    show(3);
    expect(screen.getByTestId("shipwreck-photos-open")).toHaveAccessibleName(
      "My photos: 3"
    );
    cleanup();
    show("failed");
    expect(screen.getByTestId("shipwreck-photos-open")).toHaveAccessibleName(
      "My photos: can't open them"
    );
  });
});
