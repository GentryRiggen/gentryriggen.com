/** Two devices, one account, one game: each device is a localStorage of its own. */

import { webcrypto } from "node:crypto";
import { TextEncoder } from "node:util";
import type { CloudGame } from "@/lib/account/cloudGame";
import { unpack } from "@/lib/account/cloudSave";
import { applyAdopted, readBackups } from "@/lib/account/deviceSave";
import {
  OLD_PLAYER_AUTH_KEY,
  PLAYER_AUTH_KEY,
  SESSION_KEY,
  syncKey,
} from "@/lib/account/keys";
import { FakeFirebase } from "@/lib/account/testing";
import { resetAuthCache } from "@/lib/leaderboard/auth";
import {
  askForLink,
  currentAccount,
  deleteAccount,
  loadAccount,
  resetAccountState,
  setAccountDeps,
  signInHere,
  signOut,
} from "../accountStore";
import {
  cloudSettled,
  cloudStatus,
  flushCloudSaves,
  noteCloudStartedOver,
  resetCloudSync,
  startCloudSync,
  syncCloud,
} from "../cloudSync";
import { addBeforeSignOut } from "../accountStore";

const KEY = "toy:v1";
const AUTH = "toy:auth";
const EMAIL = "kid@example.com";
const game: CloudGame = {
  slug: "planet-smasher",
  build: 1004,
  keys: [KEY, AUTH],
  keepIfMissing: [AUTH],
  minWriteMs: 0,
  normalize: (b) =>
    b[KEY] === undefined ? { stars: 0 } : { stars: JSON.parse(b[KEY]).stars },
  isUntouched: (b) => !b[KEY] || JSON.parse(b[KEY]).stars === 0,
  progressOf: (b) => (b[KEY] ? JSON.parse(b[KEY]).stars : 0),
};

let server: FakeFirebase;
let current: Device | null = null;
let stopSync: (() => void) | null = null;

class Device {
  stored: Record<string, string> = {};
  reloads = 0;

  get stars(): number {
    const raw = window.localStorage.getItem(KEY);
    return raw ? JSON.parse(raw).stars : 0;
  }

  /** Picks this device up (the game opens on it). */
  async use(): Promise<this> {
    current?.putDown();
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    current = this;
    window.localStorage.clear();
    Object.entries(this.stored).forEach(([k, v]) =>
      window.localStorage.setItem(k, v)
    );
    resetAuthCache();
    resetAccountState();
    resetCloudSync();
    setAccountDeps({
      fetchImpl: server.fetch,
      getAppCheckHeaders: async () => ({}),
    });
    applyAdopted(game);
    stopSync?.();
    stopSync = startCloudSync(game, {
      // The page reloads: the game it took is written again as it opens.
      reload: () => {
        this.reloads += 1;
        applyAdopted(game);
      },
    });
    loadAccount();
    await this.look();
    return this;
  }

  async look() {
    await syncCloud(game.slug, "open");
    await cloudSettled(game.slug);
  }

  putDown() {
    this.stored = Object.fromEntries(
      Object.keys(window.localStorage).map((k) => [
        k,
        window.localStorage.getItem(k) ?? "",
      ])
    );
  }

  async play(stars: number) {
    window.localStorage.setItem(KEY, JSON.stringify({ stars }));
    await syncCloud(game.slug, "change");
  }

  async signIn(email = EMAIL) {
    expect(await askForLink(email, "planet-smasher")).toBe("ok");
    const { code } = server.mail[server.mail.length - 1];
    expect(await signInHere(email, code)).toBe("ok");
    await this.look();
  }
}

const online = () => {
  const kept = server.playerSaves.get(`${server.uidOf(EMAIL)}/planet-smasher`);
  return kept && JSON.parse(JSON.parse(unpack(kept.data)!).keys[KEY]).stars;
};

beforeAll(() => {
  Object.assign(globalThis, { TextEncoder });
  Object.defineProperty(globalThis, "crypto", {
    value: webcrypto,
    configurable: true,
  });
});

beforeEach(() => {
  current = null;
  window.localStorage.clear();
  server = new FakeFirebase();
});

