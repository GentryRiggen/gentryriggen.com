/** Two devices, one account: each "device" is a localStorage of its own. */

import { ownerKey } from "@/lib/account/keys";
import { webcrypto } from "node:crypto";
import { TextEncoder } from "node:util";
import { REQUEST_KEY, handOver, matchNumber } from "@/lib/account/link";
import { BUILD } from "@/lib/hardpoint/account/cloud";
import { FakeFirebase } from "@/lib/account/testing";
import { ACCOUNT_KEY, PLAYER_AUTH_KEY } from "@/lib/hardpoint/account/keys";
import { DUELS_KEY } from "@/lib/hardpoint/duel/record";
import { unpack } from "@/lib/account/cloudSave";
import { readBackups } from "@/lib/account/deviceSave";
import { claimDeviceGame } from "@/components/account/cloudSync";
import {
  SAVE_KEY,
  SAVE_SCHEMA,
  type SaveData,
  emptySave,
  withFirstFaction,
} from "@/lib/hardpoint/save";
import { resetAuthCache } from "@/lib/leaderboard/auth";
import * as site from "@/components/account/accountStore";
import { resetDuelStore, setDuelDeps } from "../../duel/duelStore";
import {
  accountSettled,
  adoptKept,
  askAgain,
  askForLink,
  checkRequest,
  currentAccount,
  deleteAccount,
  keptNow,
  loadAccount,
  pasteLink,
  noteStartedOver,
  putOffConflict,
  resetAccountStore,
  setAccountDeps,
  setDevice,
  settleConflict,
  signInHere,
  signOut,
  syncAccount,
} from "../accountStore";

const EMAIL = "pilot@example.com";
let server: FakeFirebase;

class Device {
  stored: Record<string, string> = {};
  save: SaveData = emptySave();
  isDamaged = false;

  /** Picks this device up (the app opens on it). */
  async use(): Promise<this> {
    current?.putDown();
    setCurrent(this);
    window.localStorage.clear();
    Object.entries(this.stored).forEach(([k, v]) =>
      window.localStorage.setItem(k, v)
    );
    resetAuthCache();
    resetAccountStore();
    resetDuelStore();
    setAccountDeps({
      fetchImpl: server.fetch,
      getAppCheckHeaders: async () => ({}),
    });
    setDuelDeps({ fetchImpl: server.fetch });
    setDevice({
      read: () => keptNow(JSON.stringify(this.save)),
      wasDamaged: () => {
        const was = this.isDamaged;
        this.isDamaged = false;
        return was;
      },
      adopt: (kept) =>
        adoptKept(kept, (text) => {
          this.save = JSON.parse(text) as SaveData;
          return true;
        }),
    });
    loadAccount();
    await this.look();
    return this;
  }

  async look() {
    syncAccount("open");
    await accountSettled();
  }

  putDown() {
    this.stored = Object.fromEntries(
      Object.keys(window.localStorage).map((k) => [
        k,
        window.localStorage.getItem(k) ?? "",
      ])
    );
  }

  async play(wins: number) {
    const first = this.save.career.first
      ? this.save
      : withFirstFaction(this.save, "brass", () => 0.5);
    this.save = { ...first, stats: { ...first.stats, wins } };
    syncAccount("change");
    await accountSettled();
  }

  async signIn(email = EMAIL) {
    expect(await askForLink(email)).toBe("ok");
    const { code } = server.mail[server.mail.length - 1];
    expect(await signInHere(email, code)).toBe("ok");
    syncAccount("open");
    await accountSettled();
  }
}

beforeAll(() => {
  // jsdom has neither of these (a deck's id is a hash).
  Object.assign(globalThis, { TextEncoder });
  Object.defineProperty(globalThis, "crypto", {
    value: webcrypto,
    configurable: true,
  });
});

let current: Device | null = null;
const setCurrent = (next: Device | null) => {
  current = next;
};
const online = () => {
  const kept = server.saves.get(server.uidOf(EMAIL));
  return kept && (JSON.parse(kept.save) as SaveData);
};

beforeEach(() => {
  setCurrent(null);
  window.localStorage.clear();
  server = new FakeFirebase();
});

