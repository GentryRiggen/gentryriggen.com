import { HARDPOINT_VERSION } from "@/lib/hardpoint/version";
import { versionRoute } from "@/lib/game-kit/versionRoute";

// Static export: written to out/hardpoint/version.json at build time.
export const dynamic = "force-static";
export const GET = versionRoute(HARDPOINT_VERSION);
