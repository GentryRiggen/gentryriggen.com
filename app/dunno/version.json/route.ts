import { versionRoute } from "@/lib/game-kit/versionRoute";
import { QUIZ_VERSION } from "@/lib/quiz/version";

// Static export: written to out/dunno/version.json at build time.
export const dynamic = "force-static";
export const GET = versionRoute(QUIZ_VERSION);
