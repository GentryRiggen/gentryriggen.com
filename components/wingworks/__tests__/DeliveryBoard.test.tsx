import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { JOBS } from "@/lib/wingworks/jobs/jobs";
import DeliveryBoard from "../board/DeliveryBoard";
import useWingworksStore from "../useWingworksStore";

beforeEach(() => localStorage.clear());

function board(
  over: Partial<Parameters<typeof DeliveryBoard>[0]> = {},
  onPick = jest.fn()
) {
  render(
    <DeliveryBoard
      stars={{}}
      totalStars={0}
      onPick={onPick}
      onBack={() => {}}
      {...over}
    />
  );
  return onPick;
}

describe("DeliveryBoard", () => {
  it("a closed job shows a lock and its number, and a tap does nothing", () => {
    const onPick = board();
    const card = screen.getByRole("button", { name: /^Apples to Home/ });
    expect(card).toHaveAttribute("aria-disabled", "true");
    const lock = card.querySelector('[data-testid="job-lock"]')!;
    expect(lock).toHaveTextContent("1");
    expect(lock.querySelector("svg")).not.toBeNull();
    fireEvent.click(card);
    expect(onPick).not.toHaveBeenCalled();
  });

  it("an open job taps through with its id", () => {
    const onPick = board();
    fireEvent.click(
      screen.getByRole("button", { name: /^Crate to Palm Key,/ })
    );
    expect(onPick).toHaveBeenCalledWith("crate-next-door");
  });

  it("shows three star slots, filled as the best run earned", () => {
    const { rerender } = render(
      <DeliveryBoard
        stars={{}}
        totalStars={0}
        onPick={() => {}}
        onBack={() => {}}
      />
    );
    const slots = () =>
      screen
        .getByRole("button", { name: /^Crate to Palm Key,/ })
        .querySelector('[data-testid="job-stars"]')!;
    expect(slots().querySelectorAll("svg")).toHaveLength(3);
    expect(slots()).toHaveAttribute("data-stars", "0");
    rerender(
      <DeliveryBoard
        stars={{ "crate-next-door": 2 }}
        totalStars={2}
        onPick={() => {}}
        onBack={() => {}}
      />
    );
    expect(slots()).toHaveAttribute("data-stars", "2");
  });

  it("follows the store's stars: recordJob fills the slots", () => {
    const { result } = renderHook(() => useWingworksStore());
    act(() => result.current.recordJob("crate-next-door", 2));
    board({
      stars: result.current.save.stars,
      totalStars: result.current.totalStars,
    });
    expect(
      screen
        .getByRole("button", { name: /^Crate to Palm Key,/ })
        .querySelector('[data-testid="job-stars"]')
    ).toHaveAttribute("data-stars", "2");
  });

  it("an open card's name says its stars; several units show as a badge", () => {
    board({ totalStars: 25, stars: { apples: 2 } });
    expect(
      screen.getByRole("button", { name: "Crate to Palm Key, 0 of 3 stars" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Apples to Home, 2 of 3 stars" })
    ).toBeInTheDocument();
    const apples = screen.getByTestId("job-apples");
    expect(apples.querySelector("[data-testid=job-units]")?.textContent).toBe(
      "×2"
    );
    expect(
      screen
        .getByTestId("job-crate-next-door")
        .querySelector("[data-testid=job-units]")
    ).toBeNull();
  });

  it("every card has a name made of its cargo and island", () => {
    board({ totalStars: 25 });
    for (const name of [
      "Crate to Palm Key",
      "Tools to Orchard Isle",
      "Apples to Home",
      "Glass to Orchard Isle",
      "Mail to Ridge Island",
      "Tools to Home",
    ]) {
      expect(
        screen.getByRole("button", { name: new RegExp(`^${name},`) })
      ).toBeInTheDocument();
    }
    expect(screen.getAllByRole("button", { name: /to/ })).toHaveLength(
      JOBS.length
    );
  });
});
