/** Two devices, one account, one game: each device is a localStorage of its own. */

import { webcrypto } from "node:crypto";
import { TextEncoder } from "node:util";
import type { CloudGame } from "@/lib/account/cloudGame";
import { unpack } from "@/lib/account/cloudSave";
import { applyAdopted, backUp, readBackups } from "@/lib/account/deviceSave";
import {
  OLD_PLAYER_AUTH_KEY,
  PLAYER_AUTH_KEY,
  SESSION_KEY,
  ownerKey,
  syncKey,
} from "@/lib/account/keys";
import { FakeFirebase } from "@/lib/account/testing";
import { resetAuthCache } from "@/lib/leaderboard/auth";
import {
  askForLink,
  currentAccount,
  deleteAccount,
  forgetAccount,
  loadAccount,
  resetAccountState,
  setAccountDeps,
  signInHere,
  signOut,
} from "../accountStore";
import {
  claimDeviceGame,
  restoreCopy,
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

const onlineFor = (email: string) => {
  const kept = server.playerSaves.get(`${server.uidOf(email)}/planet-smasher`);
  return kept && JSON.parse(JSON.parse(unpack(kept.data)!).keys[KEY]).stars;
};
const online = () => onlineFor(EMAIL);
const SIBLING = "sister@example.com";
const starsIn = (b: { data: string }) =>
  JSON.parse(JSON.parse(unpack(b.data)!).keys[KEY]).stars;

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
    const [backup] = readBackups(server.uidOf(EMAIL), game.slug);
    expect(starsIn(backup)).toBe(2);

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
    const [backup] = readBackups(server.uidOf(EMAIL), game.slug);
    expect(starsIn(backup)).toBe(2);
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
    expect(readBackups(server.uidOf(EMAIL), game.slug)).toEqual([]);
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

  it("forgets the deleted player's copies and games on this device", async () => {
    const tablet = await new Device().use();
    await tablet.play(3);
    await tablet.signIn();
    const uid = server.uidOf(EMAIL)!;
    window.localStorage.setItem(`gr:backup:${uid}:planet-smasher`, "[]");
    window.localStorage.setItem(`gr:backup:${uid}:flamelings`, "[]");
    window.localStorage.setItem("gr:backup:someone:planet-smasher", "[]");
    window.localStorage.setItem(ownerKey("flamelings"), "someone");
    window.localStorage.setItem(ownerKey("hardpoint"), uid);
    expect(window.localStorage.getItem(ownerKey(game.slug))).toBe(uid);
    expect(await deleteAccount()).toBe("ok");
    const left = Object.keys(window.localStorage);
    expect(left.filter((k) => k.includes(uid))).toEqual([]);
    expect(window.localStorage.getItem(ownerKey(game.slug))).toBeNull();
    expect(window.localStorage.getItem(ownerKey("hardpoint"))).toBeNull();
    expect(window.localStorage.getItem(ownerKey("flamelings"))).toBe("someone");
    expect(left).toContain("gr:backup:someone:planet-smasher");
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

  it("doesn't take up a Hardpoint record left by a sign-out", () => {
    window.localStorage.setItem(
      OLD_PLAYER_AUTH_KEY,
      JSON.stringify({ uid: "u1", refreshToken: "u1" })
    );
    window.localStorage.setItem(
      "hardpoint:account:v1",
      JSON.stringify({ uid: "u1", email: "", rev: 3 })
    );
    resetAccountState();
    loadAccount();
    expect(currentAccount().session).toBeNull();
    expect(window.localStorage.getItem(PLAYER_AUTH_KEY)).toBeNull();
  });

  it("never puts up a game another account's sync record names", async () => {
    const tablet = await new Device().use();
    window.localStorage.setItem(
      syncKey("planet-smasher"),
      JSON.stringify({ uid: "someone-else", rev: 9, base: "x" })
    );
    await tablet.play(2);
    await tablet.signIn();
    expect(online()).toBeUndefined();
    expect(cloudStatus(game.slug)).toBe("elsewhere");
    expect(tablet.stars).toBe(2);
  });
});

describe("signing out", () => {
  it("still marks the game as the player's when they sign out during its first save", async () => {
    const tablet = await new Device().use();
    await tablet.signIn();
    let open: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (open = resolve));
    let isHeld = false;
    setAccountDeps({
      fetchImpl: async (input, init) => {
        if (String(input).includes(":commit")) {
          isHeld = true;
          await gate;
        }
        return server.fetch(input, init);
      },
      getAppCheckHeaders: async () => ({}),
    });
    window.localStorage.setItem(KEY, JSON.stringify({ stars: 5 }));
    const saving = syncCloud(game.slug, "change");
    while (!isHeld) await new Promise((r) => setTimeout(r, 0));
    forgetAccount();
    open();
    await saving;
    await cloudSettled(game.slug);
    expect(online()).toBe(5);
    expect(window.localStorage.getItem(ownerKey(game.slug))).toBe(
      server.uidOf(EMAIL)
    );
  });

  it("keeps Hardpoint's record, with no email, for Hardpoint to let go of", async () => {
    const tablet = await new Device().use();
    await tablet.signIn();
    const uid = server.uidOf(EMAIL);
    window.localStorage.setItem(
      "hardpoint:account:v1",
      JSON.stringify({ uid, email: EMAIL, rev: 2 })
    );
    await signOut();
    const kept = JSON.parse(
      window.localStorage.getItem("hardpoint:account:v1")!
    );
    expect(kept).toEqual({ uid, email: "", rev: 2 });
  });
});

