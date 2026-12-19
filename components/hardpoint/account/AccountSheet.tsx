"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { describeSave } from "@/lib/hardpoint/account/decide";
import { LINK_SENDER, matchNumber } from "@/lib/account/link";
import { hardpointNow } from "@/lib/hardpoint/seasons/clock";
import ConfirmDialog from "../menu/ConfirmDialog";
import {
  BACKDROP,
  FOCUS,
  HEADING,
  MUTED,
  SHEET,
  TEXT_BUTTON,
} from "../menu/look";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import {
  type SyncStatus,
  askAgain,
  askForLink,
  deleteAccount,
  dropRequest,
  pasteLink,
  signOut,
  useAccount,
} from "./accountStore";
import { hardpointSaveText } from "../useHardpointSave";

interface AccountSheetProps {
  onClose: () => void;
}

const SEND_PROBLEM = {
  badEmail: "That doesn't look like an email address.",
  tooMany:
    "A link went out just now. Check your email, or try again in a minute.",
  error: "Couldn't send the link. Check your connection and try again.",
  offline: "Signing in only works on gentryriggen.com.",
} as const;

/** What the account is doing, in one plain line. */
export function statusLine(status: SyncStatus, savedAt: number | null): string {
  switch (status) {
    case "saving":
      return "Saving your game online…";
    case "offline":
      return "Can't reach your online game right now. This one is safe on this device and goes up when you're back.";
    case "update":
      return "Your game online is from a newer Hardpoint. Reload to update, and it will come to this device too.";
    case "conflict":
      return "This device and your account have different games. Nothing is saved online until you pick one.";
    case "elsewhere":
      return "The game on this device was saved by another account, so it isn't saved to yours. If it's yours, say so on your account page.";
    case "idle":
    case "saved":
      return savedAt
        ? "Your game is saved online. Sign in on another device and carry on there."
        : "Your game is saved online once you start playing.";
  }
}

/**
 * Your account: sign in by emailed link, the wait for it, or who is signed
 * in. Tapping outside closes it; a link waited for is still waited for.
 */
