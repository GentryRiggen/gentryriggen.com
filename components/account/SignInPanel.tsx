"use client";

import { type FormEvent, useState } from "react";
import { type AccountGame, GAME_NAMES } from "@/lib/account/games";
import { LINK_SENDER, matchNumber } from "@/lib/account/link";
import { askForLink, dropRequest, pasteLink } from "./accountStore";
import { useAccount } from "./useAccount";
import {
  BODY,
  HEADING,
  INPUT,
  LINK_BUTTON,
  PRIMARY,
  PROBLEM,
  SECONDARY,
  SMALL,
} from "./look";

interface SignInPanelProps {
  /** The game the link should bring the player back to. */
  from: AccountGame | "account";
  /** Shown under the heading while signed out. */
  intro?: string;
}

const PROBLEMS: Record<string, string> = {
  badEmail: "That doesn't look like an email address. Check it and try again.",
  tooMany:
    "A link was asked for just now. Wait a minute, check your email, then try again.",
  offline: "Can't reach the internet right now. Try again when you're online.",
  error: "Something went wrong sending the link. Try again.",
  noLink:
    "That isn't the link from the email. Copy the whole link and paste it again.",
  used: "That link was used already, or it's too old. Ask for a new one.",
};

/**
 * Signing in, the same in every game: an email, then a link. While the link
 * is waited for it shows the number the link's page may ask for (a link
 * opened in another browser or on another device needs it), and takes the
 * link pasted in instead.
 */
export default function SignInPanel({ from, intro }: SignInPanelProps) {
  const { request, isLinkBad, isEnded } = useAccount();
  const [email, setEmail] = useState("");
  const [pasted, setPasted] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [isPasting, setIsPasting] = useState(false);
  const where = from === "account" ? "this page" : GAME_NAMES[from];

  async function send(event: FormEvent) {
    event.preventDefault();
    if (isBusy) return;
    setIsBusy(true);
    setProblem(null);
    const result = await askForLink(email, from);
    setIsBusy(false);
    if (result !== "ok") setProblem(PROBLEMS[result] ?? PROBLEMS.error);
  }

  async function paste(event: FormEvent) {
    event.preventDefault();
    if (isBusy) return;
    setIsBusy(true);
    setProblem(null);
    const result = await pasteLink(pasted);
    setIsBusy(false);
    if (result !== "ok") setProblem(PROBLEMS[result] ?? PROBLEMS.error);
  }

  if (request) {
    return (
      <div className="flex flex-col gap-4" data-testid="account-waiting">
        <h2 className={HEADING}>Check your email</h2>
        <p className={BODY}>
          If <strong className="break-all">{request.email}</strong> is your
          email, a sign-in link is on its way. Open it on any device. It comes
          from {LINK_SENDER}.
        </p>
        <div className="flex items-center gap-4 rounded-2xl bg-sky-50 p-4 dark:bg-sky-950">
          <span
            data-testid="account-number"
            className="text-5xl font-black tabular-nums text-sky-700 dark:text-sky-300"
          >
            {matchNumber(request.id)}
          </span>
          <span className={SMALL}>
            If the link asks for a number, type this one. Never tell it to
            anyone.
          </span>
        </div>
        <p className={SMALL}>
          Keep {where} open: you&apos;ll be signed in here.
        </p>
        {isLinkBad && (
          <p role="alert" className={PROBLEM}>
            {PROBLEMS.used}
          </p>
        )}
        {isPasting ? (
          <form onSubmit={paste} className="flex flex-col gap-3">
            <label className={`flex flex-col gap-2 ${BODY}`}>
              Paste the link from the email
              <input
                data-testid="account-paste"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                value={pasted}
                onChange={(event) => setPasted(event.target.value)}
                className={INPUT}
              />
            </label>
            {problem && (
              <p role="alert" className={PROBLEM}>
                {problem}
              </p>
            )}
            <button type="submit" disabled={isBusy} className={PRIMARY}>
              Sign in
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setIsPasting(true)}
            className={SECONDARY}
          >
            Paste the link instead
          </button>
        )}
        <button
          type="button"
          data-testid="account-other-email"
          onClick={() => {
            dropRequest();
            setProblem(null);
          }}
          className={LINK_BUTTON}
        >
          Use a different email
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={send}
      noValidate
      className="flex flex-col gap-4"
      data-testid="account-sign-in"
    >
      <h2 className={HEADING}>Keep your progress safe</h2>
      {isEnded && (
        <p role="status" className={BODY}>
          You were signed out. Your games are still on this device.
        </p>
      )}
      {isLinkBad && (
        <p role="alert" className={PROBLEM}>
          {PROBLEMS.used}
        </p>
      )}
      <p className={BODY}>
        {intro ??
          "Sign in to keep your progress in every game, on any device. No password: we email you a link."}
      </p>
      <label className={`flex flex-col gap-2 ${BODY}`}>
        Email (a grown-up&apos;s is fine)
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          data-testid="account-email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={INPUT}
        />
      </label>
      {problem && (
        <p role="alert" className={PROBLEM}>
          {problem}
        </p>
      )}
      <button
        type="submit"
        data-testid="account-send"
        disabled={isBusy || email.trim() === ""}
        className={PRIMARY}
      >
        {isBusy ? "Sending…" : "Email me a link"}
      </button>
      <p className={SMALL}>
        We keep your email only to sign you in. Your games stay on this device
        too.
      </p>
    </form>
  );
}
