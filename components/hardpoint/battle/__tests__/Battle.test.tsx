import { fireEvent, render, screen } from "@testing-library/react";
import Battle from "../Battle";

describe("Battle", () => {
  it("deploys a tapped card into a glowing slot", () => {
    render(<Battle seed={7} onPlayAgain={() => {}} onTitle={() => {}} />);
    const cheap = screen
      .getAllByRole("button", { name: /costs 1/ })
      .filter((b) => !/not enough/.test(b.getAttribute("aria-label") ?? ""));
    expect(cheap.length).toBeGreaterThan(0);
    fireEvent.click(cheap[0]);
    const slot = screen.getByTestId("hp-slot-player-0");
    expect(slot.className).toContain("hp-target");
    fireEvent.click(slot);
    expect(screen.getByTestId("hp-slot-player-0")).toHaveAccessibleName(
      /front left, (scout|holo decoy)/i
    );
    expect(screen.getByTestId("hp-power")).toHaveAccessibleName("Power 1 of 2");
  });
});

describe("Battle board", () => {
  it("a just-deployed mech shows it fires next turn instead of looking spent", () => {
    render(<Battle seed={7} onPlayAgain={() => {}} onTitle={() => {}} />);
    const cheap = screen
      .getAllByRole("button", { name: /costs 1/ })
      .filter((b) => !/not enough/.test(b.getAttribute("aria-label") ?? ""));
    fireEvent.click(cheap[0]);
    fireEvent.click(screen.getByTestId("hp-slot-player-0"));
    const placed = screen.getByTestId("hp-slot-player-0");
    const isScout = /scout/i.test(placed.getAttribute("aria-label") ?? "");
    expect(screen.queryByTestId("hp-waking-0") !== null).toBe(isScout);
    expect(placed.querySelector(".grayscale-\\[60\\%\\]")).toBeNull();
  });
});
