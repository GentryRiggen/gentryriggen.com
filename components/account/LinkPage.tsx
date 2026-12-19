"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { appCheckHeaders } from "@/lib/firebase/appCheck";
import {
  type AccountGame,
  GAME_NAMES,
  isAccountGame,
  returnPath,
} from "@/lib/account/games";
import {
  handOver,
  isEmail,
  isLinkCode,
  isLinkId,
  matchNumber,
} from "@/lib/account/link";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { currentAccount, loadAccount, signInHere } from "./accountStore";
import {
  BODY,
  CARD,
  HEADING,
  INPUT,
  LINK_BUTTON,
  PRIMARY,
  PROBLEM,
  SECONDARY,
  SMALL,
} from "./look";

/** Wrong numbers allowed before the link is no use here. */
const TRIES = 3;
/** How long "You're signed in" shows before the game opens by itself. */
const RETURN_MS = 1500;

type Step =
  | { at: "reading" | "working" | "bad" | "failed" }
  | { at: "number" | "email"; id: string; code: string }
  | { at: "done"; where: "here" | "there" };

interface LinkPageProps {
  /** The game an old link (from before the account was shared) is for. */
  fallbackFrom?: AccountGame;
}

/**
 * Where an emailed link opens, for every game. In the browser that asked for
 * it, it signs in and goes back to the game. Anywhere else (an iPhone's
 * home-screen app shares nothing with Safari) the player types the number
 * their game shows, and the link's code is left for that game to pick up.
 */
