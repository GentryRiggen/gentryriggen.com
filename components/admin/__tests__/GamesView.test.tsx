import { render, screen, within } from "@testing-library/react";
import GamesView from "../GamesView";
import type { GameEvent } from "@/lib/analytics/gameEvents";

function end(over: Record<string, string | number>): GameEvent {
  return {
    site: "plane-builder",
    name: "flight_end",
    day: "2026-10-30",
    props: {
      world: "canyon",
      outcome: "crash",
      dist: 3,
      crashX: 150,
      obstacle: "arch",
      tiers: 4,
      daily: 0,
      ...over,
    },
  };
}

it("shows empty states with no events", () => {
  render(<GamesView events={[]} />);
  expect(screen.getByText("No flights in this range")).toBeInTheDocument();
  expect(screen.getByTestId("plane-flights")).toHaveTextContent("0");
});

it("shows the finish rate, crash heatmap and obstacles per world", () => {
  render(
    <GamesView
      events={[
        end({}),
        end({ outcome: "finish", crashX: -1, obstacle: "none", dist: 10 }),
      ]}
    />
  );
  const card = screen.getByTestId("world-canyon");
  expect(card).toHaveTextContent("2 flights · 50% finish");
  expect(
    within(card).getByRole("img", {
      name: "Crashes along the course: 1 crashes",
    })
  ).toBeInTheDocument();
  expect(card).toHaveTextContent("Most hit: arch (1)");
});

it("renders stored values as plain text, never as markup", () => {
  const hostile: GameEvent = {
    site: "ship-builder",
    name: "template_used",
    day: "2026-10-30",
    props: { template: "titanic" },
  };
  const { container } = render(<GamesView events={[hostile]} />);
  expect(screen.getByText("titanic")).toBeInTheDocument();
  expect(container.querySelector("script")).toBeNull();
});

it("shows a star distribution for each challenge", () => {
  render(
    <GamesView
      events={[
        {
          site: "ship-builder",
          name: "challenge_result",
          day: "2026-10-30",
          props: { id: "outlast", stars: 2 },
        },
      ]}
    />
  );
  expect(
    within(screen.getByTestId("challenge-outlast")).getByRole("img", {
      name: "Outlast: stars: 1 results",
    })
  ).toBeInTheDocument();
});

it("shows the Shipwreck section", () => {
  const sw = (
    name: GameEvent["name"],
    props: GameEvent["props"]
  ): GameEvent => ({
    site: "shipwreck",
    name,
    props,
    day: "2026-11-20",
  });
  render(
    <GamesView
      events={[
        sw("shipwreck_start", { mode: "real", opened: 0 }),
        sw("shipwreck_start", {
          mode: "whatif",
          opened: 4,
          ship: "lusitania",
        }),
        sw("shipwreck_end", { mode: "real", outcome: "sank", minutes: 160 }),
        sw("shipwreck_end", {
          mode: "whatif",
          outcome: "floated",
          minutes: 300,
          ship: "lusitania",
        }),
        sw("shipwreck_start", {
          mode: "real",
          opened: 0,
          ship: "fitzgerald",
        }),
        sw("shipwreck_end", {
          mode: "real",
          outcome: "sank",
          minutes: 20,
          ship: "fitzgerald",
        }),
        sw("shipwreck_start", {
          mode: "whatif",
          opened: 2,
          ship: "britannic",
        }),
        sw("shipwreck_end", {
          mode: "whatif",
          outcome: "sank",
          minutes: 70,
          ship: "britannic",
        }),
        sw("shipwreck_start", {
          mode: "real",
          opened: 0,
          ship: "concordia",
        }),
        sw("shipwreck_end", {
          mode: "real",
          outcome: "sank",
          minutes: 150,
          ship: "concordia",
        }),
        sw("shipwreck_start", {
          mode: "real",
          opened: 0,
          ship: "poseidon",
        }),
        sw("shipwreck_end", {
          mode: "real",
          outcome: "sank",
          minutes: 40,
          ship: "poseidon",
        }),
        sw("shipwreck_camera", { camera: "bridge" }),
      ]}
    />
  );
  expect(screen.getByTestId("shipwreck-starts")).toHaveTextContent("6");
  expect(screen.getByTestId("shipwreck-sank")).toHaveTextContent("5");
  expect(screen.getByTestId("shipwreck-floated")).toHaveTextContent("1");
  expect(screen.getByText("whatif · floated")).toBeInTheDocument();
  expect(screen.getByText("bridge")).toBeInTheDocument();
  // An event without a ship is from before the Lusitania: the Titanic.
  expect(screen.getByText("titanic")).toBeInTheDocument();
  expect(screen.getByText("lusitania")).toBeInTheDocument();
  expect(screen.getByText("lusitania · floated")).toBeInTheDocument();
  expect(screen.getByText("titanic · sank")).toBeInTheDocument();
  expect(screen.getByText("fitzgerald")).toBeInTheDocument();
  expect(screen.getByText("fitzgerald · sank")).toBeInTheDocument();
  expect(screen.getByText("britannic")).toBeInTheDocument();
  expect(screen.getByText("britannic · sank")).toBeInTheDocument();
  expect(screen.getByText("concordia")).toBeInTheDocument();
  expect(screen.getByText("concordia · sank")).toBeInTheDocument();
  expect(screen.getByText("poseidon")).toBeInTheDocument();
  expect(screen.getByText("poseidon · sank")).toBeInTheDocument();
  expect(screen.getByTestId("shipwreck-averages")).toHaveTextContent(
    "What if? openings: lusitania 4.0, britannic 2.0 · sank after 88 min on average"
  );
});

