/**
 * Everything an account has online, deleted before the account itself:
 * every game's save (retired games' too), Hardpoint's save and the deck it shares. Loaded only
 * when a player deletes their account. Leaderboard entries
 * belong to each game's anonymous account, not to this one;
 * they stay as they are (and go with their season, or are cleared by the
 * admin). False: try again (whatever was deleted stays deleted).
 */

import { deckIdOf, unshareDeck } from "../hardpoint/duel/client";
import { deleteCloud } from "../hardpoint/account/cloud";
import type { AuthSession } from "../leaderboard/auth";
import type { ClientDeps } from "../leaderboard/client";
import { deleteCloudSaves } from "./cloudSave";
import { CLOUD_SLUGS, RETIRED_SLUGS } from "./games";

export async function eraseEverything(
  session: AuthSession,
  deps: ClientDeps
): Promise<boolean> {
  const asMe = { ...deps, getSession: async () => session };
  const deck = await unshareDeck(await deckIdOf(session.uid), asMe);
  if (deck !== "ok" && deck !== "gone") return false;
  if (!(await deleteCloud(session, deps))) return false;
  return deleteCloudSaves(session, [...CLOUD_SLUGS, ...RETIRED_SLUGS], deps);
}
