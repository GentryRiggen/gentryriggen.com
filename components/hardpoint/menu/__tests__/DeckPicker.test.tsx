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