describe("one game on two devices", () => {
  it("does nothing at all while signed out", async () => {
    const tablet = await new Device().use();
    await tablet.play(3);
    expect(server.calls).toEqual([]);
  });

  it("follows the player both ways", async () => {
    const tablet = await new Device().use();
    await tablet.play(3);
    await tablet.signIn();
    expect(online()).toBe(3);
    expect(cloudStatus(game.slug)).toBe("saved");

    const phone = await new Device().use();
    await phone.signIn();
    expect(phone.stars).toBe(3);
    expect(phone.reloads).toBe(1);
    await phone.play(5);
    expect(online()).toBe(5);

    await tablet.use();
    expect(tablet.stars).toBe(5);
  });

  it("writes the game it took again as the page reloads", async () => {
    const tablet = await new Device().use();
    await tablet.play(3);
    await tablet.signIn();
    const phone = await new Device().use();
    await phone.signIn();
    expect(phone.stars).toBe(3);
    // Taken, the page reloads, and the game saves its old state as it goes.
    const [adopted] = Object.keys(window.localStorage).filter((k) =>
      k.startsWith("gr:adopt:")
    );
    expect(adopted).toBeUndefined();
    window.localStorage.setItem(
      "gr:adopt:planet-smasher",
      JSON.stringify({
        at: Date.now(),
        data: JSON.stringify({ v: 1, keys: { [KEY]: '{"stars":3}' } }),
      })
    );
    window.localStorage.setItem(KEY, JSON.stringify({ stars: 0 }));
    applyAdopted(game);
    expect(phone.stars).toBe(3);
    // One left behind too long (the reload never came) is ignored.
    window.localStorage.setItem(
      "gr:adopt:planet-smasher",
      JSON.stringify({
        at: Date.now() - 60_000,
        data: JSON.stringify({ v: 1, keys: { [KEY]: '{"stars":1}' } }),
      })
    );
    applyAdopted(game);
    expect(phone.stars).toBe(3);
    expect(window.localStorage.getItem("gr:adopt:planet-smasher")).toBeNull();
  });

  it("keeps the game further on when both played, and backs up the other", async () => {
    const tablet = await new Device().use();
    await tablet.play(1);
    await tablet.signIn();
    const phone = await new Device().use();
    await phone.signIn();

    server.isDown = true;
    await phone.play(7);
    expect(cloudStatus(game.slug)).toBe("offline");
    server.isDown = false;
    await tablet.use();
    await tablet.play(2);
    expect(online()).toBe(2);

    await phone.use();
    expect(online()).toBe(7);
    expect(phone.stars).toBe(7);
    const [backup] = readBackups(game.slug);
    expect(JSON.parse(JSON.parse(backup.data).keys[KEY]).stars).toBe(2);

    await tablet.use();
    expect(tablet.stars).toBe(7);
  });

  it("takes the account's game over a smaller one here, keeping a copy", async () => {
    const tablet = await new Device().use();
    await tablet.play(9);
    await tablet.signIn();
    const phone = await new Device().use();
    await phone.play(2);
    await phone.signIn();
    expect(phone.stars).toBe(9);
    expect(online()).toBe(9);
    const [backup] = readBackups(game.slug);
    expect(JSON.parse(JSON.parse(backup.data).keys[KEY]).stars).toBe(2);
  });

  it("queues what was played offline and puts it up when back", async () => {
    const tablet = await new Device().use();
    await tablet.play(1);
    await tablet.signIn();
    server.isDown = true;
    await tablet.play(4);
    await tablet.play(6);
    expect(online()).toBe(1);
    server.isDown = false;
    await tablet.look();
    expect(online()).toBe(6);
    expect(cloudStatus(game.slug)).toBe("saved");
  });

  it("finds its own write when only the answer was lost", async () => {
    const tablet = await new Device().use();
    await tablet.play(1);
    await tablet.signIn();
    server.losesNextAnswer = true;
    await tablet.play(4);
    expect(online()).toBe(4);
    await tablet.look();
    expect(cloudStatus(game.slug)).toBe("saved");
    expect(tablet.reloads).toBe(0);
    expect(readBackups(game.slug)).toEqual([]);
  });

  it("brings a lost game back, but not one started over", async () => {
    const tablet = await new Device().use();
    await tablet.play(5);
    await tablet.signIn();
    window.localStorage.removeItem(KEY);
    await tablet.look();
    expect(tablet.stars).toBe(5);

    noteCloudStartedOver(game.slug);
    window.localStorage.removeItem(KEY);
    await tablet.look();
    expect(tablet.stars).toBe(0);
  });

  it("never takes or writes over a newer build's save", async () => {
    const tablet = await new Device().use();
    await tablet.play(5);
    await tablet.signIn();
    const key = `${server.uidOf(EMAIL)}/planet-smasher`;
    const kept = server.playerSaves.get(key)!;
    server.playerSaves.set(key, { ...kept, build: 1005, rev: kept.rev + 1 });
    await tablet.play(6);
    await tablet.look();
    expect(cloudStatus(game.slug)).toBe("update");
    expect(online()).toBe(5);
  });

  it("does nothing in a tab that isn't playing", async () => {
    const tablet = await new Device().use();
    await tablet.signIn();
    stopSync?.();
    stopSync = startCloudSync(game, { isPlaying: () => false });
    const before = server.calls.length;
    await tablet.play(4);
    await tablet.look();
    expect(server.calls.length).toBe(before);
  });

  it("puts what was played up before signing out, and keeps the game here", async () => {
    const tablet = await new Device().use();
    await tablet.play(1);
    await tablet.signIn();
    window.localStorage.setItem(KEY, JSON.stringify({ stars: 8 }));
    const stop = addBeforeSignOut(flushCloudSaves);
    await signOut();
    stop();
    expect(online()).toBe(8);
    expect(currentAccount().session).toBeNull();
    expect(tablet.stars).toBe(8);
    expect(window.localStorage.getItem(PLAYER_AUTH_KEY)).toBeNull();
  });

  it("deletes every game online and never puts one back", async () => {
    const tablet = await new Device().use();
    await tablet.play(3);
    await tablet.signIn();
    expect(await deleteAccount()).toBe("ok");
    expect(server.playerSaves.size).toBe(0);
    expect(server.deleted).toContain(server.uidOf(EMAIL));
    expect(currentAccount().session).toBeNull();
    await tablet.play(4);
    expect(server.playerSaves.size).toBe(0);
    expect(tablet.stars).toBe(4);
  });

  it("signs the other device out once the account is deleted", async () => {
    const tablet = await new Device().use();
    await tablet.play(3);
    await tablet.signIn();
    const phone = await new Device().use();
    await phone.signIn();
    expect(await deleteAccount()).toBe("ok");
    await tablet.use();
    await tablet.play(4);
    await tablet.look();
    expect(server.playerSaves.size).toBe(0);
    expect(currentAccount().session).toBeNull();
    expect(currentAccount().isEnded).toBe(true);
  });

  it("asks for a fresh sign-in before deleting, and deletes nothing first", async () => {
    const tablet = await new Device().use();
    await tablet.play(3);
    await tablet.signIn();
    server.authTime = Date.now() - 10 * 60_000;
    resetAuthCache();
    expect(await deleteAccount()).toBe("stale");
    expect(online()).toBe(3);
  });
});

