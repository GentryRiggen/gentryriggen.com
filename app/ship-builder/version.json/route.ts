import { SHIP_BUILDER_VERSION } from "@/lib/ship-builder/version";
import { versionRoute } from "@/lib/game-kit/versionRoute";

// Static export: written to out/ship-builder/version.json at build time.
export const dynamic = "force-static";
export const GET = versionRoute(SHIP_BUILDER_VERSION);