describe("one game on two devices", () => {
  it("follows the player both ways", async () => {
    const computer = await new Device().use();
    await computer.play(3);
    expect(server.calls).toEqual([]);
    await computer.signIn();
    expect(online()?.stats.wins).toBe(3);

    const phone = await new Device().use();
    await phone.signIn();
    expect(phone.save.stats.wins).toBe(3);
    expect(phone.save.career.first).toBe("brass");
    await phone.play(4);

    await computer.use();
    expect(computer.save.stats.wins).toBe(4);
    expect(currentAccount().status).toBe("saved");
    expect(currentAccount().adoptions).toBe(1);
  });

  it("asks when both were played, and keeps the one picked", async () => {
    const computer = await new Device().use();
    await computer.play(1);
    await computer.signIn();
    const phone = await new Device().use();
    await phone.signIn();

    server.isDown = true;
    await phone.play(7);
    expect(currentAccount().status).toBe("offline");
    server.isDown = false;
    await computer.use();
    await computer.play(2);

    await phone.use();
    expect(currentAccount().conflict).not.toBeNull();
    expect(phone.save.stats.wins).toBe(7);
    expect(online()?.stats.wins).toBe(2);
    // Nothing goes up while the question is open.
    await phone.play(8);
    expect(online()?.stats.wins).toBe(2);

    settleConflict("mine");
    await accountSettled();
    expect(online()?.stats.wins).toBe(8);
    expect(currentAccount().conflict).toBeNull();
    await computer.use();
    expect(computer.save.stats.wins).toBe(8);
  });

  it("takes the account's game when that one is picked, keeping a copy", async () => {
    const computer = await new Device().use();
    await computer.play(1);
    await computer.signIn();
    const other = await new Device().use();
    await other.play(9);
    await other.signIn();
    expect(currentAccount().conflict).not.toBeNull();
    settleConflict("theirs");
    await accountSettled();
    expect(other.save.stats.wins).toBe(1);
    expect(
      Object.values({ ...window.localStorage }).some((v) =>
        String(v).includes('"wins":9')
      )
    ).toBe(true);
  });

  it("doesn't ask because an answer was lost", async () => {
    const phone = await new Device().use();
    await phone.play(1);
    await phone.signIn();
    server.losesNextAnswer = true;
    await phone.play(2);
    expect(online()?.stats.wins).toBe(2);
    await phone.play(3);
    expect(currentAccount().conflict).toBeNull();
    expect(online()?.stats.wins).toBe(3);
  });

  it("doesn't ask when the lost answer is old news", async () => {
    const phone = await new Device().use();
    await phone.play(1);
    await phone.signIn();
    const computer = await new Device().use();
    await computer.signIn();
    await phone.use();
    server.losesNextAnswer = true;
    await phone.play(2);
    await computer.use();
    await computer.play(3);
    await computer.play(4);
    await phone.use();
    expect(currentAccount().conflict).toBeNull();
    expect(phone.save.stats.wins).toBe(4);
  });

  it("looks again when it couldn't on opening", async () => {
    const phone = await new Device().use();
    await phone.play(1);
    await phone.signIn();
    const computer = await new Device().use();
    await computer.signIn();
    await computer.play(2);
    server.isDown = true;
    await phone.use();
    expect(phone.save.stats.wins).toBe(1);
    server.isDown = false;
    syncAccount("change");
    await accountSettled();
    expect(phone.save.stats.wins).toBe(2);
  });

  it("can be put off, and says when a pick didn't work", async () => {
    const computer = await new Device().use();
    await computer.play(1);
    await computer.signIn();
    const other = await new Device().use();
    await other.play(9);
    await other.signIn();
    server.isDown = true;
    settleConflict("mine");
    await accountSettled();
    expect(currentAccount()).toMatchObject({
      isPickStuck: true,
      status: "conflict",
    });
    putOffConflict();
    await other.play(10);
    await other.look();
    expect(currentAccount().isPutOff).toBe(true);
    expect(online()?.stats.wins).toBe(1);
    server.isDown = false;
    askAgain();
    expect(currentAccount().conflict?.mine.save).toContain('"wins":10');
    settleConflict("mine");
    await accountSettled();
    expect(currentAccount().conflict).toBeNull();
    expect(online()?.stats.wins).toBe(10);
  });

  it("brings a lost game back, but not one started over", async () => {
    const phone = await new Device().use();
    await phone.play(6);
    await phone.signIn();
    phone.save = emptySave();
    await phone.use();
    expect(phone.save.stats.wins).toBe(6);
    noteStartedOver();
    phone.save = emptySave();
    syncAccount("change");
    await accountSettled();
    expect(online()?.stats.wins).toBe(0);
    await phone.use();
    expect(phone.save.stats.wins).toBe(0);
  });

  it("asks once when the game here was damaged", async () => {
    const phone = await new Device().use();
    await phone.play(6);
    await phone.signIn();
    phone.save = { ...phone.save, stats: { ...phone.save.stats, wins: 2 } };
    phone.isDamaged = true;
    await phone.use();
    expect(currentAccount().conflict).not.toBeNull();
    expect(online()?.stats.wins).toBe(6);
    settleConflict("mine");
    await accountSettled();
    expect(online()?.stats.wins).toBe(2);
    await phone.play(3);
    expect(currentAccount().conflict).toBeNull();
    expect(online()?.stats.wins).toBe(3);
  });

  it("doesn't ask later when a damaged game was whole after all", async () => {
    const phone = await new Device().use();
    await phone.play(6);
    await phone.signIn();
    phone.isDamaged = true;
    await phone.use();
    await phone.play(7);
    expect(currentAccount().conflict).toBeNull();
    expect(online()?.stats.wins).toBe(7);
  });

  it("asks again after signing out and in", async () => {
    const computer = await new Device().use();
    await computer.play(1);
    await computer.signIn();
    const other = await new Device().use();
    await other.play(9);
    await other.signIn();
    putOffConflict();
    await signOut();
    await other.signIn();
    expect(currentAccount().conflict).not.toBeNull();
    expect(currentAccount().isPutOff).toBe(false);
  });

  it("never lets an older build write over a newer one's game", async () => {
    const phone = await new Device().use();
    await phone.play(1);
    await phone.signIn();
    const uid = server.uidOf(EMAIL);
    const now = server.saves.get(uid);
    if (!now) throw new Error("nothing online");
    server.saves.set(uid, { ...now, rev: now.rev + 1, build: BUILD + 1 });
    await phone.play(2);
    expect(currentAccount().status).toBe("update");
    expect(online()?.stats.wins).toBe(1);
  });

  it("never touches a game from a newer Hardpoint", async () => {
    const phone = await new Device().use();
    await phone.play(1);
    await phone.signIn();
    const uid = server.uidOf(EMAIL);
    const newer = JSON.stringify({ ...phone.save, schema: SAVE_SCHEMA + 1 });
    server.saves.set(uid, { save: newer, duels: "{}", rev: 9 });
    await phone.play(2);
    expect(currentAccount().status).toBe("update");
    expect(server.saves.get(uid)?.save).toBe(newer);
    expect(phone.save.stats.wins).toBe(2);
  });
});

