"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { appCheckHeaders } from "@/lib/firebase/appCheck";
import {
  handOver,
  isEmail,
  isLinkCode,
  isLinkId,
  matchNumber,
} from "@/lib/hardpoint/account/link";
import { FOCUS, HEADING, MUTED, TEXT_BUTTON } from "../menu/look";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  HANGAR_BG,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import { currentAccount, loadAccount, signInHere } from "./accountStore";

/** Wrong numbers allowed before the link is no use here. */
const TRIES = 3;

type Step =
  | { at: "reading" | "working" | "bad" | "failed" }
  | { at: "number" | "email"; id: string; code: string }
  | { at: "done"; where: "here" | "there" };

const INPUT = `min-h-14 w-full rounded-[4px] border border-white/25 bg-[#0b1118] px-3 text-[#eef2f7] ${FOCUS}`;
const PRIMARY = `${AMBER_BUTTON} ${DISPLAY} flex min-h-14 w-full items-center justify-center text-2xl font-semibold disabled:opacity-60`;
const QUIET = `${GHOST_BUTTON} ${DISPLAY} flex min-h-12 w-full items-center justify-center text-xl`;

/**
 * Where an emailed link opens. In the browser that asked for it, it signs in
 * and that's that. Anywhere else (an iPhone's home-screen app shares nothing
 * with Safari) the player types the number their game shows, and the link's
 * code is left for that game to pick up.
 */
export default function LinkPage() {
  const [step, setStep] = useState<Step>({ at: "reading" });
  const [typed, setTyped] = useState("");
  const [wrong, setWrong] = useState(0);
  const [word, setWord] = useState<string | null>(null);

  /** The link works once: so does this (dev runs effects twice). */
  const isRead = useRef(false);

  useEffect(() => {
    if (isRead.current) return;
    isRead.current = true;
    const query = new URLSearchParams(window.location.search);
    const id = query.get("r");
    const code = query.get("oobCode");
    // The code is as good as a password until it's used: out of the address.
    window.history.replaceState(null, "", window.location.pathname);
    void (async () => {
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

  async function matchIt(event: FormEvent) {
    event.preventDefault();
    if (step.at !== "number") return;
    if (Number(typed) !== matchNumber(step.id)) {
      setTyped("");
      setWrong(wrong + 1);
      if (wrong + 1 >= TRIES) setStep({ at: "bad" });
      else setWord("That isn't the number. Look again in Hardpoint.");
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
      data-testid="hp-link"
      data-step={step.at}
      className={`flex min-h-[100dvh] flex-col items-center justify-center ${HANGAR_BG} ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex w-full max-w-sm flex-col gap-5 px-2">
        {(step.at === "reading" || step.at === "working") && (
          <h1 role="status" className={`${HEADING} text-4xl`}>
            Signing in…
          </h1>
        )}
        {step.at === "number" && (
          <form onSubmit={matchIt} className="flex flex-col gap-5">
            <h1 className={`${HEADING} text-5xl`}>Sign in to Hardpoint</h1>
            <label className="flex flex-col gap-3 text-base leading-relaxed">
              Type the number Hardpoint is showing you, and you&apos;re signed
              in there.
              <input
                inputMode="numeric"
                autoComplete="off"
                maxLength={2}
                data-testid="hp-link-number"
                value={typed}
                onChange={(event) =>
                  setTyped(event.target.value.replace(/\D/g, ""))
                }
                className={`${INPUT} ${DISPLAY} text-center text-5xl`}
              />
            </label>
            {word && <Problem>{word}</Problem>}
            <button
              type="submit"
              data-testid="hp-link-match"
              disabled={typed.length < 2}
              className={PRIMARY}
            >
              Sign in
            </button>
            <p className={`text-sm leading-snug ${MUTED}`}>
              Didn&apos;t ask to sign in? Close this page. Nobody gets in
              without the number, so never tell it to anyone or type one
              somebody sends you.
            </p>
            <button
              type="button"
              data-testid="hp-link-here"
              onClick={() => goTo({ ...step, at: "email" })}
              className={`${TEXT_BUTTON} min-h-11 text-base underline`}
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
            <h1 className={`${HEADING} text-5xl`}>Play in this browser</h1>
            <label className="flex flex-col gap-3 text-base leading-relaxed">
              Type the email this link was sent to.
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                data-testid="hp-link-email"
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                className={`${INPUT} text-base`}
              />
            </label>
            {word && <Problem>{word}</Problem>}
            <button
              type="submit"
              data-testid="hp-link-email-go"
              className={PRIMARY}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => goTo({ ...step, at: "number" })}
              className={`${TEXT_BUTTON} min-h-11 text-base underline`}
            >
              Back
            </button>
          </form>
        )}
        {step.at === "done" && (
          <>
            <h1 role="status" className={`${HEADING} text-5xl`}>
              You&apos;re signed in
            </h1>
            <p className="text-base leading-relaxed">
              {step.where === "there"
                ? "Now go back to Hardpoint, where you saw the number. If it's on your home screen, open it from there. You can close this page."
                : "Your game is on its way."}
            </p>
            {step.where === "here" && (
              <Link
                href="/hardpoint"
                data-testid="hp-link-open"
                className={PRIMARY}
              >
                Open Hardpoint
              </Link>
            )}
          </>
        )}
        {(step.at === "bad" || step.at === "failed") && (
          <>
            <h1 role="alert" className={`${HEADING} text-5xl`}>
              {step.at === "bad" ? "This link won't work" : "Couldn't sign in"}
            </h1>
            <p className="text-base leading-relaxed">
              {step.at === "bad"
                ? "It was used already, or it's too old. Ask for a new one in Hardpoint."
                : "Check your connection, then tap the link in your email again."}
            </p>
            <Link href="/hardpoint" className={QUIET}>
              Open Hardpoint
            </Link>
          </>
        )}
      </div>
    </main>
  );
}

function Problem({ children }: { children: string }) {
  return (
    <p role="alert" className="text-sm leading-snug text-[#ff8a80]">
      {children}
    </p>
  );
}
