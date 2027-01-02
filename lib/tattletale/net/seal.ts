/**
 * How two devices keep what they tell each other through the site's database
 * to themselves. Each makes a key pair that never leaves it; from the other's
 * public half and the game's number both come to the same secret, and only that
 * opens the box. A copy of the database opens nothing, then or later.
 */

const CURVE = { name: "ECDH", namedCurve: "P-256" } as const;
const IV = 12;
/** More than any offer of ours. */
export const MOST_WORDS = 5000;

export type Way = "offer" | "answer";

export function to64(bytes: Uint8Array): string {
  let text = "";
  for (const b of bytes) text += String.fromCharCode(b);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function from64(text: string): Uint8Array<ArrayBuffer> {
  const raw = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

export interface Keys {
  /** To show: an uncompressed P-256 point, base64url. */
  shown: string;
  kept: CryptoKey;
}

export async function newKeys(): Promise<Keys> {
  const pair = await crypto.subtle.generateKey(CURVE, false, ["deriveBits"]);
  const raw = await crypto.subtle.exportKey("raw", pair.publicKey);
  return { shown: to64(new Uint8Array(raw)), kept: pair.privateKey };
}

const bytes = (text: string) =>
  new TextEncoder().encode(text) as Uint8Array<ArrayBuffer>;

/** One key for each way, so that an offer can't be sent back as an answer. */
async function secret(
  mine: Keys,
  theirs: string,
  id: string,
  way: Way
): Promise<CryptoKey> {
  const other = await crypto.subtle.importKey(
    "raw",
    from64(theirs),
    CURVE,
    false,
    []
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "ECDH", public: other },
    mine.kept,
    256
  );
  const base = await crypto.subtle.importKey("raw", bits, "HKDF", false, [
    "deriveKey",
  ]);
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: bytes(id),
      info: bytes(`tattletale together 1 ${way}`),
    },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function seal(
  words: string,
  mine: Keys,
  theirs: string,
  id: string,
  way: Way
): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV));
  const shut = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      await secret(mine, theirs, id, way),
      bytes(words)
    )
  );
  const box = new Uint8Array(IV + shut.length);
  box.set(iv);
  box.set(shut, IV);
  return to64(box);
}

/** What was in it, or null: not for us, or meddled with. */
export async function unseal(
  box: string,
  mine: Keys,
  theirs: string,
  id: string,
  way: Way
): Promise<string | null> {
  try {
    const all = from64(box);
    const open = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: all.slice(0, IV) },
      await secret(mine, theirs, id, way),
      all.slice(IV)
    );
    const words = new TextDecoder().decode(open);
    return words.length <= MOST_WORDS ? words : null;
  } catch {
    return null;
  }
}
