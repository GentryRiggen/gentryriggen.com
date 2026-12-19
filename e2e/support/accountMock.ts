import type { BrowserContext, Route } from "@playwright/test";
import { decompressFromBase64 } from "lz-string";

/**
 * A stand-in for the account's side of Firebase in e2e: the players' pool
 * (email links), token refresh and `players/{uid}/saves/{slug}`, shared by
 * every browser context a test opens. A page reaches it only when opened
 * with `window.__accountServer = true` (see `useAccountServer`).
 */

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
};

interface Stored {
  data: string;
  rev: number;
  build: number;
  wrote: string;
}

export class AccountServer {
  mail: { email: string; continueUrl: string; code: string }[] = [];
  saves = new Map<string, Stored>();
  private used = new Set<string>();

  uidOf = (email: string) => `uid-${email.replace(/[^a-z0-9]/g, "")}`;

  private token(uid: string): string {
    const now = Math.floor(Date.now() / 1000);
    const claims = Buffer.from(
      JSON.stringify({ auth_time: now, iat: now, uid })
    ).toString("base64url");
    return `x.${claims}.x`;
  }

  /** The link the last email would open (as the same browser that asked). */
  lastLink(): string {
    const last = this.mail[this.mail.length - 1];
    const url = new URL(last.continueUrl);
    return `${url.pathname}${url.search}&oobCode=${last.code}&mode=signIn`;
  }

  /** The game the account holds for `slug`, its keys parsed. */
  keysOf(email: string, slug: string): Record<string, string> | null {
    const kept = this.saves.get(`${this.uidOf(email)}/${slug}`);
    if (!kept) return null;
    const text = kept.data.startsWith("lz:")
      ? decompressFromBase64(kept.data.slice(3))
      : kept.data;
    return JSON.parse(text).keys;
  }

  async attach(context: BrowserContext): Promise<void> {
    await context.addInitScript(() => {
      (window as { __accountServer?: boolean }).__accountServer = true;
    });
    await context.route("https://identitytoolkit.googleapis.com/**", (r) =>
      this.auth(r)
    );
    await context.route("https://securetoken.googleapis.com/**", (r) =>
      this.refresh(r)
    );
    await context.route("https://firestore.googleapis.com/**", (r) =>
      this.firestore(r)
    );
  }

  private json(route: Route, body: unknown, status = 200) {
    return route.fulfill({ status, headers: CORS, json: body });
  }

  private async auth(route: Route) {
    const request = route.request();
    if (request.method() === "OPTIONS") return route.fulfill({ headers: CORS });
    const body = JSON.parse(request.postData() ?? "{}");
    const url = request.url();
    if (url.includes(":sendOobCode")) {
      const code = `code-${this.mail.length}-abcdef`;
      this.mail.push({
        email: body.email,
        continueUrl: body.continueUrl,
        code,
      });
      return this.json(route, { email: body.email });
    }
    if (url.includes(":signInWithEmailLink")) {
      const sent = this.mail.find((m) => m.code === body.oobCode);
      if (!sent || sent.email !== body.email || this.used.has(sent.code))
        return this.json(
          route,
          { error: { message: "INVALID_OOB_CODE" } },
          400
        );
      this.used.add(sent.code);
      const uid = this.uidOf(body.email);
      return this.json(route, {
        idToken: this.token(uid),
        refreshToken: uid,
        localId: uid,
        expiresIn: "3600",
      });
    }
    return this.json(route, { error: { message: "UNKNOWN" } }, 400);
  }

  private async refresh(route: Route) {
    const request = route.request();
    if (request.method() === "OPTIONS") return route.fulfill({ headers: CORS });
    const uid =
      new URLSearchParams(request.postData() ?? "").get("refresh_token") ?? "";
    return this.json(route, {
      id_token: this.token(uid),
      refresh_token: uid,
      user_id: uid,
      expires_in: "3600",
    });
  }

  private async firestore(route: Route) {
    const request = route.request();
    if (request.method() === "OPTIONS") return route.fulfill({ headers: CORS });
    const url = request.url();
    const path = url.split("/documents")[1]?.split("?")[0] ?? "";
    if (path.startsWith(":commit")) {
      const body = JSON.parse(request.postData() ?? "{}");
      for (const write of body.writes ?? []) {
        const name: string = write.delete ?? write.update.name;
        const [, uid, , slug] = name.split("/documents/")[1].split("/");
        const key = `${uid}/${slug}`;
        if (write.delete) {
          this.saves.delete(key);
          continue;
        }
        const f = write.update.fields;
        const rev = Number(f.rev.integerValue);
        const now = this.saves.get(key);
        if (rev !== (now?.rev ?? 0) + 1)
          return this.json(
            route,
            { error: { status: "PERMISSION_DENIED" } },
            403
          );
        this.saves.set(key, {
          data: f.data.stringValue,
          rev,
          build: Number(f.build.integerValue),
          wrote: f.wrote.stringValue,
        });
      }
      return this.json(route, {});
    }
    if (!path.startsWith("/players/"))
      return this.json(route, { error: { status: "NOT_FOUND" } }, 404);
    // /players/{uid}/saves/{slug}, or the list of them.
    const [, , uid, , slug] = path.split("/");
    if (!slug) {
      const documents = Array.from(this.saves.entries())
        .filter(([key]) => key.startsWith(`${uid}/`))
        .map(([key]) => ({
          name: `projects/p/databases/(default)/documents/players/${key.replace("/", "/saves/")}`,
          fields: { updatedAt: { timestampValue: new Date().toISOString() } },
        }));
      return this.json(route, documents.length ? { documents } : {});
    }
    const kept = this.saves.get(`${uid}/${slug}`);
    if (!kept) return this.json(route, { error: { status: "NOT_FOUND" } }, 404);
    return this.json(route, {
      fields: {
        data: { stringValue: kept.data },
        rev: { integerValue: String(kept.rev) },
        build: { integerValue: String(kept.build) },
        wrote: { stringValue: kept.wrote },
        updatedAt: { timestampValue: new Date().toISOString() },
      },
    });
  }
}
