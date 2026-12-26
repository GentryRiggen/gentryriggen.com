/** Bug Safari's real store and the site's real sync, on a pretend server. */
import { webcrypto } from "node:crypto";
import { TextEncoder } from "node:util";
import {
  askForLink,
  loadAccount,
  resetAccountState,
  setAccountDeps,
  signInHere,
  signOut,
} from "@/components/account/accountStore";
import {
  cloudSettled,
  resetCloudSync,
  restoreCopy,
  startCloudSync,
  syncCloud,
} from "@/components/account/cloudSync";
import { pack, unpack } from "@/lib/account/cloudSave";
import { readBackups } from "@/lib/account/deviceSave";
import { backupKey, ownerKey } from "@/lib/account/keys";
import { FakeFirebase } from "@/lib/account/testing";
import type { BugId } from "@/lib/bug-safari/bugs";
import { BUG_SAFARI_CLOUD as game } from "@/lib/bug-safari/cloudSave";
import { meet, newProgress } from "@/lib/bug-safari/progress";
import { SAVE_KEY, saveText } from "@/lib/bug-safari/save";
import { resetAuthCache } from "@/lib/leaderboard/auth";
import { readProgress, reloadProgress, writeProgress } from "../progressStore";

const ADA = "ada@example.com";
const BEN = "ben@example.com";
let server: FakeFirebase;
let stop: (() => void) | null = null;
let onCommit: (() => void) | null = null;

beforeAll(() => {
  Object.defineProperty(globalThis, "crypto", {
    value: webcrypto,
    configurable: true,
  });
  Object.defineProperty(globalThis, "TextEncoder", {
    value: TextEncoder,
    configurable: true,
  });
});

const open = () => {
  stop?.();
  stop = startCloudSync(game, { reload: reloadProgress });
};
const close = () => {
  stop?.();
  stop = null;
};
const look = async () => {
  await syncCloud("bug-safari", "open");
  await cloudSettled("bug-safari");
};
const catchBug = (id: BugId) =>
  writeProgress(meet(readProgress(), id).progress);
const signIn = async (email: string) => {
  expect(await askForLink(email, "bug-safari")).toBe("ok");
  const { code } = server.mail[server.mail.length - 1];
  expect(await signInHere(email, code)).toBe("ok");
  await look();
};
const at = (email: string) => `${server.uidOf(email)}/bug-safari`;
const online = (email: string) => {
  const kept = server.playerSaves.get(at(email));
  return kept && JSON.parse(JSON.parse(unpack(kept.data)!).keys[SAVE_KEY]).met;
};
const saved = (met: Record<string, number>) =>
  saveText({ ...newProgress(), met });
/** Another device's write, over what is online. */
const fromElsewhere = (email: string, met: Record<string, number>) => {
  const kept = server.playerSaves.get(at(email))!;
  server.playerSaves.set(at(email), {
    ...kept,
    rev: kept.rev + 1,
    data: pack(JSON.stringify({ v: 1, keys: { [SAVE_KEY]: saved(met) } })),
  });
};

beforeEach(() => {
  localStorage.clear();
  server = new FakeFirebase();
  onCommit = null;
  resetAuthCache();
  resetAccountState();
  resetCloudSync();
  setAccountDeps({
    fetchImpl: async (input, init) => {
      if (String(input).includes(":commit")) {
        const now = onCommit;
        onCommit = null;
        now?.();
      }
      return server.fetch(input, init);
    },
    getAppCheckHeaders: async () => ({}),
  });
  // A page that has just opened, on an empty device.
  localStorage.setItem(SAVE_KEY, saved({}));
  readProgress();
  open();
  loadAccount();
});
afterEach(close);

it("a copy got back on the account page is what is played on with", async () => {
  catchBug("snail");
  await signIn(ADA);
  expect(online(ADA)).toEqual({ snail: 1 });

  // To /account and back, without the page loading again.
  close();
  await signOut();
  expect(await askForLink(BEN, "bug-safari")).toBe("ok");
  await signInHere(BEN, server.mail[server.mail.length - 1].code);
  localStorage.setItem(
    backupKey(server.uidOf(BEN)!, "bug-safari"),
    JSON.stringify([
      {
        at: 5,
        data: pack(
          JSON.stringify({ v: 1, keys: { [SAVE_KEY]: saved({ cicada: 1 }) } })
        ),
      },
    ])
  );
  expect(restoreCopy(game, 5)).toBe(true);
  open();
  await look();
  expect(readProgress().met).toEqual({ cicada: 1 });
  catchBug("ladybug");
  await look();
  expect(online(BEN)).toEqual({ cicada: 1, ladybug: 1 });
  expect(online(ADA)).toEqual({ snail: 1 });
});

it("a page that slept while another tab wrote never joins its old memory in", () => {
  catchBug("snail");
  // Unseen: no storage event, nobody signed in.
  localStorage.setItem(SAVE_KEY, saved({ cicada: 1 }));
  catchBug("ladybug");
  expect(JSON.parse(localStorage.getItem(SAVE_KEY)!).met).toEqual({
    cicada: 1,
    ladybug: 1,
  });
});

it("keeps a bug met while two devices are being joined", async () => {
  catchBug("snail");
  await signIn(ADA);
  localStorage.setItem(SAVE_KEY, saved({ snail: 2 }));
  fromElsewhere(ADA, { snail: 1, cicada: 1 });
  onCommit = () => catchBug("ladybug");
  await look();
  const all = { snail: 2, cicada: 1, ladybug: 1 };
  expect(readProgress().met).toEqual(all);
  await look();
  expect(online(ADA)).toEqual(all);
});

it("never joins in a sibling's game taken in another tab meanwhile", async () => {
  catchBug("snail");
  await signIn(ADA);
  localStorage.setItem(SAVE_KEY, saved({ snail: 2 }));
  fromElsewhere(ADA, { snail: 1, cicada: 1 });
  onCommit = () => {
    localStorage.setItem(ownerKey("bug-safari"), "ben");
    localStorage.setItem(SAVE_KEY, saved({ ladybug: 5 }));
  };
  await look();
  expect(readProgress().met).toEqual({ ladybug: 5 });
  expect(localStorage.getItem(ownerKey("bug-safari"))).toBe("ben");
  await look();
  expect(online(ADA)).toEqual({ snail: 2, cicada: 1 });
});

it("a save damaged while playing never goes up", async () => {
  catchBug("snail");
  await signIn(ADA);
  localStorage.setItem(SAVE_KEY, "{oops");
  await syncCloud("bug-safari", "leave");
  expect(online(ADA)).toEqual({ snail: 1 });
  expect(readProgress().met).toEqual({ snail: 1 });
});

it("a damaged save never goes over the good one online", async () => {
  catchBug("snail");
  await signIn(ADA);
  localStorage.setItem(SAVE_KEY, "{oops");
  await look();
  expect(online(ADA)).toEqual({ snail: 1 });
  expect(readProgress().met).toEqual({ snail: 1 });
  expect(readBackups(server.uidOf(ADA)!, "bug-safari")).toHaveLength(1);

  // Played on from nothing before there was any internet to ask.
  localStorage.setItem(SAVE_KEY, "{oops");
  catchBug("cicada");
  expect(JSON.parse(localStorage.getItem(SAVE_KEY)!).met).toEqual({
    cicada: 1,
  });
  await look();
  expect(readProgress().met).toEqual({ snail: 1, cicada: 1 });
  await look();
  expect(online(ADA)).toEqual({ snail: 1, cicada: 1 });
});
