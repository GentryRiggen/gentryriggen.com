import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { ART_VERSION } from "@/components/hardpoint/art/art";
import { GROUND_VERSION } from "@/components/hardpoint/ground/grounds";

/**
 * Every file Hardpoint needs to play offline (0.85.0): this build's pictures
 * (the current art and ground folders only), every voice clip and the home
 * screen icons, as site paths. Read from `public/` at build time by
 * app/hardpoint/offline.json; the page saves each one for offline play.
 * Build-time only (it reads the disk).
 */
export const OFFLINE_FOLDERS: readonly string[] = [
  `/hardpoint/art/${ART_VERSION}`,
  `/hardpoint/grounds/${GROUND_VERSION}`,
  "/hardpoint/voice",
  "/hardpoint/film",
];

/** Every file under `folder` (a site path), sorted, as site paths. */
function filesUnder(publicDir: string, folder: string): string[] {
  const dir = path.join(publicDir, folder);
  const out: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    if (name.startsWith(".")) continue;
    const site = `${folder}/${name}`;
    if (statSync(path.join(dir, name)).isDirectory()) {
      out.push(...filesUnder(publicDir, site));
    } else {
      out.push(site);
    }
  }
  return out;
}

/** The files, read from `publicDir` (the site's `public/`). */
export function offlineFiles(
  publicDir = path.join(process.cwd(), "public")
): string[] {
  return OFFLINE_FOLDERS.flatMap((folder) => filesUnder(publicDir, folder));
}
