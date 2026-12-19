import { PLANE_BUILDER_VERSION } from "@/lib/plane-builder/version";
import { versionRoute } from "@/lib/game-kit/versionRoute";

// Static export: written to out/plane-builder/version.json at build time.
export const dynamic = "force-static";
export const GET = versionRoute(PLANE_BUILDER_VERSION);
