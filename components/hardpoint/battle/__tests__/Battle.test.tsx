import { fireEvent, render, screen } from "@testing-library/react";
import { newBattle } from "@/lib/hardpoint/battle/engine";
import Battle from "../Battle";

describe("Battle", () => {
  it("deploys a tapped card into a glowing slot, ready next turn", () => {
    render(
      <Battle
        initial={newBattle(7)}
        enemyName="Sergeant Brix"
        doneLabel="Claim reward"
        onDone={() => {}}
      />
    );
    const cheap = screen
      .getAllByRole("button", { name: /costs 1/ })
      .filter((b) => !/not enough/.test(b.getAttribute("aria-label") ?? ""));
    expect(cheap.length).toBeGreaterThan(0);
    fireEvent.click(cheap[0]);
    const slot = screen.getByTestId("hp-slot-player-0");
    expect(slot.className).toContain("hp-target");
    fireEvent.click(slot);
    const placed = screen.getByTestId("hp-slot-player-0");
    expect(placed).toHaveAccessibleName(/front left, (scout|holo decoy)/i);
    expect(screen.getByTestId("hp-power")).toHaveAccessibleName("Power 1 of 2");
    // A Scout shows it fires next turn; a Decoy never fires.
    const isScout = /scout/i.test(placed.getAttribute("aria-label") ?? "");
    expect(screen.queryByTestId("hp-waking-0") !== null).toBe(isScout);
    expect(placed.querySelector(".grayscale-\\[60\\%\\]")).toBeNull();
  });

  it("names the commander on their Walker", () => {
    render(
      <Battle
        initial={newBattle(7)}
        enemyName="Sergeant Brix"
        doneLabel="Claim reward"
        onDone={() => {}}
      />
    );
    expect(screen.getByTestId("hp-walker-enemy")).toHaveAccessibleName(
      /Sergeant Brix: 20 of 20 hull/
    );
  });
});
