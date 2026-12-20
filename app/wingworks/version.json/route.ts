import { WINGWORKS_VERSION } from "@/lib/wingworks/version";
import { versionRoute } from "@/lib/game-kit/versionRoute";

// Static export: written to out/wingworks/version.json at build time.
export const dynamic = "force-static";
export const GET = versionRoute(WINGWORKS_VERSION);
