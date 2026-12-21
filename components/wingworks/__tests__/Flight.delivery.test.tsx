// Flying a delivery, through the real Flight and FlightRunner with the
// canvas taken away: frames are run by hand, and the sim's `step` is
// replaced by a script of events (the plane never really flies).
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { JOBS, type Job } from "@/lib/wingworks/jobs/jobs";
import type { FlightEvent, FlightState } from "@/lib/wingworks/sim/flight";
import { CARGO_UNIT_KG } from "@/lib/wingworks/sim/mass";
import { WORLD } from "@/lib/wingworks/world/archipelago";
import { startOn } from "@/lib/wingworks/world/world";
import {
  GEAR,
  NOSE_PROP,
  TAIL,
  TANK,
  WINGS,
  buildPlane,
  starterPlane,
} from "@/lib/wingworks/starter";
import Flight from "../flight/Flight";
import { STAR_EVERY } from "../flight/DeliveryCard";
import { TOAST_FOR } from "../flight/FoundToast";

// --- The canvas, gone: children render, frames run by hand. ---
const mockFrames = new Set<(delta: number) => void>();
jest.mock("@react-three/fiber", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require("react");
  return {
    Canvas: ({ children }: { children: ReactNode }) => children,
    useFrame: (cb: (st: unknown, delta: number) => void) => {
      const ref = React.useRef(cb);
      ref.current = cb;
      React.useEffect(() => {
        const f = (d: number) => ref.current({}, d);
        mockFrames.add(f);
        return () => {
          mockFrames.delete(f);
        };
      }, []);
    },
    useThree: (pick: (st: unknown) => unknown) =>
      pick({ gl: { info: { render: { calls: 0, triangles: 0 } } } }),
  };
});
jest.mock("../flight/ChaseCamera", () => () => null);
jest.mock("../flight/FlightScene", () => () => null);
jest.mock("../flight/DebrisMeshes", () => () => null);
jest.mock("../flight/Effects", () => () => null);
jest.mock("../look/PlaneModel", () => () => null);
jest.mock("../flight/MiniMap", () => ({
  __esModule: true,
  default: ({ destination }: { destination?: string | null }) => (
    <div data-testid="flight-map" data-destination={destination ?? ""} />
  ),
}));

// --- The sim's step, scripted. ---
type Scripted = (s: FlightState) => FlightEvent[];
const mockScript: Scripted[] = [];
const mockSims: FlightState[] = [];
jest.mock("@/lib/wingworks/sim/flight", () => {
  const actual = jest.requireActual("@/lib/wingworks/sim/flight");
  return {
    ...actual,
    step: (s: FlightState) => {
      s.t += actual.STEP;
      if (mockSims[mockSims.length - 1] !== s) mockSims.push(s);
      const next = mockScript.shift();
      return next ? next(s) : [];
    },
  };
});

const job = (id: Job["id"]): Job => JOBS.find((j) => j.id === id)!;
const runwayOf = (id: string) =>
  WORLD.airports.find((a) => a.id === id)!.runway;

/** A plane with room for two units of cargo. */
const hauler = buildPlane("h", "Hauler", 1, [
  NOSE_PROP,
  { ...WINGS, key: "wing" },
  ...TAIL,
  GEAR,
  TANK,
  { part: "cargo-box", on: "wing", socket: "tip" },
]);

/** Runs real frames of `dt` seconds (each up to six fixed steps). */
function frames(n: number, dt = 0.1) {
  for (let i = 0; i < n; i++)
    act(() => {
      for (const f of [...mockFrames]) f(dt);
    });
}
/** Queues events for the next steps, one step each. */
function then(...steps: Scripted[]) {
  mockScript.push(...steps);
}
const liftoff: Scripted = (s) => {
  s.phase = "flying";
  s.airborneOnce = true;
  return [{ type: "liftoff" }];
};
const touch =
  (speed: number, fuelFrac = 0.9): Scripted =>
  (s) => {
    s.phase = "rolling";
    s.fuel = s.fuelMax * fuelFrac;
    return [{ type: "touchdown", speed }];
  };
const landAt =
  (airport: string): Scripted =>
  (s) => {
    s.phase = "landed";
    s.fuel = s.fuelMax; // a runway fills the tanks
    return [{ type: "landed", runway: runwayOf(airport), where: "runway" }];
  };
/** Waits through the steps queued and the card's pause. */
const settle = () => {
  frames(Math.ceil(mockScript.length / 6) + 8);
};

const lastSim = () => mockSims[mockSims.length - 1];

function fly(
  j: Job,
  design = starterPlane("s", 1),
  over: Partial<Parameters<typeof Flight>[0]> = {}
) {
  const onRecordJob = jest.fn();
  const onFound = jest.fn();
  const onBoard = jest.fn();
  const onBack = jest.fn();
  render(
    <Flight
      design={design}
      job={j}
      best={0}
      found={[]}
      onRecordJob={onRecordJob}
      onFound={onFound}
      onBoard={onBoard}
      paused={false}
      reducedMotion={false}
      onBack={onBack}
      {...over}
    />
  );
  frames(1);
  return { onRecordJob, onFound, onBoard, onBack };
}

