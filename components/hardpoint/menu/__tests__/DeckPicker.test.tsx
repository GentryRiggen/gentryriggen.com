import { fireEvent, render, screen } from "@testing-library/react";
import { deckChoices } from "@/lib/hardpoint/deck/choices";
import { defaultCover } from "@/lib/hardpoint/deck/cover";
import { STARTER_BY_FACTION } from "@/lib/hardpoint/deck/presets";
import { veteranSave } from "@/lib/hardpoint/testing/saves";
import DeckPicker from "../DeckPicker";

const coverIn = (testId: string) =>
  screen.getByTestId(testId).querySelector("[data-cover]");

describe("the deck picker's covers (0.82.0)", () => {
  it("every tile wears its deck's cover under its name", () => {
    const save = veteranSave();
    const decks = save.decks.map((d, i) =>
      i === 0 ? { ...d, cover: d.cards[d.cards.length - 1] } : d
    );
    const choices = deckChoices(decks, save.career);
    const onSelect = jest.fn();
    render(<DeckPicker choices={choices} selected={0} onSelect={onSelect} />);
    expect(coverIn("hp-setup-deck-0")).toHaveAttribute(
      "data-cover",
      decks[0].cards[decks[0].cards.length - 1]
    );
    expect(coverIn("hp-setup-deck-1")).toHaveAttribute(
      "data-cover",
      defaultCover(decks[1].cards)!
    );
    expect(coverIn("hp-setup-deck-quiet")).toHaveAttribute(
      "data-cover",
      defaultCover(STARTER_BY_FACTION.quiet.cards)!
    );
    // The name still reads, and a tap still picks.
    expect(screen.getByTestId("hp-setup-deck-1")).toHaveTextContent(
      decks[1].name
    );
    fireEvent.click(screen.getByTestId("hp-setup-deck-1"));
    expect(onSelect).toHaveBeenCalledWith(1);
  });
});

describe("See deck (0.84.0)", () => {
  it("opens a deck's cards without picking it, and Back closes it", () => {
    const save = veteranSave();
    const choices = deckChoices(save.decks, save.career);
    const onSelect = jest.fn();
    render(<DeckPicker choices={choices} selected={0} onSelect={onSelect} />);
    expect(screen.queryByTestId("hp-deck-view")).toBeNull();

    fireEvent.click(screen.getByTestId("hp-setup-deck-view-quiet"));
    const view = screen.getByTestId("hp-deck-view");
    expect(view).toHaveAttribute("data-faction", "quiet");
    expect(view).toHaveTextContent(STARTER_BY_FACTION.quiet.name);
    expect(screen.getByTestId("hp-deck-view-size")).toHaveTextContent(
      String(STARTER_BY_FACTION.quiet.cards.length)
    );
    for (const id of new Set(STARTER_BY_FACTION.quiet.cards)) {
      expect(screen.getByTestId(`hp-deck-view-card-${id}`)).toBeInTheDocument();
    }
    // Nothing picked: the deck in hand stays the deck in hand.
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByTestId("hp-setup-deck-0")).toHaveAttribute(
      "aria-checked",
      "true"
    );

    fireEvent.click(screen.getByTestId("hp-deck-view-back"));
    expect(screen.queryByTestId("hp-deck-view")).toBeNull();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("closes on Escape and the bottom Back, still picking nothing", () => {
    const save = veteranSave();
    const choices = deckChoices(save.decks, save.career);
    const onSelect = jest.fn();
    render(<DeckPicker choices={choices} selected={0} onSelect={onSelect} />);
    fireEvent.click(screen.getByTestId("hp-setup-deck-view-1"));
    fireEvent.keyDown(screen.getByTestId("hp-deck-view"), { key: "Escape" });
    expect(screen.queryByTestId("hp-deck-view")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-setup-deck-view-1"));
    fireEvent.click(screen.getByTestId("hp-deck-view-done"));
    expect(screen.queryByTestId("hp-deck-view")).toBeNull();
    expect(onSelect).not.toHaveBeenCalled();
  });
});
