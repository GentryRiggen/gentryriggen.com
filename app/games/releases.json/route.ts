import { buildReleases } from "@/lib/games-console/shelf";

export const dynamic = "force-static";

/** Every release of every game, for the console's search and its stats. */
export function GET(): Response {
  return Response.json(buildReleases(), {
    headers: { "Cache-Control": "no-cache" },
  });
}
