import { act, fireEvent, render, screen } from "@testing-library/react";
import { playback } from "@/lib/shipwreck/playback";
import { SAVE_KEY } from "@/lib/shipwreck/save";
import type { ShipId } from "@/lib/shipwreck/ships/types";
import { currentShipwreckSave, resetSaveStore } from "@/lib/shipwreck/useSave";
import Shipwreck from "../Shipwreck";

jest.mock("@/lib/analytics/trackGame", () => ({ trackGame: jest.fn() }));
jest.mock("@/components/update/useUpdateCheck", () => ({
  useUpdateCheck: () => ({ isUpdateReady: false }),
}));

/** The line-up's last props (every dynamic import is a stub that records
 *  them; the line-up is the one handed `onLivery`). */
interface LineUpLike {
  onBack?: () => void;
  liveries?: Partial<Record<ShipId, string>>;
  onLivery?: (ship: ShipId, id: string) => void;
}
const seenRef: { current: LineUpLike | null } = { current: null };
jest.mock("next/dynamic", () => ({
  __esModule: true,
  default: () =>
    function Stub(props: LineUpLike & Record<string, unknown>) {
      if (!("onLivery" in props)) return null;
      seenRef.current = props;
      return (
        <button
          type="button"
          data-testid="shipwreck-lineup-back-stub"
          onClick={props.onBack}
        />
      );
    },
}));

beforeEach(() => {
  window.localStorage.clear();
  resetSaveStore();
  seenRef.current = null;
});

describe("Shipwreck: paints in the line-up (1.31)", () => {
  it("hands the line-up the saved paints and remembers a repaint for the game", () => {
    window.localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        v: 1,
        ship: "titanic",
        lastWhatIf: [],
        liveryByShip: { carpathia: "cunard-1912" },
      })
    );
    playback.getState().reset();
    render(<Shipwreck />);
    fireEvent.click(screen.getByTestId("shipwreck-tab-games"));
    fireEvent.click(screen.getByTestId("shipwreck-lineup-open"));
    expect(seenRef.current?.liveries).toEqual({ carpathia: "cunard-1912" });
    act(() => seenRef.current!.onLivery!("titanic", "fun-cunard"));
    expect(currentShipwreckSave().liveryByShip).toEqual({
      carpathia: "cunard-1912",
      titanic: "fun-cunard",
    });
    // Saved to the device.
    expect(
      JSON.parse(window.localStorage.getItem(SAVE_KEY)!).liveryByShip
    ).toEqual({ carpathia: "cunard-1912", titanic: "fun-cunard" });
    // Another ship: remembered beside the first.
    act(() => seenRef.current!.onLivery!("lusitania", "cunard-1907"));
    expect(currentShipwreckSave().liveryByShip?.lusitania).toBe("cunard-1907");
    // Back at the title, her ship (the Titanic) wears the line-up's paint.
    fireEvent.click(screen.getByTestId("shipwreck-lineup-back-stub"));
    expect(window.__shipwreck?.getScreen()).toBe("title");
    expect(playback.getState().livery).toBe("fun-cunard");
  });
});