describe("one device, more than one player", () => {
  it("never puts a brother's game into his sister's empty account", async () => {
    const tablet = await new Device().use();
    window.localStorage.setItem(AUTH, '{"uid":"brother-anon"}');
    await tablet.play(6);
    await tablet.signIn();
    expect(online()).toBe(6);
    await signOut();
    // Signing out forgets what the game had in common with the account.
    expect(window.localStorage.getItem(syncKey(game.slug))).toBeNull();
    expect(window.localStorage.getItem(ownerKey(game.slug))).toBe(
      server.uidOf(EMAIL)
    );
    await tablet.play(7);
    await tablet.signIn(SIBLING);
    await tablet.play(8);
    await syncCloud(game.slug, "leave");
    expect(onlineFor(SIBLING)).toBeUndefined();
    expect(cloudStatus(game.slug)).toBe("elsewhere");
    expect(tablet.stars).toBe(8);
    expect(online()).toBe(6);

    // Unless she says it's hers, on her account page.
    claimDeviceGame(game.slug);
    await tablet.look();
    expect(onlineFor(SIBLING)).toBe(8);
  });

  it("takes the sister's own game and sets the brother's aside as his", async () => {
    const phone = await new Device().use();
    await phone.play(3);
    await phone.signIn(SIBLING);
    expect(onlineFor(SIBLING)).toBe(3);

    const tablet = await new Device().use();
    window.localStorage.setItem(AUTH, '{"uid":"brother-anon"}');
    await tablet.play(9);
    await tablet.signIn();
    await signOut();
    await tablet.play(10);
    await tablet.signIn(SIBLING);
    // Hers, though his went further, and nothing of his went up or stayed.
    expect(tablet.stars).toBe(3);
    expect(onlineFor(SIBLING)).toBe(3);
    expect(online()).toBe(9);
    expect(window.localStorage.getItem(AUTH)).toBeNull();
    expect(readBackups(server.uidOf(SIBLING), game.slug)).toEqual([]);
    const [his] = readBackups(server.uidOf(EMAIL), game.slug);
    expect(starsIn(his)).toBe(10);
    expect(JSON.parse(unpack(his.data)!).keys[AUTH]).toBe(
      '{"uid":"brother-anon"}'
    );
  });

  it("two children on one email: both games kept, one in play and one set aside on each device", async () => {
    const tablet = await new Device().use();
    await tablet.play(3);
    await tablet.signIn();
    const phone = await new Device().use();
    await phone.play(5);
    await phone.signIn();
    // The one further on is played; the other is a copy on that device.
    expect(online()).toBe(5);
    expect(phone.stars).toBe(5);
    expect(starsIn(readBackups(server.uidOf(EMAIL), game.slug)[0])).toBe(3);

    await tablet.use();
    expect(tablet.stars).toBe(5);
    expect(starsIn(readBackups(server.uidOf(EMAIL), game.slug)[0])).toBe(3);
  });
});

describe("an earlier copy of Hardpoint", () => {
  it("is put back with nothing of the shared engine's left lying", async () => {
    const tablet = await new Device().use();
    await tablet.signIn();
    const uid = server.uidOf(EMAIL)!;
    const hardpoint = {
      slug: "hardpoint",
      build: 0,
      keys: ["hardpoint:v1"],
    } as unknown as CloudGame;
    backUp(hardpoint, uid, { "hardpoint:v1": "old" }, 1);
    window.localStorage.setItem("hardpoint:v1", "new");
    expect(restoreCopy(hardpoint, 1)).toBe(true);
    expect(window.localStorage.getItem("hardpoint:v1")).toBe("old");
    expect(window.localStorage.getItem(syncKey("hardpoint"))).toBeNull();
    expect(window.localStorage.getItem("gr:adopt:hardpoint")).toBeNull();
    // Ones an earlier build left go on signing out.
    window.localStorage.setItem(syncKey("hardpoint"), "{}");
    window.localStorage.setItem("gr:adopt:hardpoint", "{}");
    await signOut();
    expect(window.localStorage.getItem(syncKey("hardpoint"))).toBeNull();
    expect(window.localStorage.getItem("gr:adopt:hardpoint")).toBeNull();
  });
});