it("shows the Bug Safari section", () => {
  const ev = (
    name: GameEvent["name"],
    props: GameEvent["props"]
  ): GameEvent => ({ site: "bug-safari", name, props, day: "2026-12-25" });
  render(
    <GamesView
      events={[
        ev("bs_found", { bug: "snail", kinds: 1 }),
        ev("bs_done", { what: "rescue" }),
      ]}
    />
  );
  expect(screen.getByTestId("bug-safari-found")).toHaveTextContent("1");
  expect(screen.getByTestId("bug-safari-rescues")).toHaveTextContent("1");
  expect(screen.getByText("snail")).toBeInTheDocument();
});

it("shows the Tide's Out section", () => {
  const ev = (
    name: GameEvent["name"],
    props: GameEvent["props"]
  ): GameEvent => ({ site: "tides-out", name, props, day: "2026-12-30" });
  render(
    <GamesView
      events={[
        ev("to_job", { job: "coral-race", stars: 3 }),
        ev("to_secret", { secret: "sock" }),
      ]}
    />
  );
  expect(screen.getByTestId("tides-out-three")).toHaveTextContent("1");
  expect(screen.getByTestId("tides-out-secrets")).toHaveTextContent("1");
  expect(screen.getByText("coral-race")).toBeInTheDocument();
});

it("shows the Floodgate section", () => {
  const ev = (
    name: GameEvent["name"],
    props: GameEvent["props"]
  ): GameEvent => ({ site: "floodgate", name, props, day: "2026-12-31" });
  render(
    <GamesView
      events={[
        ev("fg_awake", { valley: "volcano" }),
        ev("fg_find", { find: "submarine" }),
        ev("fg_hold", { valley: "creek", held: 4 }),
        ev("fg_hold", { valley: "creek", held: 7 }),
        ev("fg_dare", { dare: "canyon-4", drops: 3 }),
        ev("fg_dare", { dare: "canyon-5", drops: 2 }),
      ]}
    />
  );
  expect(screen.getByTestId("floodgate-awake")).toHaveTextContent("1");
  expect(screen.getByTestId("floodgate-held")).toHaveTextContent("5.5");
  expect(screen.getByText("submarine")).toBeInTheDocument();
  expect(screen.getByTestId("floodgate-dares")).toHaveTextContent("2");
  expect(screen.getByTestId("floodgate-three")).toHaveTextContent("1");
  expect(screen.getByText("canyon-4")).toBeInTheDocument();
});
