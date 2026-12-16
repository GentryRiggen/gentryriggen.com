/** Where a signed-in player's refresh token is kept (lib/leaderboard/auth). */
export const PLAYER_AUTH_KEY = "hardpoint:player";
/** Who is signed in and what the account was last known to hold. */
export const ACCOUNT_KEY = "hardpoint:account:v1";

/** Is a player signed in on this device? */
export function isPlayerKept(): boolean {
  try {
    return window.localStorage.getItem(PLAYER_AUTH_KEY) !== null;
  } catch {
    return false;
  }
}
