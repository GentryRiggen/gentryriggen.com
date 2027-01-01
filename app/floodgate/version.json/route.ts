import { FLOODGATE_VERSION } from "@/lib/floodgate/version";
import { versionRoute } from "@/lib/game-kit/versionRoute";

// Static export: written to out/floodgate/version.json at build time.
export const dynamic = "force-static";
export const GET = versionRoute(FLOODGATE_VERSION);
