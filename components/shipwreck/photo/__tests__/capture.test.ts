import { CAPTURE_TIMEOUT_MS, createPhotoPort } from "../capture";

describe("photo port", () => {
  afterEach(() => jest.useRealTimers());

  it("hands the next drawn frame to a waiting request, once", async () => {
    const copied: HTMLCanvasElement[] = [];
    const port = createPhotoPort((c) => {
      copied.push(c);
      return c;
    });
    const source = document.createElement("canvas");
    port.serve(source);
    expect(copied).toHaveLength(0);
    const p = port.request();
    expect(port.pending()).toBe(true);
    port.serve(source);
    await expect(p).resolves.toBe(source);
    expect(port.pending()).toBe(false);
    port.serve(source);
    expect(copied).toHaveLength(1);
  });

  it("gives up when no frame comes", async () => {
    jest.useFakeTimers();
    const port = createPhotoPort((c) => c);
    const p = port.request();
    jest.advanceTimersByTime(CAPTURE_TIMEOUT_MS + 1);
    await expect(p).rejects.toThrow("No frame");
    expect(port.pending()).toBe(false);
  });
});