describe("the link", () => {
  it("is picked up by a home-screen app when opened in Safari", async () => {
    const app = await new Device().use();
    expect(await askForLink(" Pilot@Example.com ")).toBe("ok");
    const [mail] = server.mail;
    expect(mail.email).toBe(EMAIL);
    const id = new URL(mail.url).searchParams.get("r") ?? "";
    await checkRequest();
    expect(currentAccount().account).toBeNull();
    await handOver(id, mail.code, Date.now(), { fetchImpl: server.fetch });
    await checkRequest();
    expect(currentAccount().account?.email).toBe(EMAIL);
    expect(server.links.size).toBe(0);
    expect(app.save).toBeDefined();
  });

  it("is sent at most once a minute from one device, never again by itself", async () => {
    await new Device().use();
    expect(await askForLink(EMAIL)).toBe("ok");
    expect(await askForLink(EMAIL)).toBe("tooMany");
    await checkRequest();
    expect(server.mail).toHaveLength(1);
  });

  it("says so when it was used already", async () => {
    await new Device().use();
    await askForLink(EMAIL);
    const [mail] = server.mail;
    const id = new URL(mail.url).searchParams.get("r") ?? "";
    server.links.set(id, "some-other-code");
    await checkRequest();
    expect(currentAccount()).toMatchObject({ request: null, isLinkBad: true });
  });

  it("is found though an earlier check froze with the phone", async () => {
    await new Device().use();
    await askForLink(EMAIL);
    const [mail] = server.mail;
    const id = new URL(mail.url).searchParams.get("r") ?? "";
    const { fetch } = server;
    setAccountDeps({
      fetchImpl: () => new Promise<Response>(() => undefined),
      getAppCheckHeaders: async () => ({}),
    });
    void checkRequest();
    setAccountDeps({
      fetchImpl: fetch,
      getAppCheckHeaders: async () => ({}),
    });
    server.links.set(id, mail.code);
    await checkRequest();
    expect(currentAccount().account).toBeNull();
    const now = Date.now();
    const clock = jest.spyOn(Date, "now").mockReturnValue(now + 20_000);
    await checkRequest();
    clock.mockRestore();
    expect(currentAccount().account?.email).toBe(EMAIL);
  });

  it("can be pasted into the game instead", async () => {
    await new Device().use();
    await askForLink(EMAIL);
    const [{ code }] = server.mail;
    expect(await pasteLink("hello")).toBe("noLink");
    const link = `https://x.example/__/auth/action?mode=signIn&oobCode=${code}&lang=en`;
    const wrapped = `https://mail.example/?url=${encodeURIComponent(link)}`;
    expect(await pasteLink(wrapped)).toBe("ok");
    expect(currentAccount().account?.email).toBe(EMAIL);
  });

  it("has a four-digit number, leading zeros kept", () => {
    expect(matchNumber("0".repeat(64))).toBe("0000");
    expect(matchNumber("f".repeat(64))).toBe(String(0xffffffff % 10000));
    expect(matchNumber("00000063" + "0".repeat(56))).toBe("0099");
  });
});

