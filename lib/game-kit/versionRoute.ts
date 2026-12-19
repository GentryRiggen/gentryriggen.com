/**
 * The handler of a game's `app/<slug>/version.json/route.ts`. The running game
 * compares its own release version to this file's `version`
 * (components/game-kit/useGameUpdate), so a release reaches a game left open
 * on an iPad and a deploy of anything else does not prompt it. `build` (the
 * site-wide build id, new on every deploy) is kept for pages still running
 * code from before the version check, which compare it once and reload.
 *
 *   export const dynamic = "force-static"; // must be a literal in the route
 *   export const GET = versionRoute(MY_GAME_VERSION);
 */
export function versionRoute(version: string) {
  return function GET(): Response {
    return Response.json(
      { version, build: process.env.NEXT_PUBLIC_BUILD_ID ?? "dev" },
      { headers: { "Cache-Control": "no-cache" } }
    );
  };
}
