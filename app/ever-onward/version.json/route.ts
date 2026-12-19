import { EVER_ONWARD_VERSION } from "@/lib/ever-onward/version";
import { versionRoute } from "@/lib/game-kit/versionRoute";

// Static export: written to out/ever-onward/version.json at build time.
export const dynamic = "force-static";
export const GET = versionRoute(EVER_ONWARD_VERSION);
