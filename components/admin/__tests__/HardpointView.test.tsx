import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { playedRecord } from "@/lib/hardpoint/telemetry/__tests__/fixtures";
import HardpointView from "../HardpointView";

const mine = playedRecord({
  seed: 5,
  you: "overwatch",
  commander: "harrow",
  context: { owner: true },
});
const theirs = playedRecord({ seed: 6, you: "rattlers", commander: "brix" });

it("shows the battles, their pairings and the cards", () => {
  render(<HardpointView records={[mine, theirs]} />);
  const stats = screen.getByTestId("hardpoint-stats");
  expect(within(stats).getByText("Battles").nextSibling).toHaveTextContent("2");
  expect(screen.getByText(`overwatch v ${mine.foe}`)).toBeInTheDocument();
  expect(screen.getByText("harrow")).toBeInTheDocument();
  expect(
    within(screen.getByTestId("hardpoint-cards")).getAllByRole("row").length
  ).toBeGreaterThan(1);
});

it("filters to your own battles", async () => {
  render(<HardpointView records={[mine, theirs]} />);
  await userEvent.click(screen.getByRole("button", { name: "Mine" }));
  const stats = screen.getByTestId("hardpoint-stats");
  expect(within(stats).getByText("Battles").nextSibling).toHaveTextContent("1");
  expect(screen.queryByText("brix")).not.toBeInTheDocument();
});

it("shows stored text as text, never as markup", () => {
  // A doc that slipped past parsing would still only ever be text.
  const odd = { ...theirs, commander: "<b>x</b>" as never };
  render(<HardpointView records={[odd]} />);
  expect(screen.getByText("<b>x</b>")).toBeInTheDocument();
});

it("has nothing to download with no battles", () => {
  render(<HardpointView records={[]} />);
  expect(screen.getByRole("button", { name: "Download JSON" })).toBeDisabled();
});

it("counts a forged result as a failed replay, never in the tables", () => {
  const forged = {
    ...theirs,
    commander: "kessra" as const,
    winner: theirs.winner === "you" ? ("foe" as const) : ("you" as const),
  };
  render(<HardpointView records={[mine, forged]} />);
  const stats = screen.getByTestId("hardpoint-stats");
  expect(
    within(stats).getByText("Verified here").nextSibling
  ).toHaveTextContent("1 / 2");
  expect(
    within(stats).getByText("Failed replay").nextSibling
  ).toHaveTextContent("1");
  expect(screen.queryByText("kessra")).not.toBeInTheDocument();
  expect(screen.queryByTestId("hardpoint-budget")).not.toBeInTheDocument();
});
