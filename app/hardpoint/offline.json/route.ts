import { HARDPOINT_VERSION } from "@/lib/hardpoint/version";
import { offlineFiles } from "@/lib/hardpoint/offline/files";

// Static export: written to out/hardpoint/offline.json at build time, the
// list of every picture and voice clip the page saves for offline play.
export const dynamic = "force-static";

export function GET(): Response {
  return Response.json({ version: HARDPOINT_VERSION, files: offlineFiles() });
}
