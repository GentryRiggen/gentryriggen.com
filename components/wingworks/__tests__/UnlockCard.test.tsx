import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { newlyUnlocked } from "@/lib/wingworks/progress/unlocks";
import UnlockCard from "../hangar/UnlockCard";
import useWingworksStore from "../useWingworksStore";

jest.mock("../look/partThumbs", () => ({
  thumbsVersion: () => 0,
  onThumbs: () => () => {},
  partThumb: () => null,
  requestPartThumbs: () => {},
}));

beforeEach(() => localStorage.clear());

describe("UnlockCard", () => {
  it("lists exactly the pending parts", () => {
    const parts = newlyUnlocked(0, 2);
    expect(parts).toEqual(["wheels-big", "tank-big", "balloon", "parachute"]);
    render(<UnlockCard parts={parts} onDone={() => {}} />);
    expect(screen.getByRole("dialog", { name: "New parts" })).toBeVisible();
    for (const p of parts)
      expect(screen.getByTestId(`unlocked-${p}`)).toBeInTheDocument();
    expect(screen.getAllByTestId(/^unlocked-/)).toHaveLength(parts.length);
  });

  it("its button empties the store's pending list", () => {
    const { result } = renderHook(() => useWingworksStore());
    act(() => result.current.recordJob("crate-next-door", 2));
    expect(result.current.pendingUnlocks.length).toBeGreaterThan(0);
    const { rerender } = render(
      <UnlockCard
        parts={result.current.pendingUnlocks}
        onDone={result.current.markUnlocksShown}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Got it" }));
    rerender(
      <UnlockCard
        parts={result.current.pendingUnlocks}
        onDone={result.current.markUnlocksShown}
      />
    );
    expect(result.current.pendingUnlocks).toEqual([]);
  });

  it("takes focus, keeps Tab on its check, Escape closes, focus goes back", () => {
    const before = document.createElement("button");
    document.body.appendChild(before);
    before.focus();
    const onDone = jest.fn();
    const { unmount } = render(
      <UnlockCard parts={["balloon"]} onDone={onDone} />
    );
    const check = screen.getByRole("button", { name: "Got it" });
    expect(check).toHaveFocus();
    fireEvent.keyDown(check, { key: "Tab" });
    expect(check).toHaveFocus();
    fireEvent.keyDown(check, { key: "Escape" });
    expect(onDone).toHaveBeenCalledTimes(1);
    unmount();
    expect(before).toHaveFocus();
    before.remove();
  });
});
