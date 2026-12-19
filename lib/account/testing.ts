/**
 * A stand-in for Firebase in tests: the players' pool of accounts and the
 * collections the account uses, with the rules that matter to the client
 * (the next `rev`, a build never going down). Never shipped: only tests
 * import it.
 */

import type { Kept } from "../hardpoint/account/cloud";

interface StoredPlayerSave {
  data: string;
  rev: number;
  build: number;
  wrote: string;
}

interface StoredSave extends Kept {
  rev: number;
  build?: number;
  wrote?: string;
}

export class FakeFirebase {
  saves = new Map<string, StoredSave>();
  /** `players/{uid}/saves/{slug}`, keyed `uid/slug`. */
  playerSaves = new Map<string, StoredPlayerSave>();
  links = new Map<string, string>();
  decks = new Set<string>();
  /** Emails sent: the address and where its link leads. */
  mail: { email: string; url: string; code: string }[] = [];
  deleted: string[] = [];
  calls: string[] = [];
  isDown = false;
  /** Firebase won't delete a login (the device's clock is slow, say). */
  isLoginStuck = false;
  /** The next write arrives, but its answer is lost. */
  losesNextAnswer = false;
  authTime = Date.now();
  private used = new Set<string>();

  uidOf = (email: string) => `uid-${email}`;

  private token(uid: string): string {
    const claims = btoa(
      JSON.stringify({
        auth_time: Math.floor(this.authTime / 1000),
        iat: Math.floor(Date.now() / 1000),
        uid,
      })
    );
    return `x.${claims}.x`;
  }

  fetch = (async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = String(input);
    const answer = (status: number, body: unknown = {}) =>
      ({
        ok: status < 400,
        status,
        json: async () => body,
      }) as Response;
    const fail = (status: number, message: string) =>
      answer(status, { error: { code: status, message } });
    if (this.isDown) throw new TypeError("offline");
    this.calls.push(`${init.method ?? "GET"} ${url.split("?")[0]}`);
    const text = typeof init.body === "string" ? init.body : "";
    if (url.includes("securetoken")) {
      const uid = new URLSearchParams(text).get("refresh_token") ?? "";
      if (this.deleted.includes(uid)) return fail(400, "USER_NOT_FOUND");
      return answer(200, {
        id_token: this.token(uid),
        refresh_token: uid,
        user_id: uid,
        expires_in: "3600",
      });
    }
    const body = text ? JSON.parse(text) : {};
    if (url.includes(":sendOobCode")) {
      const code = `code-${this.mail.length}-abcdef`;
      this.mail.push({ email: body.email, url: body.continueUrl, code });
      return answer(200, { email: body.email });
    }
    if (url.includes(":signInWithEmailLink")) {
      const sent = this.mail.find((m) => m.code === body.oobCode);
      if (!sent || sent.email !== body.email || this.used.has(sent.code))
        return fail(400, "INVALID_OOB_CODE");
      this.used.add(sent.code);
      const uid = this.uidOf(body.email);
      return answer(200, {
        idToken: this.token(uid),
        refreshToken: uid,
        localId: uid,
        expiresIn: "3600",
      });
    }
    if (url.includes("accounts:delete")) {
      if (this.isLoginStuck) return fail(400, "CREDENTIAL_TOO_OLD_LOGIN_AGAIN");
      const uid = JSON.parse(atob(body.idToken.split(".")[1])).uid as string;
      this.deleted.push(uid);
      return answer(200);
    }
    if (url.includes(":commit")) {
      for (const write of body.writes) {
        const name: string = write.delete ?? write.update.name;
        const [collection, id, , slug] = name
          .split("/documents/")[1]
          .split("/");
        if (collection === "players") {
          const key = `${id}/${slug}`;
          if (write.delete) {
            this.playerSaves.delete(key);
            continue;
          }
          const { data, rev, build, wrote } = write.update.fields;
          const next = Number(rev.integerValue);
          const now = this.playerSaves.get(key);
          const isOlder = Number(build.integerValue) < (now?.build ?? 0);
          if (next !== (now?.rev ?? 0) + 1 || isOlder)
            return fail(403, "PERMISSION_DENIED");
          this.playerSaves.set(key, {
            data: data.stringValue,
            rev: next,
            build: Number(build.integerValue),
            wrote: wrote.stringValue,
          });
          continue;
        }
        if (write.delete) {
          if (collection === "hpSaves") this.saves.delete(id);
          if (collection === "hpLinks") this.links.delete(id);
          if (collection === "hpDecks") this.decks.delete(id);
        } else if (collection === "hpLinks") {
          if (this.links.has(id)) return fail(409, "ALREADY_EXISTS");
          this.links.set(id, write.update.fields.code.stringValue);
        } else if (collection === "hpSaves") {
          const { save, duels, rev, build, wrote } = write.update.fields;
          const next = Number(rev.integerValue);
          const now = this.saves.get(id);
          const isOlder = Number(build.integerValue) < (now?.build ?? 0);
          if (next !== (now?.rev ?? 0) + 1 || isOlder)
            return fail(403, "PERMISSION_DENIED");
          this.saves.set(id, {
            save: save.stringValue,
            duels: duels.stringValue,
            rev: next,
            build: Number(build.integerValue),
            wrote: wrote.stringValue,
          });
        }
      }
      if (this.losesNextAnswer) {
        this.losesNextAnswer = false;
        throw new TypeError("offline");
      }
      return answer(200);
    }
    if (url.includes(":runQuery")) return answer(200, [{}]);
    const [collection, id, , slug] = url
      .split("/documents/")[1]
      .split("?")[0]
      .split("/");
    if (collection === "players") {
      if (!slug) {
        const documents = Array.from(this.playerSaves.keys())
          .filter((key) => key.startsWith(`${id}/`))
          .map((key) => ({
            name: `projects/p/databases/(default)/documents/players/${key.replace("/", "/saves/")}`,
            fields: {
              updatedAt: { timestampValue: "2026-12-18T20:00:00Z" },
            },
          }));
        return answer(200, documents.length ? { documents } : {});
      }
      const kept = this.playerSaves.get(`${id}/${slug}`);
      return kept
        ? answer(200, {
            fields: {
              data: { stringValue: kept.data },
              rev: { integerValue: String(kept.rev) },
              build: { integerValue: String(kept.build) },
              wrote: { stringValue: kept.wrote },
              updatedAt: { timestampValue: "2026-12-18T20:00:00Z" },
            },
          })
        : fail(404, "NOT_FOUND");
    }
    if (collection === "hpLinks") {
      const code = this.links.get(id);
      return code
        ? answer(200, { fields: { code: { stringValue: code } } })
        : fail(404, "NOT_FOUND");
    }
    const kept = this.saves.get(id);
    return kept
      ? answer(200, {
          fields: {
            save: { stringValue: kept.save },
            duels: { stringValue: kept.duels },
            rev: { integerValue: String(kept.rev) },
            build: { integerValue: String(kept.build ?? 0) },
            wrote: { stringValue: kept.wrote ?? "" },
            updatedAt: { timestampValue: "2026-12-16T20:00:00Z" },
          },
        })
      : fail(404, "NOT_FOUND");
  }) as typeof fetch;
}
