import { versionRoute } from "@/lib/game-kit/versionRoute";
import { PARENT_VERSION } from "@/lib/quiz/client/parentVersion";

// Static export: written to out/dunno/parent/version.json at build time.
export const dynamic = "force-static";
export const GET = versionRoute(PARENT_VERSION);