// The runner moves its three.js group each frame; here the group is a plain
// element, given a position and turn that take the copies.
beforeAll(() => {
  for (const key of ["position", "quaternion"])
    Object.defineProperty(HTMLElement.prototype, key, {
      configurable: true,
      get: () => ({ copy: () => {} }),
    });
});
afterAll(() => {
  for (const key of ["position", "quaternion"])
    delete (HTMLElement.prototype as unknown as Record<string, unknown>)[key];
});

beforeEach(() => {
  jest.useFakeTimers();
  mockScript.length = 0;
  mockSims.length = 0;
  mockFrames.clear();
  jest.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    // The runner's three.js group renders as an unknown element here.
    if (String(args[0]).includes("is unrecognized in this browser")) return;
    if (String(args[0]).includes("using incorrect casing")) return;
    throw new Error(String(args[0]));
  });
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const filled = () =>
  screen
    .getAllByTestId("delivery-star")
    .filter((el) => el.hasAttribute("data-filled")).length;

describe("Flying a delivery", () => {
  it("starts loaded on the pickup runway, with the job on the HUD", () => {
    const j = job("apples");
    fly(j, hauler);
    const s = lastSim();
    const a = WORLD.airports.find((p) => p.id === "orchard")!;
    const start = startOn(WORLD, a.runway, a.takeoffDir);
    expect(
      Math.hypot(s.pos.x - start.pos.x, s.pos.z - start.pos.z)
    ).toBeLessThan(1);
    expect(s.cargoKg).toBe(2 * CARGO_UNIT_KG);
    expect(screen.getByTestId("job-strip")).toHaveAccessibleName(
      "Apples to Home"
    );
    expect(screen.getByTestId("job-clock")).toHaveTextContent("2:45");
    expect(screen.getByTestId("flight-map")).toHaveAttribute(
      "data-destination",
      "home"
    );
  });

  it("delivered with 2 stars: records 2 once and fills 2 stars", () => {
    const j = job("crate-next-door"); // intact; fuel 0.65
    const { onRecordJob } = fly(j);
    then(liftoff, touch(1, 0.3), landAt("palm"));
    settle();
    expect(screen.getByTestId("flight-end")).toHaveAttribute(
      "data-ending",
      "delivered"
    );
    expect(screen.getByRole("heading")).toHaveTextContent("Delivered");
    expect(screen.getByTestId("delivery-stars")).toHaveAttribute(
      "data-stars",
      "2"
    );
    act(() => {
      jest.advanceTimersByTime(400 + 3 * STAR_EVERY);
    });
    expect(filled()).toBe(2);
    expect(onRecordJob).toHaveBeenCalledTimes(1);
    expect(onRecordJob).toHaveBeenCalledWith("crate-next-door", 2);
    expect(screen.getByRole("button", { name: /board/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^hangar$/i })
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /take off/i })).toBeNull();
  });

  it("the card keeps focus: Tab goes round its buttons, Escape is Hangar", () => {
    const { onBack } = fly(job("crate-next-door"));
    then(liftoff, touch(1, 0.9), landAt("palm"));
    settle();
    const again = screen.getByRole("button", { name: /fly again/i });
    const board = screen.getByRole("button", { name: /board/i });
    const hangar = screen.getByRole("button", { name: /^hangar$/i });
    expect(again).toHaveFocus();
    fireEvent.keyDown(again, { key: "Tab" });
    expect(board).toHaveFocus();
    fireEvent.keyDown(board, { key: "Tab" });
    expect(hangar).toHaveFocus();
    fireEvent.keyDown(hangar, { key: "Tab" });
    expect(again).toHaveFocus();
    fireEvent.keyDown(again, { key: "Tab", shiftKey: true });
    expect(hangar).toHaveFocus();
    // A tap on the dim leaves the keys on the card.
    const end = screen.getByTestId("flight-end");
    end.focus();
    fireEvent.keyDown(end, { key: "Tab" });
    expect(again).toHaveFocus();
    expect(onBack).not.toHaveBeenCalled();
    fireEvent.keyDown(again, { key: "Escape" });
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("Fly again starts over loaded on the pickup runway, clock full, glass whole; a worse run records nothing", () => {
    const j = job("glass"); // gentle 1.5; time 200; palm -> orchard
    const { onRecordJob } = fly(j);
    // Off the runway, a while flying, a hard touchdown (glass breaks)...
    then(liftoff);
    frames(1);
    then(...Array.from({ length: 600 }, () => () => []));
    frames(100);
    then(touch(3.5));
    frames(2);
    expect(screen.getByTestId("job-cargo")).toHaveAttribute("data-broken");
    expect(screen.getByTestId("job-clock")).not.toHaveTextContent("3:20");
    // ...on someone else's runway.
    then(landAt("home"));
    settle();
    fireEvent.click(screen.getByRole("button", { name: /take off/i }));
    frames(2);
    then(liftoff, touch(1), landAt("orchard"));
    settle();
    expect(screen.getByTestId("flight-end")).toHaveAttribute(
      "data-ending",
      "broken"
    );
    fireEvent.click(screen.getByRole("button", { name: /fly again/i }));
    frames(1);
    const s = lastSim();
    const a = WORLD.airports.find((p) => p.id === "palm")!;
    const start = startOn(WORLD, a.runway, a.takeoffDir);
    expect(
      Math.hypot(s.pos.x - start.pos.x, s.pos.z - start.pos.z)
    ).toBeLessThan(1);
    expect(s.cargoKg).toBe(j.units * CARGO_UNIT_KG);
    expect(screen.getByTestId("job-clock")).toHaveTextContent("3:20");
    expect(screen.getByTestId("job-cargo")).not.toHaveAttribute("data-broken");
    expect(screen.queryByTestId("flight-end")).toBeNull();
    expect(onRecordJob).not.toHaveBeenCalled();
  });

  it("Fly again after a 3-star run never records a lower result", () => {
    const j = job("crate-next-door");
    const { onRecordJob } = fly(j);
    then(liftoff, touch(1, 0.9), landAt("palm"));
    settle();
    expect(onRecordJob).toHaveBeenCalledWith("crate-next-door", 3);
    fireEvent.click(screen.getByRole("button", { name: /fly again/i }));
    frames(1);
    then(liftoff, touch(1, 0.1), landAt("palm"));
    settle();
    expect(screen.getByTestId("delivery-stars")).toHaveAttribute(
      "data-stars",
      "2"
    );
    expect(onRecordJob).toHaveBeenCalledTimes(1);
  });

  it("landing at another airport offers Take off; the strip stays and the clock runs on", () => {
    const j = job("two-crates"); // time 185; home -> orchard
    fly(j, hauler);
    then(liftoff);
    then(...Array.from({ length: 1200 }, () => () => [])); // 20 s
    settle();
    then(touch(1), landAt("palm"));
    settle();
    expect(screen.getByTestId("flight-end")).toHaveAttribute(
      "data-ending",
      "landed"
    );
    const before = screen.getByTestId("job-clock").textContent;
    expect(before).not.toBe("3:05");
    fireEvent.click(screen.getByRole("button", { name: /take off/i }));
    frames(3);
    expect(screen.getByTestId("job-strip")).toBeInTheDocument();
    expect(screen.getByTestId("job-clock").textContent).not.toBe("3:05");
    expect(lastSim().cargoKg).toBe(2 * CARGO_UNIT_KG);
    // And the delivery still finishes at the right one.
    then(liftoff, touch(1), landAt("orchard"));
    settle();
    expect(screen.getByTestId("flight-end")).toHaveAttribute(
      "data-ending",
      "delivered"
    );
  });

  it("glass broken: the cracked glass on the HUD, then Glass broke with 0 stars", () => {
    const j = job("glass");
    const { onRecordJob } = fly(j);
    then(liftoff, touch(3.2));
    frames(3);
    expect(screen.getByTestId("job-cargo")).toHaveAttribute("data-broken");
    expect(screen.getByTestId("twist-0")).toHaveAttribute("data-mark", "lost");
    expect(screen.getByTestId("twist-0-cross")).toBeInTheDocument();
    then(landAt("orchard"));
    settle();
    expect(screen.getByTestId("flight-end")).toHaveAttribute(
      "data-ending",
      "broken"
    );
    expect(screen.getByRole("heading")).toHaveTextContent("Glass broke");
    act(() => {
      jest.advanceTimersByTime(3000);
    });
    expect(screen.getByTestId("delivery-stars")).toHaveAttribute(
      "data-stars",
      "0"
    );
    expect(filled()).toBe(0);
    expect(onRecordJob).not.toHaveBeenCalled();
  });

  it("a discovery while flying is recorded once and shown once", () => {
    const j = job("crate-next-door");
    const { onFound } = fly(j);
    const wreck = WORLD.landmarks.find((l) => l.kind === "wreck")!;
    then(liftoff);
    frames(1);
    // Low over the wreck for a second and a half.
    then(
      ...Array.from({ length: 90 }, () => (s: FlightState) => {
        s.phase = "flying";
        s.pos = { x: wreck.pos.x, y: wreck.pos.y + 40, z: wreck.pos.z };
        return [];
      })
    );
    frames(16);
    expect(onFound).toHaveBeenCalledTimes(1);
    expect(onFound).toHaveBeenCalledWith(["wreck"]);
    expect(screen.getAllByTestId("found-toast")).toHaveLength(1);
    expect(screen.getByTestId("found-toast")).toHaveAttribute(
      "data-found",
      "wreck"
    );
    act(() => {
      jest.advanceTimersByTime(TOAST_FOR + 100);
    });
    expect(screen.queryByTestId("found-toast")).toBeNull();
    frames(10);
    expect(onFound).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("found-toast")).toBeNull();
  });

  it("a free flight has no job strip", () => {
    render(
      <Flight
        design={starterPlane("s", 1)}
        paused={false}
        reducedMotion={false}
        onBack={() => {}}
      />
    );
    expect(screen.queryByTestId("job-strip")).toBeNull();
  });
});
