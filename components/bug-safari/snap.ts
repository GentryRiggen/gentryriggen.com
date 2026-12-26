/** A square picture on white card with the name written under it. */
const SIDE = 900;
const EDGE = 48;
const FOOT = 170;

export function polaroid(
  shot: HTMLCanvasElement,
  /** Where the bug stands in it: the middle, as shares of the width/height. */
  middle: { x: number; y: number },
  title: string,
  fontFamily: string
): HTMLCanvasElement {
  const card = document.createElement("canvas");
  card.width = SIDE + EDGE * 2;
  card.height = SIDE + EDGE + FOOT;
  const g = card.getContext("2d");
  if (!g) return card;
  g.fillStyle = "#fffdf3";
  g.fillRect(0, 0, card.width, card.height);
  const side = Math.min(
    shot.width,
    shot.height,
    2 * middle.x * shot.width,
    2 * (1 - middle.x) * shot.width
  );
  const clamp = (v: number, most: number) => Math.max(0, Math.min(most, v));
  g.imageSmoothingQuality = "high";
  g.drawImage(
    shot,
    clamp(middle.x * shot.width - side / 2, shot.width - side),
    clamp(middle.y * shot.height - side / 2, shot.height - side),
    side,
    side,
    EDGE,
    EDGE,
    SIDE,
    SIDE
  );
  g.fillStyle = "#26331f";
  g.textAlign = "center";
  g.textBaseline = "middle";
  let size = 92;
  do {
    g.font = `${size}px ${fontFamily}`;
    size -= 4;
  } while (g.measureText(title).width > SIDE && size > 30);
  g.fillText(title, card.width / 2, SIDE + EDGE + FOOT / 2 + 4);
  return card;
}

/** Shares it where a device can, and saves the file everywhere else. */
export async function keepPicture(url: string, name: string): Promise<void> {
  const blob = await (await fetch(url)).blob();
  const file = new File([blob], `${name}.jpg`, { type: "image/jpeg" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      // Closed the sheet: that's an answer too.
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
}
