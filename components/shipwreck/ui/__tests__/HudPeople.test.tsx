import { fireEvent, render, screen } from "@testing-library/react";
import type { PeopleMode } from "@/lib/shipwreck/people/mode";
import { createPlaybackStore } from "@/lib/shipwreck/playback";
import type { ShipId } from "@/lib/shipwreck/ships/types";
import Hud from "../Hud";

/** The grown-ups' Show people choice, in the middle of a run (1.78). */
function openHelp(ship: ShipId, people: PeopleMode) {
  const store = createPlaybackStore();
  store.getState().setShip(ship);
  const onPeople = jest.fn();
  render(
    <Hud
      store={store}
      onBack={() => {}}
      runId={1}
      people={people}
      onPeople={onPeople}
    />
  );
  fireEvent.click(screen.getByTestId("shipwreck-help-button"));
  return onPeople;
}

describe("Show people, in Help", () => {
  it("shows the choice and changes it", () => {
    const onPeople = openHelp("titanic", "splash");
    expect(
      screen.getByRole("radio", { name: "Lifeboats and splashes" })
    ).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "Off" }));
    expect(onPeople).toHaveBeenCalledWith("off");
  });

  it("is there for every ship (1.86)", () => {
    const onPeople = openHelp("arizona", "off");
    fireEvent.click(screen.getByRole("radio", { name: "Everybody jumps" }));
    expect(onPeople).toHaveBeenCalledWith("everyone");
  });
});