export default function LinkPage({ fallbackFrom }: LinkPageProps) {
  const [step, setStep] = useState<Step>({ at: "reading" });
  const [typed, setTyped] = useState("");
  const [wrong, setWrong] = useState(0);
  const [word, setWord] = useState<string | null>(null);
  const [from, setFrom] = useState<AccountGame | "account">(
    fallbackFrom ?? "account"
  );
  const name = from === "account" ? "the game" : GAME_NAMES[from];
  const back = returnPath(from);

  /** The link works once: so does this (dev runs effects twice). */
  const isRead = useRef(false);

  useEffect(() => {
    if (isRead.current) return;
    isRead.current = true;
    const query = new URLSearchParams(window.location.search);
    const id = query.get("r");
    const code = query.get("oobCode");
    const game = query.get("from");
    // The code is as good as a password until it's used: out of the address.
    window.history.replaceState(null, "", window.location.pathname);
    void (async () => {
      if (isAccountGame(game)) setFrom(game);
      if (!isLinkId(id) || !isLinkCode(code)) {
        setStep({ at: "bad" });
        return;
      }
      loadAccount();
      const { request } = currentAccount();
      if (request?.id !== id) {
        setStep({ at: "number", id, code });
        return;
      }
      setStep({ at: "working" });
      const result = await signInHere(request.email, code);
      setStep(
        result === "ok"
          ? { at: "done", where: "here" }
          : { at: result === "used" ? "bad" : "failed" }
      );
    })();
  }, []);

  // Signed in here: back to the game it was asked for in.
  useEffect(() => {
    if (step.at !== "done" || step.where !== "here") return;
    const timer = window.setTimeout(
      () => window.location.assign(back),
      RETURN_MS
    );
    return () => window.clearTimeout(timer);
  }, [step, back]);

  async function matchIt(event: FormEvent) {
    event.preventDefault();
    if (step.at !== "number") return;
    if (Number(typed) !== matchNumber(step.id)) {
      setTyped("");
      setWrong(wrong + 1);
      if (wrong + 1 >= TRIES) setStep({ at: "bad" });
      else setWord(`That isn't the number. Look again in ${name}.`);
      return;
    }
    const { id, code } = step;
    setStep({ at: "working" });
    const isLeft = await handOver(id, code, Date.now(), {
      getAppCheckHeaders: () => appCheckHeaders("leaderboard"),
    });
    setStep(isLeft ? { at: "done", where: "there" } : { at: "failed" });
  }

  async function signInByEmail(event: FormEvent) {
    event.preventDefault();
    if (step.at !== "email") return;
    if (!isEmail(typed.trim())) {
      setWord("That doesn't look like an email address.");
      return;
    }
    const { id, code } = step;
    setStep({ at: "working" });
    const result = await signInHere(typed, code);
    if (result === "ok") setStep({ at: "done", where: "here" });
    else {
      setWord(
        result === "used"
          ? "That isn't the email this link was sent to, or the link is too old."
          : "Couldn't reach the sign-in service. Try again."
      );
      setStep({ at: "email", id, code });
    }
  }

  function goTo(next: Step) {
    setTyped("");
    setWord(null);
    setStep(next);
  }

  return (
    <main
      data-testid="account-link"
      data-step={step.at}
      className={`flex min-h-[100dvh] flex-col items-center justify-center bg-slate-100 dark:bg-slate-950 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className={`${CARD} flex flex-col gap-5`}>
        {(step.at === "reading" || step.at === "working") && (
          <h1 role="status" className={HEADING}>
            Signing in…
          </h1>
        )}
        {step.at === "number" && (
          <form onSubmit={matchIt} className="flex flex-col gap-5">
            <h1 className={HEADING}>Sign in to {name}</h1>
            <label className={`flex flex-col gap-3 ${BODY}`}>
              Type the number {name} is showing you, and you&apos;re signed in
              there.
              <input
                inputMode="numeric"
                autoComplete="off"
                maxLength={2}
                data-testid="link-number"
                value={typed}
                onChange={(event) =>
                  setTyped(event.target.value.replace(/\D/g, ""))
                }
                className={`${INPUT} text-center text-5xl font-black tabular-nums`}
              />
            </label>
            {word && <Problem>{word}</Problem>}
            <button
              type="submit"
              data-testid="link-match"
              disabled={typed.length < 2}
              className={PRIMARY}
            >
              Sign in
            </button>
            <p className={SMALL}>
              Didn&apos;t ask to sign in? Close this page. Nobody gets in
              without the number, so never tell it to anyone or type one
              somebody sends you.
            </p>
            <button
              type="button"
              data-testid="link-here"
              onClick={() => goTo({ ...step, at: "email" })}
              className={LINK_BUTTON}
            >
              Play in this browser instead
            </button>
          </form>
        )}
        {step.at === "email" && (
          <form
            onSubmit={signInByEmail}
            noValidate
            className="flex flex-col gap-5"
          >
            <h1 className={HEADING}>Play in this browser</h1>
            <label className={`flex flex-col gap-3 ${BODY}`}>
              Type the email this link was sent to.
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                data-testid="link-email"
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                className={INPUT}
              />
            </label>
            {word && <Problem>{word}</Problem>}
            <button
              type="submit"
              data-testid="link-email-go"
              className={PRIMARY}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => goTo({ ...step, at: "number" })}
              className={LINK_BUTTON}
            >
              Back
            </button>
          </form>
        )}
        {step.at === "done" && (
          <>
            <h1 role="status" className={HEADING}>
              You&apos;re signed in
            </h1>
            <p className={BODY}>
              {step.where === "there"
                ? `Now go back to ${name}, where you saw the number. If it's on your home screen, open it from there. You can close this page.`
                : `Taking you back to ${name}…`}
            </p>
            {step.where === "here" && (
              <Link href={back} data-testid="link-open" className={PRIMARY}>
                {from === "account" ? "Open your account" : `Open ${name}`}
              </Link>
            )}
          </>
        )}
        {(step.at === "bad" || step.at === "failed") && (
          <>
            <h1 role="alert" className={HEADING}>
              {step.at === "bad" ? "This link won't work" : "Couldn't sign in"}
            </h1>
            <p className={BODY}>
              {step.at === "bad"
                ? `It was used already, or it's too old. Ask for a new one in ${name}.`
                : "Check your connection, then tap the link in your email again."}
            </p>
            <Link href={back} className={SECONDARY}>
              {from === "account" ? "Open your account" : `Open ${name}`}
            </Link>
          </>
        )}
      </div>
    </main>
  );
}

function Problem({ children }: { children: string }) {
  return (
    <p role="alert" className={PROBLEM}>
      {children}
    </p>
  );
}