describe("joining two games", () => {
  it("keeps a copy of both sides before putting the joined game up", async () => {
    const joining = {
      ...game,
      merge: (a: Record<string, string>, b: Record<string, string>) => ({
        ...a,
        [KEY]: JSON.stringify({
          stars: JSON.parse(a[KEY]).stars + JSON.parse(b[KEY]).stars,
        }),
      }),
    };
    const tablet = await new Device().use();
    stopSync?.();
    stopSync = startCloudSync(joining, { reload: () => applyAdopted(game) });
    await tablet.play(2);
    await tablet.signIn();
    const phone = await new Device().use();
    stopSync?.();
    stopSync = startCloudSync(joining, { reload: () => applyAdopted(game) });
    await phone.play(5);
    await phone.signIn();
    expect(online()).toBe(7);
    expect(phone.stars).toBe(7);
    expect(
      readBackups(server.uidOf(EMAIL), game.slug).map(starsIn).sort()
    ).toEqual([2, 5]);
    // Each copy is its own: the other device's comes back, not this one's.
    const copies = readBackups(server.uidOf(EMAIL), game.slug);
    expect(new Set(copies.map((c) => c.at)).size).toBe(2);
    const tablets = copies.find((c) => starsIn(c) === 2)!;
    expect(restoreCopy(game, tablets.at)).toBe(true);
    expect(phone.stars).toBe(2);
  });
});

describe("an earlier copy", () => {
  it("comes back from the account page and goes up over the account's, which is kept", async () => {
    const tablet = await new Device().use();
    await tablet.play(2);
    await tablet.signIn();
    const phone = await new Device().use();
    await phone.play(7);
    await phone.signIn();
    // The phone's game went further, so the tablet's 2 was set aside.
    expect(online()).toBe(7);
    const uid = server.uidOf(EMAIL);
    const [copy] = readBackups(uid, game.slug);
    expect(starsIn(copy)).toBe(2);
    expect(restoreCopy(game, copy.at)).toBe(true);
    expect(phone.stars).toBe(2);
    await phone.look();
    expect(online()).toBe(2);
    expect(readBackups(uid, game.slug).map(starsIn)).toEqual([7, 2]);
  });
});

describe("two tabs", () => {
  it("reads the game again when the page comes back from the back-forward cache", async () => {
    const tablet = await new Device().use();
    await tablet.play(4);
    await tablet.signIn();
    const before = tablet.reloads;
    window.dispatchEvent(
      Object.assign(new Event("pageshow"), { persisted: true })
    );
    // At once, with no other return to the page: it reads the game again.
    await cloudSettled(game.slug);
    expect(tablet.reloads).toBe(before + 1);
    expect(online()).toBe(4);
  });

  it("isn't stale after an ordinary page show", async () => {
    const tablet = await new Device().use();
    await tablet.play(4);
    await tablet.signIn();
    window.dispatchEvent(
      Object.assign(new Event("pageshow"), { persisted: false })
    );
    await tablet.play(6);
    await syncCloud(game.slug, "leave");
    expect(online()).toBe(6);
  });

  it("puts nothing up from a tab another tab wrote under, and reads again", async () => {
    const tablet = await new Device().use();
    await tablet.play(4);
    await tablet.signIn();
    // Another tab took a game from the account and wrote it.
    window.localStorage.setItem(KEY, JSON.stringify({ stars: 9 }));
    window.dispatchEvent(new StorageEvent("storage", { key: KEY }));
    expect(cloudStatus(game.slug)).toBe("stale");
    // This tab's game still holds 4 and saves it over.
    window.localStorage.setItem(KEY, JSON.stringify({ stars: 4 }));
    await syncCloud(game.slug, "change");
    await syncCloud(game.slug, "leave");
    expect(online()).toBe(4);
    window.localStorage.setItem(KEY, JSON.stringify({ stars: 1 }));
    await syncCloud(game.slug, "leave");
    expect(online()).toBe(4);
    // Back on this tab: it reads the game again before anything goes up.
    const before = tablet.reloads;
    await tablet.look();
    expect(tablet.reloads).toBe(before + 1);
    expect(cloudStatus(game.slug)).not.toBe("stale");
    expect(online()).toBe(4);
  });
});