describe("leaving", () => {
  it("signs out with the game still here", async () => {
    const phone = await new Device().use();
    await phone.play(5);
    await phone.signIn();
    await signOut();
    expect(currentAccount().account).toBeNull();
    expect(window.localStorage.getItem(PLAYER_AUTH_KEY)).toBeNull();
    expect(window.localStorage.getItem(ACCOUNT_KEY)).toBeNull();
    expect(phone.save.stats.wins).toBe(5);
    expect(online()?.stats.wins).toBe(5);
  });

  it("deletes everything online, and signs the other device out", async () => {
    const computer = await new Device().use();
    await computer.play(5);
    await computer.signIn();
    const phone = await new Device().use();
    await phone.signIn();
    expect(await deleteAccount()).toBe("ok");
    expect(server.saves.size).toBe(0);
    expect(server.deleted).toEqual([server.uidOf(EMAIL)]);
    await computer.use();
    expect(currentAccount()).toMatchObject({ account: null, isEnded: true });
    expect(server.saves.size).toBe(0);
    expect(computer.save.stats.wins).toBe(5);
  });

  it("deletes nothing until a fresh sign-in", async () => {
    server.authTime = Date.now() - 3_600_000;
    const phone = await new Device().use();
    await phone.play(1);
    await phone.signIn();
    expect(await deleteAccount()).toBe("stale");
    expect(server.saves.size).toBe(1);
    expect(currentAccount().account).not.toBeNull();
  });

  it("deletes after a fresh sign-in in another tab", async () => {
    server.authTime = Date.now() - 3_600_000;
    const phone = await new Device().use();
    await phone.play(1);
    await phone.signIn();
    expect(await deleteAccount()).toBe("stale");
    server.authTime = Date.now();
    window.localStorage.setItem(
      PLAYER_AUTH_KEY,
      JSON.stringify({ uid: server.uidOf(EMAIL), refreshToken: "uid-" + EMAIL })
    );
    window.dispatchEvent(new StorageEvent("storage", { key: PLAYER_AUTH_KEY }));
    expect(await deleteAccount()).toBe("ok");
  });

  it("never puts the game back up when the last step fails", async () => {
    const phone = await new Device().use();
    await phone.play(1);
    await phone.signIn();
    server.isLoginStuck = true;
    expect(await deleteAccount()).toBe("stale");
    await phone.play(2);
    await phone.use();
    expect(server.saves.size).toBe(0);
    expect(currentAccount().account?.isLeaving).toBe(true);
    server.isLoginStuck = false;
    expect(await deleteAccount()).toBe("ok");
    expect(currentAccount().account).toBeNull();
  });

  it("forgets an email whose link was never opened", async () => {
    await new Device().use();
    await askForLink(EMAIL);
    const { request } = currentAccount();
    window.localStorage.setItem(
      REQUEST_KEY,
      JSON.stringify({ ...request, at: Date.now() - 86_400_000 })
    );
    loadAccount();
    expect(window.localStorage.getItem(REQUEST_KEY)).toBeNull();
  });
});

