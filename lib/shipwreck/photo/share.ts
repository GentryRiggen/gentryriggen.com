/**
 * Handing a photo to the player (1.59), as Flamelings' share picture does:
 * the share sheet with the file where the browser has one (on an iPad
 * "Save Image" puts it in Photos), a plain download otherwise. The photo
 * only ever leaves the device through the player's own choice here.
 */

/** "hold": nothing was downloaded (the home-screen app): the player is
 *  told to press and hold the picture and choose Save Image. */
export type PhotoShareResult = "share" | "save" | "hold" | "cancelled";

/** True when this browser can hand a picture to the share sheet. */
export function canShareFile(file: File): boolean {
  try {
    return (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [file] })
    );
  } catch {
    return false;
  }
}

/** Whether the photo card's button should say "Share" (else "Save"). */
export function shareSheetLikely(): boolean {
  if (typeof File === "undefined") return false;
  return canShareFile(
    new File([new Uint8Array([0xff, 0xd8])], "probe.jpg", {
      type: "image/jpeg",
    })
  );
}

/**
 * Whether the game runs as an app from the home screen (iOS's
 * `navigator.standalone`, or a standalone display mode). A download there
 * can open the picture over the game with no way back, so it is never
 * started: the picture stays on the card to press and hold instead.
 */
export function isHomeScreenApp(): boolean {
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return true;
  try {
    return (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(display-mode: standalone)").matches
    );
  } catch {
    return false;
  }
}

function download(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Safari needs the URL to outlive the click for a moment.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * The share sheet when there is one, else a download (in the home-screen
 * app: no download, "hold"). Closing the sheet is not an error; a sheet
 * that fails for another reason falls back to the download.
 */
export async function shareOrSavePhoto(
  blob: Blob,
  fileName: string
): Promise<PhotoShareResult> {
  const file = new File([blob], fileName, {
    type: blob.type || "image/jpeg",
  });
  if (canShareFile(file)) {
    try {
      await navigator.share({ files: [file] });
      return "share";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError")
        return "cancelled";
    }
  }
  if (isHomeScreenApp()) return "hold";
  download(blob, fileName);
  return "save";
}
