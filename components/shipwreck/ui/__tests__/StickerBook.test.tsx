import { act, fireEvent, render, screen } from "@testing-library/react";
import { ALL_STICKERS, STICKER_PAGES } from "@/lib/shipwreck/stickers";
import StickerBook from "../StickerBook";
import StickerToast, { STICKER_TOAST_MS } from "../StickerToast";

describe("StickerBook", () => {
  it("opens on the cover with the count, then the chosen ship's page", () => {
    render(
      <StickerBook
        earned={["vasa:finds", "book:crash", "future:thing"]}
        ship="vasa"
        onBack={() => {}}
      />
    );
    expect(screen.getByTestId("shipwreck-stickers-count")).toHaveAccessibleName(
      `2 of ${ALL_STICKERS.length} stickers`
    );
    const page = screen.getByTestId("shipwreck-stickers-page");
    expect(page).toHaveAttribute("data-page", "cover");
    expect(screen.getByTestId("shipwreck-sticker-book:crash")).toHaveAttribute(
      "data-earned",
      "true"
    );
    fireEvent.click(screen.getByTestId("shipwreck-stickers-open"));
    expect(screen.getByTestId("shipwreck-stickers-page")).toHaveAttribute(
      "data-page",
      "vasa"
    );
    expect(screen.getByTestId("shipwreck-sticker-vasa:finds")).toHaveAttribute(
      "data-earned",
      "true"
    );
    expect(
      screen.getByTestId("shipwreck-sticker-vasa:story")
    ).toHaveAccessibleName("Her story: not yet. Watch her story to the end.");
  });

  it("turns pages with the arrows and the keys, never past either end", () => {
    const onBack = jest.fn();
    render(<StickerBook earned={[]} ship="titanic" onBack={onBack} />);
    const at = () =>
      screen.getByTestId("shipwreck-stickers-page").getAttribute("data-page");
    expect(screen.getByTestId("shipwreck-stickers-prev")).toBeDisabled();
    fireEvent.click(screen.getByTestId("shipwreck-stickers-next"));
    expect(at()).toBe(STICKER_PAGES[0].ship);
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(at()).toBe(STICKER_PAGES[1].ship);
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(at()).toBe("cover");
    fireEvent.click(
      screen.getByTestId(
        `shipwreck-stickers-tab-${STICKER_PAGES[STICKER_PAGES.length - 1].ship}`
      )
    );
    expect(screen.getByTestId("shipwreck-stickers-next")).toBeDisabled();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onBack).toHaveBeenCalled();
  });
});

describe("StickerToast", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("slaps each sticker on in turn and lets it go after a while", () => {
    const onDone = jest.fn();
    const onSlap = jest.fn();
    const { rerender } = render(
      <StickerToast
        queue={["titanic:walk", "book:crash"]}
        onDone={onDone}
        onSlap={onSlap}
      />
    );
    const toast = screen.getByTestId("shipwreck-sticker-toast");
    expect(toast).toHaveAttribute("data-sticker", "titanic:walk");
    expect(toast).toHaveTextContent("On deck");
    expect(onSlap).toHaveBeenCalledTimes(1);
    act(() => jest.advanceTimersByTime(STICKER_TOAST_MS));
    expect(onDone).toHaveBeenCalledTimes(1);
    rerender(
      <StickerToast queue={["book:crash"]} onDone={onDone} onSlap={onSlap} />
    );
    expect(screen.getByTestId("shipwreck-sticker-toast")).toHaveAttribute(
      "data-sticker",
      "book:crash"
    );
    expect(onSlap).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByTestId("shipwreck-sticker-toast"));
    expect(onDone).toHaveBeenCalledTimes(2);
    rerender(<StickerToast queue={[]} onDone={onDone} onSlap={onSlap} />);
    expect(screen.queryByTestId("shipwreck-sticker-toast")).toBeNull();
  });
});
