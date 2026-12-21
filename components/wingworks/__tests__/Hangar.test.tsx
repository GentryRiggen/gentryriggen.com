import { useEffect } from "react";
import { act, render, screen } from "@testing-library/react";
import { PARTS } from "@/lib/wingworks/parts/catalog";
import type { HangarBridge } from "../hangar/bridge";
import Hangar from "../hangar/Hangar";
import useWingworksStore, { type WingworksStore } from "../useWingworksStore";

interface ViewProps {
  bridge: HangarBridge;
  onTap: (x: number, y: number) => void;
  onGrab: (e: PointerEvent) => boolean;
}
const mockView: { props: ViewProps | null } = { props: null };

jest.mock("../hangar/HangarView", () => ({
  __esModule: true,
  default: (props: ViewProps) => {
    mockView.props = props;
    return null;
  },
}));

jest.mock("../look/partThumbs", () => ({
  thumbsVersion: () => 0,
  onThumbs: () => () => {},
  partThumb: () => null,
  planeThumb: () => null,
  makePartThumbs: () => Promise.resolve(),
  requestPartThumbs: () => {},
  makePlaneThumbs: () => {},
}));

jest.mock("@/lib/wingworks/sim/verdict", () => ({
  analyse: () => ({
    verdict: { kind: "ready", good: true, canFly: true },
    gauges: { weight: 0, lift: 0, speed: 0, fuel: 0, cargo: 0 },
    markers: { com: { x: 0, y: 0, z: 0 }, col: null, thrust: [], liftSize: 0 },
  }),
}));

const seen: { store: WingworksStore | null } = { store: null };

function Harness() {
  const store = useWingworksStore();
  useEffect(() => {
    seen.store = store;
  });
  if (!store.ready) return null;
  return (
    <Hangar
      store={store}
      paused={false}
      reducedMotion
      onFly={() => {}}
      onBoard={() => {}}
    />
  );
}

function pointer(type: string, id: number, x: number, y: number) {
  const e = new Event(type);
  Object.assign(e, { pointerId: id, clientX: x, clientY: y });
  return e as PointerEvent;
}

beforeEach(() => localStorage.clear());

describe("Hangar", () => {
  it("a tap on the selected part changes nothing (Rotate is on the bar)", () => {
    render(<Harness />);
    const turnable = seen.store!.design.parts.find(
      (p) => p.parent !== null && PARTS[p.part].poses > 1
    )!;
    expect(turnable).toBeDefined();
    const before = seen.store!.design;
    const view = mockView.props!;
    view.bridge.pickPart = () => turnable.uid;

    act(() => view.onTap(200, 200));
    expect(screen.getByTestId("selection-bar")).toBeInTheDocument();

    // Press and lift on the selected part without moving.
    let taken = false;
    act(() => {
      taken = mockView.props!.onGrab(pointer("pointerdown", 1, 200, 200));
    });
    expect(taken).toBe(true);
    act(() => {
      window.dispatchEvent(pointer("pointerup", 1, 201, 200));
    });

    expect(seen.store!.design).toBe(before);
    expect(seen.store!.history.past).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Undo" })).toBeDisabled();
    expect(screen.getByTestId("selection-bar")).toBeInTheDocument();
  });
});
