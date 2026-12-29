import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { shipsByGroup } from "@/lib/shipwreck/shipGroups";
import { SHIP_IDS } from "@/lib/shipwreck/ships";
import type { ShipId } from "@/lib/shipwreck/ships/types";
import ShipPicker, { PICKER_ORDER } from "../ShipPicker";

/** The picker as the start screen holds it. */
function Held({
  start = "titanic",
  onShip,
}: {
  start?: ShipId;
  onShip: (id: ShipId) => void;
}) {
  const [ship, setShip] = useState<ShipId>(start);
  const [isAllOpen, setAllOpen] = useState(false);
  return (
    <ShipPicker
      ship={ship}
      onShip={(id) => {
        onShip(id);
        setShip(id);
      }}
      isAllOpen={isAllOpen}
      onAllOpen={setAllOpen}
    />
  );
}

function picker(start?: ShipId) {
  const onShip = jest.fn();
  render(<Held start={start} onShip={onShip} />);
  return onShip;
}

const card = (id: ShipId) => screen.getByTestId(`shipwreck-ship-${id}`);
const radios = () => screen.getAllByRole("radio");

describe("the ship picker (1.64)", () => {
  it("has a picture card for every ship, grouped by what happens to her", () => {
    picker();
    expect(radios().map((r) => r.dataset.testid)).toEqual(
      shipsByGroup().flatMap((g) => g.ships.map((id) => `shipwreck-ship-${id}`))
    );
    expect(radios()).toHaveLength(SHIP_IDS.length);
    for (const id of SHIP_IDS)
      expect(
        within(card(id)).getByTestId(`shipwreck-thumb-${id}`)
      ).toBeInTheDocument();
    expect(
      screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)
    ).toEqual(["Pick a ship", ...shipsByGroup().map((g) => g.group.word)]);
    const ice = screen.getByRole("group", { name: "Ice" });
    expect(
      within(ice)
        .getAllByRole("radio")
        .map((b) => b.dataset.testid)
    ).toEqual(["shipwreck-ship-titanic", "shipwreck-ship-endurance"]);
  });

  it("speaks each ship's name, year and length, and picks her in one tap", () => {
    const onShip = picker();
    expect(card("lusitania")).toHaveAccessibleName(
      "Ship: Lusitania, 1915, 240 metres long"
    );
    expect(card("icon")).toHaveAccessibleName(
      "Ship: Icon of the Seas, 2024, 365 metres long, sailing today"
    );
    expect(card("poseidon")).toHaveAccessibleName(
      "Ship: Poseidon, a made-up ship from a film, 305 metres long"
    );
    fireEvent.click(card("lusitania"));
    expect(onShip).toHaveBeenCalledTimes(1);
    expect(onShip).toHaveBeenCalledWith("lusitania");
  });

  it("marks the chosen ship with a tick as well as a colour", () => {
    picker();
    expect(card("titanic")).toBeChecked();
    expect(
      within(card("titanic")).getByTestId("shipwreck-ship-tick")
    ).toBeInTheDocument();
    fireEvent.click(card("vasa"));
    expect(card("vasa")).toBeChecked();
    expect(card("titanic")).not.toBeChecked();
    expect(screen.getAllByTestId("shipwreck-ship-tick")).toHaveLength(1);
  });

  it("is one tab stop, and the arrow keys, Home and End choose", () => {
    const onShip = picker();
    expect(radios().filter((r) => r.tabIndex === 0)).toEqual([card("titanic")]);
    card("titanic").focus();
    fireEvent.keyDown(card("titanic"), { key: "ArrowRight" });
    expect(onShip).toHaveBeenLastCalledWith(PICKER_ORDER[1]);
    expect(card(PICKER_ORDER[1])).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: "End" });
    expect(onShip).toHaveBeenLastCalledWith(PICKER_ORDER.at(-1));
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(onShip).toHaveBeenLastCalledWith(PICKER_ORDER[0]);
    fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
    expect(onShip).toHaveBeenLastCalledWith(PICKER_ORDER.at(-1));
    fireEvent.keyDown(document.activeElement!, { key: "Home" });
    expect(card(PICKER_ORDER[0])).toHaveFocus();
  });

  it("jumps to a group without changing the ship", () => {
    const onShip = picker();
    fireEvent.click(screen.getByTestId("shipwreck-all-open"));
    fireEvent.click(screen.getByTestId("shipwreck-group-fire"));
    const first = shipsByGroup().find((g) => g.group.id === "fire")!.ships[0];
    expect(card(first)).toHaveFocus();
    expect(onShip).not.toHaveBeenCalled();
  });

  it("opens All ships as a page, and picking one shuts it and shows her", () => {
    const onShip = picker();
    const open = screen.getByTestId("shipwreck-all-open");
    expect(open).toHaveAccessibleName(`See all ${SHIP_IDS.length} ships`);
    fireEvent.click(open);
    expect(
      screen.getByRole("dialog", { name: "All ships" })
    ).toBeInTheDocument();
    expect(screen.getByTestId("shipwreck-all-close")).toHaveFocus();
    expect(radios()).toHaveLength(SHIP_IDS.length);
    fireEvent.click(card("vasa"));
    expect(onShip).toHaveBeenCalledWith("vasa");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByTestId("shipwreck-all-open")).toHaveFocus();
  });

  it("shuts All ships with Escape", () => {
    picker();
    fireEvent.click(screen.getByTestId("shipwreck-all-open"));
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
