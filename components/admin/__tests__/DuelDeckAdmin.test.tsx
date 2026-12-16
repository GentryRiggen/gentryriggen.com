import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fetchDuelDecks, removeDuelDeck } from "@/lib/firebase/client";
import { CALLSIGNS } from "@/lib/hardpoint/duel/callsigns";
import DuelDeckAdmin from "../DuelDeckAdmin";

jest.mock("@/lib/firebase/client", () => ({
  fetchDuelDecks: jest.fn(),
  removeDuelDeck: jest.fn(),
}));

const DECK = {
  id: "a".repeat(64),
  callsign: 3,
  faction: "brass",
  rank: 4,
  day: "2026-12-16",
};

beforeEach(() => {
  jest.mocked(fetchDuelDecks).mockResolvedValue([DECK]);
  jest.mocked(removeDuelDeck).mockReset().mockResolvedValue();
  window.confirm = jest.fn(() => true);
});

it.each([
  ["Delete", false],
  ["Delete and ban", true],
])("%s takes the deck down", async (name, isBanned) => {
  render(<DuelDeckAdmin />);
  await screen.findByText(CALLSIGNS[3]);
  await userEvent.click(screen.getByRole("button", { name }));
  await waitFor(() =>
    expect(removeDuelDeck).toHaveBeenCalledWith(DECK.id, isBanned)
  );
  expect(await screen.findByText("No shared decks yet.")).toBeInTheDocument();
});

it("keeps the deck on screen when it couldn't be deleted", async () => {
  jest.mocked(removeDuelDeck).mockRejectedValue(new Error("no"));
  render(<DuelDeckAdmin />);
  await screen.findByText(CALLSIGNS[3]);
  await userEvent.click(screen.getByRole("button", { name: "Delete" }));
  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(screen.getByText(CALLSIGNS[3])).toBeInTheDocument();
});

it("survives a deck with a callsign the game doesn't have", async () => {
  jest.mocked(fetchDuelDecks).mockResolvedValue([{ ...DECK, callsign: -1 }]);
  render(<DuelDeckAdmin />);
  expect(await screen.findByText("Unknown callsign")).toBeInTheDocument();
});