describe("one device, more than one player", () => {
  const SISTER = "sister@example.com";
  const onlineFor = (email: string) => {
    const kept = server.saves.get(server.uidOf(email));
    return kept && (JSON.parse(kept.save) as SaveData);
  };

  it("never puts a brother's game into his sister's empty account", async () => {
    const computer = await new Device().use();
    await computer.play(3);
    await computer.signIn();
    expect(online()?.stats.wins).toBe(3);
    await signOut();
    await computer.play(4);
    await computer.signIn(SISTER);
    await computer.play(5);
    expect(onlineFor(SISTER)).toBeUndefined();
    expect(currentAccount().status).toBe("elsewhere");
    expect(currentAccount().conflict).toBeNull();
    expect(computer.save.stats.wins).toBe(5);
    expect(online()?.stats.wins).toBe(3);

    // Unless she says it's hers, on her account page.
    claimDeviceGame("hardpoint");
    await computer.look();
    expect(onlineFor(SISTER)?.stats.wins).toBe(5);
  });

  it("knows whose game it is from a record kept before whose-game marks", async () => {
    const computer = await new Device().use();
    await computer.play(3);
    await computer.signIn();
    // An earlier build synced it and wrote no mark; then the sister signs in
    // from another game, Hardpoint's record still the brother's.
    window.localStorage.removeItem(ownerKey("hardpoint"));
    await computer.signIn(SISTER);
    await computer.play(5);
    expect(onlineFor(SISTER)).toBeUndefined();
    expect(currentAccount().status).toBe("elsewhere");
    expect(window.localStorage.getItem(ownerKey("hardpoint"))).toBe(
      server.uidOf(EMAIL)
    );
  });

  it("takes the sister's own game without asking, and sets the brother's aside as his", async () => {
    const phone = await new Device().use();
    await phone.play(2);
    await phone.signIn(SISTER);
    expect(onlineFor(SISTER)?.stats.wins).toBe(2);

    const computer = await new Device().use();
    await computer.play(9);
    await computer.signIn();
    await signOut();
    await computer.play(10);
    await computer.signIn(SISTER);
    expect(currentAccount().conflict).toBeNull();
    expect(computer.save.stats.wins).toBe(2);
    expect(onlineFor(SISTER)?.stats.wins).toBe(2);
    expect(online()?.stats.wins).toBe(9);
    const [his] = readBackups(server.uidOf(EMAIL), "hardpoint");
    const kept = JSON.parse(unpack(his.data)!).keys[SAVE_KEY];
    expect((JSON.parse(kept) as SaveData).stats.wins).toBe(10);
    expect(readBackups(server.uidOf(SISTER), "hardpoint")).toEqual([]);
  });
});

describe("one sign-in for every game", () => {
  it("takes up a sign-in made in another game, and its game goes up", async () => {
    const computer = await new Device().use();
    await computer.play(3);
    // Signed in from Planet Smasher, say: the site's sign-in, not Hardpoint's.
    expect(await site.askForLink(EMAIL, "planet-smasher")).toBe("ok");
    const { code } = server.mail[server.mail.length - 1];
    expect(await site.signInHere(EMAIL, code)).toBe("ok");
    await accountSettled();
    await computer.look();
    expect(currentAccount().account?.email).toBe(EMAIL);
    expect(online()?.stats.wins).toBe(3);
  });

  it("lets go when the player signs out in another game", async () => {
    const computer = await new Device().use();
    await computer.play(3);
    await computer.signIn();
    await site.signOut();
    expect(currentAccount().account).toBeNull();
    expect(window.localStorage.getItem(ACCOUNT_KEY)).toBeNull();
    expect(computer.save.stats.wins).toBe(3);
  });

  it("lets go of the account's shared deck when signed out from a game Hardpoint wasn't open in", async () => {
    const computer = await new Device().use();
    await computer.play(3);
    await computer.signIn();
    computer.putDown();
    // Signed out in Planet Smasher: the site's keys go, Hardpoint's record stays
    // with no email, and a deck the account shared is still marked up here.
    const uid = server.uidOf(EMAIL);
    delete computer.stored[PLAYER_AUTH_KEY];
    delete computer.stored["gr:account"];
    computer.stored[ACCOUNT_KEY] = JSON.stringify({ uid, email: "", rev: 1 });
    computer.stored[DUELS_KEY] = JSON.stringify({
      isUp: true,
      deckId: "a".repeat(64),
    });
    setCurrent(null);
    await computer.use();
    expect(currentAccount().account).toBeNull();
    expect(window.localStorage.getItem(ACCOUNT_KEY)).toBeNull();
    const duels = JSON.parse(window.localStorage.getItem(DUELS_KEY) ?? "{}");
    expect(duels.isUp).toBe(false);
    expect(duels.deckId).toBeNull();
  });

  it("deletes every game's save with the account", async () => {
    const computer = await new Device().use();
    await computer.play(3);
    await computer.signIn();
    server.playerSaves.set(`${server.uidOf(EMAIL)}/planet-smasher`, {
      data: "{}",
      rev: 1,
      build: 1,
      wrote: "",
    });
    expect(await deleteAccount()).toBe("ok");
    expect(server.saves.size).toBe(0);
    expect(server.playerSaves.size).toBe(0);
  });
});
