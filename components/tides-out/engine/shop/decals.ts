import { CanvasTexture, LinearFilter, SRGBColorSpace } from "three";
import { PLATES, type PlateId } from "@/lib/tides-out/custom";

const FACE = "'Arial Black', 'Helvetica Neue', Arial, sans-serif";

function drawn(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void
): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  if (c) {
    c.textAlign = "center";
    c.textBaseline = "middle";
    draw(c);
  }
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** A race number in its white circle. */
export function numberPicture(n: number): CanvasTexture {
  const t = drawn(256, 256, (c) => {
    c.beginPath();
    c.arc(128, 128, 122, 0, 7);
    c.fillStyle = "#101418";
    c.fill();
    c.beginPath();
    c.arc(128, 128, 111, 0, 7);
    c.fillStyle = "#fbfaf4";
    c.fill();
    c.fillStyle = "#101418";
    c.font = `900 ${n > 9 ? 134 : 168}px ${FACE}`;
    c.fillText(String(n), 128, 138, 186);
  });
  // Read from inside a branch of the shader, where there is no telling how
  // far off it is: no smaller copies.
  t.generateMipmaps = false;
  t.minFilter = LinearFilter;
  return t;
}

/** A licence plate, 3 to 1, black on yellow or white. */
export const platePicture = (id: PlateId) =>
  drawn(384, 128, (c) => {
    c.fillStyle = "#12171c";
    c.beginPath();
    c.rect(0, 0, 384, 128);
    c.fill();
    c.fillStyle = "#fdf6df";
    c.fillRect(8, 8, 368, 112);
    c.fillStyle = "#1565c0";
    c.fillRect(8, 8, 46, 112);
    // Three waves, where a flag would be.
    c.strokeStyle = "#ffffff";
    c.lineWidth = 6;
    for (const y of [40, 64, 88]) {
      c.beginPath();
      c.moveTo(15, y);
      c.quadraticCurveTo(23, y - 14, 31, y);
      c.quadraticCurveTo(39, y + 14, 47, y);
      c.stroke();
    }
    c.fillStyle = "#12171c";
    c.font = `900 78px ${FACE}`;
    c.fillText(PLATES[id], 214, 70, 300);
  });
