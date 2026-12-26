import { BUG_SAFARI_VERSION } from "@/lib/bug-safari/version";
import { versionRoute } from "@/lib/game-kit/versionRoute";

// Static export: written to out/bug-safari/version.json at build time.
export const dynamic = "force-static";
export const GET = versionRoute(BUG_SAFARI_VERSION);
