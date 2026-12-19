import { PLANET_SMASHER_VERSION } from "@/lib/planet-smasher/version";
import { versionRoute } from "@/lib/game-kit/versionRoute";

// Static export: written to out/planet-smasher/version.json at build time.
export const dynamic = "force-static";
export const GET = versionRoute(PLANET_SMASHER_VERSION);
