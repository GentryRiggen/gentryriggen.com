import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { playedRecord } from "@/lib/hardpoint/telemetry/__tests__/fixtures";
import type { DayStats } from "@/lib/hardpoint/telemetry/rollup";
import { verifyBattles } from "@/lib/hardpoint/telemetry/summary";
import { cellsOf } from "@/lib/hardpoint/telemetry/totals";
import HardpointTotals from "../HardpointTotals";

const NOW = new Date("2026-12-20T12:00:00Z");
const mine = playedRecord({
  seed: 5,
  you: "overwatch",
  commander: "harrow",
  context: { owner: true, build: "0.83.0" },
});
const theirs = playedRecord({ seed: 6, you: "rattlers", commander: "brix" });

function day(
  date: string,
  records: (typeof mine)[],
  patch: Partial<DayStats> = {}
): DayStats {
  return {
    v: 1,
    day: date,
    cells: cellsOf(verifyBattles(records)),
    records: records.length,
    skipped: 0,
    duplicates: 0,
    trimmed: false,
    capped: false,
    ranAt: NOW.getTime() - 3_600_000,
    by: "0.83.0",
    ...patch,
  };
}

const battles = () =>
  within(screen.getByTestId("hardpoint-stats")).getByText("Battles")
    .nextSibling;

it("adds the days up and filters by build and whose", async () => {
  render(
    <HardpointTotals
      days={[day("2026-12-20", [mine]), day("2026-12-19", [theirs])]}
      range={7}
      skipped={0}
      now={NOW}
    />
  );
  expect(battles()).toHaveTextContent("2");
  expect(screen.getByTestId("hardpoint-rollup-status")).toHaveTextContent(
    "2 of the last 7 days counted, through 2026-12-20"
  );
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Mine" }));
  expect(battles()).toHaveTextContent("1");
  expect(screen.queryByText("brix")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Everyone" }));
  await userEvent.selectOptions(
    screen.getByRole("combobox", { name: "Build" }),
    theirs.build
  );
  expect(battles()).toHaveTextContent("1");
  expect(screen.getByText("brix")).toBeInTheDocument();
});

it("says when the job is late, capped or nothing is counted yet", () => {
  const { rerender } = render(
    <HardpointTotals
      days={[
        day("2026-12-17", [mine], {
          ranAt: NOW.getTime() - 3 * 86_400_000,
          capped: true,
          skipped: 2,
        }),
      ]}
      range={30}
      skipped={1}
      now={NOW}
    />
  );
  expect(screen.getByRole("alert")).toHaveTextContent("hasn't run since");
  expect(
    screen.getByText(/a sample of the day.*2026-12-17/)
  ).toBeInTheDocument();
  expect(screen.getByText(/2 battle records/)).toBeInTheDocument();
  expect(screen.getByText(/1 days the roll-up stored/)).toBeInTheDocument();
  rerender(<HardpointTotals days={[]} range={7} skipped={0} now={NOW} />);
  expect(
    screen.getByText(/hasn't counted any of these days/)
  ).toBeInTheDocument();
});

it("counts the Scrapyard on its own, and says how much it left out", async () => {
  const drafted = { ...theirs, mode: "draft" as const, rank: 1 };
  render(
    <HardpointTotals
      days={[day("2026-12-20", [mine, drafted])]}
      range={7}
      skipped={0}
      now={NOW}
    />
  );
  expect(battles()).toHaveTextContent("1");
  expect(screen.queryByText("brix")).not.toBeInTheDocument();
  expect(screen.getByTestId("hardpoint-scrapyard-note")).toHaveTextContent(
    "1 Scrapyard battle is counted on its own"
  );
  const modes = screen.getByRole("combobox", { name: "Mode" });
  await userEvent.selectOptions(modes, "scrapyard");
  expect(battles()).toHaveTextContent("1");
  expect(screen.getByText("brix")).toBeInTheDocument();
  expect(screen.getByText("drafted")).toBeInTheDocument();
  expect(screen.queryByTestId("hardpoint-scrapyard-note")).toBeNull();
});
