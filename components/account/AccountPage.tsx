"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ACCOUNT_GAMES,
  type AccountGame,
  GAME_NAMES,
  gamePath,
  isCloudSlug,
} from "@/lib/account/games";
import DeviceCopies from "./DeviceCopies";
import { listCloudSaves, readHardpointSavedAt } from "@/lib/account/cloudSave";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import {
  accountDeps,
  askForLink,
  deleteAccount,
  getPlayerSession,
  signOut,
} from "./accountStore";
import SignInPanel from "./SignInPanel";
import { useAccount } from "./useAccount";
import {
  BODY,
  CARD,
  DANGER,
  HEADING,
  LINK_BUTTON,
  PROBLEM,
  SECONDARY,
  SMALL,
} from "./look";

type Saved = Partial<Record<AccountGame, number | null>>;

function when(at: number | null | undefined): string {
  if (at === undefined) return "Not saved yet";
  if (at === null) return "Saved";
  const days = Math.floor((Date.now() - at) / 86_400_000);
  const date = new Date(at).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
  return days < 1
    ? "Saved today"
    : days < 2
      ? "Saved yesterday"
      : `Saved ${date}`;
}

/**
 * The account, for every game: sign in, which games are saved to it and
 * when, sign out, and delete it with everything it holds.
 */
export default function AccountPage() {
  const { session, isReady } = useAccount();
  const [saved, setSaved] = useState<Saved | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [deleting, setDeleting] = useState<
    "idle" | "working" | "stale" | "error" | "sent"
  >("idle");
  const uid = session?.uid;

  useEffect(() => {
    if (!uid) return;
    let isLive = true;
    void (async () => {
      const auth = await getPlayerSession();
      if (!isLive) return;
      if (!auth || auth === "gone") {
        setIsOffline(auth === null);
        return;
      }
      const [games, hardpoint] = await Promise.all([
        listCloudSaves(auth, accountDeps()),
        readHardpointSavedAt(auth, accountDeps()),
      ]);
      if (!isLive) return;
      if (!games) setIsOffline(true);
      else
        setSaved({
          ...games,
          ...(hardpoint === "none" || hardpoint === undefined
            ? {}
            : { hardpoint }),
        });
    })();
    return () => {
      isLive = false;
    };
  }, [uid]);

  async function remove() {
    setDeleting("working");
    const result = await deleteAccount();
    setDeleting(result === "ok" ? "idle" : result);
    if (result === "ok") setIsConfirming(false);
  }

  return (
    <main
      data-testid="account-page"
      className={`flex min-h-[100dvh] flex-col items-center gap-6 bg-slate-100 py-8 dark:bg-slate-950 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <header className="flex w-full max-w-md items-center justify-between">
        <Link href="/" className={LINK_BUTTON}>
          gentryriggen.com
        </Link>
        <span className={SMALL}>One sign-in for every game</span>
      </header>
      <section className={`${CARD} flex flex-col gap-5`}>
        {!isReady ? (
          <p className={BODY}>Loading…</p>
        ) : session ? (
          <>
            <h1 className={HEADING}>Your account</h1>
            <p className={BODY}>
              Signed in as{" "}
              <strong className="break-all" data-testid="account-email-shown">
                {session.email}
              </strong>
            </p>
            <p className={SMALL}>
              Your progress in every game is saved to this account, so you can
              pick up on any device where you sign in.
            </p>
            <ul className="flex flex-col divide-y divide-slate-200 dark:divide-slate-800">
              {ACCOUNT_GAMES.map((game) => (
                <li
                  key={game}
                  data-testid={`account-game-${game}`}
                  className="flex flex-col gap-1 py-2"
                >
                  <div className="flex min-h-14 items-center justify-between gap-3">
                    <Link
                      href={gamePath(game)}
                      className="text-lg font-semibold text-slate-900 underline-offset-4 hover:underline dark:text-slate-50"
                    >
                      {GAME_NAMES[game]}
                    </Link>
                    <span className={SMALL}>
                      {saved ? when(saved[game]) : isOffline ? "Offline" : "…"}
                    </span>
                  </div>
                  {isCloudSlug(game) && (
                    <DeviceCopies
                      slug={game}
                      uid={session.uid}
                      hasCloudSave={saved ? saved[game] !== undefined : null}
                    />
                  )}
                </li>
              ))}
            </ul>
            <button
              type="button"
              data-testid="account-sign-out"
              onClick={() => void signOut()}
              className={SECONDARY}
            >
              Sign out
            </button>
            {!isConfirming ? (
              <button
                type="button"
                data-testid="account-delete"
                onClick={() => setIsConfirming(true)}
                className={LINK_BUTTON}
              >
                Delete my account and saved progress
              </button>
            ) : (
              <div className="flex flex-col gap-3 rounded-2xl bg-rose-50 p-4 dark:bg-rose-950/50">
                <p className={BODY}>
                  This deletes your email and every game saved to this account,
                  for good. The games on this device stay here.
                </p>
                {deleting === "stale" && (
                  <p role="alert" className={PROBLEM}>
                    To be safe, sign in again first: we&apos;ll email you a new
                    link, then come back and delete.
                  </p>
                )}
                {deleting === "sent" && (
                  <p role="status" className={BODY}>
                    Check your email for the new link.
                  </p>
                )}
                {deleting === "error" && (
                  <p role="alert" className={PROBLEM}>
                    Couldn&apos;t delete it just now. Check your connection and
                    try again.
                  </p>
                )}
                {deleting === "stale" ? (
                  <button
                    type="button"
                    onClick={async () => {
                      // The link first: signed out only once it is on its way.
                      const result = await askForLink(session.email, "account");
                      if (result !== "ok") {
                        setDeleting("error");
                        return;
                      }
                      setDeleting("sent");
                      await signOut();
                    }}
                    className={DANGER}
                  >
                    Email me a new link
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="account-delete-confirm"
                    disabled={deleting === "working"}
                    onClick={() => void remove()}
                    className={DANGER}
                  >
                    {deleting === "working" ? "Deleting…" : "Delete for good"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setIsConfirming(false);
                    setDeleting("idle");
                  }}
                  className={SECONDARY}
                >
                  Keep my account
                </button>
              </div>
            )}
          </>
        ) : (
          <SignInPanel from="account" />
        )}
      </section>
      <nav className="flex w-full max-w-md flex-wrap justify-center gap-x-4 gap-y-2">
        {ACCOUNT_GAMES.map((game) => (
          <Link key={game} href={gamePath(game)} className={LINK_BUTTON}>
            {GAME_NAMES[game]}
          </Link>
        ))}
      </nav>
    </main>
  );
}
