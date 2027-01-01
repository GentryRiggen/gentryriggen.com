import { act, renderHook, waitFor } from "@testing-library/react";
import { useGameUpdate } from "../useGameUpdate";
import { PLAYED_KEY } from "@/lib/games-console/played";
import { reloadPage } from "@/lib/update/reloadPage";

jest.mock("@/lib/update/reloadPage", () => ({ reloadPage: jest.fn() }));
jest.mock("@/components/update/useStaleChunkRecovery", () => ({
  useStaleChunkRecovery: jest.fn(),
}));
// A waiting worker, as after any deploy that changed the worker file.
const mockWorker = { isUpdateReady: false, applyUpdate: jest.fn() };
jest.mock("@/components/update/useServiceWorkerUpdate", () => ({
  useServiceWorkerUpdate: () => mockWorker,
}));
// The real check, forced on (tests are not a production build).
jest.mock("@/components/update/useUpdateCheck", () => {
  const actual = jest.requireActual("@/components/update/useUpdateCheck");
  return {
    useUpdateCheck: (options: object) =>
      actual.useUpdateCheck({ ...options, enabled: true }),
  };
});

/** The deployed `/<slug>/version.json`. */
function deploy(version: string, build: string) {
  const fetchMock = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ version, build }),
  });
  global.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

beforeEach(() => {
  mockWorker.isUpdateReady = false;
  mockWorker.applyUpdate = jest.fn(() => reloadPage());
  (reloadPage as jest.Mock).mockClear();
});

describe("useGameUpdate", () => {
  it("notes a listed game as played for the console, and never Dunno", async () => {
    deploy("1.0.0", "x");
    localStorage.clear();
    for (const slug of ["dunno", "dunno/parent", "shipwreck"])
      renderHook(() =>
        useGameUpdate(slug, { saveNow: jest.fn(), version: "1.0.0" })
      );
    await act(async () => {});
    const noted = JSON.parse(localStorage.getItem(PLAYED_KEY) ?? "{}");
    expect(Object.keys(noted)).toEqual(["shipwreck"]);
  });

  it("stays quiet when a deploy changed the build but not this game's version", async () => {
    const fetchMock = deploy("1.4.1", "someone-elses-release");
    mockWorker.isUpdateReady = true;
    const { result } = renderHook(() =>
      useGameUpdate("pip", { saveNow: jest.fn(), version: "1.4.1" })
    );
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith("/pip/version.json", {
        cache: "no-store",
      })
    );
    await act(async () => {});
    expect(result.current.isUpdateReady).toBe(false);
  });

  it("offers the update when this game's version was bumped", async () => {
    deploy("1.4.2", "this-release");
    const { result } = renderHook(() =>
      useGameUpdate("pip", { saveNow: jest.fn(), version: "1.4.1" })
    );
    await waitFor(() => expect(result.current.isUpdateReady).toBe(true));
  });

  it("saves, then hands over to the worker and reloads, on the tap", async () => {
    deploy("1.4.2", "this-release");
    const saveNow = jest.fn();
    const { result } = renderHook(() =>
      useGameUpdate("pip", { saveNow, version: "1.4.1" })
    );
    await waitFor(() => expect(result.current.isUpdateReady).toBe(true));
    act(() => result.current.update());
    expect(saveNow).toHaveBeenCalled();
    expect(mockWorker.applyUpdate).toHaveBeenCalled();
    expect(reloadPage).toHaveBeenCalled();
    expect(saveNow.mock.invocationCallOrder[0]).toBeLessThan(
      (reloadPage as jest.Mock).mock.invocationCallOrder[0]
    );
  });
});
