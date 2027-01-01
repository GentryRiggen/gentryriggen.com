"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import type { CloudGame } from "@/lib/account/cloudGame";
import { type Backup, readBackups } from "@/lib/account/deviceSave";
import { type AccountGame, GAME_NAMES, gamePath } from "@/lib/account/games";
import { backupKey, ownerKey, syncKey } from "@/lib/account/keys";
import { claimDeviceGame, isElsewhere, restoreCopy } from "./cloudSync";
import { BODY, LINK_BUTTON, PRIMARY, SECONDARY, SMALL } from "./look";

/** Each game's registration, loaded only when a copy is got back. */
const GAMES: Record<AccountGame, () => Promise<CloudGame>> = {
  // Hardpoint syncs on its own; a copy of it is its save and Duels record.
  hardpoint: () =>
    Promise.all([
      import("@/lib/hardpoint/save"),
      import("@/lib/hardpoint/duel/record"),
    ]).then(
      ([save, duels]) =>
        ({
          slug: "hardpoint",
          build: 0,
          keys: [save.SAVE_KEY, duels.DUELS_KEY],
        }) as unknown as CloudGame
    ),
  shipwreck: () =>
    import("@/lib/shipwreck/cloudSave").then((m) => m.SHIPWRECK_CLOUD),
  "ship-builder": () =>
    import("@/lib/ship-builder/cloudSave").then((m) => m.SHIP_BUILDER_CLOUD),
  "plane-builder": () =>
    import("@/lib/plane-builder/cloudSave").then((m) => m.PLANE_BUILDER_CLOUD),
  "planet-smasher": () =>
    import("@/lib/planet-smasher/cloudSave").then(
      (m) => m.PLANET_SMASHER_CLOUD
    ),
  "tides-out": () =>
    import("@/lib/tides-out/cloudSave").then((m) => m.TIDES_OUT_CLOUD),
  floodgate: () =>
    import("@/lib/floodgate/cloudSave").then((m) => m.FLOODGATE_CLOUD),
  tattletale: () =>
    import("@/lib/tattletale/cloudSave").then((m) => m.TATTLETALE_CLOUD),
  "bug-safari": () =>
    import("@/lib/bug-safari/cloudSave").then((m) => m.BUG_SAFARI_CLOUD),
};

const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};

function read(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

const whenCopied = (at: number) =>
  new Date(at).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

interface DeviceCopiesProps {
  slug: AccountGame;
  uid: string;
  /** The account has a save of this game (false: none; null: not known yet). */
  hasCloudSave: boolean | null;
}

/**
 * What this device holds of one game beside the account's: the copies set
 * aside when another game took its place (this player's only), to get one
 * back; and a game here that another account saved, to bring into this one.
 */
export default function DeviceCopies({
  slug,
  uid,
  hasCloudSave,
}: DeviceCopiesProps) {
  const copiesText = useSyncExternalStore(
    subscribe,
    () => read(backupKey(uid, slug)),
    () => ""
  );
  const ownerText = useSyncExternalStore(
    subscribe,
    () => `${read(ownerKey(slug))} ${read(syncKey(slug))}`,
    () => ""
  );
  const copies = useMemo<Backup[]>(
    () =>
      readBackups(uid, slug, {
        getItem: () => copiesText || null,
        setItem: () => undefined,
        removeItem: () => undefined,
      }),
    [copiesText, uid, slug]
  );
  const isOthers = useMemo(
    () => ownerText !== "" && isElsewhere(slug, uid),
    [ownerText, slug, uid]
  );
  const [isOpen, setIsOpen] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [done, setDone] = useState<"restored" | "claimed" | "failed" | null>(
    null
  );
  const name = GAME_NAMES[slug];

  async function restore(at: number) {
    const game = await GAMES[slug]();
    const isOk = restoreCopy(game, at);
    setDone(isOk ? "restored" : "failed");
    setPicked(null);
    setIsOpen(false);
    changed();
  }

  if (done === "restored" || done === "claimed")
    return (
      <p
        role="status"
        className={SMALL}
        data-testid={`account-copy-done-${slug}`}
      >
        Done. It&apos;s saved to your account when you next open{" "}
        <Link href={gamePath(slug)} className={LINK_BUTTON}>
          {name}
        </Link>
        .
      </p>
    );

  return (
    <div className="flex flex-col gap-3">
      {done === "failed" && (
        <p role="alert" className={SMALL}>
          That copy couldn&apos;t be put back. Try again.
        </p>
      )}
      {isOthers && hasCloudSave === false && (
        <div className="flex flex-col gap-2 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
          <p className={SMALL}>
            The {name} game on this device was saved by a different account, so
            it isn&apos;t saved to yours.
          </p>
          {!isClaiming ? (
            <button
              type="button"
              data-testid={`account-claim-${slug}`}
              onClick={() => setIsClaiming(true)}
              className={SECONDARY}
            >
              It&apos;s mine: save it to my account
            </button>
          ) : (
            <>
              <p className={SMALL}>
                Only if it&apos;s really yours: the whole game goes to your
                account, with anything of it on a leaderboard or a friend card
                made on this device.
              </p>
              <button
                type="button"
                data-testid={`account-claim-confirm-${slug}`}
                onClick={() => {
                  claimDeviceGame(slug);
                  setDone("claimed");
                  changed();
                }}
                className={PRIMARY}
              >
                Yes, it&apos;s mine
              </button>
              <button
                type="button"
                onClick={() => setIsClaiming(false)}
                className={SECONDARY}
              >
                Cancel
              </button>
            </>
          )}
        </div>
      )}
      {copies.length > 0 && !isOpen && (
        <button
          type="button"
          data-testid={`account-copies-${slug}`}
          onClick={() => setIsOpen(true)}
          className={`${LINK_BUTTON} self-start`}
        >
          Get back an earlier copy
        </button>
      )}
      {isOpen && (
        <div className="flex flex-col gap-3 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
          <p className={SMALL}>
            Copies of {name} kept on this device when another game took its
            place.
          </p>
          <ul className="flex flex-col gap-2">
            {copies.map((copy) => (
              <li
                key={copy.at}
                className="flex flex-col gap-2"
                data-testid={`account-copy-${slug}`}
              >
                <div className="flex min-h-11 items-center justify-between gap-3">
                  <span className={BODY}>{whenCopied(copy.at)}</span>
                  {picked !== copy.at && (
                    <button
                      type="button"
                      onClick={() => setPicked(copy.at)}
                      className={LINK_BUTTON}
                    >
                      Use this copy
                    </button>
                  )}
                </div>
                {picked === copy.at && (
                  <div className="flex flex-col gap-2">
                    <p className={SMALL}>
                      This puts that copy on this device in place of the {name}{" "}
                      game here, and saves it to your account. The game here now
                      is kept as a copy too. Close {name} first if it&apos;s
                      open.
                    </p>
                    <button
                      type="button"
                      data-testid={`account-copy-confirm-${slug}`}
                      onClick={() => void restore(copy.at)}
                      className={PRIMARY}
                    >
                      Yes, use this copy
                    </button>
                    <button
                      type="button"
                      onClick={() => setPicked(null)}
                      className={SECONDARY}
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              setPicked(null);
            }}
            className={SECONDARY}
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}
