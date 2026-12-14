import { act, renderHook } from "@testing-library/react";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import type { SceneRuntime } from "@/components/shipwreck/scene/runtime";
import { createAlbum, memoryBackend } from "@/lib/shipwreck/photo/album";
import type { PhotoPort } from "../capture";
import { usePhotoSnap } from "../usePhotoSnap";

/**
 * "Snap a photo" (1.59): the night pauses and plays on after, the frame
 * becomes a postcard that is shown and kept in the album, a close while
 * it is being made drops it, and a frame that never comes says so.
 */

const album = createAlbum(memoryBackend());
jest.mock("@/lib/shipwreck/photo/album", () => {
  const actual = jest.requireActual("@/lib/shipwreck/photo/album");
  return { ...actual, photoAlbum: () => album };
});
jest.mock("@/lib/shipwreck/photo/facts", () => ({
  photoFacts: () => ({
    name: "Titanic",
    when: "2:20 AM",
    caption: "She sinks",
  }),
}));
jest.mock("../compose", () => ({
  drawPostcard: (frame: HTMLCanvasElement) => frame,
  canvasToJpeg: async () => {
    // jsdom's Blob has no arrayBuffer (every browser the game runs in does).
    const bytes = new Uint8Array([0xff, 0xd8]);
    const blob = new Blob([bytes], { type: "image/jpeg" });
    return Object.assign(blob, { arrayBuffer: async () => bytes.buffer });
  },
}));

function fakeStore(playing: boolean) {
  const state = {
    playing,
    ship: "titanic",
    style: null,
    pause: jest.fn(() => {
      state.playing = false;
    }),
    play: jest.fn(() => {
      state.playing = true;
    }),
  };
  return {
    store: { getState: () => state } as unknown as PlaybackStore,
    state,
  };
}

/** A port whose frame comes when the test says. */
function manualPort() {
  let resolve: (c: HTMLCanvasElement) => void = () => {};
  let reject: (e: Error) => void = () => {};
  const port: PhotoPort = {
    request: () =>
      new Promise((res, rej) => {
        resolve = res;
        reject = rej;
      }),
    serve: () => {},
    pending: () => false,
  };
  return {
    port,
    frame: () => resolve(document.createElement("canvas")),
    fail: () => reject(new Error("no frame")),
  };
}

const runtime = { dive: null } as unknown as SceneRuntime;

function setup(playing = true) {
  const { store, state } = fakeStore(playing);
  const { port, frame, fail } = manualPort();
  const onShutter = jest.fn();
  const onSaved = jest.fn();
  const hook = renderHook(() =>
    usePhotoSnap({ store, runtime, port, onShutter, onSaved })
  );
  return { hook, state, frame, fail, onShutter, onSaved };
}

beforeEach(async () => {
  URL.createObjectURL = jest.fn(() => "blob:snap");
  URL.revokeObjectURL = jest.fn();
  for (const p of await album.list()) await album.remove(p.id);
});

describe("usePhotoSnap", () => {
  it("pauses, makes the postcard, keeps it, and plays on after", async () => {
    const { hook, state, frame, onShutter, onSaved } = setup(true);
    await act(async () => {
      void hook.result.current.take();
    });
    expect(state.pause).toHaveBeenCalled();
    expect(onShutter).toHaveBeenCalledTimes(1);
    expect(hook.result.current.flash).toBe(1);
    expect(hook.result.current.snap?.status).toBe("taking");

    await act(async () => frame());
    const snap = hook.result.current.snap;
    expect(snap?.status).toBe("ready");
    if (snap?.status !== "ready") throw new Error("not ready");
    expect(snap.url).toBe("blob:snap");
    expect(snap.fileName).toMatch(/^shipwreck-titanic-.*\.jpg$/);
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(await album.count()).toBe(1);
    expect((await album.list())[0].name).toBe("Titanic");

    act(() => hook.result.current.close());
    expect(hook.result.current.snap).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:snap");
    expect(state.play).toHaveBeenCalledTimes(1);
  });

  it("stays paused after if the night was paused", async () => {
    const { hook, state, frame } = setup(false);
    await act(async () => {
      void hook.result.current.take();
    });
    await act(async () => frame());
    act(() => hook.result.current.close());
    expect(state.play).not.toHaveBeenCalled();
  });

  it("ignores a second snap while one is being made", async () => {
    const { hook, onShutter } = setup();
    await act(async () => {
      void hook.result.current.take();
      void hook.result.current.take();
    });
    expect(onShutter).toHaveBeenCalledTimes(1);
  });

  it("drops a photo closed while it was being made", async () => {
    const { hook, frame, onSaved } = setup();
    await act(async () => {
      void hook.result.current.take();
    });
    act(() => hook.result.current.close());
    await act(async () => frame());
    expect(hook.result.current.snap).toBeNull();
    expect(onSaved).not.toHaveBeenCalled();
    expect(await album.count()).toBe(0);
  });

  it("shows the photo but says so when the album can't keep it", async () => {
    const add = jest
      .spyOn(album, "add")
      .mockRejectedValueOnce(new Error("quota"));
    const { hook, frame, onSaved } = setup();
    await act(async () => {
      void hook.result.current.take();
    });
    await act(async () => frame());
    const snap = hook.result.current.snap;
    expect(snap?.status).toBe("ready");
    if (snap?.status !== "ready") throw new Error("not ready");
    expect(snap.notKept).toBe(true);
    expect(snap.url).toBe("blob:snap");
    expect(onSaved).not.toHaveBeenCalled();
    add.mockRestore();
  });

  it("says so when no frame comes", async () => {
    const { hook, fail } = setup();
    await act(async () => {
      void hook.result.current.take();
    });
    await act(async () => fail());
    expect(hook.result.current.snap?.status).toBe("failed");
    expect(await album.count()).toBe(0);
  });
});
