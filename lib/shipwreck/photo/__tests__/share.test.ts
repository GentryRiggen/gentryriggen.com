import {
  canShareFile,
  isHomeScreenApp,
  shareOrSavePhoto,
  shareSheetLikely,
} from "../share";

/**
 * Handing a photo over (1.59): the share sheet where there is one, a
 * download otherwise, and in the home-screen app no download at all (the
 * picture stays on the card to press and hold).
 */

type Nav = Omit<Navigator, "share" | "canShare"> & {
  share?: unknown;
  canShare?: unknown;
  standalone?: boolean;
};
const nav = navigator as unknown as Nav;

const blob = () =>
  new Blob([new Uint8Array([0xff, 0xd8])], { type: "image/jpeg" });

let clicks: string[];
beforeEach(() => {
  clicks = [];
  URL.createObjectURL = jest.fn(() => "blob:photo");
  URL.revokeObjectURL = jest.fn();
  jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement
  ) {
    clicks.push(this.download);
  });
});
afterEach(() => {
  delete nav.share;
  delete nav.canShare;
  delete nav.standalone;
  jest.restoreAllMocks();
});

function withShareSheet(share: () => Promise<void>) {
  nav.share = jest.fn(share);
  nav.canShare = jest.fn(() => true);
}

describe("sharing a photo", () => {
  it("has no share sheet in a plain browser", () => {
    expect(shareSheetLikely()).toBe(false);
    expect(canShareFile(new File([blob()], "a.jpg"))).toBe(false);
  });

  it("uses the share sheet when there is one", async () => {
    withShareSheet(async () => {});
    expect(shareSheetLikely()).toBe(true);
    await expect(shareOrSavePhoto(blob(), "a.jpg")).resolves.toBe("share");
    expect(nav.share).toHaveBeenCalledTimes(1);
    expect(clicks).toEqual([]);
  });

  it("closing the sheet is not an error and downloads nothing", async () => {
    withShareSheet(async () => {
      throw new DOMException("closed", "AbortError");
    });
    await expect(shareOrSavePhoto(blob(), "a.jpg")).resolves.toBe("cancelled");
    expect(clicks).toEqual([]);
  });

  it("falls back to a download when the sheet fails", async () => {
    withShareSheet(async () => {
      throw new DOMException("nope", "NotAllowedError");
    });
    await expect(shareOrSavePhoto(blob(), "a.jpg")).resolves.toBe("save");
    expect(clicks).toEqual(["a.jpg"]);
  });

  it("downloads with no share sheet", async () => {
    await expect(shareOrSavePhoto(blob(), "b.jpg")).resolves.toBe("save");
    expect(clicks).toEqual(["b.jpg"]);
  });

  it("never downloads in the home-screen app: press and hold instead", async () => {
    nav.standalone = true;
    expect(isHomeScreenApp()).toBe(true);
    await expect(shareOrSavePhoto(blob(), "c.jpg")).resolves.toBe("hold");
    expect(clicks).toEqual([]);
  });

  it("knows the home-screen app by its display mode too", () => {
    expect(isHomeScreenApp()).toBe(false);
    window.matchMedia = jest.fn((q: string) => ({
      matches: q === "(display-mode: standalone)",
    })) as unknown as typeof window.matchMedia;
    expect(isHomeScreenApp()).toBe(true);
  });
});
