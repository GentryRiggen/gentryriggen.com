import { BROADSIDE_VERSION } from "@/lib/broadside/version";
import { versionRoute } from "@/lib/game-kit/versionRoute";

// Static export: written to out/broadside/version.json at build time.
export const dynamic = "force-static";
export const GET = versionRoute(BROADSIDE_VERSION);
