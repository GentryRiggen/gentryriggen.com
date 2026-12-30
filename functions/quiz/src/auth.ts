import { randomBytes } from "node:crypto";
import { family, sha256, type App, type Family } from "./db";
import { Refusal, type ApiRequest } from "./http";

/** Public, not a secret. A test holds it to lib/analytics/admin.ts. */
export const ADMIN_UID = "nmt3n9sdfCX2NfzVlTdyXsWzHqm2";

/** The only family there is. An iPad's key says which one it belongs to. */
export const HOME = "home";

/**
 * The fingerprint of the owner's key for reading results from a script
 * (scripts/quiz/read.mjs). It may read all the parent may, and change nothing.
 * A new key: make one, put its SHA-256 here and deploy. The old one is dead.
 */
export const READER_KEY_SHA =
  "f7bff43bb86c590008adda68d5c3a8f20e2ca7ced5d019bbc298e43074f782f9";

const SIGN_IN_HOURS = 12;

/** The family, then 32 random bytes. No token from Google looks like this. */
const DEVICE_KEY = /^([a-z0-9-]{1,40})\.[A-Za-z0-9_-]{43}$/;

export const newDeviceKey = (familyId: string) =>
  `${familyId}.${randomBytes(32).toString("base64url")}`;

const bearer = (request: ApiRequest) =>
  /^Bearer (\S+)$/i.exec(request.authorization ?? "")?.[1] ?? "";

/**
 * The family whose iPad this is. Only the key's hash is stored, and it is
 * found by that hash, so there is nothing to compare and nothing to time.
 */
async function deviceFamily(app: App, key: string): Promise<Family | null> {
  const familyId = DEVICE_KEY.exec(key)?.[1];
  if (!familyId) return null;
  const home = family(app.db, familyId);
  const device = await home.devices.doc(sha256(key)).get();
  return device.exists ? home : null;
}

export async function ipad(app: App, request: ApiRequest): Promise<Family> {
  const home = await deviceFamily(app, bearer(request));
  if (!home) throw new Refusal(401, "sign_in");
  return home;
}

/**
 * The admin's own sign-in, the one with the password, less than 12 hours old.
 * An emailed sign-in to the games says "password" too, but has a tenant.
 */
export async function parent(app: App, request: ApiRequest): Promise<Family> {
  const token = bearer(request);
  if (request.method === "GET" && sha256(token) === app.readerKeySha) {
    return family(app.db, HOME);
  }
  if (DEVICE_KEY.test(token)) {
    const isPaired = (await deviceFamily(app, token)) !== null;
    throw isPaired
      ? new Refusal(403, "not_allowed")
      : new Refusal(401, "sign_in");
  }
  const claims = await app.verifyToken(token).catch(() => null);
  if (
    !claims ||
    claims.uid !== ADMIN_UID ||
    claims.firebase?.sign_in_provider !== "password" ||
    claims.firebase.tenant !== undefined
  ) {
    throw new Refusal(401, "sign_in");
  }
  const age = app.now() - claims.auth_time * 1000;
  // The other way round, so that no number at all is refused too.
  if (!(age < SIGN_IN_HOURS * 60 * 60 * 1000)) {
    throw new Refusal(401, "sign_in_again");
  }
  return family(app.db, HOME);
}
