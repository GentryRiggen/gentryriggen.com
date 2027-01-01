/**
 * The games that share the site's one account. Pure data: the account page,
 * the link page and firestore.rules (`players/{uid}/saves/{slug}`) read it.
 * Adding a game means adding it here, to `CLOUD_SLUGS` in firestore.rules
 * (lib/account/__tests__/rulesSync.test.ts checks), and registering its save
 * (`lib/<game>/cloudSave.ts`, see docs/games/foundation.md).
 */

export const ACCOUNT_GAMES = [
  "hardpoint",
  "shipwreck",
  "ship-builder",
  "plane-builder",
  "planet-smasher",
  "bug-safari",
  "tides-out",
  "floodgate",
  "tattletale",
] as const;

export type AccountGame = (typeof ACCOUNT_GAMES)[number];

/** Games whose save is kept in `players/{uid}/saves/{slug}`. */
export type CloudSlug = Exclude<AccountGame, "hardpoint">;

export const CLOUD_SLUGS: readonly CloudSlug[] = ACCOUNT_GAMES.filter(
  (game): game is CloudSlug => game !== "hardpoint"
);

export const isAccountGame = (v: unknown): v is AccountGame =>
  typeof v === "string" && (ACCOUNT_GAMES as readonly string[]).includes(v);

export const isCloudSlug = (v: unknown): v is CloudSlug =>
  typeof v === "string" && (CLOUD_SLUGS as readonly string[]).includes(v);

export const GAME_NAMES: Record<AccountGame, string> = {
  hardpoint: "Hardpoint",
  shipwreck: "Shipwreck",
  "ship-builder": "Ship Builder",
  "plane-builder": "Plane Builder",
  "planet-smasher": "Planet Smasher",
  "bug-safari": "Bug Safari",
  "tides-out": "Tide's Out",
  floodgate: "Floodgate",
  tattletale: "Tattletale",
};

/** Games that are gone. Nothing syncs, but deleting an account erases them. */
export const RETIRED_SLUGS = ["flamelings", "ever-onward"] as const;

/** Any slug a save may still sit under in the cloud. */
export type SavedSlug = CloudSlug | (typeof RETIRED_SLUGS)[number];

/** Where a game lives: the only places a sign-in ever returns to. */
export const gamePath = (game: AccountGame): string => `/${game}`;

/** A path after signing in: a game's, or the account page. Never another. */
export function returnPath(from: unknown): string {
  return isAccountGame(from) ? gamePath(from) : "/account";
}