describe("how often and what", () => {
  it("waits between writes while playing, and writes as the page goes", async () => {
    const slow = { ...game, minWriteMs: 60_000 };
    const tablet = await new Device().use();
    stopSync?.();
    stopSync = startCloudSync(slow, { reload: () => undefined });
    await tablet.play(1);
    await tablet.signIn();
    expect(online()).toBe(1);
    await tablet.play(2);
    expect(online()).toBe(1);
    await syncCloud(game.slug, "leave");
    expect(online()).toBe(2);
  });

  it("keeps this device's own account when the game it takes has none", async () => {
    const tablet = await new Device().use();
    await tablet.play(4);
    await tablet.signIn();
    const phone = await new Device().use();
    window.localStorage.setItem(AUTH, '{"uid":"phone"}');
    await phone.signIn();
    expect(phone.stars).toBe(4);
    expect(window.localStorage.getItem(AUTH)).toBe('{"uid":"phone"}');
  });

  it("packs what it puts up", async () => {
    const tablet = await new Device().use();
    await tablet.play(4);
    await tablet.signIn();
    const kept = server.playerSaves.get(
      `${server.uidOf(EMAIL)}/planet-smasher`
    );
    expect(kept?.data.startsWith("lz:")).toBe(true);
  });
});

describe("the site's one sign-in", () => {
  it("takes up Hardpoint's sign-in from before it was shared", () => {
    window.localStorage.setItem(
      OLD_PLAYER_AUTH_KEY,
      JSON.stringify({ uid: "u1", refreshToken: "u1" })
    );
    window.localStorage.setItem(
      "hardpoint:account:v1",
      JSON.stringify({ uid: "u1", email: "old@example.com", rev: 3 })
    );
    resetAccountState();
    loadAccount();
    expect(currentAccount().session).toEqual({
      uid: "u1",
      email: "old@example.com",
      isLeaving: false,
    });
    expect(window.localStorage.getItem(PLAYER_AUTH_KEY)).not.toBeNull();
    expect(JSON.parse(window.localStorage.getItem(SESSION_KEY)!).uid).toBe(
      "u1"
    );
  });

  it("forgets the sync state of a different player", async () => {
    window.localStorage.setItem(
      syncKey("planet-smasher"),
      JSON.stringify({ uid: "someone-else", rev: 9, base: "x" })
    );
    const tablet = await new Device().use();
    await tablet.play(2);
    await tablet.signIn();
    expect(online()).toBe(2);
    expect(
      JSON.parse(window.localStorage.getItem(syncKey("planet-smasher"))!).uid
    ).toBe(server.uidOf(EMAIL));
  });
});
