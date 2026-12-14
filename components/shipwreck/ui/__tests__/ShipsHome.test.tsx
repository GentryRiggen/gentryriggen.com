import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { SHIP_IDS } from "@/lib/shipwreck/ships";
import { CARPATHIA_FUNNEL_PAINT } from "@/lib/shipwreck/ships/carpathia";
import { shipsByGroup } from "@/lib/shipwreck/shipGroups";
import type { ShipId } from "@/lib/shipwreck/ships/types";
import ShipsHome from "../ShipsHome";

function home(props: Partial<Parameters<typeof ShipsHome>[0]> = {}) {
  const onOpenShip = jest.fn();
  render(<ShipsHome onOpenShip={onOpenShip} {...props} />);
  return onOpenShip;
}

const cardIds = () =>
  screen
    .getAllByRole("button", { name: /^Ship: / })
    .map((b) => b.dataset.testid);

describe("Ships: every ship as a picture card (1.63)", () => {
  it("has a card for every ship, grouped by what happens to her", () => {
    home();
    const expected = shipsByGroup().flatMap((g) =>
      g.ships.map((id) => `shipwreck-ship-${id}`)
    );
    expect(cardIds()).toEqual(expected);
    expect(cardIds()).toHaveLength(SHIP_IDS.length);
    // The Titanic first.
    expect(cardIds()[0]).toBe("shipwreck-ship-titanic");
  });

  it("puts each group under a heading with its picture and word", () => {
    home();
    const headings = screen.getAllByRole("heading", { level: 2 });
    expect(headings.map((h) => h.textContent)).toEqual(
      shipsByGroup().map(
        (g) =>
          `${g.group.word}: ${g.ships.length} ${g.ships.length === 1 ? "ship" : "ships"}`
      )
    );
    for (const h of headings) expect(h.querySelector("svg")).not.toBeNull();
    const ice = screen.getByRole("region", { name: /^Ice/ });
    expect(
      within(ice)
        .getAllByRole("button")
        .map((b) => b.dataset.testid)
    ).toEqual(["shipwreck-ship-titanic", "shipwreck-ship-endurance"]);
  });

  it("speaks each ship's name, year and length, and opens her", () => {
    const onOpenShip = home();
    const lusitania = screen.getByTestId("shipwreck-ship-lusitania");
    expect(lusitania).toHaveAccessibleName(
      "Ship: Lusitania, 1915, 240 metres long"
    );
    expect(
      screen.getByTestId("shipwreck-ship-fitzgerald")
    ).toHaveAccessibleName("Ship: Edmund Fitzgerald, 1975, 222 metres long");
    expect(screen.getByTestId("shipwreck-ship-britannic")).toHaveAccessibleName(
      "Ship: Britannic, 1916, 269 metres long"
    );
    expect(screen.getByTestId("shipwreck-ship-olympic")).toHaveAccessibleName(
      "Ship: Olympic, 1911, 269 metres long"
    );
    expect(screen.getByTestId("shipwreck-ship-olympic")).toHaveTextContent(
      "Olympic"
    );
    fireEvent.click(lusitania);
    expect(onOpenShip).toHaveBeenCalledWith("lusitania");
    expect(screen.queryByText(/coming soon/i)).toBeNull();
  });

  it("draws each ship from her data: the Carpathia's grey funnel, the Concordia's yellow", () => {
    home();
    const carpathia = screen
      .getByTestId("shipwreck-ship-picture-carpathia")
      .querySelectorAll("[data-funnel]");
    expect(carpathia).toHaveLength(1);
    expect(carpathia[0]).toHaveAttribute(
      "fill",
      `#${CARPATHIA_FUNNEL_PAINT.funnel.toString(16).padStart(6, "0")}`
    );
    expect(
      screen
        .getByTestId("shipwreck-ship-picture-titanic")
        .querySelectorAll("[data-funnel]")
    ).toHaveLength(4);
    const concordia = screen
      .getByTestId("shipwreck-ship-picture-concordia")
      .querySelectorAll("[data-funnel]");
    expect(concordia[0]).toHaveAttribute("fill", "#f2c230");
  });

  it("paints each picture in her saved paint", () => {
    home({ liveries: { carpathia: "cunard-1912" } });
    expect(
      screen
        .getByTestId("shipwreck-ship-picture-carpathia")
        .querySelector("[data-funnel]")
    ).toHaveAttribute("fill", "#cc5a28");
  });

  it("marks the Poseidon as made up, with no year", () => {
    home();
    const card = screen.getByTestId("shipwreck-ship-poseidon");
    expect(card).toHaveAccessibleName(
      "Ship: Poseidon, a made-up ship from a film, 305 metres long"
    );
    expect(card).not.toHaveTextContent(/2006/);
    expect(
      within(card).getByRole("img", { name: "A made-up ship from a film" })
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("img", { name: "A made-up ship from a film" })
    ).toHaveLength(1);
  });

  it("badges the three ships sailing today, and only them", () => {
    home();
    for (const id of ["icon", "legend", "wonder"] as ShipId[]) {
      const card = screen.getByTestId(`shipwreck-ship-${id}`);
      expect(card.getAttribute("aria-label")).toMatch(/, sailing today$/);
      expect(
        within(card).getByTestId(`shipwreck-sailing-today-${id}`)
      ).toHaveAccessibleName("A real ship, sailing today");
    }
    expect(screen.getByTestId("shipwreck-ship-icon")).toHaveAccessibleName(
      "Ship: Icon of the Seas, 2024, 365 metres long, sailing today"
    );
    expect(
      screen.getAllByRole("img", { name: "A real ship, sailing today" })
    ).toHaveLength(3);
    expect(screen.getByRole("region", { name: /^Sailing today/ })).toBeTruthy();
  });

  it("jumps to a group, focusing its heading", () => {
    home();
    const scrollIntoView = jest.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const chips = within(
      screen.getByRole("navigation", { name: "Jump to a group of ships" })
    ).getAllByRole("button");
    expect(chips.map((c) => c.textContent)).toEqual(
      shipsByGroup().map((g) => g.group.word)
    );
    fireEvent.click(screen.getByTestId("shipwreck-group-fire"));
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "start" });
    expect(
      document.getElementById("shipwreck-group-heading-fire")
    ).toHaveFocus();
  });
});

