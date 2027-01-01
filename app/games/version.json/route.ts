import { versionRoute } from "@/lib/game-kit/versionRoute";
import { CONSOLE_VERSION } from "@/lib/games-console/version";

export const dynamic = "force-static";

export const GET = versionRoute(CONSOLE_VERSION);
