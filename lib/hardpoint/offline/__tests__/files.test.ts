import { existsSync } from "node:fs";
import path from "node:path";
import { GENERATED_GAME_WORKERS } from "@/lib/game-kit/serviceWorker/generate";
import { offlineFiles } from "../files";
import { SAVED_PREFIXES } from "../plan";

const files = offlineFiles();
const worker = GENERATED_GAME_WORKERS.find((w) => w.slug === "hardpoint");

describe("offlineFiles", () => {
  it("lists this build's pictures, grounds and every voice clip", () => {
    expect(files.some((f) => /^\/hardpoint\/art\/\d+\/mech-/.test(f))).toBe(
      true
    );
    expect(files.some((f) => f.startsWith("/hardpoint/grounds/"))).toBe(true);
    expect(files.filter((f) => f.endsWith(".mp3")).length).toBeGreaterThan(100);
    expect(new Set(files).size).toBe(files.length);
  });

  it("lists only files that exist, all of them the worker's to keep", () => {
    for (const file of files) {
      expect(existsSync(path.join(process.cwd(), "public", file))).toBe(true);
      expect(
        worker?.assetPrefixes.some((prefix) => file.startsWith(prefix))
      ).toBe(true);
      // An old build's files go; this build's never do.
      expect(SAVED_PREFIXES.some((prefix) => file.startsWith(prefix))).toBe(
        true
      );
    }
  });
});
