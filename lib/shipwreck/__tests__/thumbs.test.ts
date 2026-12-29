import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { SHIP_IDS } from "../ships";
import {
  THUMB_DIR,
  THUMB_HEIGHT,
  THUMB_URLS,
  FILM_PICTURE,
  GAME_PICTURES,
  PICTURE_URLS,
  THUMB_WIDTH,
  thumbUrl,
} from "../thumbs";

const publicDir = join(__dirname, "../../../public");
const fileOf = (url: string) => join(publicDir, url);

/** A WebP's size from its header (lossy, lossless or extended). */
function webpSize(file: string): [number, number] {
  const b = readFileSync(file);
  const kind = b.toString("ascii", 12, 16);
  if (kind === "VP8X")
    return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (kind === "VP8L") {
    const bits = b.readUInt32LE(21);
    return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
  }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

describe("every ship's picture (1.64)", () => {
  it("is there for every ship", () => {
    // The message says how to make the missing ones.
    const fixes = SHIP_IDS.filter(
      (id) => !existsSync(fileOf(thumbUrl(id)))
    ).map(
      (id) =>
        `${id} has no picture: start the dev server (npx next dev -p 3417), then run "npm run shipwreck:thumbs -- ${id}"`
    );
    expect(fixes).toEqual([]);
  });

  it("is small and the size the cards expect", () => {
    for (const id of SHIP_IDS) {
      const file = fileOf(thumbUrl(id));
      expect([id, ...webpSize(file)]).toEqual([id, THUMB_WIDTH, THUMB_HEIGHT]);
      expect([id, statSync(file).size < 30_000]).toEqual([id, true]);
    }
  });

  it("is there for every game on the Games tab, and kept offline", () => {
    for (const url of [FILM_PICTURE, ...Object.values(GAME_PICTURES)]) {
      expect([url, existsSync(fileOf(url))]).toEqual([url, true]);
      expect(PICTURE_URLS).toContain(url);
    }
  });

  it("has no picture of a ship that is gone", () => {
    expect(readdirSync(fileOf(THUMB_DIR)).sort()).toEqual(
      SHIP_IDS.map((id) => `${id}.webp`).sort()
    );
  });

  it("is kept by the offline worker, every one", () => {
    const worker = readFileSync(fileOf("/shipwreck-sw.js"), "utf8");
    expect(worker).toContain('"/shipwreck-thumbs/"');
    expect(THUMB_URLS).toHaveLength(SHIP_IDS.length);
    for (const url of THUMB_URLS)
      expect(url.startsWith("/shipwreck-thumbs/")).toBe(true);
  });
});
