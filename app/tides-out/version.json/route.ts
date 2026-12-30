import { versionRoute } from "@/lib/game-kit/versionRoute";
import { TIDES_OUT_VERSION } from "@/lib/tides-out/version";

// Static export: written to out/tides-out/version.json at build time.
export const dynamic = "force-static";
export const GET = versionRoute(TIDES_OUT_VERSION);
