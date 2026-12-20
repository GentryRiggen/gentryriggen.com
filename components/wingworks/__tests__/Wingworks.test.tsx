import { render, screen } from "@testing-library/react";
import type { WingworksStore } from "../useWingworksStore";
import Wingworks from "../Wingworks";

const mockHangarRenders: { ready: boolean; name: string }[] = [];

jest.mock("../hangar/Hangar", () => ({
  __esModule: true,
  default: ({ store }: { store: WingworksStore }) => {
    mockHangarRenders.push({ ready: store.ready, name: store.design.name });
    return <div data-testid="hangar">{store.design.name}</div>;
  },
}));

jest.mock("@/components/game-kit/useGameUpdate", () => ({
  useGameUpdate: () => ({ isUpdateReady: false, update: jest.fn() }),
}));

beforeEach(() => {
  localStorage.clear();
  mockHangarRenders.length = 0;
});

describe("Wingworks", () => {
  it("never mounts the hangar on the placeholder before the save is read", () => {
    render(<Wingworks />);
    expect(screen.getByTestId("hangar")).toHaveTextContent("Starter");
    expect(mockHangarRenders.length).toBeGreaterThan(0);
    expect(mockHangarRenders.every((r) => r.ready)).toBe(true);
  });
});
