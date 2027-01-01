import { TATTLETALE_VERSION } from "@/lib/tattletale/version";
import { versionRoute } from "@/lib/game-kit/versionRoute";

// Static export: written to out/tattletale/version.json at build time.
export const dynamic = "force-static";
export const GET = versionRoute(TATTLETALE_VERSION);
