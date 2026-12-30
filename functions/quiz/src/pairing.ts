import { randomInt } from "node:crypto";
import type { Device } from "@/lib/quiz/api";
import { newDeviceKey } from "./auth";
import {
  family,
  pairCodes,
  pairLimit,
  sha256,
  type App,
  type Family,
} from "./db";
import { Refusal } from "./http";

const CODE_LIVES_MS = 10 * 60 * 1000;
/** For everyone together. A live code outlasts them: it only has to wait. */
const WRONG_A_MINUTE = 10;

/** A new six-digit code. The one before it stops working. */
export async function createPairCode(app: App, home: Family) {
  const expiresAt = app.now() + CODE_LIVES_MS;
  const code = await app.db.runTransaction(async (tx) => {
    const old = (await tx.get(home.doc)).data()?.pairCode;
    for (;;) {
      const fresh = String(randomInt(1_000_000)).padStart(6, "0");
      const ref = pairCodes(app.db).doc(sha256(fresh));
      const taken = (await tx.get(ref)).data();
      // Another family's, still good.
      if (taken && taken.expiresAt > app.now()) continue;
      if (old) tx.delete(pairCodes(app.db).doc(old));
      tx.set(ref, { familyId: home.id, expiresAt });
      tx.set(home.doc, { pairCode: ref.id }, { merge: true });
      return fresh;
    }
  });
  return { code, expiresAt };
}

/** Trades a code for this iPad's own key, which is shown this once. */
export async function pair(app: App, code: string) {
  const ref = pairCodes(app.db).doc(sha256(code));
  const limit = pairLimit(app.db);
  const outcome = await app.db.runTransaction(async (tx) => {
    const now = app.now();
    const minute = Math.floor(now / 60_000);
    const counted = (await tx.get(limit)).data();
    const wrong = counted?.minute === minute ? counted.wrong : 0;
    // A right code has to wait too, or guessing would go on as before.
    if (wrong >= WRONG_A_MINUTE) return new Refusal(429, "too_many_tries");
    const live = (await tx.get(ref)).data();
    if (!live || live.expiresAt <= now) {
      tx.set(limit, { minute, wrong: wrong + 1 });
      if (live) tx.delete(ref);
      return new Refusal(400, "wrong_code");
    }
    const home = family(app.db, live.familyId);
    const deviceKey = newDeviceKey(home.id);
    tx.delete(ref);
    tx.set(home.doc, { pairCode: null }, { merge: true });
    tx.set(home.devices.doc(sha256(deviceKey)), { pairedAt: now });
    return { deviceKey };
  });
  // Thrown only now: inside, it would have undone the count.
  if (outcome instanceof Refusal) throw outcome;
  return outcome;
}

export async function listDevices(home: Family): Promise<Device[]> {
  const { docs } = await home.devices.get();
  return docs
    .map((doc) => ({ id: doc.id, pairedAt: doc.data().pairedAt }))
    .sort((a, b) => b.pairedAt - a.pairedAt);
}