describe("Ships: the other ways to play", () => {
  it("are big tiles with a picture and a word each", () => {
    const onChallenges = jest.fn();
    const onStickers = jest.fn();
    const onLineUp = jest.fn();
    const onShipCrash = jest.fn();
    home({
      onChallenges,
      onStickers,
      stickerCount: 3,
      onLineUp,
      onShipCrash,
      crashNew: true,
    });
    const tiles = within(
      screen.getByRole("navigation", { name: "Ways to play" })
    ).getAllByRole("button");
    expect(tiles.map((t) => t.dataset.testid)).toEqual([
      "shipwreck-crash-open",
      "shipwreck-challenges-open",
      "shipwreck-stickers-open-book",
      "shipwreck-lineup-open",
    ]);
    for (const t of tiles) expect(t.querySelector("svg")).not.toBeNull();
    expect(screen.getByTestId("shipwreck-crash-open")).toHaveTextContent(
      "Ship crash"
    );
    expect(screen.getByTestId("shipwreck-crash-new")).toHaveTextContent("New!");
    expect(
      screen.getByTestId("shipwreck-stickers-open-book")
    ).toHaveAccessibleName(/^Sticker book: 3 of \d+ stickers$/);
    expect(
      screen.getByRole("button", {
        name: "Line them up: every ship at her real size",
      })
    ).toHaveTextContent("Line up");
    fireEvent.click(screen.getByTestId("shipwreck-crash-open"));
    fireEvent.click(screen.getByTestId("shipwreck-challenges-open"));
    fireEvent.click(screen.getByTestId("shipwreck-stickers-open-book"));
    fireEvent.click(screen.getByTestId("shipwreck-lineup-open"));
    expect(onShipCrash).toHaveBeenCalledTimes(1);
    expect(onChallenges).toHaveBeenCalledTimes(1);
    expect(onStickers).toHaveBeenCalledTimes(1);
    expect(onLineUp).toHaveBeenCalledTimes(1);
  });

  it("drops New! from Ship crash once one has been played", () => {
    home({ onShipCrash: () => {}, crashNew: false });
    expect(screen.queryByTestId("shipwreck-crash-new")).toBeNull();
  });

  it("leaves out what nothing opens", () => {
    home();
    expect(screen.queryByTestId("shipwreck-lineup-open")).toBeNull();
    expect(screen.queryByTestId("shipwreck-crash-open")).toBeNull();
    expect(screen.queryByTestId("shipwreck-last-ship")).toBeNull();
  });

  it("offers Last time for the ship chosen last, and marks her card", () => {
    const onOpenShip = home({ lastShip: "lexington" });
    const tile = screen.getByTestId("shipwreck-last-ship");
    expect(tile).toHaveAccessibleName("Last time: the Lexington");
    expect(tile).toHaveTextContent("Last time");
    fireEvent.click(tile);
    expect(onOpenShip).toHaveBeenCalledWith("lexington");
    expect(screen.getByTestId("shipwreck-ship-lexington")).toHaveAccessibleName(
      /, played last time$/
    );
    expect(screen.getByTestId("shipwreck-ship-lexington")).toHaveTextContent(
      "Last time"
    );
  });

  it("focuses the card or tile it was asked to, on the way back", () => {
    Element.prototype.scrollIntoView = jest.fn();
    home({ focusTestId: "shipwreck-ship-vasa" });
    expect(screen.getByTestId("shipwreck-ship-vasa")).toHaveFocus();
  });
});

describe("Ships: My photos", () => {
  const show = (photoCount: number | "failed") =>
    home({ photoCount, onPhotos: () => {} });

  it("is hidden with no photos and shows the count with some", () => {
    show(0);
    expect(screen.queryByTestId("shipwreck-photos-open")).toBeNull();
    cleanup();
    show(3);
    expect(screen.getByTestId("shipwreck-photos-open")).toHaveAccessibleName(
      "My photos: 3"
    );
  });

  it("shows in its error state when the album can't be read", () => {
    show("failed");
    expect(screen.getByTestId("shipwreck-photos-open")).toHaveAccessibleName(
      "My photos: can't open them"
    );
    expect(screen.getByTestId("shipwreck-photos-open")).toHaveTextContent("!");
  });
});