export default function AccountSheet({ onClose }: AccountSheetProps) {
  const { account, request, adoptions } = useAccount();
  const uid = account?.uid ?? null;
  const [known, setKnown] = useState({ uid, isNew: false, adoptions });
  // Signed in while this was open: a welcome, not the page for managing it.
  if (known.uid !== uid)
    setKnown({ uid, isNew: known.uid === null, adoptions: known.adoptions });
  const isWelcome = known.isNew && account !== null && !request;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-account-title"
      data-testid="hp-account"
      onClick={onClose}
      className={`${BACKDROP} overflow-y-auto ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className={`${SHEET} hp-rise my-auto flex h-fit w-full max-w-sm flex-col gap-4`}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="hp-account-title" className={`${HEADING} text-4xl`}>
            {request
              ? "Check your email"
              : isWelcome
                ? "You're in"
                : account
                  ? "Your account"
                  : "Sign in"}
          </h2>
          <button
            type="button"
            data-testid="hp-account-close"
            aria-label="Close"
            onClick={onClose}
            className={`${TEXT_BUTTON} -mr-3 flex size-11 items-center justify-center text-lg`}
          >
            ✕
          </button>
        </div>
        {request ? (
          <Waiting email={request.email} number={matchNumber(request.id)} />
        ) : isWelcome ? (
          <Welcome hasArrived={adoptions > known.adoptions} onClose={onClose} />
        ) : account ? (
          <SignedIn onClose={onClose} />
        ) : (
          <EmailForm />
        )}
      </div>
    </div>
  );
}

function EmailForm() {
  const { isLinkBad, isEnded } = useAccount();
  const [email, setEmail] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) return;
    setIsSending(true);
    setProblem(null);
    const result = await askForLink(email);
    setIsSending(false);
    if (result !== "ok") setProblem(SEND_PROBLEM[result]);
  }

  const word =
    problem ??
    (isLinkBad
      ? "That link was used already or is too old. Ask for a new one."
      : isEnded
        ? "You've been signed out. Your game is still on this device."
        : null);
  return (
    <form onSubmit={send} noValidate className="flex flex-col gap-4">
      <p className={`text-base leading-relaxed ${MUTED}`}>
        Your whole game, safe online and the same on every device. One sign-in
        for every game on gentryriggen.com, and no password: we email you a
        link.
      </p>
      <label className="flex flex-col gap-2 text-sm text-[#c3cad4]">
        Email
        <input
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          data-testid="hp-account-email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={`min-h-12 rounded-[4px] border border-white/25 bg-[#0b1118] px-3 text-base text-[#eef2f7] select-text ${FOCUS}`}
        />
      </label>
      {word && (
        <p
          role="alert"
          data-testid="hp-account-problem"
          className="text-sm leading-snug text-[#ff8a80]"
        >
          {word}
        </p>
      )}
      <button
        type="submit"
        data-testid="hp-account-send"
        disabled={isSending}
        className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 text-2xl font-semibold disabled:opacity-60`}
      >
        {isSending ? "Sending…" : "Email me a link"}
      </button>
      <p className={`text-sm leading-snug ${MUTED}`}>
        Your email is only used to sign you in. Other players never see it.
        Under 13? Use a parent&apos;s.
      </p>
    </form>
  );
}

interface WaitingProps {
  email: string;
  /** Four digits, leading zeros kept. */
  number: string;
}

const PASTE_PROBLEM = {
  noLink: "That isn't the link. Hold your finger on it and pick Copy Link.",
  used: "That link was used already or is too old. Start again for a new one.",
  error: "Couldn't sign in. Check your connection and paste it again.",
} as const;

/** Opened from the home screen: an emailed link never opens here. */
function isPinned(): boolean {
  return (
    (navigator as { standalone?: boolean }).standalone === true ||
    window.matchMedia?.("(display-mode: standalone)").matches === true
  );
}

function Waiting({ email, number }: WaitingProps) {
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function paste(text: string) {
    if (isBusy || !text.trim()) return;
    setIsBusy(true);
    setProblem(null);
    const result = await pasteLink(text);
    setIsBusy(false);
    if (result !== "ok") setProblem(PASTE_PROBLEM[result]);
  }

  return (
    <>
      <p className={`text-base leading-relaxed ${MUTED}`}>
        If <span className="break-words text-[#eef2f7]">{email}</span> is yours,
        a link is on its way. Tap it.{" "}
        {isPinned()
          ? "It opens in your browser. Type this number there, then come back here:"
          : "If it asks for a number, it's this one:"}
      </p>
      <p
        data-testid="hp-account-number"
        className={`${HEADING} py-2 text-center text-8xl tabular-nums`}
      >
        {number}
      </p>
      <label className={`flex flex-col gap-2 text-sm leading-snug ${MUTED}`}>
        Or hold your finger on the link, copy it and paste it here.
        <input
          type="text"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          data-testid="hp-account-paste"
          placeholder={isBusy ? "Signing in…" : "Paste the link"}
          disabled={isBusy}
          // Never kept: a link is as good as a password until it's used.
          value=""
          onChange={(event) => void paste(event.target.value)}
          className={`min-h-12 w-full rounded-[4px] border border-white/25 bg-[#0b1118] px-3 text-base text-[#eef2f7] ${FOCUS}`}
        />
      </label>
      {problem && (
        <p role="alert" className="text-sm leading-snug text-[#ff8a80]">
          {problem}
        </p>
      )}
      <p className={`text-sm leading-snug ${MUTED}`}>
        No email yet? Look in spam for{" "}
        <span className="break-words">{LINK_SENDER}</span>.
      </p>
      <button
        type="button"
        data-testid="hp-account-again"
        onClick={dropRequest}
        className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 text-xl`}
      >
        Start again
      </button>
    </>
  );
}

interface WelcomeProps extends AccountSheetProps {
  /** The account's game has taken this device's place. */
  hasArrived: boolean;
}

/** Just signed in: what that did, and on with the game. */
function Welcome({ hasArrived, onClose }: WelcomeProps) {
  const { account, status, isLooking } = useAccount();
  if (!account) return null;
  const game = hasArrived
    ? describeSave(hardpointSaveText() ?? "", hardpointNow())
    : null;
  const word = isLooking
    ? "Looking for your game…"
    : status === "offline" || status === "update"
      ? statusLine(status, account.savedAt)
      : game
        ? "Here's your game, right where you left it."
        : account.savedAt
          ? "Your game is saved online now. Sign in on your other devices and carry on there."
          : "Your game saves online as you play. Sign in on your other devices and carry on there.";
  return (
    <>
      <p
        role="status"
        data-testid="hp-account-welcome"
        className={`text-base leading-relaxed ${MUTED}`}
      >
        {word}
      </p>
      {game && (
        <div className="rounded-[4px] border border-white/25 p-4">
          <p className={`${HEADING} text-3xl`}>{game.title}</p>
          <p className="mt-1 text-sm text-[#c3cad4]">{game.line}</p>
        </div>
      )}
      <button
        type="button"
        data-testid="hp-account-play"
        onClick={onClose}
        className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 text-2xl font-semibold`}
      >
        Let&apos;s play
      </button>
      <p className={`text-sm leading-snug break-words ${MUTED}`}>
        Signed in as {account.email}. Find your account in Settings.
      </p>
    </>
  );
}

/** The account, opened from Settings: leaving is there, but small. */
function SignedIn({ onClose }: AccountSheetProps) {
  const { account, status } = useAccount();
  const [isBusy, setIsBusy] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [word, setWord] = useState<string | null>(null);
  const [isStale, setIsStale] = useState(false);
  if (!account) return null;
  /** Something here needs an answer first, so "Done" isn't the next step. */
  const isUnsettled = status === "conflict" || isStale || account.isLeaving;

  async function remove() {
    setIsDeleting(false);
    setIsBusy(true);
    const result = await deleteAccount();
    setIsBusy(false);
    setIsStale(result === "stale");
    if (result === "error")
      setWord("Couldn't delete it all. Check your connection and try again.");
  }

  async function sendAgain() {
    if (!account) return;
    setIsBusy(true);
    const result = await askForLink(account.email);
    setIsBusy(false);
    if (result !== "ok") setWord(SEND_PROBLEM[result]);
  }

  return (
    <>
      <p
        data-testid="hp-account-who"
        className="text-lg break-words text-[#eef2f7]"
      >
        {account.email}
      </p>
      <p
        role="status"
        data-testid="hp-account-status"
        className={`text-base leading-relaxed ${MUTED}`}
      >
        {account.isLeaving
          ? "Your game online is deleted. One step is left: your email address."
          : statusLine(status, account.savedAt)}
      </p>
      {status === "conflict" && (
        <button
          type="button"
          data-testid="hp-account-choose"
          onClick={() => {
            askAgain();
            onClose();
          }}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-12 text-xl`}
        >
          Choose a game
        </button>
      )}
      {isStale && (
        <div className="flex flex-col gap-3 rounded-[6px] border border-white/15 p-3">
          <p className="text-sm leading-snug">
            To make sure it&apos;s you, sign in once more with a new link, then
            delete the account straight after.
            {!account.isLeaving && " Nothing has been deleted yet."}
          </p>
          <button
            type="button"
            disabled={isBusy}
            onClick={sendAgain}
            className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 text-xl disabled:opacity-60`}
          >
            Email me a link
          </button>
        </div>
      )}
      {word && (
        <p role="alert" className="text-sm leading-snug text-[#ff8a80]">
          {word}
        </p>
      )}
      {!isUnsettled && (
        <button
          type="button"
          data-testid="hp-account-done"
          onClick={onClose}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-12 text-xl`}
        >
          Done
        </button>
      )}
      <div className="flex flex-col gap-1 border-t border-white/15 pt-3">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            data-testid="hp-account-sign-out"
            disabled={isBusy}
            onClick={() => {
              setIsBusy(true);
              void signOut();
            }}
            className={`${TEXT_BUTTON} min-h-11 text-sm underline disabled:opacity-60`}
          >
            Sign out
          </button>
          <button
            type="button"
            data-testid="hp-account-delete"
            disabled={isBusy}
            onClick={() => setIsDeleting(true)}
            className={`${TEXT_BUTTON} min-h-11 text-sm underline disabled:opacity-60`}
          >
            {account.isLeaving ? "Finish deleting" : "Delete account"}
          </button>
        </div>
        <p className={`text-sm leading-snug ${MUTED}`}>
          The same sign-in keeps every game on gentryriggen.com, and signing out
          here signs out of all of them. Either way, the games on this device
          stay.{" "}
          <Link href="/account" className="underline">
            Your account
          </Link>
        </p>
      </div>
      {isDeleting && (
        <ConfirmDialog
          title="Delete your account?"
          body="Your email, your game online, your shared deck and every other game saved to this account on gentryriggen.com are deleted for good. The games on this device stay."
          confirmLabel="Delete account"
          cancelLabel="Keep it"
          onConfirm={remove}
          onCancel={() => setIsDeleting(false)}
        />
      )}
    </>
  );
}
