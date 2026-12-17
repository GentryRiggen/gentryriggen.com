import { render, screen } from "@testing-library/react";
import { newBattle } from "@/lib/hardpoint/battle/engine";
import Hand from "../Hand";

const cards = [
  { uid: 1, unit: "scout" as const },
  { uid: 2, unit: "emp" as const },
  { uid: 3, unit: "lancer" as const },
];

function renderHand(isPlayerTurn = true) {
  render(
    <Hand
      cards={cards}
      power={1}
      turn={newBattle(7).sides.player}
      playable={new Set([1])}
      selectedUid={null}
      isPlayerTurn={isPlayerTurn}
      onTap={() => {}}
    />
  );
}

describe("which cards in hand can be played", () => {
  it("frames the ones that can and dims the rest", () => {
    renderHand();
    const scout = screen.getByTestId("hp-hand-scout");
    expect(scout).toHaveClass("hp-ready");
    expect(scout.className).not.toContain("brightness");
    const emp = screen.getByTestId("hp-hand-emp");
    expect(emp).not.toHaveClass("hp-ready");
    expect(emp.className).toContain("brightness");
    expect(emp).toHaveAccessibleName(/nowhere to play it/);
    expect(screen.getByTestId("hp-hand-lancer")).toHaveAccessibleName(
      /not enough power/
    );
  });

  it("frames nothing on their turn", () => {
    renderHand(false);
    expect(screen.getByTestId("hp-hand-scout")).not.toHaveClass("hp-ready");
  });
});
